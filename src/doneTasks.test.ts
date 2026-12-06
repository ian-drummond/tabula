import { describe, expect, it } from "vitest";
import { arrangeDone, doneModeOf, hidesDone } from "./doneTasks";

type T = { id: string; done?: boolean };
const L: T[] = [{ id: "a", done: true }, { id: "b" }, { id: "c", done: true }, { id: "d" }];
const isDone = (x: T) => !!x.done;
const ids = (a: T[]) => a.map((x) => x.id).join("");

describe("doneModeOf", () => {
  it("reads the three modes and falls back to keep", () => {
    expect(doneModeOf("hide")).toBe("hide");
    expect(doneModeOf("bottom")).toBe("bottom");
    expect(doneModeOf("keep")).toBe("keep");
    expect(doneModeOf(null)).toBe("keep");
    expect(doneModeOf("sideways")).toBe("keep");
  });
});

describe("arrangeDone", () => {
  it("keeps the order as it is", () => expect(ids(arrangeDone(L, "keep", isDone))).toBe("abcd"));
  it("moves completed after open, keeping each side's order", () => expect(ids(arrangeDone(L, "bottom", isDone))).toBe("bdac"));
  it("leaves completed out", () => expect(ids(arrangeDone(L, "hide", isDone))).toBe("bd"));
  it("does not change the list it was given", () => {
    arrangeDone(L, "bottom", isDone);
    expect(ids(L)).toBe("abcd");
  });
});

describe("hidesDone", () => {
  it("hides only in hide mode", () => {
    expect(hidesDone("keep", {})).toBe(false);
    expect(hidesDone("bottom", {})).toBe(false);
    expect(hidesDone("hide", {})).toBe(true);
    expect(hidesDone("hide", { tab: "Open" })).toBe(true);
  });
  it("never hides what the page shows on purpose", () => {
    expect(hidesDone("hide", { tab: "Done" })).toBe(false);
    expect(hidesDone("hide", { statusFilter: "Done" })).toBe(false);
    expect(hidesDone("hide", { ruleFields: ["sphere", "status"] })).toBe(false);
  });
});
