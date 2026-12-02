import { describe, it, expect, beforeEach } from "vitest";
import { COMMANDS, exec, undo, preview, tools, byId, type Bridge } from "./commands";
import { buildCatalog } from "./tags";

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

  it("searches by tag (a sphere by name, or a whole branch) and reports items' tags", async () => {
    app.tagCat = () => buildCatalog({ spheres: app.SPHERES, colls: [], defaultSphere: app.DEFAULT_SPHERE });
    const ids = async (tag: string) => ((await exec("search_items", { tag }, app)).data as { items: { id: string }[] }).items.map((i) => i.id).sort();
    expect(await ids("Veracross")).toEqual(["b"]);
    expect(await ids("Spheres")).toEqual(["a", "b", "c"]); // the branch includes every sphere; c defaults to Personal
    const r = await exec("search_items", { tag: "Veracross" }, app);
    expect((r.data as { items: { tags: string[] }[] }).items[0].tags).toEqual(["Veracross"]);
    await expect(exec("search_items", { tag: "Nope" }, app)).rejects.toThrow("No tag named Nope");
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

  it("lists what a change will touch, for the preview card", () => {
    expect(preview("complete_task", { id: "b" }, app).lines).toEqual(["Budget review"]);
    expect(preview("apply_changes", { changes: [{ command: "move_task", args: { id: "b", date: "2026-12-05" } }] }, app).lines[0]).toContain("Budget review");
  });

  it("applies several changes and lists them in the preview", async () => {
    const args = { summary: "Tidy up", changes: [{ command: "set_task_list", args: { id: "a", list: "someday" } }, { command: "complete_task", args: { id: "b" } }, { command: "search_items", args: {} }] };
    expect(preview("apply_changes", args, app).lines.length).toBe(3);
    const r = await exec("apply_changes", args, app);
    expect((r.data as { done: string[]; failed: string[] }).done.length).toBe(2);
    expect((r.data as { failed: string[] }).failed.length).toBe(1);
    expect(byId("apply_changes")?.kind).toBe("risky");
  });

  it("links two items, and merges one task into another with the proposed title unless told otherwise", async () => {
    const linked: string[][] = [], merged: unknown[][] = [];
    app.linkItems = async (x: { id: string }, y: { id: string }) => { linked.push([x.id, y.id]); };
    app.mergeProposal = () => ({ title: "Budget review (plumber)", detail: "", day: "2026-11-28", sphere: "💼 Veracross", star: false });
    app.mergeTasksInto = async (...a: unknown[]) => { merged.push(a); };
    await exec("link_items", { a: "a", b: "b" }, app);
    expect(linked).toEqual([["a", "b"]]);
    expect(byId("merge_tasks")?.kind).toBe("risky");
    expect(preview("merge_tasks", { keep_id: "b", drop_id: "a" }, app).lines).toEqual(["Budget review", "Call the plumber"]);
    await exec("merge_tasks", { keep_id: "b", drop_id: "a", date: "2026-12-03" }, app);
    const [keep, drop, v, o] = merged[0] as [{ id: string }, { id: string }, { title: string; day: string }, { quiet: boolean }];
    expect([keep.id, drop.id, v.title, v.day, o.quiet]).toEqual(["b", "a", "Budget review (plumber)", "2026-12-03", true]);
    await expect(exec("merge_tasks", { keep_id: "b", drop_id: "b" }, app)).rejects.toThrow();
    await expect(exec("merge_tasks", { keep_id: "b", drop_id: "c" }, app)).rejects.toThrow(/not a task/);
  });

  it("merges two notes or two events, but not a task and not mixed kinds", async () => {
    const S = app.S as { items: Record<string, unknown>[] };
    S.items.push({ id: "n1", kind: "note", text: "Garden ideas", date: T, people: [], colls: [] }, { id: "n2", kind: "note", text: "Garden ideas for spring", date: T, people: [], colls: [] });
    const merged: unknown[][] = [];
    app.mergeProposalItems = () => ({ title: "Garden ideas for spring", detail: "x", day: T, time: "", sphere: "🏠 Personal" });
    app.mergeItemsInto = async (...a: unknown[]) => { merged.push(a); };
    expect(byId("merge_items")?.kind).toBe("risky");
    expect(preview("merge_items", { keep_id: "n1", drop_id: "n2" }, app).lines).toEqual(["Garden ideas", "Garden ideas for spring"]);
    await exec("merge_items", { keep_id: "n1", drop_id: "n2" }, app);
    const [keep, drop, v, o] = merged[0] as [{ id: string }, { id: string }, { title: string }, { quiet: boolean }];
    expect([keep.id, drop.id, v.title, o.quiet]).toEqual(["n1", "n2", "Garden ideas for spring", true]);
    await expect(exec("merge_items", { keep_id: "n1", drop_id: "c" }, app)).rejects.toThrow(/two notes or two events/);
    await expect(exec("merge_items", { keep_id: "a", drop_id: "b" }, app)).rejects.toThrow(/merge_tasks/);
  });
});
