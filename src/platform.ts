import { instrument } from "./busy";
/*
  Platform adapter: gives the app the same capabilities it had as a claude.ai artifact
  (window.claude.use("db" | "sample" | "assets" | "downloads" | "dictation" | "mcp")),
  backed by Supabase (database, storage, an Edge Function for AI) and the browser.
*/
import { supabase, supabaseUrl, supabaseKey } from "./supabase";
import { merge3, type Conflict } from "./merge";
import { readTurn, type StreamError } from "./assistantStream";
import { installPrefs } from "./prefs";
import { enqueue, isNetErr, idbStore, memStore, storedUserId, type Pending, type Store } from "./offline";

type Data = Record<string, unknown>;
type Doc = { id: string; exists: boolean; data: () => Data };
type Snap = { docs: Doc[] };

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const splitPath = (p: string): [string, string] => {
  const i = p.indexOf("/");
  return [p.slice(0, i), p.slice(i + 1)];
};

/* ---------- db ---------- */
const cache = new Map<string, Map<string, Data>>();
/* two devices (roadmap 1.4): the database's updated_at of each record as this device last saw it, and the newest seen */
const ver = new Map<string, string>();
const vkey = (coll: string, id: string) => coll + "/" + id;
let lastSeen = "";
const seen = (coll: string, id: string, at?: string | null) => { if (!at) return; ver.set(vkey(coll, id), at); if (at > lastSeen) lastSeen = at; };
/* the app is told when a save met another device's edit, so it can say so (and offer the other version) */
const tell = (detail: { coll: string; id: string; conflicts?: Conflict[]; deleted?: boolean }) => window.dispatchEvent(new CustomEvent("tabula:conflict", { detail }));
const listeners = new Map<string, Set<(s: Snap) => void>>();
/* one record watched without loading its whole collection (synced settings, src/prefs.ts): told of each change from another
   device, with null when it was deleted */
const watchers = new Map<string, Set<(d: Data | null) => void>>();
const tellWatchers = (coll: string, id: string, d: Data | null) => (watchers.get(vkey(coll, id)) || new Set()).forEach((cb) => cb(d));
const emitTimers = new Map<string, number>();

function snapshot(coll: string): Snap {
  const m = cache.get(coll) || new Map();
  return { docs: [...m.entries()].map(([id, d]) => ({ id, exists: true, data: () => clone(d) })) };
}
function emit(coll: string) {
  persist(coll);
  clearTimeout(emitTimers.get(coll));
  emitTimers.set(coll, window.setTimeout(() => {
    const s = snapshot(coll);
    (listeners.get(coll) || new Set()).forEach((cb) => cb(s));
  }, 40));
}
/* ---------- offline (roadmap Phase 4, src/offline.ts) ----------
   The local copy: each loaded collection is kept on the device and used when the database can't be reached. The outbox: saves
   and deletes made then wait on the device and are sent, through the same version check and merge, once it can be reached. */
let local: Store = memStore();
let outbox: Pending[] = [];
const stale = new Set<string>(); // collections read from the local copy, to read again from the database once it answers
let netOnline = typeof navigator === "undefined" || navigator.onLine !== false;
let syncing = false, flushing = false;
const browserOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;
const isPending = (coll: string, id: string) => outbox.some((p) => p.coll === coll && p.id === id);
const pendingOf = (coll: string, id: string) => outbox.find((p) => p.coll === coll && p.id === id);
function netTell() {
  if (typeof window.dispatchEvent === "function") window.dispatchEvent(new CustomEvent("tabula:net", { detail: { online: netOnline, waiting: outbox.length, syncing } }));
}
function markOffline() { if (netOnline) { netOnline = false; netTell(); } }
function saveOutbox() { local.set("outbox", outbox); netTell(); }
function queue(p: Pending) { outbox = enqueue(outbox, p); saveOutbox(); }
function unqueue(coll: string, id: string) { const n = outbox.length; outbox = outbox.filter((p) => !(p.coll === coll && p.id === id)); if (outbox.length !== n) saveOutbox(); }
const persistTimers = new Map<string, ReturnType<typeof setTimeout>>();
function persist(coll: string) {
  clearTimeout(persistTimers.get(coll));
  persistTimers.set(coll, setTimeout(() => {
    const m = cache.get(coll);
    if (!m) return;
    const v: [string, string][] = [];
    m.forEach((_, id) => { const at = ver.get(vkey(coll, id)); if (at) v.push([id, at]); });
    local.set("coll:" + coll, { docs: [...m.entries()], ver: v, at: Date.now() });
  }, 1200));
}
/* changes still waiting on this device win over what the database says, until they are sent */
function applyPending(coll: string) {
  const m = cache.get(coll);
  if (!m) return;
  outbox.forEach((p) => { if (p.coll !== coll) return; if (p.op === "delete") m.delete(p.id); else m.set(p.id, clone(p.data!)); });
}
type Local = { docs: [string, Data][]; ver: [string, string][]; at: number };
async function fromLocal(coll: string) {
  const s = await local.get<Local>("coll:" + coll);
  if (!s) return false;
  cache.set(coll, new Map(s.docs));
  s.ver.forEach(([id, at]) => seen(coll, id, at));
  applyPending(coll);
  stale.add(coll);
  markOffline();
  return true;
}
async function fetchColl(coll: string) {
  const m = new Map<string, Data>(), vs: [string, string][] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase
      .from("records").select("id,data,updated_at").eq("coll", coll).is("deleted_at", null)
      .order("id").range(from, from + page - 1);
    if (error) throw error;
    (data || []).forEach((r) => { m.set(r.id as string, r.data as Data); vs.push([r.id as string, r.updated_at as string]); });
    if (!data || data.length < page) break;
  }
  return { m, vs };
}
function takeFetched(coll: string, got: { m: Map<string, Data>; vs: [string, string][] }) {
  got.vs.forEach(([id, at]) => seen(coll, id, at));
  cache.set(coll, got.m);
  applyPending(coll);
  stale.delete(coll);
  persist(coll);
}
/* with a local copy on the device, a connection that doesn't answer in this long opens the copy instead */
const SLOW_MS = 8000;
async function loadColl(coll: string) {
  const hasLocal = !!(await local.get<Local>("coll:" + coll));
  if (hasLocal && (browserOffline() || !netOnline) && (await fromLocal(coll))) return;
  try {
    const net = fetchColl(coll);
    const got = hasLocal ? await Promise.race([net, new Promise<null>((r) => setTimeout(() => r(null), SLOW_MS))]) : await net;
    if (got) return takeFetched(coll, got);
    net.catch(() => {});
    if (await fromLocal(coll)) return;
    takeFetched(coll, await net);
  } catch (e) {
    if (isNetErr(e) && (await fromLocal(coll))) return;
    throw e;
  }
}
/* send what waited, then read again what was read from the device. Runs when the browser says the connection is back, on
   start, and every half minute while anything waits. */
