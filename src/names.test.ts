import { describe, it, expect } from "vitest";
import { nameHit, nameClash, reEsc, firstNameCounts } from "./names";

const hit = (t: string, w: string) => nameHit(t, t.indexOf(w), w.length);

describe("nameHit", () => {
  it("needs a capital letter for a one-word name, not for a full name", () => {
    expect(hit("lunch with Dan", "Dan")).toBe(true);
    expect(hit("lunch with dan", "dan")).toBe(false);
    expect(hit("lunch with dan jones", "dan jones")).toBe(true);
  });
  it("skips contractions but keeps possessives", () => {
    expect(hit("I Don't know", "Don")).toBe(false);
    expect(hit("Don's car", "Don")).toBe(true);
    expect(hit("Don&#39;s car", "Don")).toBe(true);
  });
  it("skips everyday-word names at the start of a sentence", () => {
    expect(hit("Will you call?", "Will")).toBe(false);
    expect(hit("Done. Mark the date", "Mark")).toBe(false);
    expect(hit("Call Will today", "Will")).toBe(true);
    expect(hit("Will's birthday", "Will")).toBe(true);
  });
});

describe("nameClash", () => {
  it("spots a different surname beside a first name", () => {
    const t = "Lunch with Dan Smith";
    expect(nameClash(t, t.indexOf("Dan"), 3, { name: "Dan Jones" })).toBe(true);
    expect(nameClash(t, t.indexOf("Dan"), 3, { name: "Dan Smith" })).toBe(false);
  });
  it("ignores verbs, days and titles beside the name", () => {
    const t = "Text Dan Friday";
    expect(nameClash(t, t.indexOf("Dan"), 3, { name: "Dan Jones" })).toBe(false);
  });
});

describe("reEsc", () => {
  it("escapes RegExp characters", () => {
    expect(new RegExp(reEsc("a.b (c)?")).test("a.b (c)?")).toBe(true);
    expect(new RegExp(reEsc("a.b")).test("axb")).toBe(false);
  });
});

describe("firstNameCounts", () => {
  it("counts the owner, so the owner's first name alone never tags someone else", () => {
    const fc = firstNameCounts([{ name: "Ian Browne" }, { name: "Ian Drummond", isSelf: true }, { name: "Dan Jones" }]);
    expect(fc.ian).toBe(2);
    expect(fc.dan).toBe(1);
  });
  it("uses the fallback owner name when there is no self record", () => {
    expect(firstNameCounts([{ name: "Ian Browne" }], "Ian").ian).toBe(2);
    expect(firstNameCounts([{ name: "Ian Browne" }]).ian).toBe(1);
  });
});
