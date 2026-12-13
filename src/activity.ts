// The day's activity log (owner, 2026-12-09: a day should read like a log "to see what you did that day… and also maybe a log of
// what you did in the app. Like did you add any documents did you create a new people? Did you update any information").
// Every save through `save()` in app.js passes here with what was stored before, so the app keeps one small list per day of what
// was added, changed (which fields), finished, archived, confirmed or dismissed. Saves nobody asked for (sweeps, background
// reading) are marked `by: "app"` and shown only as a count. The list is kept from the day this was built; older days are filled in
// by `backfill` from what records already carry (when each was made), since the app never kept a history of edits.
// This module has no I/O: app.js stores each day as `meta/act-<day>` and draws the Day page's "In the app".

export type ActVerb = "add" | "edit" | "done" | "undone" | "archive" | "restore" | "confirm" | "dismiss";

export interface Act {
  /** when (ms) */
  t: number;
  /** collection: items, people, orgs, places, imgs, ties, households, tags, caps, props */
  c: string;
  id: string;
  a: ActVerb;
  /** the fields changed, for an edit */
  f?: string[];
  /** its kind, for items (task, event, note, document) */
  k?: string;
  /** its name when it was saved; never kept for a sensitive record */
  n?: string;
  /** made by the app on its own (a sweep, background reading), not by a tap */
  by?: "app";
}

export type Rec = Record<string, unknown> & { id?: string };

/** Fields that change by themselves or only mirror others: never a change worth listing. */
const QUIET = new Set([
  "updated", "created", "loggedAt", "logged", "colls", "version", "rev", "ver", "v", "at", "seen", "seenAt", "hydr",
  "ai", "aiAt", "mined", "minedAt", "proc", "procAt", "retitled", "titleBy", "scan", "scanAt", "fit", "fitAt", "lastSeen",
  "carryAck", "history", "enriched", "enrichedAt", "rehydrated", "src",
  /* a voice note works itself out piece by piece (src/voice.ts) */
  "pieces", "workBy", "workAt", "transcript", "cleanAt", "cleanN", "host",
]);
const quiet = (k: string) => k.startsWith("_") || QUIET.has(k);

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Which fields differ between what was stored and what is being saved (noise left out). */
export function changedFields(before: Rec | null | undefined, after: Rec): string[] {
  const b = before || {}, out: string[] = [];
  for (const k of new Set([...Object.keys(b), ...Object.keys(after)])) {
    if (k === "id" || quiet(k)) continue;
    const x = b[k], y = after[k];
    // an empty value and a missing one are the same thing
    const empty = (v: unknown) => v == null || v === "" || (Array.isArray(v) && !v.length);
    if (empty(x) && empty(y)) continue;
    if (!same(x, y)) out.push(k);
  }
  return out.sort();
}

const nameOf = (o: Rec): string => {
  if (o.sensitive) return "";
  const s = String(o.text ?? o.name ?? o.title ?? o.desc ?? "").trim();
  return s.length > 60 ? s.slice(0, 57).trimEnd() + "…" : s;
};

/** What one save did, or null when nothing worth logging changed. `before` is the record as last stored (null: it is new). */
export function classify(c: string, before: Rec | null | undefined, after: Rec): Omit<Act, "t" | "by"> | null {
  const id = String(after.id || "");
  if (!id) return null;
  const base = { c, id, ...(c === "items" && after.kind ? { k: String(after.kind) } : {}), ...(nameOf(after) ? { n: nameOf(after) } : {}) };
  // the Inbox: only the owner's answer counts (new proposals are the app's reading, already shown in the Inbox)
  if (c === "props") {
    const was = before ? String(before.status || "pending") : "pending", now = String(after.status || "pending");
    if (was === now || now === "pending") return null;
    if (now === "accepted" || now === "done" || now === "applied") return { ...base, a: "confirm" };
    if (now === "rejected" || now === "dismissed") return { ...base, a: "dismiss" };
    return null;
  }
  if (!before) return after.deleted_at || after.archivedAt ? null : { ...base, a: "add" };
  const gone = (o: Rec) => !!(o.deleted_at || o.archivedAt);
  if (!gone(before) && gone(after)) return { ...base, a: "archive" };
  if (gone(before) && !gone(after)) return { ...base, a: "restore" };
  if (gone(after)) return null;
  if (c === "items" && after.kind === "task" && before.status !== after.status) {
    if (after.status === "done") return { ...base, a: "done" };
    if (before.status === "done") return { ...base, a: "undone" };
  }
  const f = changedFields(before, after).filter((k) => !(c === "items" && k === "status"));
  return f.length ? { ...base, a: "edit", f } : null;
}

