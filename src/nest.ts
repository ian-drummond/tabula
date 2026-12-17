// Events inside events (owner, 2026-12-17: "say we have an event for Florida trip and that's five days… then there'll be events
// that are associated with that… attached to that main Florida trip… I could see it going even a couple of different levels",
// like Jess's wedding › the wedding weekend › the rehearsal dinner).
// - An event can be **Part of** one other event: `within` holds the umbrella's id. Only events nest; tasks, notes and documents
//   keep linking as Key or Mentioned (src/about.ts) and show on the umbrella's page through the events inside it.
// - Any depth, never a loop: `canNest` refuses an umbrella that sits inside the event being moved.
// - An umbrella is an event that spans days (`end` after `date`) or is a Trip or Gathering; `umbrellaFor` finds the tightest one
//   whose days hold an event, for the "Part of X?" suggestion (src/recSuggest.ts) and for capture.
// Pure functions; app.js draws (window.tabulaNest, `NS` in app.js).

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

/** the last day an event covers */
export const lastDay = (e: NestItem): string => (e.end && DAY.test(e.end) && e.end > String(e.date || "") ? e.end : String(e.date || ""));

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
