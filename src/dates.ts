/*
  Due periods, durations and the day's capacity. Owner's request (2026-12-02), after another app they use.

  Due periods
  - A task is due on a day (as before), or within a week or a month. Stored as `due` (the Sunday the week starts, or the 1st of
    the month) plus `dueKind: "week" | "month"`; no `dueKind` means a day. The older `monthly: true` flag (a task parked on a
    month) means the same as `dueKind: "month"` and is read that way; when a task is put on a month, both are written so an
    older copy of the app still reads it right.
  - A period task is overdue only after its period ends, and it shows on every day of its period (Today, This week lists),
    exactly like a task with a start date shows from its start to its due day. So the legacy app's `tday()` (the day a task is
    due) is the END of the period, and the period's first day is where it starts showing.
  - Labels: "This week", "Next week", "Last week", "Week of Dec 7"; "This month", "December" (with the year when it isn't
    this year).

  Durations
  - Optional `minutes` on a task. Quick add reads "30m", "1h", "1h30", "half an hour", "90 min"; rows show "30m", "1h30".

  Capacity
  - The free time between the day's timed events inside working hours (default 9:00–17:00), against the minutes of the
    day's open tasks: "2h free between events · 3h30 of tasks planned".

  The legacy app gets this as `window.tabulaDates`.
*/
export type DueKind = "day" | "week" | "month";
export type DueItem = { kind?: string; due?: string | null; date?: string; dueKind?: string; monthly?: boolean; start?: string; minutes?: number };
export type Period = { kind: DueKind; start: string; end: string };

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isYmd = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s);
const pd = (s: string) => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c || 1); };
export const ymd = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export const addDays = (s: string, n: number) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };

/* weeks run Sunday to Saturday, like the rest of the app (weekStart in app.js) and the owner's week */
export const weekStartOf = (s: string) => { const d = pd(s); d.setDate(d.getDate() - d.getDay()); return ymd(d); };
export const firstOfMonth = (s: string) => s.slice(0, 7) + "-01";
export const lastOfMonth = (s: string) => { const d = pd(s); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const addMonths = (s: string, n: number) => { const d = pd(s); return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)); };

/* the stored `due` for a kind: the Sunday the week starts, the 1st of the month, or the day itself */
export function normDue(kind: DueKind, s: string): string {
  if (/^\d{4}-\d\d$/.test(s)) s += "-01";
  return kind === "week" ? weekStartOf(s) : kind === "month" ? firstOfMonth(s) : s;
}

/* "this", "next" or n periods on from today's */
export function periodFrom(kind: DueKind, today: string, n = 0): string {
  return kind === "week" ? addDays(weekStartOf(today), 7 * n) : kind === "month" ? addMonths(today, n) : addDays(today, n);
}

export function dueKindOf(it: DueItem | null | undefined): DueKind {
  if (!it || !it.due || (it.kind && it.kind !== "task")) return "day";
  if (it.dueKind === "week" || it.dueKind === "month") return it.dueKind;
  return it.monthly ? "month" : "day";
}
export const isPeriod = (it: DueItem | null | undefined) => dueKindOf(it) !== "day";

/* the days a task's due date covers: one day, or a whole week or month */
export function duePeriod(it: DueItem | null | undefined): Period | null {
  if (!it || !it.due) return null;
  const raw = String(it.due).slice(0, 10);
  if (!isYmd(raw)) return null;
  const kind = dueKindOf(it), start = normDue(kind, raw);
  return { kind, start, end: kind === "week" ? addDays(start, 6) : kind === "month" ? lastOfMonth(start) : start };
}

/* the day an item counts as due or on: a task's due day (the last day of its period), else its day. The legacy tday(). */
export function effDay(it: DueItem): string {
  if (it.kind !== "task") return it.date || "";
  if (!it.due) return it.date || "";
  const p = duePeriod(it);
  return p ? p.end : String(it.due);
}

/* the first day a task's due period covers (its due day for a day task) */
export function dueFrom(it: DueItem): string {
  const p = it.kind === "task" ? duePeriod(it) : null;
  return p ? p.start : effDay(it);
}

/* overdue only once the day, week or month is over (the legacy app also checks the task is open) */
export function isOverdue(it: DueItem, today: string): boolean { const d = effDay(it); return !!d && d < today; }

/* is the task due on this day, or within a period that includes it? */
export function dueCovers(it: DueItem, d: string): boolean {
  const p = it.kind === "task" ? duePeriod(it) : null;
  return p ? p.start <= d && d <= p.end : effDay(it) === d;
}

