import { describe, it, expect } from "vitest";
import { guessNote, eventFor, intoEvent, aiRetype, actLabel } from "./noteType";

const n = (text: string, more: Record<string, unknown> = {}) => ({ id: "n1", kind: "note", text, ...more });

describe("guessNote", () => {
  it("reads his app ideas and to-dos as tasks", () => {
    for (const t of ["Fix dictate button on iPhone", "Add auto-save and drafts for Smart Captures", "Make Enter key not submit by default (toggle)", "Rename \"sort\" to \"process\" (Save and process)", "Call the plumber"])
      expect(guessNote(n(t))?.to, t).toBe("task");
    expect(guessNote(n("Fix dictate button on iPhone"))?.why).toContain("“Fix”");
  });
  it("leaves topics, questions and plain notes alone", () => {
    for (const t of ["Journal entry type, tags and multi-collection support", "Plan for the spring retreat", "Review of the year", "Veracross role and learning strategy work", "Should we move to Maine?", "Idea: add a dark theme", "Book ideas", "Packing list for Maine", "Tuesday, Dec 8"])
      expect(guessNote(n(t)), t).toBeNull();
  });
  it("never touches day notes, sources, journal entries or other kinds", () => {
    expect(guessNote(n("Fix the gate", { sub: "day" }))).toBeNull();
    expect(guessNote(n("Fix the gate", { source: true }))).toBeNull();
    expect(guessNote(n("Fix the gate", { journal: true }))).toBeNull();
    expect(guessNote({ id: "t", kind: "task", text: "Fix the gate" })).toBeNull();
  });
  it("leaves long notes alone", () => {
    expect(guessNote(n("Fix the gate", { detail: "x".repeat(3000) }))).toBeNull();
  });
  it("reads an occasion with nothing to do as an event", () => {
    expect(guessNote(n("Dinner with Sam and Lee"))?.to).toBe("event");
    expect(guessNote(n("Dinner with Sam and Lee"))?.why).toContain("dinner");
    expect(guessNote(n("Thoughts about the concert"))).toBeNull();
    expect(guessNote(n("Notes from the meeting"))).toBeNull();
  });
  it("moves a reflection on an event into that event, the latest one when there are several", () => {
    const events = [{ id: "e1", title: "Weekly Check-In", date: "2026-11-03" }, { id: "e2", title: "Weekly Check-In", date: "2026-11-10" }];
    const g = guessNote(n("What I like about · Weekly Check-In", { detail: "I learn so much.", events }));
    expect(g).toMatchObject({ to: "intoEvent", eventId: "e2" });
    expect(guessNote(n("Anything at all", { from: "Close the Day", events }))?.to).toBe("intoEvent");
    expect(guessNote(n("What I like about it"))).toBeNull(); // no event
    expect(guessNote(n("Meeting notes", { events }))).toBeNull(); // notes on a meeting stay notes
  });
});

describe("eventFor", () => {
  it("picks the latest event, or none", () => {
    expect(eventFor({ events: [] })).toBeNull();
    expect(eventFor({ events: [{ id: "a", title: "A", date: "2026-01-02" }, { id: "b", title: "B", date: "2025-12-01" }] })?.id).toBe("a");
  });
});

describe("intoEvent", () => {
  it("adds a reflection, dated, without its title", () => {
    expect(intoEvent("We met.", { text: "What I like about · In the Office", detail: "Lots of friendships.", date: "2026-11-04" })).toBe("We met.\n\n*Reflection, Nov 4:* Lots of friendships.");
  });
  it("keeps another note's title in bold", () => {
    expect(intoEvent("", { text: "Parking", detail: "Use the back lot.", date: "2026-11-04" })).toBe("*From a note, Nov 4:*\n**Parking**\nUse the back lot.");
  });
  it("drops a title that only repeats the start of the text", () => {
    expect(intoEvent("", { text: "Use the back lot", detail: "Use the back lot next time." })).toBe("Use the back lot next time.");
  });
  it("changes nothing for an empty note", () => {
    expect(intoEvent("Kept", { text: "", detail: "" })).toBe("Kept");
  });
});

describe("aiRetype", () => {
  it("takes task or event for an ordinary note only", () => {
    expect(aiRetype(n("Journal entry type support"), "Task")).toBe("task");
    expect(aiRetype(n("x"), "event")).toBe("event");
    expect(aiRetype(n("x"), "document")).toBeNull();
    expect(aiRetype(n("x", { sub: "day" }), "task")).toBeNull();
    expect(aiRetype({ id: "t", kind: "task", text: "x" }, "event")).toBeNull();
  });
});

describe("actLabel", () => {
  it("names the event it moves into", () => {
    expect(actLabel({ to: "task", why: "" })).toBe("Make It a Task");
    expect(actLabel({ to: "intoEvent", why: "" }, "In the Office")).toBe("Move into “In the Office”");
  });
});
