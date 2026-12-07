import { describe, expect, it } from "vitest";
import { PROC_V, PROC_LOG, mineKey, seenFrom, pickLight, deepEligible, deepState, pickDeep, stamp, progress, progressText, budget, paceOf, hashStr, type MineState } from "./processing";

describe("versions", () => {
  it("the current version is the last step of the log, and versions only grow", () => {
    expect(PROC_V).toBe(PROC_LOG[PROC_LOG.length - 1].v);
    PROC_LOG.forEach((s, i) => i && expect(s.v).toBeGreaterThan(PROC_LOG[i - 1].v));
  });
});

describe("light pass", () => {
  const text = "Lunch with Sam at Gordon";
  it("a record read at this version is done; the same text read earlier is stale; changed text is new", () => {
    const seen = seenFrom([mineKey("item", "i1", text), "item:i2:" + hashStr(text), mineKey("item", "i3", "older words")]);
    expect(seen.state("item", "i1", text)).toBe("done");
    expect(seen.state("item", "i2", text)).toBe(PROC_V > 1 ? "stale" : "done");
    expect(seen.state("item", "i3", text)).toBe("new");
    expect(seen.state("item", "i4", text)).toBe("new");
  });
  it("a newer key wins over an older one for the same text", () => {
    const seen = seenFrom(["item:i1:" + hashStr(text), mineKey("item", "i1", text)]);
    expect(seen.state("item", "i1", text)).toBe("done");
  });
  it("new ones never crowd out the re-read, and the re-read never delays new ones", () => {
    const c: { id: string; state: MineState }[] = [
      ...[...Array(20)].map((_, i) => ({ id: "n" + i, state: "new" as MineState })),
      ...[...Array(20)].map((_, i) => ({ id: "s" + i, state: "stale" as MineState })),
    ];
    const p = pickLight(c, 12, 5);
    expect(p.filter((x) => x.state === "new")).toHaveLength(12);
    expect(p.filter((x) => x.state === "stale")).toHaveLength(5);
    expect(pickLight(c, 12, 0).every((x) => x.state === "new")).toBe(true);
  });
});

describe("deep pass", () => {
  const doc = { id: "d1", kind: "document", text: "CV", detail: "Ian, Director at Gordon College, 2019 to now", date: "2026-11-30" };
  it("documents, sources and long notes; never sensitive, archived or a sphere part", () => {
    expect(deepEligible(doc, false)).toBe(true);
    expect(deepEligible({ ...doc, detail: "" }, false)).toBe(false);
    expect(deepEligible({ ...doc, sensitive: true }, false)).toBe(false);
    expect(deepEligible({ ...doc, archivedAt: 1 }, false)).toBe(false);
    expect(deepEligible({ id: "n", kind: "note", text: "x", detail: "short" }, false)).toBe(false);
    expect(deepEligible({ id: "n", kind: "note", text: "x", detail: "short" }, true)).toBe(true);
    expect(deepEligible({ id: "n", kind: "note", text: "x", detail: "word ".repeat(400) }, false)).toBe(true);
    expect(deepEligible({ id: "n", kind: "note", text: "x", detail: "word ".repeat(400), part: true }, false)).toBe(false);
    expect(deepEligible({ id: "t", kind: "task", text: "x", detail: "word ".repeat(400) }, false)).toBe(false);
  });
  it("never processed is new; processed before stamps existed is stale; stamped now is done; edited since is new", () => {
    expect(deepState(doc, false)).toBe("new");
    expect(deepState(doc, true)).toBe(PROC_V > 1 ? "stale" : "done");
    const s = { ...doc, proc: stamp(doc) };
    expect(deepState(s, false)).toBe("done");
    expect(deepState({ ...s, detail: s.detail + " and more" }, false)).toBe("new");
    expect(deepState({ ...s, proc: { ...s.proc, v: PROC_V - 1 } }, false)).toBe("stale");
  });
  it("new first, newest first; stale only when the pace re-reads", () => {
    const c = [
      { id: "a", state: "stale" as const, date: "2026-12-01" },
      { id: "b", state: "new" as const, date: "2025-01-01" },
      { id: "c", state: "new" as const, date: "2026-10-01" },
    ];
    expect(pickDeep(c, 3, true).map((x) => x.id)).toEqual(["c", "b", "a"]);
    expect(pickDeep(c, 3, false).map((x) => x.id)).toEqual(["c", "b"]);
    expect(pickDeep(c, 1, true).map((x) => x.id)).toEqual(["c"]);
  });
});

describe("pace and progress", () => {
  it("unknown pace is a little each day; off re-reads nothing old", () => {
    expect(paceOf(undefined)).toBe("little");
    expect(budget("off").stale).toBe(0);
    expect(budget("more").stale).toBeGreaterThan(budget("little").stale);
  });
  it("says how far it has got and how long is left", () => {
    expect(progress(["done", "stale", "new"])).toEqual({ done: 1, total: 3, left: 2 });
    expect(progressText({ done: 10, total: 10 }, { done: 2, total: 2 }, "little")).toMatch(/^Caught up/);
    const t = progressText({ done: 0, total: 24 }, { done: 0, total: 3 }, "little");
    expect(t).toMatch(/^0 of 27 records/);
    expect(t).toMatch(/About 3 days to go/);
    expect(progressText({ done: 0, total: 24 }, { done: 0, total: 3 }, "off")).toMatch(/aren't being read again/);
  });
});
