import { describe, it, expect, beforeEach } from "vitest";
import { COMMANDS, exec, undo, preview, tools, byId, type Bridge } from "./commands";

const T = "2026-12-01";
function fakeApp(): Bridge {
  const S: Record<string, unknown> & { items: Record<string, unknown>[]; people: unknown[]; colls: unknown[]; props: Record<string, unknown>[] } = {
    items: [
      { id: "a", kind: "task", text: "Call the plumber", date: "2026-11-28", status: "open", sphere: "🏠 Personal", people: [], colls: [], history: ["2026-11-27"] },
      { id: "b", kind: "task", text: "Budget review", date: T, status: "open", sphere: "💼 Veracross", people: [], colls: [] },
      { id: "c", kind: "event", text: "Dentist", date: T, time: "10:00", people: [], colls: [] },
    ],
    people: [], colls: [], props: [],
  };
  const saved: string[] = [];
  const app: Bridge = {
    S, saved, today: () => T, tday: (i: { date: string }) => i.date, V: () => S.items, itemById: (id: string) => S.items.find((i) => i.id === id),
    isOpen: (i: { kind: string; status?: string }) => i.kind === "task" && (i.status || "open") === "open", listOf: (i: { kind: string; list?: string }) => (i.kind === "task" ? i.list || "next" : ""),
    carriedN: (i: { history?: unknown[] }) => (i.history || []).length, sphName: (s: string) => String(s).replace(/^\S+\s/, ""), shortDate: (d: string) => d,
    matches: (i: { text: string }, _f: unknown, q: string) => i.text.toLowerCase().includes(q.toLowerCase()),
    saveItem: async (it: { id: string }) => { saved.push(it.id); if (!S.items.some((x) => x.id === it.id)) S.items.push(it); }, save: async (_c: string, o: { id: string }) => { saved.push(o.id); }, del: async () => {},
    upsertLocal: (c: string, o: { id: string }) => { const a = S[c] as { id: string }[]; const i = a.findIndex((x) => x.id === o.id); if (i < 0) a.push(o); else a[i] = o; },
    render: () => {}, completeTask: async (it: { status: string }) => { it.status = "done"; },
    setList: (it: { list?: string }, v: string) => { it.list = v; }, uid: (p: string) => p + "1", SPHERES: ["🏠 Personal", "💼 Veracross"], DEFAULT_SPHERE: "🏠 Personal",
  };
  return app;
}

describe("commands", () => {
  let app: Bridge;
  beforeEach(() => { app = fakeApp(); });

  it("every command has a name, a description and an object schema the API accepts", () => {
    for (const c of COMMANDS) { expect(c.id).toMatch(/^[a-z_]+$/); expect(c.description.length).toBeGreaterThan(10); expect(c.input.type).toBe("object"); }
    expect(tools().length).toBe(COMMANDS.length);
  });

  it("finds overdue tasks", async () => {
    const r = await exec("search_items", { status: "overdue" }, app);
    expect((r.data as { items: { id: string }[] }).items.map((i) => i.id)).toEqual(["a"]);
    expect(r.undoable).toBe(false);
  });

  it("completes a task, and Undo puts it back", async () => {
    const r = await exec("complete_task", { id: "a" }, app);
    expect(r.undoable).toBe(true);
    expect(app.itemById("a").status).toBe("done");
    await undo(app);
    expect(app.itemById("a").status).toBe("open");
  });

  it("undoes an item it created by removing it", async () => {
    await exec("create_item", { kind: "task", text: "Buy stamps" }, app);
    expect(app.itemById("i1")).toBeTruthy();
    await undo(app);
    expect(app.itemById("i1")).toBeFalsy();
  });

  it("flags anything in the Veracross sphere for confirmation", () => {
    expect(preview("complete_task", { id: "b" }, app).veracross).toBe(true);
    expect(preview("complete_task", { id: "a" }, app).veracross).toBe(false);
    expect(preview("apply_changes", { changes: [{ command: "move_task", args: { id: "b", date: "2026-12-05" } }] }, app).veracross).toBe(true);
  });

  it("applies several changes and lists them in the preview", async () => {
    const args = { summary: "Tidy up", changes: [{ command: "set_task_list", args: { id: "a", list: "someday" } }, { command: "complete_task", args: { id: "b" } }, { command: "search_items", args: {} }] };
    expect(preview("apply_changes", args, app).lines.length).toBe(3);
    const r = await exec("apply_changes", args, app);
    expect((r.data as { done: string[]; failed: string[] }).done.length).toBe(2);
    expect((r.data as { failed: string[] }).failed.length).toBe(1);
    expect(byId("apply_changes")?.kind).toBe("risky");
  });
});
