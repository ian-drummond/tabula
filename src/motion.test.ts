import { describe, expect, it } from "vitest";
import { freshIds, kindOf } from "./motion";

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