async function flush() {
  if (flushing || browserOffline() || (!outbox.length && !stale.size)) return;
  flushing = true; syncing = !!outbox.length; netTell();
  let sent = 0, failed = 0;
  try {
    while (outbox.length) {
      const p = outbox[0];
      try {
        if (p.op === "delete") await sendDelete(p.coll, p.id);
        else await push(p.coll, p.id, p.data!, p.base, p.known);
        sent++;
      } catch (e) {
        if (isNetErr(e)) { markOffline(); return; }
        failed++; console.error("queued change not saved", p.coll, p.id, e);
      }
      const now = outbox.findIndex((x) => x.coll === p.coll && x.id === p.id);
      if (now >= 0 && outbox[now] === p) outbox = outbox.filter((x) => x !== p);
      else if (now >= 0) { /* changed again while it was being sent: what was sent is now its base */
        const q = outbox[now]; outbox = outbox.map((x) => (x === q ? { ...q, base: p.data, known: ver.get(vkey(p.coll, p.id)) } : x));
      }
      saveOutbox();
    }
    for (const c of [...stale]) {
      try { takeFetched(c, await fetchColl(c)); emit(c); } catch (e) { if (isNetErr(e)) { markOffline(); return; } }
    }
    netOnline = true;
  } finally {
    flushing = false; syncing = false; netTell();
  }
  if (sent || failed) window.dispatchEvent(new CustomEvent("tabula:synced", { detail: { sent, failed } }));
}
async function sendDelete(coll: string, id: string) {
  const { error } = await supabase.from("records").update({ deleted_at: new Date().toISOString() }).eq("coll", coll).eq("id", id);
  if (error) throw error;
}
/* A record this device has seen is saved only if nobody saved it since (its updated_at still matches). If another device
   did, the edits are merged (src/merge.ts) and saved again; if it was deleted there, this save is dropped. A record this
   device hasn't seen (new, or a settings record) is written as before. Throws what the database said. */