export const MAX_PER_DAY = 600;

/** Adds one entry to a day's list. Edits of the same record fold into one line (fields joined); an edit right after the same
 *  record was added that day folds into the add; doing then undoing cancels out. */
export function addEntry(log: Act[], e: Act): Act[] {
  const L = log.slice();
  if (e.a === "edit") {
    const i = L.findIndex((x) => x.c === e.c && x.id === e.id && (x.a === "add" || x.a === "edit") && !!x.by === !!e.by);
    if (i >= 0) {
      const x = L[i];
      L[i] = { ...x, n: e.n || x.n, ...(x.a === "edit" ? { f: [...new Set([...(x.f || []), ...(e.f || [])])].sort(), t: e.t } : {}) };
      return L;
    }
  }
  if (e.a === "undone" || e.a === "restore") {
    const opp = e.a === "undone" ? "done" : "archive";
    const i = L.findIndex((x) => x.c === e.c && x.id === e.id && x.a === opp);
    if (i >= 0) { L.splice(i, 1); return L; }
  }
  L.push(e);
  return L.length > MAX_PER_DAY ? L.slice(L.length - MAX_PER_DAY) : L;
}

/** One list from two copies of the same day (the stored one and this device's): one entry per record and verb, the later one
 *  kept, an edit's fields joined. */
export function mergeLogs(a: Act[], b: Act[]): Act[] {
  const key = (x: Act) => x.c + "|" + x.id + "|" + x.a + "|" + (x.by || "");
  const seen = new Map<string, Act>();
  for (const x of [...(a || []), ...(b || [])]) {
    if (!x || !x.id) continue;
    const k = key(x), o = seen.get(k);
    if (!o) { seen.set(k, x); continue; }
    const [old, nw] = o.t > x.t ? [x, o] : [o, x];
    seen.set(k, { ...nw, n: nw.n || old.n, ...(old.f || nw.f ? { f: [...new Set([...(old.f || []), ...(nw.f || [])])].sort() } : {}) });
  }
  return [...seen.values()].sort((x, y) => x.t - y.t).slice(-MAX_PER_DAY);
}

const pad = (n: number) => String(n).padStart(2, "0");
/** The local day of a moment. */
export const dayOfMs = (t: number) => { const d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };

/** When a record was made, if it says: `created` (ms), else `loggedAt` (local ISO). */
export function madeAt(o: Rec): number | null {
  const c = o.created;
  if (typeof c === "number" && c > 0) return c;
  if (typeof c === "string" && /^\d{4}-\d\d-\d\d/.test(c)) { const t = Date.parse(c); if (!isNaN(t)) return t; }
  const l = o.loggedAt;
  if (typeof l === "string" && /^\d{4}-\d\d-\d\dT/.test(l)) { const t = Date.parse(l); if (!isNaN(t)) return t; }
  return null;
}

