import { describe, it, expect } from "vitest";
import { nameHit, nameClash, reEsc, firstNameCounts, tagTerms, shortRef, nameSteps, nextName } from "./names";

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

describe("tagTerms", () => {
  const ppl = [
    { id: "mr", names: ["Mark Retallack", "Marky"], first: "Mark" },
    { id: "mf", names: ["Matthew Fitzpatrick", "Matt"], first: "Matthew" },
    { id: "u", names: ["Ulli"], first: "Ulli" },
  ];
  it("gives full names, other names and first names", () => {
    const t = tagTerms(ppl);
    expect(t.get("mark retallack")).toBe("mr");
    expect(t.get("mark")).toBe("mr");
    expect(t.get("matt")).toBe("mf");
    expect(t.get("ulli")).toBe("u");
  });
  it("leaves out a first name two tagged people share, keeps their full names", () => {
    const t = tagTerms([...ppl, { id: "mo", names: ["Mark Olsen"], first: "Mark" }]);
    expect(t.has("mark")).toBe(false);
    expect(t.get("mark olsen")).toBe("mo");
    expect(t.get("mark retallack")).toBe("mr");
  });
  it("skips short words and HTML characters", () => {
    const t = tagTerms([{ id: "a", names: ["Al", "O'Neil Smith"], first: "Al" }]);
    expect(t.size).toBe(0);
  });
});

describe("shortRef", () => {
  const before = "Lunch with Sam Rivera today";
  const r = [{ st: 11, en: 21, go: "person:p1" }];
  it("keeps the link when the end of a linked name is deleted", () => {
    expect(shortRef(before, "Lunch with Sam today", r)).toEqual({ words: "Sam", go: "person:p1" });
    expect(shortRef(before, "Lunch with Sam R today", r)).toEqual({ words: "Sam R", go: "person:p1" });
  });
  it("ignores deletions outside the span, at its start, or that leave too little", () => {
    expect(shortRef(before, "Lunch with Sam Rivera", r)).toBeNull();
    expect(shortRef(before, "Lunch with Rivera today", r)).toBeNull();
    expect(shortRef(before, "Lunch with S today", r)).toBeNull();
    expect(shortRef(before, before, r)).toBeNull();
  });
});

describe("nameSteps / nextName", () => {
  const steps = nameSteps({ name: "Jennifer Drummond", nicks: ["Jen", "Jenny"] });
  it("steps from the full name to the first name, then nicknames, then nothing", () => {
    expect(steps).toEqual(["Jennifer Drummond", "Jennifer", "Jen", "Jenny"]);
    expect(nextName("Jennifer Drummond", steps)).toBe("Jennifer");
    expect(nextName("jennifer", steps)).toBe("Jen");
    expect(nextName("Jenny", steps)).toBe("");
  });
  it("uses a preferred name as the first step down, and drops a word from other words", () => {
    expect(nameSteps({ name: "Robert Smith", preferred: "Bob" })).toEqual(["Robert Smith", "Bob"]);
    expect(nextName("Mark from church", steps)).toBe("Mark from");
    expect(nextName("Mom", steps)).toBe("");
  });
});
