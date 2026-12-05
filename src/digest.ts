// The Digest detail level of the Timeline layout (docs/product/plan-connected-views.md). It folds routine into single lines by
// rule, so a year reads in a screen: runs of the same thing ("Soccer practice · 12 times"), finished tasks, mentions, a trip and
// what happened on it, and whole earlier years. Highlights never fold, and every folded line opens in place to its rows. Nothing
// here asks the AI and nothing is hidden. This module decides the rows; `tlBody` in app.js draws them.

import { MON, splitEntries, type TLEntry, type TLItem, type TLOptions, type TLRow } from "./timeline";

export type FoldWhat = "run" | "done" | "mention" | "more" | "year" | "bundle";

export interface DgFold {
  type: "fold";
  id: string;
  what: FoldWhat;
  /** the kind of item inside, for the dot's colour ("" when mixed) */
  kind: string;
  /** "Soccer practice", "Trip to Maine"; empty for done, mention, more and year folds */
  title: string;
  n: number;
  first: string;
  last: string;
  open: boolean;
  /** a year fold: what most of it was, and how many highlights stand above it */
  mostly?: string[];
  hl?: number;
  /** how many of each kind are inside (bundle, more, year) */
  parts?: Record<string, number>;
  /** a run that is still to come: its soonest day */
  next?: string;
}

export interface DgSummary {
  type: "summary";
  /** the year of the earliest dated thing */
  since: string;
  /** the next event to come (or the next thing of any kind) */
  next: TLEntry | null;
  /** open tasks */
  open: number;
  /** where most of it sits (spheres), largest first */
  mostly: string[];
  total: number;
}

export type DgRow = TLRow | DgFold | DgSummary;

export interface DgOptions extends TLOptions {
  /** "highlights" folds every year down to its highlights and one line for the rest */
  detail?: "digest" | "highlights";
  /** never folded: a main event, a starred note, a note about the day… (milestones always are) */
  isHighlight?: (it: TLItem) => boolean;
  /** a finished or dropped task */
  isDone?: (it: TLItem) => boolean;
  /** the title to compare and show (app.js `cleanTitle`) */
  titleOf?: (it: TLItem) => string;
  /** where an item sits, for the summary's "mostly" (its sphere) */
  areaOf?: (it: TLItem) => string;
  /** fold ids the owner opened */
  open?: Set<string>;
  /** names the owner gave to titles that are one thread: normalized title → name ("ortho appt" → "Orthodontist") */
  groups?: Record<string, string>;
  /** how many of the same thing in one period make a run (default 3) */
  minRun?: number;
}

