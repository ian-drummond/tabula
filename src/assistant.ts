/*
  The assistant's conversation loop. The browser keeps the conversation and runs the tools (src/commands.ts); the
  `assistant` Edge Function adds the key and calls the Claude API. Each assistant turn's content goes back unchanged,
  so the conversation only ever grows (the API requires this for its thinking blocks).
  The screen side (the Ask sheet) lives in public/legacy/app.js and is handed in as `ui`. When the answer streams
  (src/assistantStream.ts), `ui.partial` shows its text as it arrives; `ui.text` then shows each finished text block as before.
*/
/* eslint-disable @typescript-eslint/no-explicit-any */
import { byId, exec, preview, tools, type Bridge } from "./commands";

export type Turn = { content?: any[]; stop_reason?: string; error?: string; code?: string };
export type Send = (body: { messages: any[]; tools: unknown[] }, onText?: (text: string) => void) => Promise<Turn>;
export type UI = {
  text: (markdown: string) => void;
  partial?: (markdown: string) => void; // the answer so far, while it streams; text() or error() then replaces it
  error: (message: string) => void;
  busy: (on: boolean, what?: string) => void;
  confirm: (card: { title: string; summary?: string; lines: string[] }) => Promise<boolean>;
  done: (summary: string, undoable: boolean) => void;
};

const MAX_STEPS = 12;

export class Conversation {
  messages: any[] = [];
  private app: Bridge; private send: Send; private ui: UI;
  constructor(app: Bridge, send: Send, ui: UI) { this.app = app; this.send = send; this.ui = ui; }

  async ask(text: string, context: string) {
    this.messages.push({ role: "user", content: [{ type: "text", text: `<context>\n${context}\n</context>\n\n${text}` }] });
    this.ui.busy(true);
    try {
      for (let step = 0; step < MAX_STEPS; step++) {
        const r = await this.send({ messages: this.messages, tools: tools() }, this.ui.partial);
        if (r.error || !r.content) {
          this.ui.error(r.error || "The assistant didn't answer.");
          // drop a question that never got an answer, so asking again starts clean
          if (this.messages.at(-1)?.role === "user" && step === 0) this.messages.pop();
          return;
        }
        this.messages.push({ role: "assistant", content: r.content });
        for (const b of r.content) if (b.type === "text" && String(b.text).trim()) this.ui.text(b.text);
        if (r.stop_reason === "refusal") { this.ui.error("The assistant can't help with that one."); return; }
        if (r.stop_reason === "max_tokens") { this.ui.error("The answer was cut off. Ask for less at once."); return; }
        if (r.stop_reason !== "tool_use") return;
        const results = [];
        for (const b of r.content.filter((x: any) => x.type === "tool_use")) results.push(await this.runTool(b));
        this.messages.push({ role: "user", content: results });
      }
      this.ui.error("That took too many steps. Try a narrower request.");
    } finally {
      this.ui.busy(false);
    }
  }

  /* runs one tool call: reads at once; changes at once (with Undo) unless risky or the owner chose "Always ask"
     (Settings › Assistant…), in which case a preview card waits for Confirm */
  async runTool(b: any) {
    const res = (content: string, is_error = false) => ({ type: "tool_result", tool_use_id: b.id, content, ...(is_error ? { is_error } : {}) });
    const k = byId(b.name);
    if (!k) return res("Unknown tool " + b.name, true);
    const args = b.input || {};
    const always = this.app.S?.maint?.asstMode === "always";
    try {
      const needOk = k.kind === "risky" || (always && k.kind === "change");
      if (needOk) {
        const p = preview(k.id, args, this.app);
        const ok = await this.ui.confirm({ title: k.title, summary: args.summary, lines: p.lines.length ? p.lines : [k.title] });
        if (!ok) return res("The owner chose Not Now. Nothing was changed.");
      }
      if (k.kind === "read") this.ui.busy(true, k.title);
      const r = await exec(k.id, args, this.app);
      if (k.kind === "change" || k.kind === "risky") this.ui.done(r.summary, r.undoable);
      return res(JSON.stringify({ summary: r.summary, data: r.data }).slice(0, 40000));
    } catch (e) {
      return res("Error: " + ((e as Error).message || String(e)), true);
    }
  }
}
