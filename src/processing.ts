// Everything is processed, and processed again when the app learns something new.
//
// (Owner, 2026-12-07: "anything that comes into the app, whether something now or something in the future, always is processed and
// goes through this sequence to see how it affects existing data… as an example if I had added my CV a week ago it might've come in
// and made an update or two, but now that we're tracking organizations as separate data points a new review of that document might
// say, let's create new organizations… not at the expense of token cost that's extreme or latency.")
//
// Two passes, both only suggest:
//   - INTAKE: a new record is read when it arrives (a capture through smart capture, a document right after it is named).
//   - RE-READ: in the background, once a day, a few records are read again. The light pass (the AI reads up to 12 records'
//     first 1,500 characters in one call) covers every kind of record; the deep pass runs full processing on a few long things
//     (documents, source notes, long notes). Never-read and changed records come first; then records last read before the app's
//     processing learned something new (PROC_LOG). A record already read at the current version is not read again.
//
// When a change lets processing find something new (a new kind of record, field or suggestion), add a line to PROC_LOG: that is
// what sends the background re-read over older records again.

export interface ProcStep {
  v: number;
  date: string;
  /** what processing learned to find, in the owner's words; shown in Settings */
  what: string;
}

export const PROC_LOG: readonly ProcStep[] = [
  { v: 1, date: "2026-11-20", what: "people, tasks, events, notes, collections and links" },
  {
    v: 2,
    date: "2026-12-07",
    what: "organizations over time, relationships, birth and death dates, facts about you (Me), changes to records you already have, and source notes split by sphere",
  },
  { v: 3, date: "2026-12-09", what: "places (restaurants, churches, shops, parks, towns) and where things happen" },
  { v: 4, date: "2026-12-09", what: "notes that are really tasks or events" },
];

export const PROC_V = PROC_LOG[PROC_LOG.length - 1].v;

/** what each pace setting allows per day: fresh = new or changed records in the light pass, stale = records read before the current
 *  version that the light pass reads again, deep = long things processed in full (new ones first) */
export type Pace = "off" | "little" | "more";
export const PACES: readonly [Pace, string][] = [
  ["off", "Only new and changed things"],
  ["little", "A little each day"],
  ["more", "More each day"],
];
export function paceOf(v: unknown): Pace {
  return v === "off" || v === "more" ? v : "little";
}
export function budget(p: Pace): { fresh: number; stale: number; deep: number } {
  if (p === "off") return { fresh: 12, stale: 0, deep: 1 };
  if (p === "more") return { fresh: 12, stale: 36, deep: 3 };
  return { fresh: 12, stale: 12, deep: 1 };
}
/** images looked at for text, and scans saved before scans could be read, tried by the background pass each day (src/readPictures.ts);
 *  old = also those from more than two weeks ago */
export function lookBudget(p: Pace): { images: number; docs: number; old: boolean } {
  return p === "more" ? { images: 24, docs: 6, old: true } : { images: 8, docs: 2, old: p === "little" };
}
/** a long thing read in the background is read up to this many characters (three of the engine's 12,000-character parts) */
export const DEEP_CHARS = 36000;
/** a note at least this long (title and body) is read by the deep pass too */
export const LONG_NOTE = 1500;

export const hashStr = (t: unknown): string => {
  let h = 0;
  const s = String(t);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h.toString(36);
};

// ---------- the light pass: which records the AI has read, keyed by record, text and version ----------
/** keys written before versions existed ("item:i1:abc") count as version 1 */
export function mineKey(type: string, id: string, text: string, v = PROC_V): string {
  return type + ":" + id + ":" + hashStr(text) + ":v" + v;
}
const baseOf = (k: string): string => k.replace(/:v\d+$/, "");
const verOf = (k: string): number => {
  const m = /:v(\d+)$/.exec(k);
  return m ? Number(m[1]) : 1;
};

export type MineState = "done" | "new" | "stale";
export interface Seen {
  state(type: string, id: string, text: string): MineState;
}
/** what the light pass knows: a record whose text was read at the current version is done; the same text read at an older version
 *  is stale; anything else (never read, or changed since) is new */
