/*
  Reading the assistant's streamed answer. The `assistant` Edge Function, asked with `stream: true`, passes the Claude API's
  server-sent events through unchanged and ends with its own `done` event ({ used, cap }); a failure part-way is an
  `error` event. This module turns those bytes back into the same message the non-streaming call returns
  ({ content, stop_reason, stop_details, usage }), so the tool loop in src/assistant.ts works the same either way,
  and reports the answer's text as it grows so the Ask sheet can show it word by word.
*/
/* eslint-disable @typescript-eslint/no-explicit-any */

export type SSE = { event: string; data: string };

/* splits a byte stream's text into events; chunks may break anywhere, even inside a line or a "\r\n" pair */
export class SSEParser {
  private buf = "";
  private event = "";
  private data: string[] = [];
  push(chunk: string): SSE[] {
    this.buf += chunk;
    const out: SSE[] = [];
    for (;;) {
      const m = /\r\n|\r|\n/.exec(this.buf);
      if (!m) break;
      // a lone "\r" at the very end may be the first half of "\r\n": wait for the next chunk
      if (m[0] === "\r" && m.index === this.buf.length - 1) break;
      const line = this.buf.slice(0, m.index);
      this.buf = this.buf.slice(m.index + m[0].length);
      this.line(line, out);
    }
    return out;
  }
  /* the stream ended: an event without its closing blank line still counts */
  end(): SSE[] {
    const out: SSE[] = [];
    const rest = this.buf.replace(/\r$/, ""); // a "\r" held back in case "\n" followed
    this.buf = "";
    if (rest) this.line(rest, out);
    this.line("", out);
    return out;
  }
  private line(line: string, out: SSE[]) {
    if (line === "") {
      if (this.data.length) out.push({ event: this.event || "message", data: this.data.join("\n") });
      this.event = ""; this.data = [];
      return;
    }
    if (line.startsWith(":")) return; // a comment (keep-alive)
    const i = line.indexOf(":");
    const field = i < 0 ? line : line.slice(0, i);
    let value = i < 0 ? "" : line.slice(i + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") this.event = value;
    else if (field === "data") this.data.push(value);
  }
}

export class StreamError extends Error {
  code: string;
  constructor(message: string, code = "error") { super(message); this.code = code; }
}

/* builds the final message from the API's stream events, the way the SDK does: each block starts whole and its deltas
   are added to it; a tool call's input arrives as pieces of JSON and is parsed when its block stops */
export class Accumulator {
  message: any = null;
  done: { used?: number; cap?: number } | null = null;
  stopped = false;
  private json = new Map<number, string>();
  /* the text so far: every text block of this answer, in order */
  text() {
    return (this.message?.content || []).filter((b: any) => b && b.type === "text").map((b: any) => String(b.text || "")).filter((t: string) => t.trim()).join("\n\n");
  }
  add(ev: any) {
    switch (ev?.type) {
      case "message_start":
        this.message = { ...ev.message, content: [...(ev.message?.content || [])] };
        break;
      case "content_block_start":
        this.need().content[ev.index] = { ...ev.content_block };
        if (/tool_use$/.test(ev.content_block?.type || "")) this.json.set(ev.index, "");
        break;
      case "content_block_delta": {
        const b = this.need().content[ev.index], d = ev.delta || {};
        if (!b) throw new StreamError("A piece of the answer arrived out of order.");
        if (d.type === "input_json_delta") this.json.set(ev.index, (this.json.get(ev.index) || "") + (d.partial_json || ""));
        else if (d.type === "citations_delta") b.citations = [...(b.citations || []), d.citation];
        else if (d.type === "signature_delta") b.signature = d.signature; // sent whole, once
        else if (d.type === "compaction_delta") { const { type: _t, ...rest } = d; Object.assign(b, rest); }
        // text_delta, thinking_delta and any later kind: add each string field to the block's field
        else for (const [k, v] of Object.entries(d)) if (k !== "type" && typeof v === "string") b[k] = (typeof b[k] === "string" ? b[k] : "") + v;
        break;
      }
      case "content_block_stop": {
        const b = this.need().content[ev.index];
        if (b && this.json.has(ev.index)) {
          const raw = this.json.get(ev.index) || "";
          this.json.delete(ev.index);
          try { b.input = raw.trim() ? JSON.parse(raw) : {}; } catch { throw new StreamError("A tool call arrived incomplete."); }
        }
        break;
      }
      case "message_delta": {
        const m = this.need();
        for (const [k, v] of Object.entries(ev.delta || {})) if (v !== undefined) m[k] = v;
        if (ev.usage) m.usage = { ...(m.usage || {}), ...Object.fromEntries(Object.entries(ev.usage).filter(([, v]) => v != null)) };
        break;
      }
      case "message_stop": this.stopped = true; break;
      case "error": throw new StreamError(ev.error?.message || "The assistant stopped part-way.", ev.code || ev.error?.type || "error");
      default: break; // ping and anything new
    }
  }
  private need() { if (!this.message) throw new StreamError("The answer arrived without its start."); return this.message; }
  /* the turn, shaped like the non-streaming answer */
  result() {
    if (!this.message || !this.stopped) throw new StreamError("The answer was cut off in transit.");
    const m = this.message;
    return { content: echoable(m.content.filter(Boolean)), stop_reason: m.stop_reason, stop_details: m.stop_details || null, usage: m.usage, ...(this.done || {}) };
  }
}

/* after a model declined part-way and a fallback model carried on, the content sent back on the next turn must leave out
   the declined part's thinking and tool calls (they sit before the last `fallback` block); text, paired server-tool
   blocks and the fallback block itself stay where they are. The non-streaming API already leaves the declined part out. */
export function echoable(content: any[]): any[] {
  let last = -1;
  content.forEach((b, i) => { if (b?.type === "fallback") last = i; });
  if (last < 0) return content;
  const results = new Set(content.slice(0, last).filter((b) => /_tool_result$/.test(b?.type || "") && b.tool_use_id).map((b) => b.tool_use_id));
  const keep = (b: any) => {
    const t = String(b?.type || "");
    if (t === "text" || /_tool_result$/.test(t)) return true;
    if (t === "server_tool_use") return results.has(b.id);
    return false; // thinking, redacted_thinking, tool_use and anything model-internal
  };
  return content.filter((b, i) => i >= last || keep(b));
}

/* reads a streamed response to the end. onText gets the whole answer text so far each time it grows. */
export async function readTurn(body: ReadableStream<Uint8Array>, onText?: (text: string) => void) {
  const reader = body.getReader(), dec = new TextDecoder(), sse = new SSEParser(), acc = new Accumulator();
  let shown = "";
  const handle = (list: SSE[]) => {
    for (const e of list) {
      if (!e.data) continue;
      let ev: any;
      try { ev = JSON.parse(e.data); } catch { throw new StreamError("The answer arrived garbled."); }
      if (e.event === "done" || ev?.type === "done") { acc.done = { used: ev.used, cap: ev.cap }; continue; }
      acc.add(e.event === "error" && ev?.type !== "error" ? { type: "error", error: ev, code: ev?.code } : ev);
      const t = acc.text();
      if (t !== shown) { shown = t; onText?.(t); }
    }
  };
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      handle(sse.push(dec.decode(value, { stream: true })));
    }
    handle(sse.push(dec.decode()));
    handle(sse.end());
  } catch (e) {
    reader.cancel().catch(() => {});
    throw e;
  }
  return acc.result();
}