export interface DgResult {
  rows: DgRow[];
  upcoming: number;
  past: number;
  more: number;
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const at = (day: string) => new Date(day.slice(0, 10) + "T12:00:00");
const addDays = (day: string, n: number) => {
  const d = at(day);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
/** weeks run Sunday to Saturday everywhere in the app */
const weekStart = (day: string) => addDays(day, -at(day).getDay());
const md = (day: string) => MON[+day.slice(5, 7) - 1] + " " + +day.slice(8, 10);
/** "Nov 8 to 14", "Nov 29 to Dec 5" */
export const rangeLabel = (a: string, b: string) => (a.slice(0, 7) === b.slice(0, 7) ? md(a) + " to " + +b.slice(8, 10) : md(a) + " to " + md(b));

/** A title with what varies taken out, so "Soccer practice (field 3)" and "Soccer practice 4:30pm" are the same thing. */
export function normTitle(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/@\[([^\]]*)\]\([^)]*\)/g, "$1") // a linked mention keeps its name
    .replace(/#\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ") // asides in brackets
    .replace(/\b\d{1,2}(:\d\d)?\s?(am|pm)\b/g, " ") // times
    .replace(/[#№]?\d+(st|nd|rd|th)?\b/g, " ") // numbers ("game 3", "week 12")
    .replace(/[^a-zÀ-ɏ' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Item = Extract<TLEntry, { type: "item" }>;
const isItem = (e: TLEntry): e is Item => e.type === "item";

/** the title most of a run carries (the shortest on a tie) */
function commonTitle(es: Item[], titleOf: (it: TLItem) => string): string {
  const m = new Map<string, number>();
  for (const e of es) {
    const t = titleOf(e.item).replace(/\s+/g, " ").trim();
    m.set(t, (m.get(t) || 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0]?.[0] || "";
}

const span = (es: TLEntry[]) => {
  const ds = es.map((e) => e.day).filter(Boolean).sort();
  return { first: ds[0] || "", last: ds[ds.length - 1] || "" };
};
const kindsOf = (es: TLEntry[]) => {
  const p: Record<string, number> = {};
  for (const e of es) if (isItem(e)) p[e.item.kind || "task"] = (p[e.item.kind || "task"] || 0) + 1;
  return p;
};

/** the digest for one page: a summary, what is coming up, a Today line, then the past folded by period */
export function buildDigest(items: TLItem[], o: DgOptions): DgResult {
  const titleOf = o.titleOf || ((it: TLItem) => String(it.text || ""));
  const isOpen = o.isOpen || ((it: TLItem) => it.kind === "task" && !it.status);
  const isDone = o.isDone || ((it: TLItem) => it.kind === "task" && (it.status === "done" || it.status === "dropped"));
  const isHl = (e: TLEntry) => e.type === "milestone" || (!e.mention && !!o.isHighlight && o.isHighlight(e.item));
  const opened = o.open || new Set<string>();
  const minRun = o.minRun ?? 3;
  const newest = o.order !== "oldest";
  const groups = o.groups || {};
  const keyOf = (e: Item) => {
    const n = normTitle(titleOf(e.item));
    return (e.item.kind || "task") + "|" + (groups[n] ? "g:" + groups[n] : n);
  };
  const runTitle = (es: Item[]) => {
    const g = groups[normTitle(titleOf(es[0].item))];
    return g || commonTitle(es, titleOf);
  };
  const byDay = (a: { day: string }, b: { day: string }) => (newest ? b.day.localeCompare(a.day) : a.day.localeCompare(b.day));

  const { up, past } = splitEntries(items, o);
  const rows: DgRow[] = [];

  // --- the summary line: counted, never written
  const dated = past.filter((e) => isItem(e) && e.day).map((e) => e.day).concat(up.filter((e) => e.day).map((e) => e.day)).sort();
  const area = new Map<string, number>();
  if (o.areaOf) for (const it of items) { const a = o.areaOf(it); if (a) area.set(a, (area.get(a) || 0) + 1); }
  const mostly = [...area.entries()].filter(([, n]) => n >= items.length * 0.1).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a]) => a);
  const nextEv = up.find((e) => isItem(e) && e.item.kind === "event" && e.day >= o.today) || up.find((e) => e.day >= o.today) || null;
  if (items.length)
    rows.push({ type: "summary", since: dated[0] ? dated[0].slice(0, 4) : "", next: nextEv, open: up.filter((e) => isItem(e) && isOpen(e.item)).length, mostly, total: items.length });

  /** one fold and, when it is open, its rows under it */
  const put = (out: { day: string; rows: DgRow[] }[], f: Omit<DgFold, "type" | "open" | "first" | "last"> & { first?: string; last?: string }, es: TLEntry[]) => {
    const s = span(es);
    const open = opened.has(f.id);
    const fold: DgFold = { type: "fold", open, first: f.first ?? s.first, last: f.last ?? s.last, ...f };
    const inside = open ? es.slice().sort(byDay).map((e) => ({ ...e, sub: true })) : [];
    out.push({ day: newest ? fold.last : fold.first, rows: [fold, ...inside] });
  };

  // --- coming up: runs of the same event fold to one line; open tasks always show
  if (up.length) {
    rows.push({ type: "month", label: "Coming up" });
    const out: { day: string; rows: DgRow[] }[] = [];
    const runs = new Map<string, Item[]>();
    for (const e of up) if (isItem(e) && e.item.kind === "event" && !isHl(e)) { const k = keyOf(e); runs.set(k, [...(runs.get(k) || []), e]); }
    const folded = new Set<TLEntry>();
    for (const [k, es] of runs)
      if (es.length >= minRun) {
        es.forEach((e) => folded.add(e));
        const s = span(es);
        put(out, { id: "up|run|" + k, what: "run", kind: "event", title: runTitle(es), n: es.length, next: s.first }, es);
        out[out.length - 1].day = s.first;
      }
    for (const e of up) if (!folded.has(e)) out.push({ day: e.day || "9999", rows: [isHl(e) ? { ...e, hl: true } : e] });
    out.sort((a, b) => a.day.localeCompare(b.day));
    for (const x of out) rows.push(...x.rows);
  }
  if (up.length && past.length) rows.push({ type: "today" });

  // --- a trip (an event that runs for days) takes what happened during it into one line
  const inTrip = new Map<TLEntry, Item>();
  const trips = new Map<Item, TLEntry[]>();
  const anchors = past.filter((e): e is Item => {
    if (!isItem(e) || e.item.kind !== "event" || e.mention || !e.day) return false;
    const end = String(e.item.end || "").slice(0, 10);
    return !!end && end > e.day && end <= addDays(e.day, 30);
  });
  for (const a of anchors) {
    const end = String(a.item.end).slice(0, 10);
    const ms = past.filter((e) => e !== a && isItem(e) && !anchors.includes(e as Item) && !inTrip.has(e) && !!e.day && e.day >= a.day && e.day <= end && !isHl(e));
    if (ms.length >= 2) { trips.set(a, ms); ms.forEach((m) => inTrip.set(m, a)); }
  }

  /** fold one period's entries; a week shows every single thing (and folds a thing done twice), a month keeps four and counts the rest */
  const foldBucket = (bk: string, es: TLEntry[], tight: boolean): DgRow[] => {
    const out: { day: string; rows: DgRow[] }[] = [];
    const single = (e: TLEntry, hl?: boolean) => out.push({ day: e.day, rows: [hl ? { ...e, hl: true } : e] });
    let rest: Item[] = [];
    for (const e of es) {
      if (inTrip.has(e)) continue;
      if (isItem(e) && trips.has(e)) {
        const ms = trips.get(e)!;
        const end = String(e.item.end).slice(0, 10);
        put(out, { id: bk + "|bundle|" + e.item.id, what: "bundle", kind: "event", title: titleOf(e.item), n: ms.length + 1, first: e.day, last: end, parts: kindsOf(ms) }, [e, ...ms]);
      } else if (isHl(e)) single(e, true);
      else if (isItem(e)) rest.push(e);
      else single(e);
    }
    const take = (id: string, what: FoldWhat, pick: (e: Item) => boolean, kind: string) => {
      const es2 = rest.filter(pick);
      if (es2.length < 2) return;
      rest = rest.filter((e) => !pick(e));
      put(out, { id: bk + "|" + id, what, kind, title: "", n: es2.length }, es2);
    };
    take("done", "done", (e) => !e.mention && isDone(e.item), "task");
    take("mention", "mention", (e) => !!e.mention, "note");
    const runs = new Map<string, Item[]>();
    for (const e of rest) { const k = keyOf(e); runs.set(k, [...(runs.get(k) || []), e]); }
    for (const [k, es2] of runs)
      if (es2.length >= (tight ? minRun : Math.min(2, minRun)) && k.split("|")[1]) {
        rest = rest.filter((e) => !es2.includes(e));
        put(out, { id: bk + "|run|" + k, what: "run", kind: es2[0].item.kind || "task", title: runTitle(es2), n: es2.length }, es2);
      }
    // everything one capture made, when it made three or more things for this page
    const caps = new Map<string, Item[]>();
    for (const e of rest) { const c = String(e.item.capture || ""); if (c) caps.set(c, [...(caps.get(c) || []), e]); }
    for (const [c, es2] of caps)
      if (es2.length >= 3) {
        rest = rest.filter((e) => !es2.includes(e));
        put(out, { id: bk + "|cap|" + c, what: "bundle", kind: "", title: "", n: es2.length, parts: kindsOf(es2) }, es2);
      }
    if (tight && rest.length > 5) {
      const more = rest.slice(4);
      rest = rest.slice(0, 4);
      put(out, { id: bk + "|more", what: "more", kind: "", title: "", n: more.length, parts: kindsOf(more) }, more);
      out[out.length - 1].day = newest ? "0000" : "9999"; // "9 more" closes its period
    }
    rest.forEach((e) => single(e));
    out.sort(byDay);
    return out.flatMap((x) => x.rows);
  };

  // --- the past: this week and last week by week, the rest of this year by month, earlier years one line each
  const thisYear = o.today.slice(0, 4);
  const thisWeek = weekStart(o.today);
  const recent = addDays(thisWeek, -7);
  const highlightsOnly = o.detail === "highlights";
  const years = new Map<string, TLEntry[]>();
  for (const e of past) { const y = e.day ? e.day.slice(0, 4) : "No date"; years.set(y, [...(years.get(y) || []), e]); }

  /** a year at month (and, when recent, week) detail */
  const openYear = (y: string, es: TLEntry[]) => {
    const buckets = new Map<string, { label: string; es: TLEntry[]; tight: boolean }>();
    for (const e of es) {
      const prec = e.type === "milestone" ? e.prec : e.item.datePrec;
      let k: string, label: string, tight = true;
      if (!e.day || prec === "year") { k = y; label = ""; }
      else if (e.day >= recent && y === thisYear) {
        const ws = weekStart(e.day);
        k = "w" + ws; tight = false;
        label = ws === thisWeek ? "This week" : "Last week";
      } else { k = e.day.slice(0, 7); label = MON[+e.day.slice(5, 7) - 1] || ""; }
      if (!buckets.has(k)) buckets.set(k, { label, es: [], tight });
      buckets.get(k)!.es.push(e);
    }
    for (const [k, b] of buckets) {
      if (b.label) rows.push({ type: "month", label: b.label });
      rows.push(...foldBucket(k, b.es, b.tight));
    }
  };

  for (const [y, es] of years) {
    rows.push({ type: "year", label: y });
    const plain = es.filter((e) => !isHl(e));
    const id = "y|" + y;
    const far = y !== thisYear && y !== "No date";
    const collapse = plain.length > 0 && (highlightsOnly || (far && plain.length > 12));
    if (!collapse) { openYear(y, es); continue; }
    if (opened.has(id)) {
      rows.push({ type: "fold", id, what: "year", kind: "", title: "", n: plain.length, open: true, ...span(plain) });
      openYear(y, es);
      continue;
    }
    const hls = es.filter(isHl);
    hls.forEach((e) => rows.push({ ...e, hl: true }));
    // what most of the year was: its biggest runs
    const runs = new Map<string, Item[]>();
    for (const e of plain) if (isItem(e) && !e.mention && !isDone(e.item)) { const k = keyOf(e); runs.set(k, [...(runs.get(k) || []), e]); }
    const top = [...runs.values()].filter((r) => r.length >= minRun).sort((a, b) => b.length - a.length).slice(0, 2).map(runTitle);
    rows.push({ type: "fold", id, what: "year", kind: "", title: "", n: plain.length, open: false, mostly: top, hl: hls.length, parts: kindsOf(plain), ...span(plain) });
  }
  return { rows, upcoming: up.length, past: past.length, more: 0 };
}
