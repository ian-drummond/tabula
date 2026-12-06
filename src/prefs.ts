/*
  Settings that follow the owner from device to device (the priority cap, when the Inbox was last opened, Today's block
  layout, Leave in Needs a look, the swipe actions, where completed tasks go, the morning and evening notifications' times and the badge). Each one is still kept in localStorage under its old key, so the app
  reads it at once, offline too; this module also keeps it in one record, `meta/prefs`, and copies changes both ways.

  The record holds one field per setting, { key: { v: value, t: when it was set } }, so the database's own field-by-field
  merge (src/merge.ts) never sees two devices' different settings as one clash. Here too merging goes key by key and the
  later setting wins. A value of null means the setting was cleared.
  Appearance (theme, text size …) stays per device on purpose, like a phone's own display settings.
*/

export const SYNCED_KEYS = ["bj_prio_cap", "bj_inbox_seen", "bj_dash", "bj_tglook_ok", "bj_swipe_cfg", "bj_done", "bj_notify_morning", "bj_notify_evening", "bj_notify_badge", "bj_reflect", "bj_review"] as const;
export type PrefKey = (typeof SYNCED_KEYS)[number];
export type Prefs = { v: Record<string, string | null>; t: Record<string, number> };

const STAMPS = "bj_prefs_t"; // when each synced key was last set on this device
const PATH = "meta/prefs";
export const EVENT = "tabula:prefs"; // fired with { keys } when another device's settings were taken in

const isKey = (k: string): k is PrefKey => (SYNCED_KEYS as readonly string[]).includes(k);
export const emptyPrefs = (): Prefs => ({ v: {}, t: {} });

/** A stored record, or anything else, as a clean Prefs (unknown keys and bad values dropped). */
export function readPrefs(x: unknown): Prefs {
  const out = emptyPrefs();
  const o = (x && typeof x === "object" ? x : {}) as Record<string, { v?: unknown; t?: unknown } | undefined>;
  for (const k of SYNCED_KEYS) {
    const e = o[k];
    if (!e || typeof e !== "object" || typeof e.t !== "number" || !isFinite(e.t)) continue;
    if (e.v !== null && typeof e.v !== "string") continue;
    out.v[k] = e.v; out.t[k] = e.t;
  }
  return out;
}

/** The record as stored: one field per setting. */
export function toRecord(p: Prefs): Record<string, { v: string | null; t: number }> {
  const out: Record<string, { v: string | null; t: number }> = {};
  for (const k of SYNCED_KEYS) if (p.t[k] !== undefined) out[k] = { v: p.v[k] ?? null, t: p.t[k] };
  return out;
}

/** Key by key, the later setting wins; on a tie `b` (the stored record) wins, so every device settles on the same value. */
export function mergePrefs(a: Prefs, b: Prefs): Prefs {
  const out = emptyPrefs();
  for (const k of SYNCED_KEYS) {
    const ta = a.t[k], tb = b.t[k];
    if (ta === undefined && tb === undefined) continue;
    const useA = tb === undefined || (ta !== undefined && ta > tb);
    out.v[k] = useA ? a.v[k] : b.v[k];
    out.t[k] = useA ? ta! : tb!;
  }
  return out;
}

/** The keys whose value differs between two Prefs. */
export function changedKeys(before: Prefs, after: Prefs): PrefKey[] {
  return SYNCED_KEYS.filter((k) => (before.v[k] ?? null) !== (after.v[k] ?? null));
}

/* ---------- this device ---------- */
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type DocApi = { get(): Promise<{ exists: boolean; data: () => Record<string, unknown> }>; set(d: Record<string, unknown>): Promise<void> };
export type PrefsDb = { doc(path: string): DocApi; watch?(coll: string, id: string, cb: (data: Record<string, unknown> | null) => void): void };

function safeStore(): Store | null { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } }

/** What this device holds now. A key it has but never stamped (set before syncing existed) counts as very old (1), so any
    setting made since on another device wins over it, and it is still offered where the record has none. */
export function localPrefs(store: Store | null = safeStore()): Prefs {
  const out = emptyPrefs();
  if (!store) return out;
  let stamps: Record<string, unknown> = {};
  try { stamps = JSON.parse(store.getItem(STAMPS) || "{}") || {}; } catch { /* start again */ }
  for (const k of SYNCED_KEYS) {
    const v = store.getItem(k), t = stamps[k];
    if (typeof t === "number") { out.v[k] = v; out.t[k] = t; } else if (v !== null) { out.v[k] = v; out.t[k] = 1; }
  }
  return out;
}

function writeLocal(p: Prefs, store: Store | null) {
  if (!store) return;
  try {
    for (const k of SYNCED_KEYS) {
      if (p.t[k] === undefined) continue;
      const v = p.v[k];
      if (v === null || v === undefined) store.removeItem(k); else store.setItem(k, v);
    }
    store.setItem(STAMPS, JSON.stringify(p.t));
  } catch { /* private mode: settings last for this visit only */ }
}

let db: PrefsDb | null = null;
let store: Store | null = null;
let pushTimer: ReturnType<typeof setTimeout> | undefined;

function takeIn(remote: Prefs, notify: boolean) {
  const before = localPrefs(store), after = mergePrefs(before, remote);
  writeLocal(after, store);
  const keys = changedKeys(before, after);
  if (notify && keys.length && typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: { keys } }));
  return after;
}

/** Read the record, merge it with this device's settings, and save the result if this device had anything newer. */
async function sync() {
  if (!db) return;
  const d = await db.doc(PATH).get();
  const remote = readPrefs(d.exists ? d.data() : null);
  const merged = takeIn(remote, true);
  const body = JSON.stringify(toRecord(merged));
  if (body === JSON.stringify(toRecord(remote))) return;
  await db.doc(PATH).set(toRecord(merged));
}

/** Change a synced setting (null clears it). Saved on this device at once and in the record a moment later. */
export function setPref(key: string, value: string | null, now = Date.now()) {
  const s = store || safeStore();
  if (!isKey(key)) { try { if (value === null) s?.removeItem(key); else s?.setItem(key, value); } catch { /* keep as is */ } return; }
  const p = localPrefs(s);
  p.v[key] = value; p.t[key] = Math.max(now, (p.t[key] || 0) + 1);
  writeLocal(p, s);
  if (!db) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { sync().catch(() => { /* offline: tried again when the app comes back */ }); }, 400);
}

/** Start syncing: once at start, when another device saves the record, and when this device comes back. */
export async function installPrefs(d: PrefsDb | null, s: Store | null = safeStore()) {
  db = d; store = s;
  if (!db) return;
  db.watch?.("meta", "prefs", (data) => { if (data) takeIn(readPrefs(data), true); });
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync().catch(() => {}); });
    window.addEventListener("online", () => { sync().catch(() => {}); });
  }
  try { await sync(); } catch { /* offline: this device's own settings stand until it reconnects */ }
}

/* for the tests only */
export const _testing = { reset() { db = null; store = null; clearTimeout(pushTimer); }, sync };
