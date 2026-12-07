import { describe, expect, it } from "vitest";
import { sourceChecks, sourceExplain, isSource, sourceKind, sourceLabel, ruleSource, readAreas, markFromReading, processedDocMark, ownerMark, sourceLinkKind, madeFrom, LONG_SRC } from "./sourceNotes";

const long = "Office day. Removed the case form and fixed dictation. ".repeat(14);
const note = (extra = {}) => ({ id: "n1", kind: "note", text: "Office day", detail: long, journal: true, ...extra });

describe("isSource", () => {
  it("a Day note is a source unless the owner says not", () => {
    expect(isSource({ id: "d", kind: "note", dayNote: true })).toBe(true);
    expect(sourceLabel({ id: "d", kind: "note", dayNote: true })).toBe("Day note");
    expect(isSource({ id: "d", kind: "note", dayNote: true, source: { on: false, by: "you" } })).toBe(false);
  });
  it("a plain note is not, a marked one is, and the owner's call wins over the rule", () => {
    expect(isSource(note())).toBe(false);
    expect(isSource(note({ source: { on: true, by: "ai" } }))).toBe(true);
    expect(isSource(note(), true)).toBe(true);
    expect(isSource(note({ source: { on: false, by: "you" } }), true)).toBe(false);
    expect(sourceKind(note({ source: { on: true, by: "ai" } }))).toBe("reflection");
    expect(sourceLabel(note({ source: { on: true, by: "ai" } }))).toBe("Source note");
  });
  it("only notes and documents can be sources", () => {
    expect(isSource({ id: "t", kind: "task", source: { on: true, by: "you" } })).toBe(false);
    expect(isSource({ id: "e", kind: "event", dayNote: true })).toBe(false);
    expect(sourceLabel({ id: "x", kind: "document", source: { on: true, by: "you" } })).toBe("Source document");
    expect(sourceLabel(note())).toBe("");
  });
});

describe("ruleSource", () => {
  it("a long note whose made items sit in two spheres covers several parts of life", () => {
    expect(ruleSource(note(), ["Veracross", "Family"])).toBe(true);
    expect(ruleSource(note(), ["Veracross", "Veracross"])).toBe(false);
    expect(ruleSource(note({ journal: false }), ["Veracross", "Family"])).toBe(false);
    expect(ruleSource({ id: "t", kind: "task" }, ["Veracross", "Family"])).toBe(false);
  });
});

describe("readAreas", () => {
  const known: Record<string, string> = { work: "Veracross", veracross: "Veracross", family: "Family" };
  const res = (v: string) => known[v.toLowerCase()] || null;
  it("keeps known spheres once, drops the rest", () => {
    expect(readAreas(["Work", "Veracross", "Family", "Mars", ""], res)).toEqual(["Veracross", "Family"]);
    expect(readAreas("Family", res)).toEqual([]);
    expect(readAreas(undefined, res)).toEqual([]);
  });
});

describe("markFromReading", () => {
  it("marks a long note that covers two spheres", () => {
    const m = markFromReading(note(), ["Veracross"], ["Family"], 5);
    expect(m).toEqual({ on: true, k: "reflection", by: "ai", areas: ["Veracross", "Family"], at: 5 });
  });
  it("leaves a short note, a one-sphere reading and the owner's call alone", () => {
    expect(markFromReading(note({ detail: "Short." }), ["Veracross", "Family"], [])).toBeNull();
    expect((note().detail as string).length).toBeGreaterThanOrEqual(LONG_SRC - 20);
    expect(markFromReading(note(), ["Veracross"], [])).toBeNull();
    expect(markFromReading(note({ source: { on: false, by: "you" } }), ["Veracross", "Family"], [])).toBeNull();
  });
  it("a Day note or document of any length is marked when it covers two spheres", () => {
    expect(markFromReading({ id: "d", kind: "note", dayNote: true, detail: "Ran. Called Mike." }, ["Veracross", "Family"], [])?.k).toBe("day");
    expect(markFromReading({ id: "x", kind: "document", detail: "Letter" }, ["Family", "Church"], [])?.k).toBe("document");
  });
});

