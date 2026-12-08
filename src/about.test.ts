import { describe, expect, it } from "vitest";
import { BIG, WORD, aboutPrompt, linkKind, linked, needsJudge, pairCall, pairKind, parseAbout, ruleKind, setPair, textLen } from "./about";

const long = "We worked on the Lingua Latina app today and talked through feedback on the reader, the quizzes and the pacing. ".repeat(5);
const note = (text: string, detail = "", extra = {}) => ({ id: "n", kind: "note", text, detail, people: ["p-jen"], ...extra });
const T = ["Jennifer Drummond", "Jen"];

describe("ruleKind", () => {
  it("settles the plain cases as About", () => {
    expect(ruleKind({ id: "e", kind: "event", text: "Dinner" }, T)).toBe("about");
    expect(ruleKind(note("Coffee with Jen", long), T)).toBe("about");
    expect(ruleKind(note("Short", "Jen called."), T)).toBe("about");
    expect(ruleKind(note("Lingua Latina progress", long), T)).toBe("about"); // linked on purpose, never named
  });
  it("leaves a long note that names them only in its body to the AI", () => {
    expect(ruleKind(note("Lingua Latina progress", long + " Then Jen's party came up."), T)).toBeNull();
    expect(ruleKind(note("Lingua Latina progress", long + " With @[Jen](person:p-jen) later."), T)).toBeNull();
    expect(ruleKind(note("Lingua Latina progress", long + " Jenny was there."), T)).toBe("about"); // "Jenny" is not "Jen"
  });
});

describe("needsJudge and linkKind", () => {
  const n = note("Lingua Latina progress", long + " Then Jen's party came up.");
  it("asks once, again only when the note changed a lot, and never over the owner", () => {
    expect(needsJudge(n, "p-jen", T)).toBe(true);
    const asked = { ...n, plink: { "p-jen": { k: "mention" as const, by: "ai" as const, n: textLen(n) } } };
    expect(needsJudge(asked, "p-jen", T)).toBe(false);
    expect(linkKind(asked, "p-jen")).toBe("mention");
    expect(needsJudge({ ...asked, detail: asked.detail + long }, "p-jen", T)).toBe(true);
    expect(needsJudge({ ...n, plink: { "p-jen": { k: "about", by: "you" } } }, "p-jen", T)).toBe(false);
    expect(linkKind(n, "p-jen")).toBe("about");
  });
});

describe("prompt and answer", () => {
  it("numbers the people and reads the answer back by number", () => {
    const ps = [{ id: "a", name: "Jen" }, { id: "b", name: "Sam" }];
    expect(aboutPrompt(note("T", "body"), ps)).toContain("1. Jen\n2. Sam");
    expect(parseAbout({ people: [{ n: 1, about: false }, { n: 2, about: true }, { n: 9, about: true }, { n: 1, about: "x" }] }, ps)).toEqual({ a: "mention", b: "about" });
    expect(parseAbout(null, ps)).toEqual({});
  });
});

describe("links between items (Key, Mentioned, From)", () => {
  const trip = { id: "e1", kind: "event", text: "Denver trip" };
  const flights = { id: "t1", kind: "task", text: "Book flights", related: ["e1"] };
  const staff = { id: "n1", kind: "note", text: "Staff meeting", events: ["e1"] };
  it("calls the words Key and Mentioned", () => {
    expect(WORD.about).toBe("Key");
    expect(WORD.mention).toBe("Mentioned");
  });
  it("is Key with no call, and sees links either way round", () => {
    expect(linked(flights, trip) && linked(trip, flights) && linked(staff, trip)).toBe(true);
    expect(linked(flights, staff)).toBe(false);
    expect(pairKind(flights, trip)).toBe("about");
  });
  it("reads a call from either side, the owner's newest first, then the AI's", () => {
    const n = { ...staff, plink: { e1: { k: "mention" as const, by: "ai" as const } } };
    expect(pairCall(n, trip)).toEqual({ k: "mention", by: "ai" });
    expect(pairCall(trip, n)).toEqual({ k: "mention", by: "ai" });
    const t = { ...trip, plink: { n1: { k: "about" as const, by: "you" as const, at: 2 } } };
    expect(pairCall(n, t)).toEqual({ k: "about", by: "you" });
    const n2 = { ...n, plink: { e1: { k: "mention" as const, by: "you" as const, at: 3 } } };
    expect(pairKind(n2, t)).toBe("mention");
  });
  it("keeps From Key whatever was said", () => {
    const made = { id: "t2", kind: "task", text: "Send slides", parent: "n1", plink: { n1: { k: "mention" as const, by: "you" as const } } };
    expect(linked(made, staff)).toBe(true);
    expect(pairKind(made, staff)).toBe("about");
  });
  it("writes the owner's call on both items", () => {
    const a = { id: "a" }, b = { id: "b" };
    setPair(a, b, "mention", 5);
    expect(pairCall(a, b)).toEqual({ k: "mention", by: "you" });
    expect((b as { plink?: Record<string, unknown> }).plink?.a).toEqual({ k: "mention", by: "you", at: 5 });
  });
  it("counts a person on a big event as Mentioned unless someone said otherwise", () => {
    const many = Array.from({ length: BIG + 1 }, (_, i) => "p" + i);
    expect(linkKind({ id: "e", kind: "event", people: many }, "p0")).toBe("mention");
    expect(linkKind({ id: "e", kind: "event", people: many.slice(0, BIG) }, "p0")).toBe("about");
    expect(linkKind({ id: "e", kind: "event", people: many, plink: { p0: { k: "about", by: "you" } } }, "p0")).toBe("about");
    expect(linkKind({ id: "n", kind: "note", people: many }, "p0")).toBe("about");
  });
});
