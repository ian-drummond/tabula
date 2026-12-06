import { describe, it, expect } from "vitest";
import { normUpdates, diffUpdate, updateText, wasText, sigOf, noteHas, okWhen, type Update } from "./updates";
import { lessonsText } from "./lessons";

const u = (x: Partial<Update>): Update => ({ target: "person", ref: "Dan Moss", field: "job", value: "Acme", quote: "", confidence: 0.8, ...x });

describe("normUpdates", () => {
  it("keeps what fits its record and folds aliases", () => {
    const r = normUpdates([
      { target: "person", ref: "Dan Moss", field: "works at", value: "Acme", role: "Director", date: "2026-11" },
      { target: "organization", ref: "Northside Church", field: "rename", value: "Harbor Church" },
      { target: "task", ref: "i123", field: "completed" },
      { target: "event", ref: "e1", field: "notes", value: "Moved to the gym" },
    ]);
    expect(r.map((x) => [x.target, x.field, x.value])).toEqual([
      ["person", "job", "Acme"], ["org", "name", "Harbor Church"], ["task", "done", ""], ["event", "note", "Moved to the gym"],
    ]);
    expect(r[0].role).toBe("Director");
    expect(r[0].date).toBe("2026-11");
  });
  it("drops what doesn't fit", () => {
    expect(normUpdates([
      { target: "event", ref: "e1", field: "email", value: "a@b.com" }, // events have no email
      { target: "person", ref: "Sam", field: "email", value: "not an email" },
      { target: "person", ref: "Sam", field: "phone", value: "call me" },
      { target: "task", ref: "t1", field: "due", value: "Friday" },
      { target: "person", ref: "", field: "job", value: "Acme" },
      { target: "planet", ref: "Mars", field: "name", value: "Red" },
      { target: "person", ref: "Sam", field: "job", value: "" },
      null, "x",
    ])).toEqual([]);
    expect(normUpdates("nope")).toEqual([]);
  });
  it("folds repeats and lowercases an email", () => {
    const r = normUpdates([{ target: "person", ref: "Sam", field: "email", value: "Sam@X.org" }, { target: "person", ref: "sam", field: "email", value: "sam@x.org" }]);
    expect(r).toHaveLength(1);
    expect(r[0].value).toBe("sam@x.org");
  });
});

describe("diffUpdate", () => {
  it("a job: nothing when it's the same organization and title", () => {
    expect(diffUpdate(u({}), { job: { org: "acme" } })).toBeNull();
    expect(diffUpdate(u({ role: "CEO" }), { job: { org: "Acme", role: "CEO" } })).toBeNull();
    expect(diffUpdate(u({ role: "CEO" }), { job: { org: "Acme", role: "Director" } })).toEqual({ from: "Acme (Director)", to: "Acme (CEO)" });
    expect(diffUpdate(u({}), { job: { org: "Beta Co" } })).toEqual({ from: "Beta Co", to: "Acme" });
    expect(diffUpdate(u({}), { job: null })).toEqual({ from: "", to: "Acme" });
  });
  it("leaving a job only ends the current one", () => {
    expect(diffUpdate(u({ field: "left_job", value: "" }), { job: null })).toBeNull();
    expect(diffUpdate(u({ field: "left_job", value: "Other Inc" }), { job: { org: "Acme" } })).toBeNull();
    expect(diffUpdate(u({ field: "left_job", value: "" }), { job: { org: "Acme", role: "CEO" } })).toEqual({ from: "Acme (CEO)", to: "" });
  });
  it("tasks: done, dropped or due only while open", () => {
    expect(diffUpdate(u({ target: "task", field: "done", value: "" }), { status: "open" })).toEqual({ from: "open", to: "done" });
    expect(diffUpdate(u({ target: "task", field: "done", value: "" }), { status: "done" })).toBeNull();
    expect(diffUpdate(u({ target: "task", field: "drop", value: "" }), { status: "dropped" })).toBeNull();
    expect(diffUpdate(u({ target: "task", field: "due", value: "2026-12-11" }), { status: "open", due: "2026-12-11" })).toBeNull();
    expect(diffUpdate(u({ target: "task", field: "due", value: "2026-12-11" }), { status: "open", due: "2026-12-08" })).toEqual({ from: "2026-12-08", to: "2026-12-11" });
  });
  it("plain fields and notes", () => {
    expect(diffUpdate(u({ field: "email", value: "dan@acme.com" }), { email: "DAN@acme.com" })).toBeNull();
    expect(diffUpdate(u({ field: "phone", value: "(978) 555-0101" }), { phone: "978.555.0101" })).toBeNull();
    expect(diffUpdate(u({ field: "phone", value: "978 555 0199" }), { phone: "978 555 0101" })).toEqual({ from: "978 555 0101", to: "978 555 0199" });
    expect(diffUpdate(u({ field: "note", value: "Training for the Boston marathon" }), { note: "- 2026-11-02: training for the Boston Marathon" })).toBeNull();
    expect(diffUpdate(u({ field: "note", value: "Training for the Boston marathon" }), { note: "" })).toEqual({ from: "", to: "Training for the Boston marathon" });
  });
});

