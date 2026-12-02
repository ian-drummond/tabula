import { describe, it, expect } from "vitest";
import { merge3 } from "./merge";

describe("merging edits from two devices", () => {
  it("takes each side's own changes", () => {
    const base = { text: "Call Sam", date: "2026-12-01", status: "open" };
    const r = merge3(base, { ...base, text: "Call Sam back" }, { ...base, status: "done" });
    expect(r.data).toEqual({ text: "Call Sam back", date: "2026-12-01", status: "done" });
    expect(r.conflicts).toEqual([]);
  });
  it("combines additions and removals in lists", () => {
    const base = { tags: ["a", "b"], people: ["p1"] };
    const r = merge3(base, { tags: ["a", "b", "c"], people: [] }, { tags: ["b", "d"], people: ["p1", "p2"] });
    expect(r.data.tags).toEqual(["b", "d", "c"]);
    expect(r.data.people).toEqual(["p2"]);
    expect(r.conflicts).toEqual([]);
  });
  it("keeps this device's value when both changed one field, and reports it", () => {
    const base = { detail: "old", updated: 1 };
    const r = merge3(base, { detail: "mine", updated: 3 }, { detail: "theirs", updated: 2 });
    expect(r.data.detail).toBe("mine");
    expect(r.conflicts).toEqual([{ field: "detail", mine: "mine", theirs: "theirs" }]);
  });
  it("handles fields added or removed on either side", () => {
    const base = { a: 1, gone: true };
    const r = merge3(base, { a: 1, mineNew: "x" }, { a: 1, gone: true, theirNew: "y" });
    expect(r.data).toEqual({ a: 1, mineNew: "x", theirNew: "y" });
    expect(merge3(undefined, { x: 1 }, { x: 1 }).conflicts).toEqual([]);
  });
  it("treats objects with the same content in another key order as unchanged", () => {
    const r = merge3({ src: { a: 1, b: 2 } }, { src: { b: 2, a: 1 } }, { src: { a: 1, b: 3 } });
    expect(r.data.src).toEqual({ a: 1, b: 3 });
    expect(r.conflicts).toEqual([]);
  });
});