async function push(coll: string, id: string, d: Data, base0: Data | undefined, known0: string | undefined) {
  if (!cache.has(coll)) cache.set(coll, new Map());
  const m = cache.get(coll)!, k = vkey(coll, id);
  let mine = d, base = base0, known = known0;
  for (let tries = 0; tries < 4; tries++) {
    if (!known) {
      const { data, error } = await supabase.from("records").upsert({ owner: uid, coll, id, data: mine, deleted_at: null }, { onConflict: "owner,coll,id" }).select("updated_at");
      if (error) throw error;
      seen(coll, id, (data as { updated_at: string }[] | null)?.[0]?.updated_at);
      return;
    }
    const { data, error } = await supabase.from("records").update({ data: mine, deleted_at: null }).eq("coll", coll).eq("id", id).eq("updated_at", known).select("updated_at");
    if (error) throw error;
    if (data && data.length) { seen(coll, id, (data[0] as { updated_at: string }).updated_at); return; }
    // someone else saved it since this device last saw it
    const cur = await supabase.from("records").select("data,updated_at,deleted_at").eq("coll", coll).eq("id", id).maybeSingle();
    if (cur.error) throw cur.error;
    const row = cur.data as { data: Data; updated_at: string; deleted_at: string | null } | null;
    if (!row) { ver.delete(k); known = undefined; continue; } // gone for good: write it as new
    seen(coll, id, row.updated_at);
    if (row.deleted_at) { m.delete(id); emit(coll); tell({ coll, id, deleted: true }); return; }
    const r = merge3(base, mine, row.data);
    if (r.conflicts.length) tell({ coll, id, conflicts: r.conflicts });
    base = row.data; mine = r.data; known = row.updated_at;
    m.set(id, mine); emit(coll);
  }
  throw new Error("This record keeps changing on another device. Try again in a moment.");
}
let channelStarted = false;
function startRealtime() {
  if (channelStarted) return;
  channelStarted = true;
  supabase.channel("records-all")
    .on("postgres_changes", { event: "*", schema: "public", table: "records" }, (p) => {
      const row = (p.new && Object.keys(p.new).length ? p.new : p.old) as { coll?: string; id?: string; data?: Data; deleted_at?: string | null; updated_at?: string };
      if (!row || !row.coll || !row.id) return;
      seen(row.coll, row.id, row.updated_at);
      const gone = p.eventType === "DELETE" || !!(p.new as { deleted_at?: string | null }).deleted_at;
      tellWatchers(row.coll, row.id, gone ? null : row.data || null);
      const m = cache.get(row.coll);
      if (!m || isPending(row.coll, row.id)) return;
      if (gone) m.delete(row.id);
      else if (row.data) m.set(row.id, row.data);
      emit(row.coll);
    })
    .subscribe((status) => { if (status === "SUBSCRIBED") catchUp(); });
}
/* a device that slept or lost its connection missed realtime changes: fetch what changed since it last looked */
let catching = false;
async function catchUp() {
  if (catching || !lastSeen || !cache.size || browserOffline()) return;
  catching = true;
  try {
    for (let n = 0; n < 20; n++) {
      const { data, error } = await supabase.from("records").select("coll,id,data,updated_at,deleted_at").gt("updated_at", lastSeen).order("updated_at").limit(500);
      if (error || !data || !data.length) break;
      const touched = new Set<string>();
      for (const r of data as { coll: string; id: string; data: Data; updated_at: string; deleted_at: string | null }[]) {
        seen(r.coll, r.id, r.updated_at);
        tellWatchers(r.coll, r.id, r.deleted_at ? null : r.data);
        const m = cache.get(r.coll);
        if (!m || isPending(r.coll, r.id)) continue;
        if (r.deleted_at) m.delete(r.id); else m.set(r.id, r.data);
        touched.add(r.coll);
      }
      touched.forEach(emit);
      if (data.length < 500) break;
    }
  } catch (e) { if (isNetErr(e)) markOffline(); } finally { catching = false; }
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") catchUp(); });
  window.addEventListener("online", () => { netOnline = true; netTell(); flush().then(() => catchUp()); });
  window.addEventListener("offline", () => markOffline());
}

const db = {
  /* pull to refresh on a phone: fetch whatever changed since this device last looked */
  refresh: () => flush().then(() => catchUp()),
  watch(coll: string, id: string, cb: (d: Data | null) => void) {
    const k = vkey(coll, id);
    if (!watchers.has(k)) watchers.set(k, new Set());
    watchers.get(k)!.add(cb);
    startRealtime();
    return () => watchers.get(k)!.delete(cb);
  },
  collection(coll: string) {
    return {
      onSnapshot(cb: (s: Snap) => void, onErr?: (e: { code?: string; message?: string }) => void) {
        if (!listeners.has(coll)) listeners.set(coll, new Set());
        listeners.get(coll)!.add(cb);
        (cache.has(coll) ? Promise.resolve() : loadColl(coll))
          .then(() => { cb(snapshot(coll)); startRealtime(); })
          .catch((e) => onErr && onErr({ code: e.code, message: e.message }));
        return () => listeners.get(coll)!.delete(cb);
      },
    };
  },
  doc(path: string) {
    const [coll, id] = splitPath(path);
    return {
      async get(): Promise<Doc> {
        const fromCache = (): Doc => { const d = cache.get(coll)?.get(id); return { id, exists: !!d, data: () => clone(d || {}) }; };
        if (browserOffline() || isPending(coll, id)) return fromCache();
        const { data, error } = await supabase.from("records").select("data").eq("coll", coll).eq("id", id).is("deleted_at", null).maybeSingle();
        if (error) { if (isNetErr(error)) { markOffline(); return fromCache(); } throw error; }
        return { id, exists: !!data, data: () => clone((data?.data as Data) || {}) };
      },
      /* saved through push (above); with no connection the change waits in the outbox and the app carries on */
      async set(obj: Data) {
        const d = clone(obj);
        if (!cache.has(coll)) cache.set(coll, new Map());
        const m = cache.get(coll)!, prev = m.get(id), k = vkey(coll, id);
        m.set(id, d); persist(coll);
        const q = pendingOf(coll, id);
        const later = () => queue({ coll, id, op: "set", data: d, base: prev, known: ver.get(k), at: Date.now() });
        if (browserOffline() || (!netOnline && q)) { markOffline(); later(); return; }
        try {
          await push(coll, id, d, q ? q.base : prev, q ? q.known : ver.get(k));
          if (q) unqueue(coll, id);
          if (!netOnline) { netOnline = true; netTell(); }
        } catch (error) {
          if (isNetErr(error)) { markOffline(); later(); return; }
          if (prev === undefined) m.delete(id); else m.set(id, prev);
          console.error("save failed", coll, id, error);
          throw error;
        }
      },
      // soft delete: the row stays for 30 days with deleted_at set (reads skip it), so Archived › Deleted can restore it
      async delete() {
        const m = cache.get(coll), prev = m?.get(id);
        m?.delete(id);
        const later = () => { queue({ coll, id, op: "delete", at: Date.now() }); emit(coll); };
        if (browserOffline()) { markOffline(); return later(); }
        try { await sendDelete(coll, id); unqueue(coll, id); }
        catch (error) {
          if (isNetErr(error)) { markOffline(); return later(); }
          if (m && prev !== undefined) m.set(id, prev);
          throw error;
        }
        emit(coll);
      },
    };
  },
};

