import { describe, expect, it } from "vitest";
import { addEntry, backfill, changedFields, classify, dayOfMs, fieldsText, mergeLogs, oneLine, summarize, withBackfill, type Act } from "./activity";

describe("changedFields", () => {
  it("lists real changes and leaves noise out", () => {
    expect(changedFields({ id: "a", text: "x", updated: 1, people: [] }, { id: "a", text: "y", updated: 2, people: [], _tmp: 1 })).toEqual(["text"]);
  });
  it("treats empty and missing alike", () => {
    expect(changedFields({ id: "a", note: "" }, { id: "a", tags: [] })).toEqual([]);
  });
});

describe("classify", () => {
  it("a new record is an add", () => {
    expect(classify("people", null, { id: "p1", name: "Rachel Tam" })).toEqual({ c: "people", id: "p1", n: "Rachel Tam", a: "add" });
  });
  it("an edit names its fields", () => {
    expect(classify("people", { id: "p1", name: "Jen" }, { id: "p1", name: "Jen", born: "1980-02-03" })).toMatchObject({ a: "edit", f: ["born"] });
  });
  it("a task done or reopened", () => {
    expect(classify("items", { id: "t", kind: "task", status: "open" }, { id: "t", kind: "task", status: "done" })).toMatchObject({ a: "done", k: "task" });
    expect(classify("items", { id: "t", kind: "task", status: "done" }, { id: "t", kind: "task", status: "open" })).toMatchObject({ a: "undone" });
  });
  it("archiving and bringing back", () => {
    expect(classify("items", { id: "n" }, { id: "n", deleted_at: "x" })).toMatchObject({ a: "archive" });
    expect(classify("people", { id: "p", archivedAt: 1 }, { id: "p" })).toMatchObject({ a: "restore" });
  });
  it("Inbox: only an answer counts", () => {
    expect(classify("props", null, { id: "q", status: "pending" })).toBeNull();
    expect(classify("props", { id: "q", status: "pending" }, { id: "q", status: "accepted" })).toMatchObject({ a: "confirm" });
    expect(classify("props", { id: "q", status: "pending" }, { id: "q", status: "rejected" })).toMatchObject({ a: "dismiss" });
  });
  it("keeps no name for a sensitive record", () => {
    expect(classify("items", null, { id: "s", kind: "note", text: "Private", sensitive: true })).toEqual({ c: "items", id: "s", k: "note", a: "add" });
  });
  it("nothing changed is nothing", () => {
    expect(classify("items", { id: "a", text: "x", updated: 1 }, { id: "a", text: "x", updated: 2 })).toBeNull();
  });
});

const E = (p: Partial<Act>): Act => ({ t: 1, c: "people", id: "p", a: "edit", ...p });

describe("addEntry", () => {
  it("folds edits of one record", () => {
    let L: Act[] = [];
    L = addEntry(L, E({ f: ["phone"] }));
    L = addEntry(L, E({ t: 2, f: ["born"] }));
    expect(L).toHaveLength(1);
    expect(L[0].f).toEqual(["born", "phone"]);
  });
  it("an edit after an add is part of the add", () => {
    const L = addEntry([E({ a: "add" })], E({ t: 2, f: ["phone"] }));
    expect(L).toEqual([E({ a: "add" })]);
  });
  it("done then undone cancels", () => {
    expect(addEntry([E({ c: "items", a: "done" })], E({ c: "items", a: "undone" }))).toEqual([]);
  });
  it("the app's edits stay apart from yours", () => {
    expect(addEntry([E({ f: ["a"] })], E({ f: ["b"], by: "app" }))).toHaveLength(2);
  });
});

describe("mergeLogs", () => {
  it("keeps each entry once, in time order", () => {
    const a = [E({ t: 3 }), E({ t: 1, a: "add" })], b = [E({ t: 3 }), E({ t: 2, id: "q" })];
    expect(mergeLogs(a, b).map((x) => x.t)).toEqual([1, 2, 3]);
  });
  it("a folded edit replaces the stored one", () => {
    const L = mergeLogs([E({ t: 1, f: ["phone"] })], [E({ t: 5, f: ["born", "phone"] })]);
    expect(L).toEqual([E({ t: 5, f: ["born", "phone"] })]);
  });
});

describe("backfill", () => {
  const t = new Date(2026, 11, 8, 10, 0).getTime();
  it("finds what was made and finished that day", () => {
    const L = backfill("2026-12-08", {
      people: [{ id: "p1", name: "Rachel", created: t }, { id: "p2", name: "Old", created: t - 864e5 * 3 }],
      items: [{ id: "d", kind: "document", text: "Deck", loggedAt: "2026-12-08T09:00:00" }, { id: "k", kind: "task", status: "done", text: "Finish" }],
    }, (it) => (it.id === "k" ? "2026-12-08" : ""));
    expect(L.map((x) => x.id + ":" + x.a).sort()).toEqual(["d:add", "k:done", "p1:add"]);
  });
  it("adds only what the log misses", () => {
    const log = [E({ id: "p1", a: "add", t: 5 })];
    expect(withBackfill(log, [E({ id: "p1", a: "add", t: 4 }), E({ id: "p2", a: "add", t: 6 })]).map((x) => x.id)).toEqual(["p1", "p2"]);
  });
  it("dayOfMs is the local day", () => {
    expect(dayOfMs(t)).toBe("2026-12-08");
  });
});

describe("summarize", () => {
  const log: Act[] = [
    { t: 1, c: "people", id: "p1", a: "add", n: "Rachel Tam" },
    { t: 2, c: "people", id: "p2", a: "add", n: "Mark Kim" },
    { t: 3, c: "items", id: "d", k: "document", a: "add", n: "Board deck v3.pdf" },
    { t: 4, c: "people", id: "j", a: "edit", n: "Jen", f: ["born"] },
    { t: 5, c: "props", id: "q1", a: "confirm" },
    { t: 6, c: "props", id: "q2", a: "confirm" },
    { t: 7, c: "props", id: "q3", a: "dismiss" },
    { t: 8, c: "items", id: "n1", k: "note", a: "archive" },
    { t: 9, c: "items", id: "k", k: "task", a: "done" },
    { t: 10, c: "items", id: "x", k: "note", a: "edit", f: ["text"], by: "app" },
  ];
  it("groups adds, lists edits with fields, counts the rest", () => {
    const s = summarize(log, { skipDone: true });
    expect(s.lines.map((l) => l.text)).toEqual(["Added 2 people", "Added Board deck v3.pdf", "Updated Jen"]);
    expect(s.lines[0].names).toEqual(["Rachel Tam", "Mark Kim"]);
    expect(s.lines[2].fields).toBe("birthday");
    expect(s.quiet.map((l) => l.text)).toEqual(["Confirmed 2 suggestions", "dismissed 1 suggestion", "archived 1 note"]);
    expect(s.byApp).toBe(1);
  });
  it("leaves out what no longer exists", () => {
    expect(summarize(log, { exists: (_c, id) => id !== "d" }).lines.map((l) => l.text)).not.toContain("Added Board deck v3.pdf");
  });
  it("one line for a phone", () => {
    expect(oneLine(log)).toBe("Added 2 people, 1 document · updated 1 · confirmed 2 suggestions · dismissed 1 suggestion · archived 1 note");
  });
  it("fields in words", () => {
    expect(fieldsText(["born", "phone", "email", "addr"])).toBe("birthday, phone, email and 1 more");
  });
});