/* The days, between `from` and `to`, that a task with a start date covers: from its start (or its period's first day, if earlier)
   to its due day. Empty for a task without a start date, or one whose start isn't before its due day. The Month and Year calendars
   use this so a task shows on each day of its span, as Today and the week views already do (the legacy tstart()..tday()). */
export function spanDaysIn(it: DueItem, from: string, to: string): string[] {
  if (it.kind !== "task" || !isYmd(it.start)) return [];
  const end = effDay(it);
  if (!isYmd(end)) return [];
  const first = dueFrom(it);
  const start = isYmd(first) && first < it.start ? first : it.start;
  if (start >= end) return [];
  const a = start > from ? start : from, b = end < to ? end : to, out: string[] = [];
  for (let d = a; d <= b && out.length < 800; d = addDays(d, 1)) out.push(d);
  return out;
}

const yr = (s: string, today: string) => (s.slice(0, 4) !== today.slice(0, 4) ? s.slice(0, 4) : "");

export function periodLabel(kind: DueKind, start: string, today: string): string {
  if (kind === "week") {
    const m = weekStartOf(start), t = weekStartOf(today);
    if (m === t) return "This week";
    if (m === addDays(t, 7)) return "Next week";
    if (m === addDays(t, -7)) return "Last week";
    const d = pd(m), y = yr(m, today);
    return "Week of " + MON[d.getMonth()] + " " + d.getDate() + (y ? ", " + y : "");
  }
  if (kind === "month") {
    if (start.slice(0, 7) === today.slice(0, 7)) return "This month";
    const y = yr(start, today);
    return MONTHS[+start.slice(5, 7) - 1] + (y ? " " + y : "");
  }
  const d = pd(start), y = yr(start, today);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate() + (y ? ", " + y : "");
}

/* "This week", "December"; "" for a task due on a day (the app writes those its own way) */
export function dueLabel(it: DueItem, today: string): string {
  const p = it.kind === "task" || !it.kind ? duePeriod(it) : null;
  return p && p.kind !== "day" ? periodLabel(p.kind, p.start, today) : "";
}

/* for grouping by due date: a period gets its own group, sorted just after its first day ("2026-11-30w", "2026-12-01m") */
export function dueGroupKey(it: DueItem): string {
  const p = it.kind === "task" ? duePeriod(it) : null;
  if (p && p.kind !== "day") return p.start + (p.kind === "week" ? "w" : "m");
  return effDay(it) || "—";
}
/* where a "Due / day" group sorts: a day by itself, a week or month group after the last day it covers
   ("This week" after Saturday's tasks, not before Sunday's); "—" (no date) last */
export function dueGroupOrder(k: string): string {
  const m = /^(\d{4}-\d\d-\d\d)([wm])$/.exec(k);
  if (!m) return k;
  return (m[2] === "w" ? addDays(m[1], 6) : lastOfMonth(m[1])) + (m[2] === "w" ? "~1" : "~2");
}
export function groupKeyLabel(k: string, today: string): string | null {
  const m = /^(\d{4}-\d\d-\d\d)([wm])$/.exec(k);
  return m ? periodLabel(m[2] === "w" ? "week" : "month", m[1], today) : null;
}

/* ---------- quick add: periods ---------- */
const PERIOD_RES: [RegExp, DueKind, number][] = [
  [/\b(?:by\s+|before\s+)?(?:the\s+)?end\s+of\s+next\s+week\b/i, "week", 1],
  [/\b(?:by\s+|for\s+|during\s+|sometime\s+)?next\s+week\b/i, "week", 1],
  [/\b(?:by\s+|before\s+)?(?:the\s+)?end\s+of\s+(?:the\s+|this\s+)?week\b|\b(?:by\s+)?eow\b/i, "week", 0],
  [/\b(?:by\s+|for\s+|during\s+|sometime\s+|later\s+)?this\s+week\b|\bwithin\s+the\s+week\b/i, "week", 0],
  [/\b(?:by\s+|before\s+)?(?:the\s+)?end\s+of\s+next\s+month\b/i, "month", 1],
  [/\b(?:by\s+|for\s+|during\s+|sometime\s+)?next\s+month\b/i, "month", 1],
  [/\b(?:by\s+|before\s+)?(?:the\s+)?end\s+of\s+(?:the\s+|this\s+)?month\b|\b(?:by\s+)?eom\b/i, "month", 0],
  [/\b(?:by\s+|for\s+|during\s+|sometime\s+|later\s+)?this\s+month\b|\bwithin\s+the\s+month\b/i, "month", 0],
];
const tidy = (s: string) => s.replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").replace(/^[\s,;:\-–]+|[\s,;:\-–]+$/g, "").trim();

