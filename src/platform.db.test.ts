/* two devices saving the same record (roadmap 1.4): the db adapter against a fake Supabase that bumps updated_at like the trigger */
import { describe, it, expect, vi, beforeEach } from "vitest";

type Row = { data: Record<string, unknown>; updated_at: string; deleted_at: string | null };
const rows = new Map<string, Row>();
let clock = 0;
const stamp = () => `2026-12-02T10:00:00.${String(++clock).padStart(6, "0")}+00:00`;

function query() {
  const f: Record<string, unknown> = {};
  let op = "select", payload: Record<string, unknown> | null = null, single = false;
  const run = () => {
    const key = `${f.coll}/${f.id}`, r = rows.get(key);
    if (op === "update") {
      if (!r || (f.updated_at && r.updated_at !== f.updated_at)) return { data: [], error: null };
      Object.assign(r, payload, { updated_at: stamp() });
      return { data: [{ updated_at: r.updated_at }], error: null };
    }
    if (op === "upsert") {
      const p = payload as { coll: string; id: string; data: Record<string, unknown> };
      const row = { data: p.data, updated_at: stamp(), deleted_at: null };
      rows.set(`${p.coll}/${p.id}`, row);
      return { data: [{ updated_at: row.updated_at }], error: null };
    }
    if (single) return { data: r ? { ...r } : null, error: null };
    return { data: [...rows.entries()].filter(([k, x]) => k.startsWith(f.coll + "/") && !x.deleted_at).map(([k, x]) => ({ id: k.split("/")[1], ...x })), error: null };
  };
  const b: Record<string, unknown> = {
    select: () => b, order: () => b, range: () => b, limit: () => b, is: () => b, gt: () => b,
    eq: (k: string, v: unknown) => { f[k] = v; return b; },
    update: (p: Record<string, unknown>) => { op = "update"; payload = p; return b; },
    upsert: (p: Record<string, unknown>) => { op = "upsert"; payload = p; return b; },
    maybeSingle: () => { single = true; return Promise.resolve(run()); },
    then: (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => Promise.resolve(run()).then(res, rej),
  };
  return b;
}
vi.mock("./supabase", () => ({
  configured: true,
  supabase: { from: () => query(), channel: () => ({ on() { return this; }, subscribe() { return this; } }) },
}));

const events: { coll: string; id: string; conflicts?: { field: string }[]; deleted?: boolean }[] = [];
const w = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
(globalThis as unknown as { window: unknown }).window = w;
w.addEventListener("tabula:conflict", (e) => events.push((e as CustomEvent).detail));
const { _testing } = await import("./platform");
const { db, cache, ver } = _testing;
const load = () => new Promise<void>((r) => db.collection("items").onSnapshot(() => r()));
/* another device saves: the row moves on without this device hearing about it */
const elsewhere = (id: string, data: Record<string, unknown>, deleted = false) => { const r = rows.get("items/" + id)!; r.data = data; r.updated_at = stamp(); if (deleted) r.deleted_at = r.updated_at; };

beforeEach(async () => {
  rows.clear(); cache.clear(); ver.clear(); events.length = 0;
  rows.set("items/a", { data: { text: "Call Sam", status: "open", tags: ["x"] }, updated_at: stamp(), deleted_at: null });
  await load();
});

describe("saving when another device saved first", () => {
  it("saves normally when nothing changed elsewhere", async () => {
    await db.doc("items/a").set({ text: "Call Sam today", status: "open", tags: ["x"] });
    expect(rows.get("items/a")!.data.text).toBe("Call Sam today");
    expect(events).toEqual([]);
  });
  it("merges different fields and lists without asking", async () => {
    elsewhere("a", { text: "Call Sam", status: "done", tags: ["x", "y"] });
    await db.doc("items/a").set({ text: "Call Sam today", status: "open", tags: ["x", "z"] });
    expect(rows.get("items/a")!.data).toEqual({ text: "Call Sam today", status: "done", tags: ["x", "y", "z"] });
    expect(events).toEqual([]);
  });
  it("keeps this device's value for a field both changed, and says so", async () => {
    elsewhere("a", { text: "Ring Sam", status: "open", tags: ["x"] });
    await db.doc("items/a").set({ text: "Call Sam today", status: "open", tags: ["x"] });
    expect(rows.get("items/a")!.data.text).toBe("Call Sam today");
    expect(events[0].conflicts!.map((c) => c.field)).toEqual(["text"]);
  });
  it("doesn't bring back something deleted on another device", async () => {
    elsewhere("a", { text: "Call Sam", status: "open", tags: ["x"] }, true);
    await db.doc("items/a").set({ text: "Call Sam today", status: "open", tags: ["x"] });
    expect(rows.get("items/a")!.deleted_at).not.toBeNull();
    expect(rows.get("items/a")!.data.text).toBe("Call Sam");
    expect(events[0].deleted).toBe(true);
  });
  it("two quick saves from this device don't count as a conflict", async () => {
    await Promise.all([db.doc("items/a").set({ text: "One", status: "open", tags: ["x"] }), db.doc("items/a").set({ text: "Two", status: "open", tags: ["x"] })]);
    expect(rows.get("items/a")!.data.text).toBe("Two");
    expect(events).toEqual([]);
  });
  it("a new record is written as before", async () => {
    await db.doc("items/b").set({ text: "New" });
    expect(rows.get("items/b")!.data.text).toBe("New");
  });
});