describe("words", () => {
  it("updateText and wasText", () => {
    const fd = (s: string) => "Dec " + s.slice(8);
    expect(updateText(u({ role: "Director" }), "Dan Moss", { from: "Beta Co", to: "Acme (Director)" })).toBe("Dan Moss works at Acme (Director)");
    expect(wasText(u({}), { from: "Beta Co", to: "Acme" })).toBe("was Beta Co");
    expect(updateText(u({ field: "left_job", value: "" }), "Dan", { from: "Acme (CEO)", to: "" })).toBe("Dan left Acme");
    expect(updateText(u({ target: "org", field: "name", value: "Harbor Church" }), "Northside Church", { from: "Northside Church", to: "Harbor Church" })).toBe("Northside Church is now called Harbor Church");
    expect(updateText(u({ target: "task", field: "due", value: "2026-12-11" }), "Call the plumber", { from: "2026-12-08", to: "2026-12-11" }, fd)).toBe("“Call the plumber” is due Dec 11");
    expect(wasText(u({ target: "task", field: "due" }), { from: "2026-12-08", to: "2026-12-11" }, fd)).toBe("was Dec 08");
    expect(updateText(u({ target: "task", field: "done", value: "" }), "Call the plumber", { from: "open", to: "done" })).toBe("Mark “Call the plumber” done");
  });
  it("sigOf, noteHas, okWhen", () => {
    expect(sigOf(u({}), "p1")).toBe("person|p1|job|acme");
    expect(noteHas("", "")).toBe(true);
    expect(okWhen("2026-13")).toBe("");
    expect(okWhen("2026-02")).toBe("2026-02");
  });
});

describe("lessons from answers", () => {
  it("tells the reader what the owner said No and Yes to", () => {
    const now = Date.parse("2026-12-06T12:00:00Z");
    const t = lessonsText({ type: "quick", now, updates: [
      { kind: "person note", text: "Add to Dan's notes: likes coffee", ok: false, at: now - 1000 },
      { kind: "person note", text: "Add to Kate's notes: tired", ok: false, at: now - 2000 },
      { kind: "person note", text: "Add to Sam's notes: busy", ok: false, at: now - 3000 },
      { kind: "person job", text: "Dan works at Acme", ok: true, at: now - 4000 },
    ] });
    expect(t).toContain("person note updates: the owner said No to 3 of the last 3");
    expect(t).toContain('- No: "Add to Dan\'s notes: likes coffee"');
    expect(t).toContain('- Yes: "Dan works at Acme"');
    expect(lessonsText({ type: "quick", now, updates: [] })).toBe("");
  });
});
