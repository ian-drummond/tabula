import { describe, expect, it } from "vitest";
import { freshIds, kindOf, moves } from "./motion";

describe("motion", () => {
  it("finds rows new since the last paint of the page", () => {
    expect(freshIds(new Set(["a", "b"]), ["a", "c", "b"])).toEqual(["c"]);
    expect(freshIds(new Set(["a"]), ["a"])).toEqual([]);
  });
  it("animates nothing on a first paint or a bulk change", () => {
    expect(freshIds(null, ["a", "b"])).toEqual([]);
    expect(freshIds(new Set(), ["a", "b", "c", "d", "e", "f", "g"])).toEqual([]);
    expect(freshIds(new Set(), ["a", "b", "c"], 2)).toEqual([]);
  });
  it("moves a sheet the way it sits", () => {
    expect(kindOf("flex-end", "center")).toBe("sheet");
    expect(kindOf("flow-end", "center")).toBe("sheet");
    expect(kindOf("stretch", "flex-end")).toBe("right");
    expect(kindOf("flex-start", "center")).toBe("pop");
  });
});

describe("moves", () => {
  it("reports rows that moved more than a pixel, by how much", () => {
    const was = new Map([["a#1", 100], ["b#1", 150], ["c#1", 200]]);
    const now = new Map([["a#1", 100], ["b#1", 230.5], ["c#1", 200.5], ["d#1", 300]]);
    expect([...moves(was, now)]).toEqual([["b#1", -80.5]]);
  });
});
