// Events inside events (owner, 2026-12-17: "say we have an event for Florida trip and that's five days… then there'll be events
// that are associated with that… attached to that main Florida trip… I could see it going even a couple of different levels",
// like Jess's wedding › the wedding weekend › the rehearsal dinner).
// - An event can be **Part of** one other event: `within` holds the umbrella's id. Only events nest; tasks, notes and documents
//   keep linking as Key or Mentioned (src/about.ts) and show on the umbrella's page through the events inside it.
// - Any depth, never a loop: `canNest` refuses an umbrella that sits inside the event being moved.
// - An umbrella is an event that spans days (`end` after `date`) or is a Trip or Gathering; `umbrellaFor` finds the tightest one
//   whose days hold an event, for the "Part of X?" suggestion (src/recSuggest.ts) and for capture.
// Pure functions; app.js draws (window.tabulaNest, `NS` in app.js).

import { eventKind, type EvLike } from "./kinds";

export interface NestItem {
  id: string;
  kind?: string;
  text?: string;
  date?: string;
  end?: string;
  time?: string;
  sub?: string;
  within?: string;
  deleted_at?: string | null;
  archivedAt?: unknown;
  [k: string]: unknown;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** how deep the chain is read before giving up (a guard against bad data, not a limit the owner meets) */
export const MAX_DEPTH = 8;
/** kinds that hold other events even on a single day */
export const UMBRELLA_KINDS: readonly string[] = ["trip", "gathering"];

const live = (i: NestItem | undefined | null): i is NestItem => !!i && !i.deleted_at && !i.archivedAt;
const isEv = (i: NestItem | undefined | null): boolean => !!i && (i.kind || "task") === "event";

const MON = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";
const SPAN = new RegExp(
  "\\b(?:(" + MON + ")[a-z]*\\.?\\s+(\\d{1,2})|(\\d{1,2})\\/(\\d{1,2}))(?:st|nd|rd|th)?\\s*(?:-|–|—|to|through|until)\\s*(?:(?:(" + MON + ")[a-z]*\\.?\\s+)|(\\d{1,2})\\/)?(\\d{1,2})(?:st|nd|rd|th)?(?!\\d|:\\d|\\/|\\s*[ap]\\.?m\\b)(?:,?\\s*20\\d\\d\\b)?",
  "i",
);
/** the days an event's title gives when nothing else does ("Dec 25-30: Florida", from his Evernote future log): the last day, and the
 *  title without them. Only when the first day in the title is the event's own day, so "Read pages May 3-9" is never misread. */
export function titleSpan(e: Pick<NestItem, "text" | "date">): { end: string; title: string } | null {
  const d = String(e.date || ""), t = String(e.text || ""), m = DAY.test(d) ? t.match(SPAN) : null;
  if (!m) return null;
  const mon = (w: string) => MON.split("|").indexOf(w.toLowerCase()) + 1;
  const m1 = m[1] ? mon(m[1]) : +m[3], d1 = +(m[2] || m[4]), m2 = m[5] ? mon(m[5]) : m[6] ? +m[6] : m1, d2 = +m[7];
  if (m1 !== +d.slice(5, 7) || d1 !== +d.slice(8, 10)) return null;
  const y = +d.slice(0, 4) + (m2 < m1 ? 1 : 0), end = y + "-" + String(m2).padStart(2, "0") + "-" + String(d2).padStart(2, "0");
  const real = new Date(end + "T12:00:00Z");
  if (isNaN(+real) || real.toISOString().slice(0, 10) !== end || end <= d || (+real - Date.parse(d + "T12:00:00Z")) / 864e5 > 90) return null;
  const title = (t.slice(0, m.index) + " " + t.slice(m.index! + m[0].length)).replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/^[\s:,–—-]+|[\s:,–—-]+$/g, "");
  return { end, title: title || t };
}

/** the last day an event covers: its own end, else the one its title gives */
export const lastDay = (e: NestItem): string => {
  const d = String(e.date || "");
  if (e.end && DAY.test(e.end)) return e.end > d ? e.end : d;
  return titleSpan(e)?.end || d;
};

