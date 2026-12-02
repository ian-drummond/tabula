import { describe, it, expect } from "vitest";
import { SSEParser, Accumulator, readTurn, echoable, StreamError } from "./assistantStream";

const ev = (type: string, data: Record<string, unknown>) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
const START = ev("message_start", { message: { id: "m1", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, usage: { input_tokens: 9, output_tokens: 1 } } });
const textTurn = START
  + ev("content_block_start", { index: 0, content_block: { type: "thinking", thinking: "", signature: "" } })
  + ev("content_block_delta", { index: 0, delta: { type: "thinking_delta", thinking: "" } })
  + ev("content_block_delta", { index: 0, delta: { type: "signature_delta", signature: "sig==" } })
  + ev("content_block_stop", { index: 0 })
  + ": keep-alive\n\n"
  + ev("ping", {})
  + ev("content_block_start", { index: 1, content_block: { type: "text", text: "" } })
  + ev("content_block_delta", { index: 1, delta: { type: "text_delta", text: "Three tasks are " } })
  + ev("content_block_delta", { index: 1, delta: { type: "text_delta", text: "overdue — “café” run." } })
  + ev("content_block_stop", { index: 1 })
  + ev("content_block_start", { index: 2, content_block: { type: "tool_use", id: "tu_1", name: "search_items", input: {} } })
  + ev("content_block_delta", { index: 2, delta: { type: "input_json_delta", partial_json: "" } })
  + ev("content_block_delta", { index: 2, delta: { type: "input_json_delta", partial_json: "{\"status\": \"over" } })
  + ev("content_block_delta", { index: 2, delta: { type: "input_json_delta", partial_json: "due\", \"limit\": 1" } })
  + ev("content_block_delta", { index: 2, delta: { type: "input_json_delta", partial_json: "0}" } })
  + ev("content_block_stop", { index: 2 })
  + ev("message_delta", { delta: { stop_reason: "tool_use", stop_sequence: null }, usage: { output_tokens: 42 } })
  + ev("message_stop", {})
  + "event: done\ndata: {\"type\":\"done\",\"used\":3,\"cap\":200}\n\n";

/* a response body that hands over the given byte pieces one by one */
function body(pieces: Uint8Array[]): ReadableStream<Uint8Array> {
  let i = 0;
  return new ReadableStream({ pull(c) { if (i < pieces.length) c.enqueue(pieces[i++]); else c.close(); } });
}
const bytes = (s: string) => new TextEncoder().encode(s);
/* cut into pieces of n bytes: splits lines, "\r\n" pairs and even the bytes of one character */
const chop = (b: Uint8Array, n: number) => { const out: Uint8Array[] = []; for (let i = 0; i < b.length; i += n) out.push(b.slice(i, i + n)); return out; };

