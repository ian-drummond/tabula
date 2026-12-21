import { describe, expect, it } from "vitest";
import { carryOver, pointsAt, repoint, type MergeItem } from "./mergeItems";

describe("carryOver", () => {
  it("keeps every link, file and place from the folded items", () => {
    const keep: MergeItem = { id: "k", people: ["p1"], related: ["a", "x"], plink: { p1: { k: "mention", by: "ai", at: 9 } } };
    carryOver(keep, [
      { id: "a", people: ["p1", "p2"], related: ["k", "y"], places: ["pl"], orgs: ["o"], files: [{ aid: "f1" }], links: [{ url: "u" }], plink: { p1: { k: "about", by: "you", at: 1 }, k: { k: "about", by: "you" } } },
      { id: "b", files: [{ aid: "f1" }, { aid: "f2" }], links: [{ url: "u" }], within: "trip", parent: "a" },
    ]);
    expect(keep).toMatchObject({ people: ["p1", "p2"], related: ["x", "y"], places: ["pl"], orgs: ["o"], within: "trip" });
    expect(keep.files).toEqual([{ aid: "f1" }, { aid: "f2" }]);
    expect(keep.links).toEqual([{ url: "u" }]);
    expect(keep.plink).toEqual({ p1: { k: "about", by: "you", at: 1 } });
    expect(keep.parent).toBeUndefined();
  });
  it("adds no empty fields, and drops a Part of that pointed at a folded item", () => {
    const keep: MergeItem = { id: "k", within: "a" };
    carryOver(keep, [{ id: "a" }]);
    expect(keep).toEqual({ id: "k" });
  });
});

describe("repoint", () => {
  it("moves links, Part of, From and the Key or Mentioned call to the kept item", () => {
    const i: MergeItem = { id: "i", related: ["a", "k"], events: ["b"], within: "a", parent: "b", plink: { a: { k: "mention", by: "you" } } };
    const gone = new Set(["a", "b"]);
    expect(pointsAt(i, gone)).toBe(true);
    repoint(i, gone, "k");
    expect(i).toEqual({ id: "i", related: ["k"], events: ["k"], within: "k", parent: "k", plink: { k: { k: "mention", by: "you" } } });
    expect(pointsAt(i, gone)).toBe(false);
  });
});