/** a calendar's all-day event over several days: its last day (Google's end is the day after), or "" */
export function allDayEnd(start: unknown, end: unknown): string {
  const a = String(start || ""), b = String(end || "");
  if (!DAY.test(a) || !DAY.test(b)) return "";
  const last = shift(b, -1);
  return last > a ? last : "";
}

/** how many days an event covers (1 for a single day) */
export function spanDays(e: NestItem): number {
  const a = String(e.date || ""), b = lastDay(e);
  if (!DAY.test(a) || !DAY.test(b)) return 1;
  return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5) + 1;
}

/** whether an event can hold others: it spans days, or is a Trip or Gathering */
export const isUmbrella = (e: NestItem): boolean => isEv(e) && (spanDays(e) > 1 || UMBRELLA_KINDS.includes(String(e.sub || "")));

/** the umbrellas above an event, nearest first (stops at a loop or a missing record) */
export function chain(e: NestItem, byId: (id: string) => NestItem | undefined): NestItem[] {
  const out: NestItem[] = [], seen = new Set([e.id]);
  let cur = e;
  while (cur.within && out.length < MAX_DEPTH) {
    const p = byId(cur.within);
    if (!live(p) || !isEv(p) || seen.has(p.id)) break;
    out.push(p);
    seen.add(p.id);
    cur = p;
  }
  return out;
}

/** the events directly inside one, by day and time */
export function childrenOf(id: string, items: NestItem[]): NestItem[] {
  return items.filter((i) => live(i) && isEv(i) && i.within === id && i.id !== id).sort(byWhen);
}

/** every event inside one, at any depth */
export function descendants(id: string, items: NestItem[]): NestItem[] {
  const out: NestItem[] = [], seen = new Set([id]);
  let level = [id];
  for (let d = 0; d < MAX_DEPTH && level.length; d++) {
    const next: string[] = [];
    for (const pid of level)
      for (const c of childrenOf(pid, items))
        if (!seen.has(c.id)) {
          seen.add(c.id);
          out.push(c);
          next.push(c.id);
        }
    level = next;
  }
  return out;
}

/** whether `child` may be put inside `parent`: both events, not the same, and `parent` is not already inside `child` */
export function canNest(child: NestItem, parent: NestItem, items: NestItem[]): boolean {
  if (!isEv(child) || !isEv(parent) || child.id === parent.id) return false;
  return !descendants(child.id, items).some((d) => d.id === parent.id);
}

/** "9:30 AM" → minutes, for ordering; no time sorts first */
function minOf(t: string | undefined): number {
  const m = String(t || "").trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])?/i);
  if (!m) return -1;
  let h = +m[1] % 24;
  if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
  return h * 60 + (m[2] ? +m[2] : 0);
}
export const byWhen = (a: NestItem, b: NestItem): number =>
  String(a.date || "").localeCompare(String(b.date || "")) || minOf(a.time) - minOf(b.time) || String(a.text || "").localeCompare(String(b.text || ""));

/** children grouped by their day, in order; a child that starts before the umbrella or has no day goes under its own date */
export function byDay(children: NestItem[]): { day: string; items: NestItem[] }[] {
  const m = new Map<string, NestItem[]>();
  for (const c of children.slice().sort(byWhen)) {
    const d = String(c.date || "");
    if (!m.has(d)) m.set(d, []);
    m.get(d)!.push(c);
  }
  return [...m.entries()].map(([day, items]) => ({ day, items }));
}

/** the tightest umbrella whose days hold this event (not itself, not one inside it); null when none */
export function umbrellaFor(e: NestItem, items: NestItem[]): NestItem | null {
  const d = String(e.date || "");
  if (!isEv(e) || !DAY.test(d)) return null;
  const inside = new Set(descendants(e.id, items).map((x) => x.id));
  const mine = spanDays(e);
  const fits = items.filter(
    (u) => live(u) && u.id !== e.id && !inside.has(u.id) && isUmbrella(u) && DAY.test(String(u.date || "")) && String(u.date) <= d && lastDay(u) >= lastDay(e) && bigger(u),
  );
  function bigger(u: NestItem): boolean {
    const s = spanDays(u);
    return s > mine || (s === mine && UMBRELLA_KINDS.includes(String(u.sub || "")) && !isUmbrella(e));
  }
  if (!fits.length) return null;
  /* the narrowest wins; among equals, the one deepest in its own chain (a weekend inside the wedding beats the wedding) */
  return fits.sort((a, b) => spanDays(a) - spanDays(b) || depth(b, items) - depth(a, items))[0];
}

