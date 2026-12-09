import { describe, it, expect } from "vitest";
import { guessNote, eventFor, intoEvent, aiRetype, actLabel, isDayStub } from "./noteType";

const n = (text: string, more: Record<string, unknown> = {}) => ({ id: "n1", kind: "note", text, detail: "Some words.", ...more });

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

describe("guessNote on the owner's logged notes (2026-12-09)", () => {
  const T = { date: "2026-11-10", today: "2026-12-09" };
  it("reads things that happened as events", () => {
    for (const t of ["Morning Starbucks with Jen, Dave and Cody", "Walk with Penny in the back woods", "Watching Cyberpunk with David", "Chernobyl (with the Ranges)", "Took the train from Beverly to North Station with David", "ProdOps meetings at Wakefield office", "School Tour"])
      expect(guessNote(n(t, T))?.to, t).toBe("event");
  });
  it("reads logged doings as done tasks, and planned ones as open", () => {
    expect(guessNote(n("Installing Lovable on my phone", T))).toMatchObject({ to: "task", done: true });
    expect(guessNote(n("Emailing office about SendGrid email issue", T))?.done).toBe(true);
    expect(guessNote(n("Installing Lovable on my phone", { date: "2026-12-09", today: "2026-12-09" }))?.done).toBe(false);
  });
  it("puts waiting-ons on Waiting for", () => {
    expect(guessNote(n("Waiting on Ryan's talk with Campbell", T))).toMatchObject({ to: "task", list: "waiting" });
  });
  it("reads a kept file as a document, not a photo", () => {
    expect(guessNote(n("Attachment: Walsh_Jessica_Recommendation.pdf"))?.to).toBe("document");
    expect(guessNote(n("Attachment: IMG_8605.JPG"))).toBeNull();
  });
  it("moves a short note about one event into it", () => {
    const events = [{ id: "e1", title: "Yorktown '96 reunion tour", date: "2026-11-14" }];
    expect(guessNote(n("Context: Yorktown '96 reunion tour", { detail: "We met at the school.", events }))).toMatchObject({ to: "intoEvent", eventId: "e1" });
    expect(guessNote(n("Context: Yorktown '96 reunion tour", { detail: "x".repeat(900), events }))).toBeNull();
  });
  it("leaves ideas, plans and news alone", () => {
    for (const t of ["David's PTA info session scheduling", "Team structure and 2027 plans", "Brick gift idea for Jen's birthday or Christmas", "Thinking about starting a Substack", "Monthly log layout with calendar and week dividers", "Building bridges as adjunct member of the Bobs", "Patrick Stewart died"])
      expect(guessNote(n(t, T)), t).toBeNull();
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
    expect(aiRetype(n("x"), "document")).toBe("document");
    expect(aiRetype(n("x"), "note")).toBeNull();
    expect(aiRetype(n("x"), "event_notes")).toBeNull(); // no event to go into
    expect(aiRetype(n("x", { events: [{ id: "e", title: "E" }] }), "event_notes")).toBe("intoEvent");
    expect(aiRetype(n("x", { sub: "day" }), "task")).toBeNull();
    expect(aiRetype({ id: "t", kind: "task", text: "x" }, "event")).toBeNull();
  });
});

describe("actLabel", () => {
  it("names the event it moves into", () => {
    expect(actLabel({ to: "task", why: "" })).toBe("Make It a Task");
    expect(actLabel({ to: "task", why: "", done: true })).toBe("Make It a Done Task");
    expect(actLabel({ to: "document", why: "" })).toBe("Make It a Document");
    expect(actLabel({ to: "intoEvent", why: "" }, "In the Office")).toBe("Move into “In the Office”");
  });
});

describe("stubs to archive (owner, 2026-12-09)", () => {
  const day = (detail: string) => ({ id: "d", kind: "note", text: "Tuesday, Dec 8", dayNote: true, sub: "day", detail });
  it("a Day note with only its rating", () => {
    expect(isDayStub("**How it went**\nRated Great.")).toBe(true);
    expect(isDayStub("")).toBe(true);
    expect(guessNote(day("**How it went**\nRated Great."))?.to).toBe("archive");
    expect(guessNote(day("Wrote a lot today.\n\n**How it went**\nRated Great."))).toBeNull();
    expect(guessNote(day("**How it went**\nRated Great.\n\nIntention: finish the deck (went well)"))).toBeNull();
    expect(guessNote({ ...day("**How it went**\nRated Great."), images: 1 })).toBeNull();
  });
  it("a note that is only a title, with nothing linked", () => {
    expect(guessNote(n("Onboarding skill", { detail: "" }))?.to).toBe("archive");
    expect(guessNote(n("Onboarding skill", { detail: "", linked: 1 }))).toBeNull();
    expect(guessNote(n("Onboarding skill", { detail: "", images: 2 }))).toBeNull();
    expect(guessNote(n("Thinking about starting a Substack", { detail: "" }))).toBeNull();
    // something to do still reads as a task first
    expect(guessNote(n("Organizing my clothes.", { detail: "" }))?.to).toBe("task");
  });
});