/* "this week", "by end of week", "eow", "next week", "this month", "eom", "next month" → the period, and the text without it */
export function parsePeriod(text: string, today: string): { kind: DueKind; due: string; clean: string; phrase: string } | null {
  for (const [re, kind, n] of PERIOD_RES) {
    const m = re.exec(text);
    if (!m) continue;
    return { kind, due: periodFrom(kind, today, n), clean: tidy(text.slice(0, m.index) + " " + text.slice(m.index + m[0].length)), phrase: m[0].trim() };
  }
  return null;
}

/* ---------- durations ---------- */
const NUM = "(\\d+(?:\\.\\d+)?)";
const PRE = "(?:(?:for|takes|about|around|~)\\s*)?";
const DUR_RES: [RegExp, (m: RegExpExecArray) => number][] = [
  [new RegExp("(^|[^\\w:])" + PRE + "(\\d+)h(\\d{2})m?(?![\\w:])", "i"), (m) => +m[2] * 60 + +m[3]],
  [new RegExp("(^|[^\\w:])" + PRE + "(\\d+)\\s*(?:h|hrs?|hours?)\\s*(?:and\\s+)?(\\d{1,2})\\s*(?:m|mins?|minutes?)(?![\\w:])", "i"), (m) => +m[2] * 60 + +m[3]],
  [new RegExp("(^|[^\\w:])" + PRE + "an?\\s+hour\\s+and\\s+a\\s+half(?!\\w)", "i"), () => 90],
  [new RegExp("(^|[^\\w:])" + PRE + "half\\s+an?\\s+hour(?!\\w)", "i"), () => 30],
  [new RegExp("(^|[^\\w:])" + PRE + "(?:a\\s+)?quarter\\s+of\\s+an\\s+hour(?!\\w)", "i"), () => 15],
  [new RegExp("(^|[^\\w:])" + PRE + NUM + "\\s*(?:h|hrs?|hours?)(?![\\w:])", "i"), (m) => Math.round(+m[2] * 60)],
  [new RegExp("(^|[^\\w:])" + PRE + "(?:an|one)\\s+hour(?!\\w)", "i"), () => 60],
  [new RegExp("(^|[^\\w:])" + PRE + "(\\d+)\\s*(?:m|mins?|minutes?)(?![\\w:])", "i"), (m) => +m[2]],
];

/* "30m", "1h", "1h30", "1 hr 30 min", "half an hour", "90 min" → minutes, and the text without it. "in 30 minutes" is a time, not a length. */
export function parseDuration(text: string): { minutes: number; clean: string; phrase: string } | null {
  for (const [re, fn] of DUR_RES) {
    const m = re.exec(text);
    if (!m) continue;
    const st = m.index + m[1].length;
    if (/\b(in|within|after|ago)\s*$/i.test(text.slice(0, st)) || /^\s*(ago|later|before|after|from now)\b/i.test(text.slice(m.index + m[0].length))) continue;
    const minutes = fn(m);
    if (!(minutes > 0 && minutes <= 24 * 60)) continue;
    return { minutes, clean: tidy(text.slice(0, st) + " " + text.slice(m.index + m[0].length)), phrase: m[0].slice(m[1].length).trim() };
  }
  return null;
}

/* what someone types in the editor's Duration box: a bare number is minutes */
export function parseDurationInput(s: string): number | null {
  const t = String(s || "").trim();
  if (!t) return null;
  if (/^\d+$/.test(t)) { const n = +t; return n > 0 && n <= 1440 ? n : null; }
  const d = parseDuration(t);
  return d && !d.clean ? d.minutes : null;
}

/* 30 → "30m", 60 → "1h", 90 → "1h30", 125 → "2h05" */
export function fmtMinutes(m: number): string {
  m = Math.max(0, Math.round(m));
  if (m < 60) return m + "m";
  const h = Math.floor(m / 60), r = m % 60;
  return h + "h" + (r ? String(r).padStart(2, "0") : "");
}

/* ---------- capacity ---------- */
export const DEFAULT_WORK = { start: "09:00", end: "17:00" };
export const DEFAULT_EVENT_MINUTES = 60;

/* "09:00", "9:30", "17:00" → minutes after midnight */
export function parseClock(s: string): number | null {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*$/.exec(String(s || ""));
  if (!m) return null;
  const h = +m[1], mi = +(m[2] || 0);
  return h <= 24 && mi < 60 ? h * 60 + mi : null;
}

/* an event's time as the app writes it ("10:00 AM – 11:30 AM", "2:00 PM", "14:00-15:00") → [start, end] minutes.
   No end: an hour. No time, or all day: null (it doesn't fill the working day). */