describe("assistant stream", () => {
  it("parses server-sent events split anywhere, with \\n or \\r\\n line ends", () => {
    for (const nl of ["\n", "\r\n", "\r"]) {
      const text = "event: a\ndata: {\"x\":1}\n\n: comment\n\ndata: two\ndata: lines\n\nevent: b\ndata:no-space\n".replace(/\n/g, nl);
      for (const n of [1, 2, 3, 7, 1000]) {
        const p = new SSEParser(), got = [];
        for (let i = 0; i < text.length; i += n) got.push(...p.push(text.slice(i, i + n)));
        got.push(...p.end());
        expect(got).toEqual([{ event: "a", data: "{\"x\":1}" }, { event: "message", data: "two\nlines" }, { event: "b", data: "no-space" }]);
      }
    }
  });

  it("rebuilds the whole message from chunks cut at awkward places, and shows the text as it grows", async () => {
    for (const n of [1, 5, 13, 64, 100000]) {
      const seen: string[] = [];
      const r = await readTurn(body(chop(bytes(textTurn), n)), (t) => seen.push(t));
      expect(r.stop_reason).toBe("tool_use");
      expect(r.usage).toEqual({ input_tokens: 9, output_tokens: 42 });
      expect([r.used, r.cap]).toEqual([3, 200]);
      expect(r.content).toEqual([
        { type: "thinking", thinking: "", signature: "sig==" },
        { type: "text", text: "Three tasks are overdue — “café” run." },
        { type: "tool_use", id: "tu_1", name: "search_items", input: { status: "overdue", limit: 10 } },
      ]);
      expect(seen).toEqual(["Three tasks are ", "Three tasks are overdue — “café” run."]);
    }
  });

  it("gives a tool call with no input an empty object, and joins several text blocks", () => {
    const a = new Accumulator();
    const lines = (START + ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } })
      + ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: "One." } }) + ev("content_block_stop", { index: 0 })
      + ev("content_block_start", { index: 1, content_block: { type: "tool_use", id: "t", name: "list_inbox", input: {} } }) + ev("content_block_stop", { index: 1 })
      + ev("content_block_start", { index: 2, content_block: { type: "text", text: "" } })
      + ev("content_block_delta", { index: 2, delta: { type: "text_delta", text: "Two." } }) + ev("content_block_stop", { index: 2 })
      + ev("message_delta", { delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } }) + ev("message_stop", {}));
    const p = new SSEParser();
    for (const e of [...p.push(lines), ...p.end()]) a.add(JSON.parse(e.data));
    expect(a.text()).toBe("One.\n\nTwo.");
    expect(a.result().content[1].input).toEqual({});
  });

  it("turns an error event into an error, keeping what was said so far", async () => {
    const text = START + ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } })
      + ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: "Looking" } })
      + "event: error\ndata: {\"type\":\"error\",\"error\":{\"type\":\"rate\",\"message\":\"The AI service is busy. Try again in a moment.\"},\"code\":\"rate\"}\n\n";
    const seen: string[] = [];
    const err = await readTurn(body(chop(bytes(text), 9)), (t) => seen.push(t)).catch((e) => e);
    expect(err).toBeInstanceOf(StreamError);
    expect([err.message, err.code]).toEqual(["The AI service is busy. Try again in a moment.", "rate"]);
    expect(seen).toEqual(["Looking"]);
  });

  it("refuses a stream that stops before the end, or a tool call whose input was cut off", async () => {
    const cut = textTurn.slice(0, textTurn.indexOf("event: message_delta"));
    await expect(readTurn(body([bytes(cut)]))).rejects.toThrow(/cut off/);
    const badJson = START + ev("content_block_start", { index: 0, content_block: { type: "tool_use", id: "t", name: "x", input: {} } })
      + ev("content_block_delta", { index: 0, delta: { type: "input_json_delta", partial_json: "{\"a\":" } }) + ev("content_block_stop", { index: 0 });
    await expect(readTurn(body([bytes(badJson)]))).rejects.toThrow(/incomplete/);
  });

  it("after a fallback part-way, leaves the declined part's thinking and tool calls out of what goes back", () => {
    const c = [
      { type: "thinking", thinking: "", signature: "a" }, { type: "text", text: "Partial" },
      { type: "tool_use", id: "x", name: "n", input: {} },
      { type: "server_tool_use", id: "s1", name: "web_search", input: {} }, { type: "web_search_tool_result", tool_use_id: "s1", content: [] },
      { type: "server_tool_use", id: "s2", name: "web_search", input: {} },
      { type: "fallback", from: { model: "a" }, to: { model: "b" } },
      { type: "thinking", thinking: "", signature: "b" }, { type: "text", text: "Rest" },
    ];
    expect(echoable(c).map((b) => b.type + ("id" in b ? ":" + b.id : ""))).toEqual(["text", "server_tool_use:s1", "web_search_tool_result", "fallback", "thinking", "text"]);
    const plain = [{ type: "thinking" }, { type: "text", text: "x" }];
    expect(echoable(plain)).toBe(plain);
  });
});