function depth(e: NestItem, items: NestItem[]): number {
  const byId = (id: string) => items.find((i) => i.id === id);
  return chain(e, byId).length;
}

/** "Jess's wedding › Wedding weekend": the chain from the top down, for a breadcrumb */
export const trail = (e: NestItem, byId: (id: string) => NestItem | undefined): NestItem[] => chain(e, byId).reverse();

/* words in a trip's title that don't say which trip it is */
const PLAIN = new Set(
  ("trip vacation holiday weekend week visit travel flight family with from days home drive road work meeting conference " +
    "january february march april may june july august september october november december").split(" "),
);
const TRAVEL = /\b(?:the|our|this|my) (?:trip|vacation)\b|\brent(?:al|ed|ing)?(?: a| the)? car\b|\bairport\b|\bflight\b|\bflew (?:down|out|in|to)\b|\bhotel\b|\bairbnb\b/i;

/** The trip (or other event over several days) a text is about, or null. (Owner, 2026-12-27: a note from Vero Beach on the third day
 *  of his Florida trip "should've figured out that this was related".) During it, or a day either side: the text names it by a
 *  telling word of its title or a place it is at (`placesOf`), or talks about travel. Weeks away: only when it is named as a trip
 *  ("the Florida trip"). Never from the day alone, since a trip has days with a work note on them too. The tightest one wins. */
export function tripFor(text: string, day: string, items: NestItem[], placesOf: (e: NestItem) => string[] = () => []): NestItem | null {
  const t = String(text || "");
  if (!t.trim() || !DAY.test(day)) return null;
  const says = (w: string, tail = "") => new RegExp("(?<![\\p{L}\\p{N}])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + tail + "(?![\\p{L}\\p{N}])", "iu").test(t);
  const hits: NestItem[] = [];
  for (const e of items) {
    if (!live(e) || !isEv(e) || !DAY.test(String(e.date || ""))) continue;
    const n = spanDays(e);
    if (n < 2 || n > 90) continue;
    const from = String(e.date), to = lastDay(e);
    if (day < shift(from, -90) || day > shift(to, 30)) continue;
    const title = (titleSpan(e)?.title || String(e.text || "")).replace(/['’]s\b/g, "");
    const words = (title.match(/\p{L}{4,}/gu) || []).filter((w) => !PLAIN.has(w.toLowerCase()));
    const names = [...words, ...placesOf(e).filter((p) => p.length >= 4)];
    if (day >= shift(from, -1) && day <= shift(to, 1)) {
      if (names.some((w) => says(w)) || (day >= from && day <= to && eventKind(e as EvLike).id === "trip" && TRAVEL.test(t))) hits.push(e);
    } else if (names.some((w) => says(w, "\\s+(?:trip|vacation|visit|weekend)"))) hits.push(e);
  }
  const away = (e: NestItem) => (day < String(e.date) ? gap(day, String(e.date)) : day > lastDay(e) ? gap(lastDay(e), day) : 0);
  return hits.sort((a, b) => away(a) - away(b) || spanDays(a) - spanDays(b))[0] || null;
}
const gap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** upcoming and recent umbrellas for the capture prompt (id|first day|last day|title), so "book a car for Florida" can link to
 *  the Florida trip weeks away; `today` is YYYY-MM-DD */
export function promptList(items: NestItem[], today: string, title: (e: NestItem) => string, max = 25): string {
  const from = shift(today, -30), to = shift(today, 400);
  return items
    .filter((u) => live(u) && isUmbrella(u) && DAY.test(String(u.date || "")) && lastDay(u) >= from && String(u.date) <= to)
    .sort(byWhen)
    .slice(0, max)
    .map((u) => u.id + "|" + u.date + "|" + lastDay(u) + "|" + title(u).slice(0, 70))
    .join("\n");
}

function shift(d: string, n: number): string {
  const t = new Date(d + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
