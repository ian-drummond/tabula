import { describe, expect, it } from "vitest";
import { changesOf, lessonsText, MAX_CHARS, snapOf, type Suggestion } from "./lessons";

const NOW = Date.parse("2026-12-05T12:00:00Z");
const day = 864e5;

describe("snapOf", () => {
  it("keeps only what the AI chose, trimmed", () => {
    expect(snapOf({ kind: "task", text: "Call the plumber", due: "2026-12-07", sphere: "Personal", extra: 1 }, ["Sam", "Sam", " "])).toEqual({
      kind: "task",
      text: "Call the plumber",
      due: "2026-12-07",
      sphere: "Personal",
      people: ["Sam"],
    });
  });
});

describe("changesOf", () => {
  it("is empty when nothing that matters changed", () => {
    expect(changesOf({ kind: "task", text: "Call Sam", list: "next" }, { kind: "task", text: "call  sam" })).toEqual([]);
  });
  it("names kind, title, due, sphere and people changes", () => {
    const ch = changesOf(
      { kind: "task", text: "Call plumber tomorrow", due: "2026-12-01", sphere: "Work", people: ["Sam Lee"] },
      { kind: "task", text: "Call the plumber", due: "2026-12-03", sphere: "Personal", people: ["Sam Ortiz"] },
    );
    expect(ch).toEqual([
      'title "Call plumber tomorrow" → "Call the plumber"',
      "due 2026-12-01 → 2026-12-03",
      "sphere Work → Personal",
      "removed Sam Lee",
      "added Sam Ortiz",
    ]);
  });
  it("reports a list change instead of the due it implies", () => {
    expect(changesOf({ kind: "task", text: "A", due: "2026-12-01" }, { kind: "task", text: "A", list: "someday", due: null })).toEqual([
      "list next → someday",
    ]);
  });
  it("reports a kind change", () => {
    expect(changesOf({ kind: "task", text: "Weight 180" }, { kind: "note", text: "Weight 180" })).toEqual(["kind task → note"]);
  });
});

describe("lessonsText", () => {
  it("is empty with nothing to learn from", () => {
    expect(lessonsText({ type: "email", now: NOW })).toBe("");
  });

  it("lists dismiss reasons for the same source and a pattern when most are dismissed", () => {
    const sugs: Suggestion[] = [
      { srcType: "email", kind: "task", title: "Reply to newsletter", status: "rejected", reason: "notaction", at: NOW - day },
      { srcType: "email", kind: "task", title: "Pay Bob's invoice", status: "rejected", reason: "notmine", at: NOW - 2 * day },
      { srcType: "email", kind: "task", title: "Approve leave", status: "rejected", reason: "notmine", at: NOW - 3 * day },
      { srcType: "email", kind: "task", title: "Send report", status: "accepted", at: NOW - 4 * day },
      { srcType: "quick", kind: "task", title: "Other source", status: "rejected", reason: "wrong", at: NOW - day },
    ];
    const t = lessonsText({ type: "email", now: NOW, suggestions: sugs });
    expect(t).toContain("Tasks from emails: the owner dismissed 3 of the last 4 (2 not mine to do, 1 not something to act on)");
    expect(t).toContain('- task "Pay Bob\'s invoice": dismissed, not mine to do');
    expect(t).not.toContain("Other source");
    expect(t).toContain("given as data");
  });

  it("leaves out old lessons", () => {
    const t = lessonsText({
      type: "email",
      now: NOW,
      suggestions: [{ srcType: "email", kind: "task", title: "Old", status: "rejected", reason: "notmine", at: NOW - 200 * day }],
    });
    expect(t).toBe("");
  });

  it("puts edits from the same source first and includes name fixes", () => {
    const t = lessonsText({
      type: "quick",
      now: NOW,
      edits: [
        { srcType: "journal", ai: { kind: "task", text: "From journal" }, now: { kind: "note", text: "From journal" }, at: NOW - day },
        { srcType: "quick", ai: { kind: "event", text: "Dentist" }, now: { kind: "task", text: "Book the dentist" }, at: NOW - 5 * day },
        { srcType: "quick", ai: { kind: "task", text: "Same" }, now: { kind: "task", text: "Same" }, at: NOW - day },
      ],
      nameFixes: [{ heard: "Sam", wrong: "Sam Lee", right: "Sam Ortiz", at: NOW - day }],
      notNames: ["Advent"],
    });
    const quick = t.indexOf('event "Dentist"'),
      journal = t.indexOf('task "From journal"');
    expect(quick).toBeGreaterThan(0);
    expect(journal).toBeGreaterThan(quick);
    expect(t).not.toContain('"Same"');
    expect(t).toContain('- "Sam" meant Sam Ortiz, not Sam Lee');
    expect(t).toContain("not people's names: Advent");
  });

  it("stays under the size cap", () => {
    const edits = Array.from({ length: 50 }, (_, i) => ({
      srcType: "quick",
      ai: { kind: "task", text: "x".repeat(100) + i },
      now: { kind: "note", text: "y".repeat(100) + i },
      at: NOW - i * 1000,
    }));
    const nameFixes = Array.from({ length: 50 }, (_, i) => ({ heard: "n".repeat(70) + i, wrong: "w".repeat(70), right: "r".repeat(70), at: NOW - i }));
    const t = lessonsText({ type: "quick", now: NOW, edits, nameFixes, notNames: Array.from({ length: 40 }, (_, i) => "word" + i) });
    expect(t.length).toBeLessThanOrEqual(MAX_CHARS);
  });
});