/* ---------- trash: soft-deleted records, restorable for 30 days ---------- */
const trash = {
  async list(days = 30) {
    const since = new Date(Date.now() - days * 864e5).toISOString();
    const { data, error } = await supabase.from("records").select("coll,id,data,deleted_at").not("deleted_at", "is", null).gte("deleted_at", since).order("deleted_at", { ascending: false }).limit(300);
    if (error) throw error;
    return (data || []) as { coll: string; id: string; data: Data; deleted_at: string }[];
  },
  async restore(coll: string, id: string) {
    const { data, error } = await supabase.from("records").update({ deleted_at: null }).eq("coll", coll).eq("id", id).select("data,updated_at").maybeSingle();
    if (error) throw error;
    if (data) seen(coll, id, (data as { updated_at?: string }).updated_at);
    if (data) { if (!cache.has(coll)) cache.set(coll, new Map()); cache.get(coll)!.set(id, data.data as Data); emit(coll); }
    return (data?.data as Data) || null;
  },
  async purgeOlder(days = 30) {
    const before = new Date(Date.now() - days * 864e5).toISOString();
    await supabase.from("records").delete().not("deleted_at", "is", null).lt("deleted_at", before);
  },
};

/* ---------- assistant: one conversation turn through the `assistant` Edge Function ----------
   With onText the answer streams: the function is called with fetch (as supabase-js would: the user's token and the
   project key) and the text is handed on as it arrives. If streaming fails before any text has arrived, the turn is
   asked again the plain way. An older function that doesn't stream simply answers in JSON, which is used as it is. */
type TurnBody = { messages: unknown[]; tools: unknown[] };
const assistant = {
  async turn(body: TurnBody, onText?: (text: string) => void) {
    if (onText) {
      const r = await streamTurn(body, onText);
      if (r) return r;
    }
    return invokeTurn(body);
  },
};
/* null means "try the plain way" */
async function streamTurn(body: TurnBody, onText: (text: string) => void) {
  let texted = false;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return null;
    const res = await fetch(supabaseUrl.replace(/\/+$/, "") + "/functions/v1/assistant", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, apikey: supabaseKey, "content-type": "application/json", accept: "text/event-stream" },
      body: JSON.stringify({ ...body, stream: true }),
    });
    const type = res.headers.get("content-type") || "";
    if (type.includes("application/json")) {
      // the function's own error (sign-in, daily limit, input), or an older function's whole answer
      const j = await res.json().catch(() => null);
      if (j?.error) return { error: String(j.error), code: j.code || "error" };
      return j?.content ? j : null;
    }
    if (!res.ok || !res.body || !type.includes("text/event-stream")) return null;
    return await readTurn(res.body, (t) => { texted = true; onText(t); });
  } catch (e) {
    if (!texted) return null;
    return { error: (e as Error)?.message || "The assistant stopped part-way.", code: (e as StreamError)?.code || "error" };
  }
}
async function invokeTurn(body: TurnBody) {
  const { data, error } = await supabase.functions.invoke("assistant", { body });
  if (error) {
    let msg = "The assistant isn't reachable. Check the connection, or that the assistant function is deployed.", code = "error";
    /* say which failure it was: the function's own error, not deployed (404 from Supabase), or a failure before it could answer */
    try {
      const ctx = (error as unknown as { context?: Response }).context, st = ctx?.status;
      const j = ctx ? await ctx.json().catch(() => null) : null;
      if (j?.error) { msg = j.error; code = j.code || code; }
      else if (st === 404) { msg = "The assistant function isn't deployed. Deploy it with: supabase functions deploy assistant"; code = "config"; }
      else if (st) msg = `The assistant failed before it could answer (${st}${j?.message ? ": " + j.message : ""}). Check its logs in Supabase › Edge Functions.`;
    } catch { /* keep the generic message */ }
    return { error: msg, code };
  }
  return data;
}

