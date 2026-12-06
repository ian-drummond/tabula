/* offline editing (roadmap Phase 4): the db adapter against the same fake Supabase as platform.db.test.ts, which can be cut off */
import { describe, it, expect, vi, beforeEach } from "vitest";

type Row = { data: Record<string, unknown>; updated_at: string; deleted_at: string | null };
const rows = new Map<string, Row>();
let clock = 0;
let down = false;
const NET = { message: "TypeError: Failed to fetch", code: "" };
const stamp = () => `2026-12-02T10:00:00.${String(++clock).padStart(6, "0")}+00:00`;

function query() {
  const f: Record<string, unknown> = {};
  let op = "select", payload: Record<string, unknown> | null = null, single = false;
  const run = () => {
    if (down) return { data: null, error: NET };
    const key = `${f.coll}/${f.id}`, r = rows.get(key);
    if (op === "update" && "deleted_at" in (payload || {}) && !("data" in (payload || {}))) {
      if (r) Object.assign(r, payload, { updated_at: stamp() });
      return { data: [], error: null };
    }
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
const nets: { online: boolean; waiting: number }[] = [];
const w = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
(globalThis as unknown as { window: unknown }).window = w;
w.addEventListener("tabula:conflict", (e) => events.push((e as CustomEvent).detail));
w.addEventListener("tabula:net", (e) => nets.push((e as CustomEvent).detail));
const { _testing } = await import("./platform");
const { memStore } = await import("./offline");
const { db, cache, ver } = _testing;
const load = () => new Promise<void>((r, j) => db.collection("items").onSnapshot(() => r(), j));
const elsewhere = (id: string, data: Record<string, unknown>) => { const r = rows.get("items/" + id)!; r.data = data; r.updated_at = stamp(); };
let store = memStore();

beforeEach(async () => {
  down = false; rows.clear(); cache.clear(); ver.clear(); events.length = 0; nets.length = 0;
  store = memStore(); _testing.reset(store);
  rows.set("items/a", { data: { text: "Call Sam", status: "open", tags: ["x"] }, updated_at: stamp(), deleted_at: null });
  await load();
  await new Promise((r) => setTimeout(r, 1300)); // the local copy is written a moment after a change
});

describe("working with no connection", () => {
  it("keeps a local copy and opens it when the database can't be reached", async () => {
    cache.clear(); down = true;
    await load();
    expect(cache.get("items")!.get("a")).toMatchObject({ text: "Call Sam" });
    expect(_testing.stale.has("items")).toBe(true);
    expect(nets.at(-1)).toMatchObject({ online: false });
  });
  it("queues a save and a delete, and sends them when the connection is back", async () => {
    down = true;
    await db.doc("items/a").set({ text: "Call Sam today", status: "open", tags: ["x"] });
    await db.doc("items/b").set({ text: "Written offline" });
    await db.doc("items/b").set({ text: "Written offline, edited" });
    expect(_testing.outbox).toHaveLength(2);
    expect(cache.get("items")!.get("a")!.text).toBe("Call Sam today");
    expect(rows.get("items/a")!.data.text).toBe("Call Sam");
    down = false;
    await _testing.flush();
    expect(rows.get("items/a")!.data.text).toBe("Call Sam today");
    expect(rows.get("items/b")!.data.text).toBe("Written offline, edited");
    expect(_testing.outbox).toHaveLength(0);
    expect(await store.get("outbox")).toEqual([]);
  });
  it("merges a queued change with what another device saved meanwhile", async () => {
    down = true;
    await db.doc("items/a").set({ text: "Call Sam today", status: "open", tags: ["x"] });
    down = false;
    elsewhere("a", { text: "Call Sam", status: "done", tags: ["x", "y"] });
    down = true;
    await _testing.flush(); // still cut off: nothing sent, nothing lost
    expect(_testing.outbox).toHaveLength(1);
    down = false;
    await _testing.flush();
    expect(rows.get("items/a")!.data).toEqual({ text: "Call Sam today", status: "done", tags: ["x", "y"] });
    expect(events).toEqual([]);
  });
  it("sends a queued delete", async () => {
    down = true;
    await db.doc("items/a").delete();
    expect(cache.get("items")!.has("a")).toBe(false);
    down = false;
    await _testing.flush();
    expect(rows.get("items/a")!.deleted_at).not.toBeNull();
  });
  it("reads a record from the local copy with no connection", async () => {
    down = true;
    const d = await db.doc("items/a").get();
    expect(d.exists && d.data().text).toBe("Call Sam");
  });
  it("keeps a waiting change on screen when the copy is read again from the database", async () => {
    cache.clear(); down = true;
    await load();
    await db.doc("items/a").set({ text: "Mine", status: "open", tags: ["x"] });
    elsewhere("a", { text: "Call Sam", status: "open", tags: ["x"] });
    expect(cache.get("items")!.get("a")!.text).toBe("Mine");
    down = false;
    await _testing.flush();
    expect(_testing.stale.size).toBe(0);
    expect(cache.get("items")!.get("a")!.text).toBe("Mine");
    expect(rows.get("items/a")!.data.text).toBe("Mine");
  });
});
