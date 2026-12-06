import { describe, expect, it } from "vitest";
import { planNav, type Btn } from "./sheet";

const b = (text: string, o: Partial<Btn> = {}): Btn => ({ text, pri: false, id: "", act: "", close: false, ...o });

describe("planNav", () => {
  it("puts Cancel at the left and the one main action at the right", () => {
    expect(planNav([b("Save", { pri: true }), b("Cancel")])).toEqual({ left: 1, right: 0 });
  });
  it("goes by the words, not the id (Clear Filters is not a Cancel)", () => {
    expect(planNav([b("Move", { pri: true }), b("Never mind")])).toEqual({ left: 1, right: 0 });
    expect(planNav([b("Save this view…", { id: "mo_s" }), b("Clear filters and grouping", { id: "mo_c" })])).toEqual({ left: null, right: null });
  });
  it("moves a lone Close or Done up", () => {
    expect(planNav([b("Cancel")])).toEqual({ left: 0, right: null });
    expect(planNav([b("Done", { act: "mclose" })])).toEqual({ left: null, right: 0 });
  });
  it("leaves several actions together at the bottom", () => {
    expect(planNav([b("Save", { pri: true }), b("Suggest Groupings"), b("Cancel")])).toEqual({ left: 2, right: null });
  });
  it("takes Close up from beside other actions", () => {
    expect(planNav([b("Look Up in Google"), b("Close", { pri: true })])).toEqual({ left: null, right: 1 });
    expect(planNav([b("Open day"), b("Done", { act: "mclose" })])).toEqual({ left: null, right: 1 });
  });
  it("keeps Apply beside Close when both are actions", () => {
    expect(planNav([b("Close"), b("Apply Selected", { pri: true })])).toEqual({ left: null, right: null });
  });
});