/** What can still be told about a day the log didn't cover: records made that day, and tasks finished that day. */
export function backfill(day: string, cols: Record<string, Rec[] | undefined>, doneDay?: (it: Rec) => string): Act[] {
  const out: Act[] = [];
  for (const [c, L] of Object.entries(cols)) {
    for (const o of L || []) {
      if (!o || !o.id || o.deleted_at) continue;
      const t = madeAt(o);
      if (t != null && dayOfMs(t) === day) out.push({ t, c, id: String(o.id), a: "add", ...(c === "items" && o.kind ? { k: String(o.kind) } : {}), ...(nameOf(o) ? { n: nameOf(o) } : {}) });
      if (c === "items" && o.kind === "task" && o.status === "done" && doneDay && doneDay(o) === day)
        out.push({ t: t ?? 0, c, id: String(o.id), a: "done", k: "task", ...(nameOf(o) ? { n: nameOf(o) } : {}) });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/** The day's own list plus whatever `backfill` knows that the list doesn't (a day the log only partly covered). */
export function withBackfill(log: Act[], filled: Act[]): Act[] {
  const have = new Set((log || []).map((x) => x.c + "|" + x.id + "|" + x.a));
  return mergeLogs(log || [], filled.filter((x) => !have.has(x.c + "|" + x.id + "|" + x.a)));
}

// ---------- words ----------

const NOUN: Record<string, [string, string]> = {
  task: ["task", "tasks"], event: ["event", "events"], note: ["note", "notes"], document: ["document", "documents"],
  people: ["person", "people"], orgs: ["organization", "organizations"], places: ["place", "places"], imgs: ["photo", "photos"], audio: ["voice note", "voice notes"],
  ties: ["relationship", "relationships"], households: ["household", "households"], tags: ["tag", "tags"], colls: ["collection", "collections"],
  caps: ["capture", "captures"], props: ["suggestion", "suggestions"], views: ["view", "views"], item: ["item", "items"],
};
/** The noun for a collection or an item's kind. */
export function noun(c: string, k: string | undefined, n: number): string {
  const w = NOUN[c === "items" ? k || "item" : c] || NOUN.item;
  return n === 1 ? w[0] : w[1];
}

const FIELD: Record<string, string> = {
  text: "title", detail: "notes", date: "day", due: "due date", dueKind: "due date", time: "time", end: "end", start: "start",
  people: "people", events: "events", related: "links", plink: "links", places: "place", whereText: "place", place: "place", tags: "tags",
  sphere: "sphere", star: "priority", list: "list", minutes: "length", remindAt: "reminder", sub: "kind", etype: "kind",
  sensitive: "sensitive", main: "main event", files: "files", doc: "link", summary: "summary", source: "source note", parent: "from",
  rating: "rating", name: "name", akas: "other names", phone: "phone", phones: "phone", email: "email", emails: "email",
  born: "birthday", died: "date of death", dates: "dates", rels: "relationship", rel: "relationship", orgs: "organizations",
  company: "organization", role: "role", addr: "address", address: "address", photoImg: "photo", note: "note", fam: "family",
  ptype: "work or personal", kind: "kind", parentId: "in", lat: "location", lng: "location", desc: "caption", taken: "date taken",
  url: "link", links: "links", social: "links", how: "how you know them", tz: "time zone", status: "status", members: "members",
};
/** A field's name in plain words. */
export const fieldWord = (f: string) => FIELD[f] || f.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
/** A list of changed fields in words, each once, at most `max`. */
export function fieldsText(fs: string[] | undefined, max = 3): string {
  const w = [...new Set((fs || []).map(fieldWord))];
  return w.length > max ? w.slice(0, max).join(", ") + " and " + (w.length - max) + " more" : w.join(", ");
}

export interface Line {
  /** add, edit, … */
  a: ActVerb;
  c: string;
  k?: string;
  /** "Added 2 people" */
  text: string;
  /** the records, newest last, for links */
  ids: string[];
  names: string[];
  /** an edit of one record: the fields in words */
  fields?: string;
  /** an edit's raw field names */
  f?: string[];
}

const VERB: Record<ActVerb, string> = {
  add: "Added", edit: "Updated", done: "Finished", undone: "Reopened", archive: "Archived", restore: "Brought back",
  confirm: "Confirmed", dismiss: "Dismissed",
};

/** The day's list in a few lines, for the Day page: what you added (grouped by kind), what you updated (one line per record with
 *  its fields), then the quieter counts. Tasks finished are left out when `skipDone` (the page lists them already). */
export function summarize(log: Act[], o: { skipDone?: boolean; exists?: (c: string, id: string) => boolean } = {}): { lines: Line[]; quiet: Line[]; byApp: number } {
  const mine = (log || []).filter((x) => !x.by), byApp = (log || []).filter((x) => x.by).length;
  const ok = (x: Act) => !o.exists || o.exists(x.c, x.id);
  const group = (a: ActVerb) => {
    const m = new Map<string, Act[]>();
    for (const x of mine) if (x.a === a && ok(x)) { const k = x.c + "|" + (x.c === "items" ? x.k || "" : ""); m.set(k, [...(m.get(k) || []), x]); }
    return [...m.values()].map((L): Line => {
      const ids = [...new Set(L.map((x) => x.id))], names = ids.map((id) => [...L].reverse().find((x) => x.id === id)?.n || "");
      return { a, c: L[0].c, k: L[0].k, text: VERB[a] + " " + (ids.length === 1 ? names[0] || "1 " + noun(L[0].c, L[0].k, 1) : ids.length + " " + noun(L[0].c, L[0].k, ids.length)), ids, names };
    });
  };
  const ORDER = ["people", "items|document", "places", "orgs", "items|event", "items|task", "items|note", "imgs", "ties", "households", "tags", "caps"];
  const rank = (l: Line) => { const i = ORDER.indexOf(l.c === "items" ? "items|" + (l.k || "") : l.c); return i < 0 ? 99 : i; };
  const adds = group("add").sort((a, b) => rank(a) - rank(b));
  const edits: Line[] = [];
  for (const x of mine) if (x.a === "edit" && ok(x)) {
    const prev = edits.find((l) => l.c === x.c && l.ids[0] === x.id);
    const f = fieldsText(x.f);
    if (prev) { prev.f = [...new Set([...(prev.f || []), ...(x.f || [])])]; prev.fields = fieldsText(prev.f); continue; }
    edits.push({ a: "edit", c: x.c, k: x.k, text: "Updated " + (x.n || "1 " + noun(x.c, x.k, 1)), ids: [x.id], names: [x.n || ""], fields: f, f: [...(x.f || [])] });
  }
  edits.sort((a, b) => rank(a) - rank(b));
  const quietL = (["confirm", "dismiss", "archive", "restore", ...(o.skipDone ? [] : ["done"]), "undone"] as ActVerb[]).flatMap((a) => {
    const L = mine.filter((x) => x.a === a), ids = [...new Set(L.map((x) => x.id))];
    if (!ids.length) return [];
    // archived things are counted by kind, the rest as one count
    if (a === "archive") return group("archive").map((l) => ({ ...l, text: VERB.archive.toLowerCase() + " " + l.ids.length + " " + noun(l.c, l.k, l.ids.length) }));
    const c = L[0].c, k = L.every((x) => x.k === L[0].k) ? L[0].k : undefined;
    return [{ a, c, k, text: VERB[a].toLowerCase() + " " + ids.length + " " + noun(a === "confirm" || a === "dismiss" ? "props" : c, k, ids.length), ids, names: [] } as Line];
  });
  if (quietL.length) quietL[0] = { ...quietL[0], text: quietL[0].text[0].toUpperCase() + quietL[0].text.slice(1) };
  return { lines: [...adds, ...edits], quiet: quietL, byApp };
}

/** The whole day in one plain line ("Added 2 people and 1 document · updated 3 · confirmed 6 suggestions"), for a phone or a
 *  Day log row. */
export function oneLine(log: Act[]): string {
  const s = summarize(log, { skipDone: true });
  const adds = s.lines.filter((l) => l.a === "add"), eds = s.lines.filter((l) => l.a === "edit");
  const parts: string[] = [];
  if (adds.length) parts.push("Added " + adds.map((l) => l.ids.length + " " + noun(l.c, l.k, l.ids.length)).join(", "));
  if (eds.length) parts.push((parts.length ? "updated " : "Updated ") + eds.length);
  for (const q of s.quiet) parts.push(parts.length ? q.text[0].toLowerCase() + q.text.slice(1) : q.text);
  return parts.join(" · ");
}
