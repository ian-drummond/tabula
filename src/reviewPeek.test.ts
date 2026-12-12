import { describe, expect, it } from "vitest";
import { propHead, snippet, sourceWords, type Ctx, type PropLike } from "./reviewPeek";

const caps: Record<string, string> = {
  k1: "Talked to Jon today. He started his own consulting practice last year and wants to grab coffee in January.",
  k2: "Take the hoses in.",
};
const titles: Record<string, string> = { ev1: "Dentist", t1: "Call the plumber", p1: "Jon Rodgers", d1: "Budget plan" };
const c: Ctx = {
  title: (id) => (id && titles[id]) || "",
  capText: (id) => (id && caps[id]) || "",
  moveText: (p) => "Move “" + titles[p.targetId!] + "” to " + p.newDate,
  updText: () => "Jon Rodgers: note “Started his own consulting practice”",
  wasText: () => "",
  when: (p) => (p.item && p.item.date ? "Today" : ""),
  day: (d) => d,
};
const bare = /^(capture|update|change event|add|merge|tag|your capture)$/i;

describe("propHead", () => {
  it("never shows a bare kind or source word (owner, 2026-12-12)", () => {
    const ps: PropLike[] = [
      { kind: "upd", targetId: "p1", capture: "k1", src: { name: "Capture" }, reason: "From your note" },
      { kind: "moveEv", targetId: "ev1", newDate: "2026-12-15", capture: "k1", src: { name: "Capture" }, reason: "From your capture" },
      { kind: "add", item: { kind: "note", text: "" }, capture: "k1", src: { name: "Capture" }, reason: "From your capture" },
      { kind: "add", item: { kind: "task" }, src: { name: "Capture" } },
      { kind: "mystery", src: { name: "Capture" } },
      { kind: "migrate", targetId: "t1", date: "2026-12-14" },
      { kind: "docTags", targetId: "d1", tagPeople: ["Sam"], tagColls: ["Budget"] },
    ];
    for (const p of ps) {
      const h = propHead(p, c);
      expect(h.title).not.toMatch(bare);
      expect(h.line).not.toMatch(bare);
      expect(h.title.length).toBeGreaterThan(8);
    }
  });
  it("names the record and the change for an update, with the capture's first words", () => {
    const h = propHead({ kind: "upd", targetId: "p1", capture: "k1", src: { name: "Capture" }, reason: "From your note" }, c);
    expect(h.title).toContain("Jon Rodgers");
    expect(h.line).toMatch(/^From your capture “Talked to Jon today/);
  });
  it("an event move says which event and where to", () => {
    expect(propHead({ kind: "moveEv", targetId: "ev1", newDate: "Tue" }, c).title).toBe("Move “Dentist” to Tue");
  });
  it("an Add with no title falls back to its quote or capture words", () => {
    expect(propHead({ kind: "add", item: { kind: "note" }, quote: "Book the cabin for July" }, c).title).toBe("Book the cabin for July");
    expect(propHead({ kind: "add", item: { kind: "note" }, capture: "k2" }, c).title).toBe("Take the hoses in.");
    expect(propHead({ kind: "add", item: { kind: "task" } }, c).title).toBe("A new task with no title yet");
  });
  it("leaves out a capture that only repeats the title", () => {
    const h = propHead({ kind: "add", item: { kind: "task", text: "Take the hoses in.", date: "x" }, capture: "k2", src: { name: "Quick add" }, reason: "I read this as a task because it starts with an action word." }, c);
    expect(h.line).toBe("Today");
  });
  it("keeps a real reason and does not repeat a source it already names", () => {
    const h = propHead({ kind: "add", item: { kind: "event", text: "Breakfast with Chris" }, calName: "Family", reason: "From calendar “Family” · 11:00 AM" }, c);
    expect(h.line).toBe("Family calendar");
    const u = propHead({ kind: "upd", targetId: "p1", reason: "Found in a task “Reach out to Jon”", src: { name: "Capture" }, capture: "k1" }, c);
    expect(u.line).toBe("Found in a task “Reach out to Jon” · From your capture “Talked to Jon today. He started his own consulting practice…”");
  });
});

describe("helpers", () => {
  it("snippet cuts at a word", () => {
    expect(snippet("one two three four five six", 14)).toBe("one two three…");
    expect(snippet("  short \n text ")).toBe("short text");
  });
  it("sourceWords skips generic names and reads calendars and mail", () => {
    expect(sourceWords({ kind: "add", src: { name: "Capture" } }, c)).toBe("");
    expect(sourceWords({ kind: "add", src: { name: "Google Calendar: Veracross" } }, c)).toBe("Veracross calendar");
    expect(sourceWords({ kind: "add", src: { name: "Gmail: Nice to see you!" } }, c)).toBe("Email: Nice to see you!");
  });
});
