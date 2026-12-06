/*
  Key dates on person records and the upcoming ones Today shows (owner, 2026-12-06: "birthdays, anniversaries, any kind of
  memorial date… part of person records").

  A person's key dates come from what is already stored, plus their own list:
  - **Birthday** from `born`, once its month and day are known. A birthday without a year is stored as `--MM-DD` (ISO 8601's
    "year unknown" form), so a date can hold only what is known: 1985, Mar 1985, Mar 22, 1985 or Mar 22.
  - **Anniversary of death** from `died`, once its month and day are known.
  - **Wedding anniversary** (or Anniversary, for a partner) from a spouse or partner tie's start, while the tie hasn't ended
    and neither of them has died. One entry for the couple, not one per person.
  - **Their own dates** (`dates`: `{id, label, date}`): an adoption day, a name day, a memorial, "Our anniversary".
  A date with a month but no day ("Mar 2014") can't land on a day; it shows as "this month" while its month is on.

  Pure functions only; app.js draws and saves (window.tabulaKeyDates, `KD` in app.js).
*/

export interface KeyDateRec {
  id: string;
  label: string;
  date: string;
}

export interface KDPerson {
  id: string;
  name?: string;
  born?: string;
  died?: string;
  dates?: KeyDateRec[];
  ignored?: boolean;
  kind?: string;
  archivedAt?: unknown;
}

export interface KDTie {
  id: string;
  a: string;
  b: string;
  type: string;
  start?: string;
  end?: string;
  endWhy?: string;
}

export type KeyKind = "birthday" | "death" | "anniversary" | "other";

export interface KeyDate {
  key: string;
  kind: KeyKind;
  label: string;
  /* the stored date: YYYY, YYYY-MM, YYYY-MM-DD, --MM-DD */
  date: string;
  /* the people it belongs to (two for a couple's anniversary) */
  who: string[];
  /* set for a date the person record itself lists */
  recId?: string;
}

export interface Upcoming extends KeyDate {
  /* the day it falls on (YYYY-MM-DD), or "" for a month-only date that falls this month */
  on: string;
  /* days from the start of the window; -1 for a month-only date */
  inDays: number;
  /* years since the stored year at that day, or null when the year isn't known */
  years: number | null;
}

const FULL = /^\d{4}-\d\d-\d\d$/;
const NOYEAR = /^--\d\d-\d\d$/;
const MONTH = /^\d{4}-\d\d$/;

/* a date that can be stored: a year, month and year, full date, or a month and day with no year */
export const isKeyOD = (v: string) => /^\d{4}(-\d\d(-\d\d)?)?$/.test(v || "") || NOYEAR.test(v || "");

/* month and day ("MM-DD") of a stored date, or "" */
export function monthDay(v: string | undefined): string {
  if (!v) return "";
  if (FULL.test(v)) return v.slice(5);
  if (NOYEAR.test(v)) return v.slice(2);
  return "";
}
const yearOf = (v: string) => (/^\d{4}/.test(v) ? +v.slice(0, 4) : null);
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

function addDays(day: string, n: number): string {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
}

/* the day a month-day falls on in a year; Feb 29 is kept on Feb 28 in other years */
export function dayIn(md: string, year: number): string {
  if (md === "02-29" && !leap(year)) return year + "-02-28";
  return year + "-" + md;
}

/* the next day on or after `from` that a stored date comes round, or "" if it has no month and day */
export function nextOn(v: string, from: string): string {
  const md = monthDay(v);
  if (!md || !FULL.test(from)) return "";
  const y = +from.slice(0, 4);
  const d = dayIn(md, y);
  return d >= from ? d : dayIn(md, y + 1);
}

/* fill in a date with what a new reading adds: a year already stored plus a newly read "--MM-DD" makes a full date */
export function mergeOD(old: string | undefined, add: string): string {
  if (!add) return old || "";
  if (!old) return add;
  if (NOYEAR.test(add) && /^\d{4}$/.test(old)) return old + add.slice(1);
  if (NOYEAR.test(add) && MONTH.test(old) && old.slice(5, 7) === add.slice(2, 4)) return old.slice(0, 4) + add.slice(1);
  if (/^\d{4}$/.test(add) && NOYEAR.test(old)) return add + old.slice(1);
  return add;
}

const live = (p: KDPerson) => !p.ignored && p.kind !== "group" && !p.archivedAt;

