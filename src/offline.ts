/* Offline editing (roadmap Phase 4).

   - A local copy: every collection the app has loaded is kept on the device (IndexedDB, one database per account), so the app
     opens and reads with no connection.
   - Queued edits: a save or delete made with no connection is kept in an outbox on the device and sent when the connection
     comes back, through the same version check and merge as any save (src/platform.ts), so another device's edits are kept.
   - Status: the app is told (`tabula:net`) whether it is offline and how many changes are waiting, for the quiet status pill.

   The pieces here are small and testable; src/platform.ts wires them into the database adapter. */

export type Data = Record<string, unknown>;

/** a change made while it couldn't reach the database. `base` and `known` are what this device knew of the record before the
 *  first unsent change (its data and its database version), so sending it later merges with anything saved elsewhere since. */
export type Pending = { coll: string; id: string; op: "set" | "delete"; data?: Data; base?: Data; known?: string; at: number };

export const pkey = (coll: string, id: string) => coll + "/" + id;

/** add a change to the outbox. A later change to the same record replaces the earlier one but keeps its base and version,
 *  since the database has seen neither. A delete after a set is just a delete; a set after a delete brings the record back. */
export function enqueue(list: Pending[], p: Pending): Pending[] {
  const k = pkey(p.coll, p.id), i = list.findIndex((x) => pkey(x.coll, x.id) === k);
  if (i < 0) return [...list, p];
  const old = list[i];
  const next: Pending = { ...p, base: old.base, known: old.known };
  return [...list.slice(0, i), next, ...list.slice(i + 1)];
}

/** did this fail because the database couldn't be reached (rather than refusing the change)? */
export function isNetErr(e: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  if (!e || typeof e !== "object") return false;
  const x = e as { name?: string; message?: string; code?: string; status?: number };
  if (x.name === "TypeError" || x.name === "FunctionsFetchError" || x.name === "AuthRetryableFetchError") return true;
  // supabase-js turns a failed fetch into { message: "TypeError: Failed to fetch", code: "" }; Safari says "Load failed"
  return !x.code && /failed to fetch|load failed|networkerror|network request failed|fetch failed|network connection was lost/i.test(String(x.message || ""));
}

/* ---------- storage on the device ---------- */
export type Store = {
  get<T>(k: string): Promise<T | undefined>;
  set(k: string, v: unknown): Promise<void>;
  del(k: string): Promise<void>;
  clear(): Promise<void>;
};

/** for tests, and where IndexedDB isn't there (private mode in some browsers): nothing outlives the page */
export function memStore(): Store {
  const m = new Map<string, unknown>();
  return {
    async get<T>(k: string) { return m.get(k) as T | undefined; },
    async set(k, v) { m.set(k, v); },
    async del(k) { m.delete(k); },
    async clear() { m.clear(); },
  };
}

const DB_PREFIX = "st-local-";
/** one IndexedDB database per account, one key-value store in it */
export function idbStore(account: string): Store {
  if (typeof indexedDB === "undefined" || !account) return memStore();
  let dbp: Promise<IDBDatabase> | null = null;
  const open = () => (dbp ||= new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open(DB_PREFIX + account, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  }));
  const run = <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest | void) => open().then((db) => new Promise<T>((res, rej) => {
    const t = db.transaction("kv", mode), s = t.objectStore("kv"), q = f(s);
    t.oncomplete = () => res((q ? q.result : undefined) as T);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
  return {
    get: <T,>(k: string) => run<T | undefined>("readonly", (s) => s.get(k)).catch(() => undefined),
    set: (k, v) => run<void>("readwrite", (s) => { s.put(v, k); }).catch((e) => console.warn("local copy not saved", k, e)),
    del: (k) => run<void>("readwrite", (s) => { s.delete(k); }).catch(() => {}),
    clear: () => run<void>("readwrite", (s) => { s.clear(); }).catch(() => {}),
  };
}

/** sign-out: remove every account's local copy from this device */
export async function forgetAll(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const dbs = (await (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }).databases?.()) || [];
    await Promise.all(dbs.filter((d) => d.name && d.name.startsWith(DB_PREFIX)).map((d) => new Promise<void>((res) => {
      const r = indexedDB.deleteDatabase(d.name!); r.onsuccess = r.onerror = r.onblocked = () => res();
    })));
  } catch { /* nothing to remove */ }
}

/** the signed-in account's id from the session supabase-js keeps in localStorage, for opening the app with no connection
 *  after the access token has run out (it can't be refreshed until the connection is back) */
export function storedUserId(ls: Pick<Storage, "length" | "key" | "getItem"> | undefined = typeof localStorage !== "undefined" ? localStorage : undefined): string {
  if (!ls) return "";
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i) || "";
    if (!/^sb-.+-auth-token$/.test(k)) continue;
    try { const s = JSON.parse(ls.getItem(k) || "null"); const id = s?.user?.id || s?.currentSession?.user?.id; if (id) return String(id); } catch { /* not a session */ }
  }
  return "";
}

/* ---------- status ---------- */
export type NetState = { online: boolean; waiting: number; syncing: boolean };
/** the status pill's words, or "" when there is nothing to say */
export function netWords(s: NetState): string {
  const n = s.waiting, ch = n === 1 ? "1 change" : n + " changes";
  if (!s.online) return n ? "Offline · " + ch + " waiting" : "Offline";
  if (n) return s.syncing ? "Syncing " + ch + "…" : ch + " waiting to sync";
  return "";
}