export function seenFrom(keys: readonly string[], v = PROC_V): Seen {
  const best = new Map<string, number>();
  for (const k of keys) {
    const b = baseOf(k), n = verOf(k);
    if ((best.get(b) || 0) < n) best.set(b, n);
  }
  return {
    state(type, id, text) {
      const n = best.get(type + ":" + id + ":" + hashStr(text));
      return n === undefined ? "new" : n >= v ? "done" : "stale";
    },
  };
}

/** the light pass's pick, in the order given: up to `fresh` new ones, then up to `stale` stale ones, so new records never crowd out
 *  the re-read and the re-read never delays new records */
export function pickLight<T extends { state: MineState }>(cands: readonly T[], fresh: number, stale: number): T[] {
  return [
    ...cands.filter((c) => c.state === "new").slice(0, Math.max(0, fresh)),
    ...cands.filter((c) => c.state === "stale").slice(0, Math.max(0, stale)),
  ];
}

// ---------- the deep pass: long things processed in full ----------
export interface ProcStamp {
  /** the processing version it was read at */
  v: number;
  /** hash of the text it was read from */
  h: string;
  at: number;
}
export interface DeepItem {
  id: string;
  kind?: string;
  text?: string;
  detail?: string;
  date?: string;
  sensitive?: boolean;
  archivedAt?: unknown;
  deleted_at?: unknown;
  proc?: ProcStamp;
  [k: string]: unknown;
}

export function stamp(it: DeepItem, now = Date.now()): ProcStamp {
  return { v: PROC_V, h: hashStr(it.detail || ""), at: now };
}

/** documents with saved text, source notes and long notes; never a sensitive or archived one, never a sphere part of a source (it was
 *  made by processing) */
export function deepEligible(it: DeepItem, isSource: boolean): boolean {
  if (it.sensitive || it.archivedAt || it.deleted_at || it.part) return false;
  const body = String(it.detail || "").trim();
  if (!body) return false;
  if (it.kind === "document") return true;
  if (it.kind !== "note") return false;
  return isSource || (String(it.text || "") + body).length >= LONG_NOTE;
}

/** why a long thing should be processed: never processed, changed since, or read before the app learned something new.
 *  `before` = it was processed before stamps existed (its capture says processed) */
export function deepState(it: DeepItem, before: boolean, v = PROC_V): MineState {
  const p = it.proc;
  if (!p) return before ? (v > 1 ? "stale" : "done") : "new";
  if (p.h !== hashStr(it.detail || "")) return "new";
  return p.v >= v ? "done" : "stale";
}

/** the deep pass's pick: new (newest first), then stale (newest first) when the pace re-reads; at most max */
export function pickDeep<T extends { state: MineState; date?: string }>(cands: readonly T[], max: number, stale: boolean): T[] {
  const by = (a: T, b: T) => String(b.date || "").localeCompare(String(a.date || ""));
  const fresh = cands.filter((c) => c.state === "new").sort(by);
  const old = stale ? cands.filter((c) => c.state === "stale").sort(by) : [];
  return [...fresh, ...old].slice(0, Math.max(0, max));
}

/** how far the re-read has got: records read at the current version out of all it covers */
export function progress(states: readonly MineState[]): { done: number; total: number; left: number } {
  const done = states.filter((s) => s === "done").length;
  return { done, total: states.length, left: states.length - done };
}

/** Settings' line about where the re-read is */
export function progressText(light: { done: number; total: number }, deep: { done: number; total: number }, pace: Pace): string {
  const left = light.total - light.done + (deep.total - deep.done);
  const latest = PROC_LOG[PROC_LOG.length - 1];
  if (!left) return "Caught up: everything has been read since the app learned to find " + latest.what + ".";
  const b = budget(pace);
  const days = Math.ceil(Math.max((light.total - light.done) / (b.stale || 1), (deep.total - deep.done) / b.deep));
  return (
    (light.done + deep.done).toLocaleString("en-US") + " of " + (light.total + deep.total).toLocaleString("en-US") +
    " records read since the app learned to find " + latest.what + "." +
    (pace === "off" ? " Older ones aren't being read again." : " About " + days + " day" + (days === 1 ? "" : "s") + " to go at this pace.")
  );
}