/* ---------- AI (Edge Function "ai" holds the Anthropic key) ---------- */
async function blobToB64(b: Blob): Promise<{ media_type: string; data: string }> {
  const buf = new Uint8Array(await b.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { media_type: b.type || "image/jpeg", data: btoa(s) };
}
type SampleOpts = { modelTier?: "quick" | "default" | "deep"; images?: Blob[]; cache?: boolean; json?: boolean };
async function callAI(prompt: string, o: SampleOpts = {}) {
  const images = o.images ? await Promise.all(o.images.map(blobToB64)) : undefined;
  const { data, error } = await supabase.functions.invoke("ai", { body: { prompt, tier: o.modelTier || "default", images, json: !!o.json } });
  if (error) {
    /* say why, so a failed capture can tell the owner (app.js aiWhy): offline, network, timeout, or the function's own code (rate, upstream) */
    let msg = error.message || "AI call failed", code = "ai_error";
    const ctx = (error as { context?: Response }).context;
    if ((error as { name?: string }).name === "FunctionsFetchError") code = typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "network";
    else if (ctx && (ctx.status === 504 || ctx.status === 546)) code = "timeout";
    else if (ctx && typeof ctx.json === "function") {
      try { const b = (await ctx.json()) as { error?: string; code?: string }; if (b?.error) msg = String(b.error); if (b?.code) code = String(b.code); } catch { /* not JSON */ }
    }
    const e = new Error(msg) as Error & { code?: string }; e.code = code; throw e;
  }
  return { text: String((data as { text?: string })?.text || "") };
}
export function firstJson(t: string): unknown {
  const s = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const a = s.search(/[[{]/);
  if (a < 0) return null;
  const open = s[a], close = open === "{" ? "}" : "]";
  let depth = 0, inStr = false, esc = false;
  for (let i = a; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) { try { return JSON.parse(s.slice(a, i + 1)); } catch { return null; } }
  }
  return null;
}
const sample = Object.assign(
  (prompt: string, o?: SampleOpts) => callAI(prompt, o),
  {
    json: async (prompt: string, o?: SampleOpts) => firstJson((await callAI(prompt + "\n\nReply with the JSON only.", { ...o, json: true })).text),
    limits: async () => ({ images: true }),
  },
);

/* ---------- assets (Supabase Storage, private bucket "images") ---------- */
const signed = new Map<string, string>();
let uid = "";
const assetPath = (id: string) => `${uid}/${id}`;
async function signMany(ids: string[]) {
  const need = ids.filter((id) => id && !signed.has(id));
  for (let i = 0; i < need.length; i += 100) {
    const chunk = need.slice(i, i + 100);
    const { data } = await supabase.storage.from("images").createSignedUrls(chunk.map(assetPath), 60 * 60 * 24 * 7);
    (data || []).forEach((r, k) => { if (r.signedUrl) signed.set(chunk[k], r.signedUrl); });
  }
}
(window as unknown as { tabulaAssetUrl: (id: string) => string }).tabulaAssetUrl = (id: string) => {
  if (!id) return "";
  const u = signed.get(id);
  if (u) return u;
  signMany([id]).then(() => {
    if (signed.has(id)) document.querySelectorAll<HTMLImageElement>(`img[data-aid="${CSS.escape(id)}"]`).forEach((im) => (im.src = signed.get(id)!));
    const w = window as unknown as { paintContent?: () => void };
    clearTimeout((window as unknown as { _tabSign?: number })._tabSign);
    (window as unknown as { _tabSign?: number })._tabSign = window.setTimeout(() => w.paintContent && w.paintContent(), 300);
  });
  return "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
};
const assets = {
  async upload(blob: Blob) {
    const id = crypto.randomUUID() + (blob.type === "image/png" ? ".png" : ".jpg");
    const { error } = await supabase.storage.from("images").upload(assetPath(id), blob, { contentType: blob.type || "image/jpeg", upsert: false });
    if (error) throw error;
    await signMany([id]);
    return { id };
  },
  async uploadFile(file: File) {
    const ext = (file.name.match(/\.[A-Za-z0-9]{1,8}$/) || [""])[0].toLowerCase();
    const id = crypto.randomUUID() + ext;
    const { error } = await supabase.storage.from("images").upload(assetPath(id), file, { contentType: file.type || "application/octet-stream", upsert: false });
    if (error) throw error;
    await signMany([id]);
    return { id };
  },
  /** a voice note's piece of audio (src/voice.ts): stored like any file, named with its own extension */
  async uploadAudio(blob: Blob, ext: string) {
    const id = crypto.randomUUID() + "." + (ext || "m4a");
    const { error } = await supabase.storage.from("images").upload(assetPath(id), blob, { contentType: blob.type || "audio/mp4", upsert: false });
    if (error) throw error;
    return { id };
  },
  /** a link to play a stored file (for a week), or, given a file name, one that downloads it under that name (for an hour) */
  async url(id: string, download?: string) {
    if (download) {
      const { data } = await supabase.storage.from("images").createSignedUrl(assetPath(id), 60 * 60, { download });
      return data?.signedUrl || "";
    }
    await signMany([id]);
    return signed.get(id) || "";
  },
  async delete(id: string) { await supabase.storage.from("images").remove([assetPath(id)]); signed.delete(id); },
  /** the stored bytes, e.g. to read a shared photo's EXIF date (src/exif.ts) */
  async read(id: string) { const { data, error } = await supabase.storage.from("images").download(assetPath(id)); if (error) throw error; return data as Blob; },
};

/* ---------- voice notes: a stored piece of audio into words (supabase/functions/transcribe) ----------
   Always resolves: { ok: true, text } or { ok: false, reason } ("offline" when the function can't be reached). The function keeps
   working after the app hangs up and keeps the words beside the audio, so asking again later costs nothing. */
type Words = { ok: true; text: string } | { ok: false; reason: string };
async function transcribe(aid: string, o: { secs?: number; words?: string[]; before?: string } = {}): Promise<Words> {
  if (!uid) return { ok: false, reason: "signin" };
  try {
    const { data, error } = await supabase.functions.invoke("transcribe", { body: { path: assetPath(aid), secs: o.secs, words: o.words, before: o.before } });
    if (error) return { ok: false, reason: isNetErr(error) || navigator.onLine === false ? "offline" : "upstream" };
    return (data && typeof data === "object" ? data : { ok: false, reason: "upstream" }) as Words;
  } catch (e) {
    return { ok: false, reason: isNetErr(e) || navigator.onLine === false ? "offline" : "upstream" };
  }
}
(window as unknown as { tabulaTranscribe: typeof transcribe }).tabulaTranscribe = transcribe;
/** whether the speech key is set on the server (true / false), or null when that can't be told */
async function transcribeKey(): Promise<boolean | null> {
  if (!uid) return null;
  try {
    const { data, error } = await supabase.functions.invoke("transcribe", { body: { op: "status" } });
    return error || !data ? null : !!(data as { key?: boolean }).key;
  } catch { return null; }
}
(window as unknown as { tabulaTranscribeKey: typeof transcribeKey }).tabulaTranscribeKey = transcribeKey;

/* ---------- downloads ---------- */
const downloads = {
  async save({ filename, data }: { filename: string; data: string | Blob | ArrayBuffer | ArrayBufferView }) {
    const blob = data instanceof Blob ? data : new Blob([data as BlobPart]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return { status: "saved" as const };
  },
};

/* ---------- dictation (browser speech recognition) ----------
   iPhone Safari rarely marks a result "final" and often repeats earlier results in each event, so the old code, which kept only
   final results, lost everything said before Stop. Here every event is read from the start of the session, results the browser
   finished are handed on as they arrive, and whatever is still unfinished is handed on when you stop (or when the browser ends
   the session). Errors are reported, not swallowed. */
export function makeDictation() {
  const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
  if (!Ctor) return null;
  const Make = Ctor;
  type Res = { isFinal: boolean; 0: { transcript: string } };
  type SpeechRec = { continuous: boolean; interimResults: boolean; lang: string; start(): void; stop(): void;
    onresult: ((e: { resultIndex: number; results: ArrayLike<Res> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
  let rec: SpeechRec | null = null, want = false, stopped = false, done = 0, pending = "", flushed = "";
  const cbs = { partial: [] as ((x: { text: string }) => void)[], final: [] as ((x: { text: string }) => void)[], state: [] as ((x: { state: string }) => void)[], error: [] as ((x: { code: string }) => void)[] };
  const setState = (state: string) => cbs.state.forEach((f) => f({ state }));
  const fail = (code: string) => cbs.error.forEach((f) => f({ code }));
  const commit = (text: string) => { const t = text.trim(); if (t) cbs.final.forEach((f) => f({ text: t })); };
  // hand on what is still unfinished, so Stop never throws words away
  const flush = () => { const t = pending; pending = ""; cbs.partial.forEach((f) => f({ text: "" })); commit(t); return t.trim(); };
  // after Stop the browser may still deliver the words we already handed on; skip those and keep only what is new
  const commitResult = (text: string) => {
    const t = text.trim();
    if (stopped && flushed) {
      if (t === flushed) { flushed = ""; return; }
      if (t.startsWith(flushed)) { const rest = t.slice(flushed.length); flushed = ""; commit(rest); return; }
    }
    commit(t);
  };
  /* Keep the screen awake while listening, so the phone does not lock mid-sentence. A web page cannot listen once the phone is
     locked (the browser stops the microphone), so when the page is hidden we keep what was said, wait, and listen again when it
     is shown; if the browser will not restart on its own, the person is told and taps Dictate again. */
  type Lock = { release(): Promise<void> };
  let lock: Lock | null = null, sleeping = false, resuming = false, watching = false;
  const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
  const holdAwake = async () => {
    try {
      const wl = (navigator as unknown as { wakeLock?: { request(t: "screen"): Promise<Lock> } }).wakeLock;
      if (wl && !lock) lock = await wl.request("screen");
    } catch { lock = null; }
  };
  const letGo = () => { const l = lock; lock = null; try { l?.release().catch(() => {}); } catch { /* ignore */ } };
  const onVisibility = () => {
    if (!want || !rec) return;
    if (hidden()) {
      // the screen locked or the app went away: hand on the words so far and stop quietly
      stopped = true; flushed = flush(); sleeping = true; lock = null;
      try { rec.stop(); } catch { /* ignore */ }
    } else {
      holdAwake();
      if (sleeping) { sleeping = false; resuming = true; stopped = false; flushed = ""; try { begin(); } catch { want = false; stopped = true; setState("idle"); fail("interrupted"); } }
    }
  };
  function begin() {
    const r = new Make();
    rec = r;
    r.continuous = true; r.interimResults = true; r.lang = navigator.language || "en-US";
    done = 0;
    r.onresult = (e) => {
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        const x = e.results[i];
        if (i < done) continue;
        if (x.isFinal && i === done) { commitResult(x[0].transcript); done = i + 1; }
        else if (!x.isFinal) interim += x[0].transcript;
      }
      if (stopped) return;
      resuming = false;
      pending = interim;
      cbs.partial.forEach((f) => f({ text: interim }));
    };
    r.onerror = (e) => {
      // "no-speech" and "aborted" are normal pauses; everything else the person should hear about
      if (e.error === "no-speech" || e.error === "aborted") return;
      // the browser refusing to restart by itself after the screen came back is not a blocked microphone
      const code = resuming && e.error === "not-allowed" ? "interrupted" : e.error;
      want = false; stopped = true; sleeping = false; flush(); letGo(); setState("idle"); fail(code);
    };
    r.onend = () => {
      if (!stopped) flush();
      done = 0;
      if (want && rec) {
        if (sleeping) return; // the screen is off or the app is away: listen again when it is shown
        try { rec.start(); } catch { want = false; letGo(); setState("idle"); }
      } else { letGo(); setState("idle"); }
    };
    r.start();
  }
  return {
    onPartial(f: (x: { text: string }) => void) { cbs.partial.push(f); return () => {}; },
    onFinal(f: (x: { text: string }) => void) { cbs.final.push(f); return () => {}; },
    onState(f: (x: { state: string }) => void) { cbs.state.push(f); return () => {}; },
    onError(f: (x: { code: string }) => void) { cbs.error.push(f); return () => {}; },
    async start() {
      want = true; stopped = false; flushed = ""; done = 0; pending = ""; sleeping = false; resuming = false;
      if (!watching && typeof document !== "undefined") { watching = true; document.addEventListener("visibilitychange", onVisibility); }
      begin();
      holdAwake();
      setState("listening");
    },
    async stop() { want = false; stopped = true; sleeping = false; flushed = flush(); letGo(); try { rec?.stop(); } catch { /* ignore */ } setState("idle"); },
  };
}

/* ---------- Google connection (Edge Functions `google` and `google-callback`) ---------- */
const google = {
  /** check = also try the refresh token, so an ended connection reads as { connected: false, expired: true } */
  async status(check?: boolean) {
    const { data, error } = await supabase.functions.invoke("google", { body: { action: "status", ...(check ? { check: true } : {}) } });
    if (error) throw error;
    return data as { connected: boolean; email: string | null; expired?: boolean };
  },
  async connect() {
    const { data, error } = await supabase.functions.invoke("google", { body: { action: "start", origin: location.origin } });
    if (error || !data?.url) throw error || new Error(data?.error || "Could not start sign-in");
    location.href = data.url;
  },
  async disconnect() {
    const { error } = await supabase.functions.invoke("google", { body: { action: "disconnect" } });
    if (error) throw error;
  },
};
(window as unknown as { tabulaGoogle: typeof google }).tabulaGoogle = google;

/* ---------- fetching a web page for a document (Edge Function `fetch-doc`, which only fetches; src/docText.ts reads it) ---------- */
async function fetchDoc(url: string) {
  const { data, error } = await supabase.functions.invoke("fetch-doc", { body: { url } });
  if (error) return { ok: false, reason: "network" };
  return data as { ok: boolean; reason?: string; finalUrl?: string; contentType?: string; text?: string; base64?: string; truncated?: boolean };
}
(window as unknown as { tabulaFetchDoc: typeof fetchDoc }).tabulaFetchDoc = fetchDoc;

/* looking up places (Edge Function `places`: Google with the owner's key, else OpenStreetMap; src/places.ts reads the answers) */
async function placesApi(body: { op: "search" | "nearby" | "reverse" | "status"; q?: string; lat?: number; lng?: number }) {
  const { data, error } = await supabase.functions.invoke("places", { body });
  if (error) return { ok: false, reason: "network" };
  return data as { ok: boolean; reason?: string; via?: "google" | "osm"; warn?: string; google?: boolean; results?: unknown[] };
}
(window as unknown as { tabulaPlacesApi: typeof placesApi }).tabulaPlacesApi = placesApi;

/* calls to the `google` function's Drive actions; a failure comes back as { ok: false, reason } rather than a thrown error */
async function driveCall<T extends { ok: boolean; reason?: string }>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("google", { body });
  if (error) {
    let reason = "network";
    try { const j = await (error as unknown as { context: Response }).context.json(); reason = j?.code === "scope_missing" || j?.code === "not_connected" || j?.code === "expired" ? j.code : "network"; } catch { /* keep generic */ }
    return { ok: false, reason } as T;
  }
  return data as T;
}
/* a Drive file's name and text for a document (action drive_read); the same answer shape as fetchDoc, plus the file's name */
const driveDoc = (fileId: string) => driveCall<{ ok: boolean; reason?: string; contentType?: string; text?: string; base64?: string; truncated?: boolean; name?: string; modifiedTime?: string }>({ action: "drive_read", fileId });
(window as unknown as { tabulaDriveDoc: typeof driveDoc }).tabulaDriveDoc = driveDoc;

/* keep a file the owner added in their Drive, in a "Second Thoughts" folder (action drive_upload); the link is made from the file id */
async function driveUpload(file: File) {
  if (file.size > DRIVE_DIRECT_MAX) return driveUploadBig(file);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return driveCall<{ ok: boolean; reason?: string; fileId?: string; name?: string; link?: string }>({ action: "drive_upload", name: file.name, mime: file.type, base64: btoa(s) });
}
/* a file over 10 MB is too big to pass through the function: it starts a resumable upload (action drive_upload_start) and the browser
   sends the bytes straight to Drive at the address it gets back, which needs no token */
const DRIVE_DIRECT_MAX = 10 * 1024 * 1024;
async function driveUploadBig(file: File): Promise<{ ok: boolean; reason?: string; fileId?: string; name?: string; link?: string }> {
  const st = await driveCall<{ ok: boolean; reason?: string; uploadUrl?: string }>({ action: "drive_upload_start", name: file.name, mime: file.type, size: file.size, origin: location.origin });
  if (!st?.ok || !st.uploadUrl) return { ok: false, reason: st?.reason || "network" };
  try {
    const r = await fetch(st.uploadUrl, { method: "PUT", headers: { "content-type": file.type || "application/octet-stream" }, body: file });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.id) return { ok: false, reason: r.status === 403 ? "no_access" : "network" };
    return { ok: true, fileId: j.id, name: j.name, link: "https://drive.google.com/file/d/" + j.id + "/view" };
  } catch {
    return { ok: false, reason: "network" };
  }
}
(window as unknown as { tabulaDriveUpload: typeof driveUpload }).tabulaDriveUpload = driveUpload;

/* Calendar and mail for the app's existing "connector" hooks (S.mcp): same shape as an MCP client,
   backed by the `google` Edge Function. Servers named here are what the app looks for. */
async function gcall(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("google", { body });
  if (error) {
    let code = "error";
    try { const j = await (error as unknown as { context: Response }).context.json(); code = j?.code === "not_connected" ? "server_not_connected" : j?.code === "expired" ? "google_expired" : j?.code === "scope_missing" ? "scope_missing" : j?.error || code; } catch { /* keep generic */ }
    throw { code, message: code };
  }
  return data;
}
const googleMcp = {
  async listTools() {
    const st = await google.status();
    return { servers: st.connected ? [{ server: "Google Calendar" }, { server: "Gmail" }, { server: "Google Contacts" }] : [] };
  },
  async describeTool() { return null; },
  async callTool(server: string, tool: string, input: Record<string, unknown>) {
    if (server === "Google Calendar") return { payload: await gcall({ action: "calendar", op: tool, params: input }) };
    if (server === "Gmail" && tool === "search_messages") return { payload: await gcall({ action: "gmail", q: input.q, max: input.max, bodyMax: input.bodyMax }) };
    if (server === "Gmail" && tool === "list_threads") return { payload: await gcall({ action: "gmail_threads", op: "list", q: input.q, max: input.max, pageToken: input.pageToken }) };
    if (server === "Gmail" && tool === "get_threads") return { payload: await gcall({ action: "gmail_threads", op: "get", ids: input.ids, bodyMax: input.bodyMax }) };
    if (server === "Gmail" && tool === "person_lookup") return { payload: await gcall({ action: "person_lookup", name: input.name, email: input.email }) };
    if (server === "Google Contacts" && tool === "list") return { payload: await gcall({ action: "contacts" }) };
    throw { code: "server_not_connected", message: "No such connector" };
  },
};

/* ---------- install ---------- */
export async function installPlatform() {
  // the session on the device, not a call to the server, so the app opens with no connection (src/offline.ts storedUserId)
  const { data } = await supabase.auth.getSession();
  uid = data.session?.user.id || storedUserId();
  local = idbStore(uid);
  outbox = (await local.get<Pending[]>("outbox")) || [];
  netTell();
  if (outbox.length) setTimeout(() => flush(), 3000);
  setInterval(() => { if (outbox.length || stale.size) flush(); }, 30000);
  const caps: Record<string, unknown> = {
    db, sample, assets, downloads, trash, assistant,
    dictation: makeDictation(),
    mcp: googleMcp, // Google Calendar and Gmail through the `google` Edge Function; Evernote not connected yet
  };
  // settings that follow the owner across devices (src/prefs.ts); the raw db, so these quiet saves show no progress pill
  installPrefs(db);
  const wrapped = instrument(caps); // tap feedback and progress (src/busy.ts) count saves, deletes and AI calls
  (window as unknown as { claude: { use: (n: string) => Promise<unknown> } }).claude = {
    use: async (n: string) => wrapped[n] ?? null,
  };
  // pre-sign image URLs once the images collection is known
  db.collection("imgs").onSnapshot((s) => {
    const ids = s.docs.map((d) => (d.data() as { aid?: string }).aid).filter(Boolean) as string[];
    signMany(ids).then(() => { const w = window as unknown as { paintContent?: () => void; S?: { ready?: boolean } }; if (w.S?.ready && w.paintContent) w.paintContent(); });
  });
}

/* for the tests only (src/platform.db.test.ts) */
export const _testing = {
  db, cache, ver, stale, flush,
  get outbox() { return outbox; },
  reset(store: Store = memStore()) { local = store; outbox = []; stale.clear(); netOnline = true; },
};
