import { describe, it, expect } from "vitest";
import { readStar, cuesOf, guessKind, listCue, unknownNames } from "./captureKind";

const kind = (t: string, when: { date?: string | null; time?: string } = {}, preset?: string, period: unknown = null) => {
  const s = readStar(t);
  return guessKind(s.t, { preset, cues: cuesOf(s.t), when, star: s.star, period });
};

describe("readStar", () => {
  it("takes out a lone ! and keeps urgent words", () => {
    expect(readStar("Call Dan !")).toEqual({ t: "Call Dan", star: true });
    expect(readStar("ASAP fix the sink")).toEqual({ t: "ASAP fix the sink", star: true });
    expect(readStar("Wow!")).toEqual({ t: "Wow!", star: false });
  });
});

describe("guessKind", () => {
  it("lets a picked type win", () => {
    expect(kind("Lunch with Jen", {}, "task")).toEqual({ kind: "task", why: "you chose task" });
  });
  it("reads thoughts and questions as notes", () => {
    expect(kind("Idea: a photo wall").kind).toBe("note");
    expect(kind("Should we move the party?").why).toBe("it ends in a question");
  });
  it("reads a time or an occasion as an event", () => {
    expect(kind("Choir", { time: "7:00 PM" })).toEqual({ kind: "event", why: "it has a time (7:00 PM)" });
    expect(kind("Lunch with Jen and the whole team downtown").kind).toBe("event");
  });
  it("reads actions, dates and short lines as tasks", () => {
    expect(kind("Call the plumber about the leak in the kitchen").why).toBe("it starts with an action word");
    expect(kind("Plumber", { date: "2026-12-07" }).kind).toBe("task");
    expect(kind("Plumber").why).toBe("it is short, so I assumed an action");
  });
  it("reads a long description with no action as a note", () => {
    expect(kind("The kids built a fort in the back yard all afternoon").kind).toBe("note");
  });
});

describe("listCue and unknownNames", () => {
  it("spot Waiting and Someday", () => {
    expect(listCue("Waiting on Dan for the keys")).toBe("waiting");
    expect(listCue("maybe: learn Greek")).toBe("someday");
    expect(listCue("Call Dan")).toBe("");
  });
  it("lists names after with/and that nobody has", () => {
    const people = [{ name: "Dan Jones" }, { name: "Priya Shah", akas: ["Pri Shah"] }];
    expect(unknownNames("Lunch with Jen Thursday and Dan", people)).toEqual(["Jen"]);
    expect(unknownNames("Coffee w/ Pri Shah", people)).toEqual([]);
  });
  it("only takes whole words, and skips spheres, organizations and collections", () => {
    const people = [{ name: "Dan Jones" }];
    expect(unknownNames("Dinner with VeraCross friends at Double Bull", people)).toEqual([]);
    expect(unknownNames("Dinner with Veracross friends", people, ["Veracross", "Gordon College"])).toEqual([]);
    expect(unknownNames("Coffee with Gordon folks", people, ["Gordon College"])).toEqual([]);
    expect(unknownNames("Dinner with Veracross friends", people)).toEqual(["Veracross"]);
    expect(unknownNames("Lunch with Jen's sister", people)).toEqual(["Jen"]);
  });
});

describe("occasions with friends", () => {
  it("reads trivia, drinks and a cookout as events", () => {
    const k = (t: string) => guessKind(t, { cues: cuesOf(t), when: {}, star: false, period: null }).kind;
    expect(k("Trivia with the Veracross friends at Double Bowl")).toBe("event");
    expect(k("Drinks after work with the team on the patio")).toBe("event");
    expect(k("Dinner with Veracross friends at Double Bowl")).toBe("event");
  });
});