/* every key date a person has, whether or not it can land on a day */
export function keyDatesOf(p: KDPerson, ties: KDTie[], people: KDPerson[]): KeyDate[] {
  const out: KeyDate[] = [];
  if (p.born) out.push({ key: "b|" + p.id, kind: "birthday", label: "Birthday", date: p.born, who: [p.id] });
  if (p.died && (monthDay(p.died) || MONTH.test(p.died)))
    out.push({ key: "d|" + p.id, kind: "death", label: "Anniversary of death", date: p.died, who: [p.id] });
  const byId = new Map(people.map((x) => [x.id, x]));
  for (const t of ties) {
    if ((t.type !== "spouse" && t.type !== "partner") || !t.start || t.end || t.endWhy) continue;
    if (t.a !== p.id && t.b !== p.id) continue;
    const a = byId.get(t.a), b = byId.get(t.b);
    if ((a && a.died) || (b && b.died)) continue;
    out.push({ key: "t|" + t.id, kind: "anniversary", label: t.type === "spouse" ? "Wedding anniversary" : "Anniversary", date: t.start, who: [t.a, t.b] });
  }
  for (const r of p.dates || []) {
    if (!r || !isKeyOD(r.date)) continue;
    out.push({ key: "k|" + p.id + "|" + r.id, kind: "other", label: String(r.label || "").trim() || "Key date", date: r.date, who: [p.id], recId: r.id });
  }
  return out;
}

/* key dates that fall within `days` days from `from` (inclusive of `from`), soonest first; month-only dates whose month
   overlaps the window come last. A couple's anniversary appears once. */
export function upcoming(people: KDPerson[], ties: KDTie[], from: string, days: number): Upcoming[] {
  if (!FULL.test(from) || days < 1) return [];
  const to = addDays(from, days - 1);
  const months = new Set([from.slice(0, 7), to.slice(0, 7)]);
  const seen = new Set<string>();
  const out: Upcoming[] = [];
  const ok = people.filter(live);
  const okIds = new Set(ok.map((p) => p.id));
  for (const p of ok) {
    for (const k of keyDatesOf(p, ties, people)) {
      if (seen.has(k.key)) continue;
      if (k.kind === "birthday" && p.died) continue;
      if (k.who.some((id) => !okIds.has(id))) continue;
      seen.add(k.key);
      const on = nextOn(k.date, from);
      if (on) {
        if (on > to) continue;
        const y = yearOf(k.date);
        const years = y !== null ? +on.slice(0, 4) - y : null;
        out.push({ ...k, on, inDays: daysBetween(from, on), years: years !== null && years >= 0 ? years : null });
      } else if (MONTH.test(k.date)) {
        const m = k.date.slice(5, 7);
        const hit = [...months].find((x) => x.slice(5) === m);
        if (!hit) continue;
        const years = +hit.slice(0, 4) - +k.date.slice(0, 4);
        out.push({ ...k, on: "", inDays: -1, years: years >= 0 ? years : null });
      }
    }
  }
  return out.sort((a, b) => (a.inDays < 0 ? 1e6 : a.inDays) - (b.inDays < 0 ? 1e6 : b.inDays) || a.label.localeCompare(b.label));
}

/* "turns 12", "12 years", "would have been 80": what the years mean for each kind; "" when not known or zero */
export function yearsText(u: Pick<Upcoming, "kind" | "years">): string {
  const n = u.years;
  if (n === null || n <= 0) return "";
  if (u.kind === "birthday") return "turns " + n;
  if (u.kind === "death") return n + (n === 1 ? " year" : " years") + " ago";
  return n + (n === 1 ? " year" : " years");
}

/* "Today", "Tomorrow", "Sat, Dec 12", or "This month" for a month-only date */
export function whenText(u: Pick<Upcoming, "on" | "inDays">): string {
  if (!u.on) return "This month";
  if (u.inDays === 0) return "Today";
  if (u.inDays === 1) return "Tomorrow";
  const d = new Date(u.on + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

/* a stored date written out, year left off when it isn't known: "Mar 22, 1985", "Mar 22", "Mar 2014", "1946" */
export function fmtKey(v: string): string {
  if (NOYEAR.test(v || "")) {
    const d = new Date("2000-" + v.slice(2) + "T12:00:00Z");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }
  if (FULL.test(v || "")) return new Date(v + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  if (MONTH.test(v || "")) return new Date(v + "-15T12:00:00Z").toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  return /^\d{4}$/.test(v || "") ? v : "";
}

export const LABELS = ["Anniversary", "Memorial", "Adoption day", "Name day", "Baptism", "Graduation", "Sobriety date"];