export function timeRange(s: string | null | undefined, defLen = DEFAULT_EVENT_MINUTES): [number, number] | null {
  const t = String(s || "").trim();
  if (!t || /all\s*day/i.test(t)) return null;
  const CL = /(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/gi;
  const parts: { h: number; m: number; ap: string }[] = [];
  let x: RegExpExecArray | null;
  while ((x = CL.exec(t)) && parts.length < 2) parts.push({ h: +x[1], m: +(x[2] || 0), ap: (x[3] || "").toLowerCase().replace(/\./g, "") });
  if (!parts.length) return null;
  const to = (p: { h: number; m: number; ap: string }, ap: string) => { const a = p.ap || ap; const h = a ? (p.h % 12) + (a === "pm" ? 12 : 0) : p.h; return h * 60 + p.m; };
  const a2 = parts[1] ? parts[1].ap : "";
  const st = to(parts[0], parts[0].ap || a2);
  let en = parts[1] ? to(parts[1], a2 || parts[0].ap) : st + defLen;
  if (en <= st) en += parts[1] && !a2 ? 720 : 0;
  if (en <= st) en = st + defLen;
  if (st < 0 || st >= 24 * 60) return null;
  return [st, Math.min(en, 24 * 60)];
}

/* the minutes between from and to that no busy range covers */
export function freeMinutes(busy: [number, number][], from: number, to: number): number {
  if (!(to > from)) return 0;
  const R = busy.map(([a, b]) => [Math.max(a, from), Math.min(b, to)] as [number, number]).filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]);
  let covered = 0, cur: [number, number] | null = null;
  for (const r of R) {
    if (cur && r[0] <= cur[1]) cur[1] = Math.max(cur[1], r[1]);
    else { if (cur) covered += cur[1] - cur[0]; cur = [r[0], r[1]]; }
  }
  if (cur) covered += cur[1] - cur[0];
  return to - from - covered;
}

/* the one line on Today: "2h free between events · 3h30 of tasks planned" */
export function capacityLine(free: number, planned: number, hasEvents: boolean): string {
  const f = free <= 0 ? "No free time" : fmtMinutes(free) + " free";
  return f + (hasEvents ? " between events" : " in working hours") + " · " + fmtMinutes(planned) + " of tasks planned";
}

/* the whole computation, from events' time strings and tasks' minutes */
export function capacity(eventTimes: (string | null | undefined)[], taskMinutes: (number | null | undefined)[], work: { start?: string; end?: string } = DEFAULT_WORK) {
  const planned = taskMinutes.reduce<number>((n, m) => n + (typeof m === "number" && m > 0 ? m : 0), 0);
  let from = parseClock(work.start || "") ?? parseClock(DEFAULT_WORK.start)!, to = parseClock(work.end || "") ?? parseClock(DEFAULT_WORK.end)!;
  if (!(to > from)) { from = parseClock(DEFAULT_WORK.start)!; to = parseClock(DEFAULT_WORK.end)!; } // a backwards setting: the default day
  const busy = eventTimes.map((t) => timeRange(t)).filter((r): r is [number, number] => !!r);
  const free = freeMinutes(busy, from, to);
  const inside = busy.some(([a, b]) => b > from && a < to);
  return { free, planned, over: planned > free, line: planned ? capacityLine(free, planned, inside) : "" };
}

/* Quick day picks for moving a task (owner, 2026-12-08: "give relative date quick picks when moving dates… drop down from the
   button, don't open a whole modal"). Relative to today, on the owner's Sunday-to-Saturday week: Today, Tomorrow, the day
   after by name, This Weekend (Saturday, when it is later than that), Next Week (its Sunday), In 2 Weeks and Next Month (its 1st).
   The same day never shows twice. `short` is the day as "Wed, Dec 9" for the right-hand side of the menu. */
const WDS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WDLONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const quickShort = (s: string) => { const d = pd(s); return WDS[d.getDay()] + ", " + MONS[d.getMonth()] + " " + d.getDate(); };
export function quickDays(today: string): { label: string; day: string; short: string }[] {
  const t2 = addDays(today, 2), sat = addDays(weekStartOf(today), 6), nm = pd(today);
  const L: [string, string][] = [["Today", today], ["Tomorrow", addDays(today, 1)], [WDLONG[pd(t2).getDay()], t2]];
  if (sat > t2) L.push(["This Weekend", sat]);
  L.push(["Next Week", addDays(weekStartOf(today), 7)], ["In 2 Weeks", addDays(today, 14)], ["Next Month", ymd(new Date(nm.getFullYear(), nm.getMonth() + 1, 1))]);
  const seen = new Set<string>();
  return L.filter(([, d]) => !seen.has(d) && !!seen.add(d)).map(([label, day]) => ({ label, day, short: quickShort(day) }));
}
