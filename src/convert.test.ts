import { describe, it, expect } from "vitest";
import { convertItem } from "./convert";

const T = "2026-12-02";
describe("convert an item to another kind", () => {
  it("a task becomes a note on its due day, with task state put aside, and comes back whole", () => {
    const it0: Record<string, unknown> = { id: "a", kind: "task", text: "Call Sam", date: "2026-11-20", due: "2026-12-05", status: "done", list: "waiting", history: ["2026-11-21"], sphere: "S", colls: ["c1"], people: ["p1"], star: true };
    expect(convertItem(it0, "note", T)).toBe(true);
    expect(it0).toMatchObject({ kind: "note", date: "2026-12-05", text: "Call Sam", sphere: "S", colls: ["c1"], people: ["p1"], star: true });
    expect(it0.status).toBeUndefined();
    expect(it0.due).toBeUndefined();
    expect(convertItem(it0, "task", T)).toBe(true);
    expect(it0).toMatchObject({ kind: "task", status: "done", list: "waiting", due: "2026-12-05", history: ["2026-11-21"] });
    expect(it0.was).toBeUndefined();
  });

  it("an event keeps its time aside when it becomes a note, and gets it back", () => {
    const ev: Record<string, unknown> = { kind: "event", text: "Dentist", date: "2026-12-09", time: "10:00 AM", sub: "event", etype: "health" };
    convertItem(ev, "note", T);
    expect(ev.time).toBeUndefined();
    expect(ev.date).toBe("2026-12-09");
    convertItem(ev, "event", T);
    expect(ev).toMatchObject({ kind: "event", time: "10:00 AM", sub: "event", etype: "health" });
  });

  it("a document keeps its link aside as a note and gets it back", () => {
    const d: Record<string, unknown> = { kind: "document", text: "Plan", date: "2026-12-03", detail: "the text", doc: { provider: "gdrive", url: "https://docs.google.com/document/d/x/edit" } };
    convertItem(d, "note", T);
    expect(d).toMatchObject({ kind: "note", text: "Plan", detail: "the text" });
    expect(d.doc).toBeUndefined();
    convertItem(d, "document", T);
    expect(d).toMatchObject({ kind: "document", doc: { provider: "gdrive" } });
    expect(d.was).toBeUndefined();
  });

  it("a past note or event becomes an open task on today; a future one keeps its day", () => {
    const n: Record<string, unknown> = { kind: "note", text: "Fix the gate", date: "2026-10-01", journal: true };
    convertItem(n, "task", T);
    expect(n).toMatchObject({ kind: "task", status: "open", date: T });
    expect(n.journal).toBeUndefined();
    const e: Record<string, unknown> = { kind: "event", text: "Book tickets", date: "2026-12-20", time: "9:00 AM" };
    convertItem(e, "task", T);
    expect(e).toMatchObject({ kind: "task", status: "open", date: "2026-12-20" });
    expect((e.was as Record<string, Record<string, unknown>>).event.time).toBe("9:00 AM");
  });

  it("does nothing for the same kind or an unknown one", () => {
    const n = { kind: "note", text: "x" };
    expect(convertItem(n, "note", T)).toBe(false);
    expect(convertItem(n, "idea" as never, T)).toBe(false);
  });
});