describe("processedDocMark", () => {
  it("a processed document is a source unless the owner said not", () => {
    expect(processedDocMark({ id: "x", kind: "document" }, 2)).toEqual({ on: true, k: "document", by: "rule", at: 2 });
    expect(processedDocMark({ id: "x", kind: "document", source: { on: false, by: "you" } })).toBeNull();
    expect(processedDocMark({ id: "x", kind: "document", source: { on: true, by: "ai" } })).toBeNull();
    expect(processedDocMark(note())).toBeNull();
  });
});

describe("ownerMark and sourceLinkKind", () => {
  it("the owner's mark keeps the areas found", () => {
    expect(ownerMark(note({ source: { on: true, by: "ai", areas: ["A", "B"] } }), false, 1)).toEqual({ on: false, k: "reflection", by: "you", areas: ["A", "B"], at: 1 });
  });
  it("a source's people are mentions unless the owner set the link", () => {
    const s = note({ source: { on: true, by: "ai" } });
    expect(sourceLinkKind(s, "about", false)).toBe("mention");
    expect(sourceLinkKind(s, "about", true)).toBe("about");
    expect(sourceLinkKind(note(), "about", false)).toBe("about");
  });
});

describe("madeFrom", () => {
  it("lists the live items made from it, parts first", () => {
    const items = [
      { id: "t", kind: "task", parent: "n1", date: "2026-12-01" },
      { id: "p", kind: "note", parent: "n1", part: true, date: "2026-12-03" },
      { id: "z", kind: "task", parent: "n1", archivedAt: 1 },
      { id: "o", kind: "task", parent: "other" },
    ];
    expect(madeFrom(items, "n1").map((i) => i.id)).toEqual(["p", "t"]);
  });
});

describe("sourceChecks", () => {
  const P: Record<string, { name: string; first: string }> = {
    son: { name: "David Drummond", first: "David" },
    dev: { name: "David Lee", first: "David" },
    alex: { name: "Alex Drummond", first: "Alex" },
  };
  const who = (id: string) => P[id] || null;
  const parts = [
    { id: "f", title: "Weekend with the kids", people: ["son", "alex"] },
    { id: "w", title: "Release planning", people: ["dev"] },
  ];
  it("two Davids, each in their own part, need nothing", () => {
    expect(sourceChecks({ id: "s", people: ["son", "dev", "alex"] }, parts, who)).toEqual([]);
  });
  it("adds someone a part names", () => {
    const r = sourceChecks({ id: "s", people: ["son", "alex"] }, parts, who);
    expect(r.map((x) => [x.title, x.why, x.ids])).toEqual([["Add David Lee?", "Named in the “Release planning” part", ["dev"]]]);
  });
  it("offers the namesake a part means instead of one no part names", () => {
    const r = sourceChecks({ id: "s", people: ["son", "alex"] }, [{ id: "w", title: "Release planning", people: ["dev"] }, { id: "f", title: "Kids", people: ["alex"] }], who);
    expect(r).toHaveLength(1);
    expect(r[0].title).toBe("David Lee, not David Drummond?");
    expect(r[0].acts[0]).toEqual({ id: "swap", label: "Swap to David", primary: true });
    expect(r[0].ids).toEqual(["son", "dev"]);
  });
  it("without parts there is nothing to check against", () => {
    expect(sourceChecks({ id: "s", people: ["son"] }, [], who)).toEqual([]);
  });
});

describe("sourceExplain", () => {
  it("says in plain words why it is treated differently", () => {
    expect(sourceExplain({ id: "d", kind: "note", dayNote: true })).toMatch(/^Day note, kept whole as a source\. .*never against your other notes/);
    expect(sourceExplain(note())).toBe("");
    expect(sourceExplain(note(), true)).toMatch(/^Covers several parts of your life/);
  });
});
