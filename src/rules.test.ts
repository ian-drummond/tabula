import { describe, it, expect } from "vitest";
import { advTest, advMatch, advLive, advOps, advNoVal, matches } from "./rules";

type It = { text: string; detail?: string; day?: string; vals: Record<string, string[]>; src?: { name?: string } };
const ctx = { fieldVals: (it: It, f: string) => it.vals[f] || ["—"], dayOf: (it: It) => it.day };
const item: It = { text: "Lunch with Priya", detail: "at the cafe", day: "2026-12-06", vals: { person: ["Priya Shah"], status: ["Open"] }, src: { name: "Gmail" } };

describe("advTest", () => {
  it("text contains / doesn't contain every word", () => {
    expect(advTest(item, { f: "text", o: "has", v: "lunch CAFE" }, ctx)).toBe(true);
    expect(advTest(item, { f: "text", o: "nothas", v: "lunch" }, ctx)).toBe(false);
  });
  it("due date before, after, on, none, set", () => {
    expect(advTest(item, { f: "dueday", o: "before", v: "2026-12-07" }, ctx)).toBe(true);
    expect(advTest(item, { f: "dueday", o: "after", v: "2026-12-07" }, ctx)).toBe(false);
    expect(advTest(item, { f: "dueday", o: "on", v: "2026-12-06" }, ctx)).toBe(true);
    expect(advTest({ ...item, day: "" }, { f: "dueday", o: "empty" }, ctx)).toBe(true);
    expect(advTest({ ...item, day: "" }, { f: "dueday", o: "before", v: "2027-01-01" }, ctx)).toBe(false);
  });
  it("fields: is, is not, contains, empty, set (case-insensitive)", () => {
    expect(advTest(item, { f: "person", o: "is", v: "priya shah" }, ctx)).toBe(true);
    expect(advTest(item, { f: "person", o: "not", v: "Dan" }, ctx)).toBe(true);
    expect(advTest(item, { f: "person", o: "has", v: "pri" }, ctx)).toBe(true);
    expect(advTest(item, { f: "coll", o: "empty" }, ctx)).toBe(true);
    expect(advTest(item, { f: "coll", o: "set" }, ctx)).toBe(false);
  });
});

describe("advMatch and advLive", () => {
  it("skips half-filled rules and matches all or any", () => {
    const A = { m: "all", c: [{ f: "person", o: "is", v: "Priya Shah" }, { f: "status", o: "is", v: "Done" }, { f: "coll", o: "is", v: " " }] };
    expect(advLive(A)).toHaveLength(2);
    expect(advMatch(item, A, ctx)).toBe(false);
    expect(advMatch(item, { ...A, m: "any" }, ctx)).toBe(true);
    expect(advMatch(item, null, ctx)).toBe(true);
  });
  it("offers the right conditions", () => {
    expect(advOps("text").map((x) => x[0])).toEqual(["has", "nothas"]);
    expect(advOps("dueday").map((x) => x[0])).toContain("before");
    expect(advNoVal("set")).toBe(true);
  });
});

describe("matches", () => {
  it("applies one-value filters and the words box", () => {
    expect(matches(item, { person: "Priya Shah" }, "", ctx)).toBe(true);
    expect(matches(item, { person: "Dan" }, "", ctx)).toBe(false);
    expect(matches(item, { person: "" }, "shah gmail", ctx)).toBe(true);
    expect(matches(item, null, "dinner", ctx)).toBe(false);
  });
});
