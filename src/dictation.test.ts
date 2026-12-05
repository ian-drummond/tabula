import { describe, it, expect, vi, beforeEach } from "vitest";

type Ev = { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] };
class FakeRec {
  static last: FakeRec;
  continuous = false; interimResults = false; lang = "";
  onresult: ((e: Ev) => void) | null = null; onend: (() => void) | null = null; onerror: ((e: { error: string }) => void) | null = null;
  started = 0; stopped = 0;
  constructor() { FakeRec.last = this; }
  start() { this.started++; }
  stop() { this.stopped++; }
  say(...r: [string, boolean][]) { this.onresult?.({ resultIndex: 0, results: r.map(([t, f]) => ({ isFinal: f, 0: { transcript: t } })) }); }
}

async function make() {
  vi.stubGlobal("window", { webkitSpeechRecognition: FakeRec, addEventListener: () => {} });
  vi.stubGlobal("navigator", { language: "en-US" });
  const { makeDictation } = await import("./platform");
  const d = makeDictation()!;
  const finals: string[] = [], partials: string[] = [], states: string[] = [], errors: string[] = [];
  d.onFinal((x) => finals.push(x.text)); d.onPartial((x) => partials.push(x.text)); d.onState((x) => states.push(x.state)); d.onError((x) => errors.push(x.code));
  return { d, finals, partials, states, errors, rec: () => FakeRec.last };
}

describe("dictation", () => {
  beforeEach(() => { vi.resetModules(); vi.unstubAllGlobals(); });

  it("keeps interim-only text (iPhone Safari) when you stop", async () => {
    const { d, finals, rec } = await make();
    await d.start();
    rec().say(["hello", false]); rec().say(["hello there", false]); rec().say(["hello there world", false]);
    expect(finals).toEqual([]);
    await d.stop();
    expect(finals).toEqual(["hello there world"]);
  });

  it("does not add the words twice if the browser then sends them as final", async () => {
    const { d, finals, rec } = await make();
    await d.start();
    rec().say(["call Jen about the budget", false]);
    await d.stop();
    rec().say(["call Jen about the budget", true]);
    rec().onend?.();
    expect(finals).toEqual(["call Jen about the budget"]);
  });

  it("hands on finished results once, even when each event repeats the earlier ones", async () => {
    const { d, finals, rec } = await make();
    await d.start();
    rec().say(["first sentence", true], ["second", false]);
    rec().say(["first sentence", true], ["second sentence", true]);
    rec().say(["first sentence", true], ["second sentence", true], ["third", false]);
    await d.stop();
    expect(finals).toEqual(["first sentence", "second sentence", "third"]);
  });

  it("hands on unfinished text when the browser ends the session, then listens again", async () => {
    const { d, finals, rec } = await make();
    await d.start();
    const r = rec();
    r.say(["half a thought", false]);
    r.onend?.();
    expect(finals).toEqual(["half a thought"]);
    expect(r.started).toBe(2);
  });

  it("reports a blocked microphone and keeps what was said", async () => {
    const { d, finals, states, errors, rec } = await make();
    await d.start();
    rec().say(["some words", false]);
    rec().onerror?.({ error: "not-allowed" });
    expect(errors).toEqual(["not-allowed"]);
    expect(finals).toEqual(["some words"]);
    expect(states.at(-1)).toBe("idle");
  });

  it("keeps the screen awake while listening and lets go on Stop", async () => {
    const released: number[] = [];
    const wakeLock = { request: vi.fn(async () => ({ release: async () => { released.push(1); } })) };
    vi.stubGlobal("window", { webkitSpeechRecognition: FakeRec });
    vi.stubGlobal("navigator", { language: "en-US", wakeLock });
    const { makeDictation } = await import("./platform");
    const d = makeDictation()!;
    await d.start();
    await new Promise((r) => setTimeout(r, 0));
    expect(wakeLock.request).toHaveBeenCalledWith("screen");
    await d.stop();
    expect(released).toEqual([1]);
  });

  it("keeps the words when the screen locks, and listens again when it is shown", async () => {
    let vis = "visible";
    const handlers: (() => void)[] = [];
    vi.stubGlobal("document", { get visibilityState() { return vis; }, addEventListener: (_: string, f: () => void) => handlers.push(f) });
    const { d, finals, states, errors, rec } = await make();
    await d.start();
    const first = rec();
    first.say(["call Jen", false]);
    vis = "hidden"; handlers.forEach((f) => f());
    expect(finals).toEqual(["call Jen"]);
    first.onend?.(); // the browser ends the session while locked; it must not restart yet
    expect(first.started).toBe(1);
    vis = "visible"; handlers.forEach((f) => f());
    expect(rec()).not.toBe(first);
    expect(rec().started).toBe(1);
    rec().say(["about the budget", true]);
    expect(finals).toEqual(["call Jen", "about the budget"]);
    expect(errors).toEqual([]);
    expect(states.at(-1)).toBe("listening");
    vi.unstubAllGlobals();
  });

  it("says dictation was interrupted, not blocked, if the browser will not restart after a lock", async () => {
    let vis = "visible";
    const handlers: (() => void)[] = [];
    vi.stubGlobal("document", { get visibilityState() { return vis; }, addEventListener: (_: string, f: () => void) => handlers.push(f) });
    const { d, errors, states, rec } = await make();
    await d.start();
    vis = "hidden"; handlers.forEach((f) => f());
    rec().onend?.();
    vis = "visible"; handlers.forEach((f) => f());
    rec().onerror?.({ error: "not-allowed" });
    expect(errors).toEqual(["interrupted"]);
    expect(states.at(-1)).toBe("idle");
    vi.unstubAllGlobals();
  });

  it("treats a quiet moment as normal, not an error", async () => {
    const { d, errors, rec } = await make();
    await d.start();
    rec().onerror?.({ error: "no-speech" });
    expect(errors).toEqual([]);
  });
});
