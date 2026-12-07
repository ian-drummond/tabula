import { describe, expect, it } from "vitest";
import { aboutPrompt, linkKind, needsJudge, parseAbout, ruleKind, textLen } from "./about";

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
