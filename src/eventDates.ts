// Days an event's words give that its saved days don't (owner, 2026-12-27, about "Dec 25-30: Florida" saved as Dec 25 alone: "that's
// a sort of thing that I would want to notice… if an event has the dates in the title or in the description or if there's a note or
// something else attached to that event that mentions the dates").
// `dateHint` reads, in this order: the event's title, its details, then what is linked to it. It returns one correction, with the
// words it came from, or null. No AI. It only ever suggests: app.js lists it in Review › Event times and days, which also puts it in
// the event's own Suggested box (window.tabulaEventDates, `EDT` there); at intake (`ownSpan`) it fills the last day of a new event
// whose own title or details give the days.
// Careful by design, because details mention many dates that aren't the event's:
// - a range counts when it starts on the event's day (or, in a title, near it); a range elsewhere in the details only for a trip;
// - a single other day counts only where the words say it is the event's ("Dec 12: Lunch", "Date: Dec 12", "moved to Dec 12");
// - the end of a trip is also read from the way home ("return DL 1312 on Wed Dec 30", a linked "Flight home").
import { eventKind, type EvLike } from "./kinds";

export interface DatedEvent extends EvLike {
  id: string;
  date?: string;
  end?: string;
  time?: string;
  datePrec?: string;
}
export interface LinkedText {
  id: string;
  title: string;
  text: string;
  /** a linked event's own first day */
  day?: string;
}
export interface DateHint {
  date: string;
  /** last day, "" for a single day */
  end: string;
  from: "title" | "details" | "linked";
  /** the linked item it was read in */
  source?: { id: string; title: string };
  /** the words that say so */
  quote: string;
  /** the title with its dates taken out, when the title gave them */
  title?: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONS = "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec";
const MON = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const WD = "(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\\.?,?\\s+)";
const ORD = "(?:st|nd|rd|th)?";
const YR = "(?:,?\\s*(20\\d\\d)\\b)?";
/* not a clock time, a fraction or part of a longer number */
const TAIL = "(?!\\d|:\\d|\\/|\\s*[ap]\\.?m\\b|\\s*%)";
const DASH = "\\s*(?:-|–|—|to|through|thru|until|till)\\s*";
const RANGE = new RegExp(
  `\\b${WD}?(?:(${MON})\\s+(\\d{1,2})${ORD}|(\\d{1,2})\\/(\\d{1,2}))${YR}${DASH}${WD}?(?:(${MON})\\s+|(\\d{1,2})\\/)?(\\d{1,2})${ORD}${TAIL}${YR}`,
  "gi",
);
const ONE = `${WD}?(${MON})\\s+(\\d{1,2})${ORD}${TAIL}${YR}`;
const SHORT_WD = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const WDW = "(sun|mon|tue|wed|thu|fri|sat)[a-z]{0,6}";
const WDRANGE = new RegExp(`\\(\\s*${WDW}\\.?\\s*(?:-|–|—|to|through|thru)\\s*${WDW}\\.?\\s*\\)`, "i");

const at = (d: string) => Date.parse(d + "T12:00:00Z");
export const daysBetween = (a: string, b: string): number => Math.round((at(b) - at(a)) / 864e5);
const plus = (d: string, n: number) => new Date(at(d) + n * 864e5).toISOString().slice(0, 10);
const month = (w: string) => MONS.split("|").indexOf(w.slice(0, 3).toLowerCase()) + 1;

/** a month and day as a real date: in the year given, else the year that puts it nearest `near` */
function dateOf(m: number, d: number, year: string | undefined, near: string): string {
  const mk = (y: number) => {
    const s = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return m >= 1 && m <= 12 && !isNaN(at(s)) && new Date(at(s)).toISOString().slice(0, 10) === s ? s : "";
  };
  if (year) return mk(+year);
  const y = +near.slice(0, 4);
  return [mk(y), mk(y - 1), mk(y + 1)].filter(Boolean).sort((a, b) => Math.abs(daysBetween(near, a)) - Math.abs(daysBetween(near, b)))[0] || "";
}

interface Span { start: string; end: string; quote: string; index: number }
/** every "Dec 25-30", "12/28 – 1/2", "Fri, Dec 25 to Wed, Dec 30" in a text */
export function readRanges(text: string, near: string): Span[] {
  const out: Span[] = [];
  for (const m of String(text || "").matchAll(RANGE)) {
    const m1 = m[1] ? month(m[1]) : +m[3], d1 = +(m[2] || m[4]), m2 = m[6] ? month(m[6]) : m[7] ? +m[7] : m1, d2 = +m[8];
    /* "12/25-30" is a range, "3/4-1" is not a date */
    const start = dateOf(m1, d1, m[5] || (m[9] && m2 >= m1 ? m[9] : undefined), near);
    if (!start) continue;
    const end = dateOf(m2, d2, m[9] || (m2 >= m1 ? start.slice(0, 4) : String(+start.slice(0, 4) + 1)), start);
    if (!end || end <= start || daysBetween(start, end) > 120) continue;
    out.push({ start, end, quote: m[0].trim(), index: m.index! });
  }
  return out;
}

/** a title without its dates: "Dec 25-30: Florida" → "Florida" */
export function withoutDates(title: string, quote: string): string {
  const i = title.indexOf(quote);
  const t = (i < 0 ? title : title.slice(0, i).replace(/\b(?:on|from)\s*$/i, "") + " " + title.slice(i + quote.length)).replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/^[\s:,–—-]+|[\s:,–—-]+$/g, "").replace(/\s+(?:on|from)$/i, "");
  return t || title;
}

/** the days in a line typed for a new event ("Florida Dec 25-30"), and the line without them */
export function typedRange(text: string, today: string): { date: string; end: string; clean: string } | null {
  const r = readRanges(text, today)[0];
  if (!r || /\b(?:since|due|by|before|after|re|week of|context from)\s*$/i.test(text.slice(0, r.index))) return null;
  return { date: r.start, end: r.end, clean: withoutDates(text, r.quote) };
}

/* getting there, not the trip itself: a flight's details give the return flight too */
const LEG = /\b(flight|fly|flying|flew|drive|driving|train|bus|ferry|uber|lyft|check[- ]?in|pick[- ]?up|drop[- ]?off|airport|packing|pack)\b/i;
const isTrip = (e: DatedEvent): boolean => !LEG.test(String(e.text || "")) && (eventKind(e).id === "trip" || /\b(trip|vacation|cruise|getaway)\b/i.test(String(e.text || "")) || (!!e.end && !!e.date && e.end > e.date));
const plain = (s: string) => s.replace(/[*_`]+/g, "");

/** the last day a new event's own title or details give, when they start on its day: "" when they give none */
export function ownSpan(e: DatedEvent): string {
  const h = ownHint(e);
  return h && h.end && h.date === e.date ? h.end : "";
}

function ownHint(e: DatedEvent): DateHint | null {
  const d = String(e.date || ""), title = String(e.text || ""), body = plain(String(e.detail || "")).slice(0, 6000);
  if (!DAY.test(d)) return null;
  /* a range in the title: on the event's day it gives the last day; near it, it corrects both */
  const R = readRanges(title, d);
  const r = R.find((x) => x.start === d) || R.find((x) => Math.abs(daysBetween(d, x.start)) <= 45 && !ELSE.test(title.slice(0, x.index)));
  if (r) return { date: r.start, end: r.end, from: "title", quote: r.quote, title: withoutDates(title, r.quote) };
  /* "Staying with the Lees (Fri-Sun)" */
  const w = title.match(WDRANGE);
  if (w) {
    const ix = (s: string) => SHORT_WD.indexOf(s.slice(0, 3).toLowerCase()), a = ix(w[1]), b = ix(w[2]);
    if (new Date(at(d)).getUTCDay() === a && a !== b) return { date: d, end: plus(d, (b - a + 7) % 7), from: "title", quote: w[0], title: withoutDates(title, w[0]) };
  }
  if (!R.length) {
    /* one day, where the title says it is the event's: at its start, or at its end ("Dentist on Dec 12") */
    const m = title.match(new RegExp(`^\\s*${ONE}\\s*[:–—-]\\s*\\S`, "i")) || title.match(new RegExp(`(?:\\son\\s+|\\(|,\\s*)${ONE}\\)?\\s*$`, "i"));
    const day = m ? dateOf(month(m[1]), +m[2], m[3], d) : "";
    if (m && day && day !== d && Math.abs(daysBetween(d, day)) <= 45) {
      const q = m[0].replace(/^[\s(,]+|[\s):–—-]+\S?$/g, "").replace(/^on\s+/i, "").trim();
      return { date: day, end: shifted(e, day), from: "title", quote: q };
    }
  }
  /* the details: a range from the event's own day, unless it has a clock time (a dinner on a day of something longer) */
  const B = readRanges(body, d), trip = isTrip(e);
  const own = B.find((x) => x.start === d && (trip || !e.time || e.time === "all day") && !LEG.test(title)) || (trip ? B.find((x) => x.start <= last(e) && x.end >= d) : undefined);
  if (own) return { date: own.start, end: own.end, from: "details", quote: own.quote };
  const lab = body.match(new RegExp(`(?:^|\\n)\\s*(?:[-•]\\s*)?(?:date|when|day)\\s*:\\s*${ONE}`, "i")) || body.match(new RegExp(`\\b(?:moved|rescheduled|postponed|pushed|changed)\\s+(?:back\\s+|up\\s+)?(?:to|until)\\s+${ONE}`, "i"));
  const day = lab ? dateOf(month(lab[1]), +lab[2], lab[3], d) : "";
  if (lab && day && (day < d || day > last(e)) && Math.abs(daysBetween(d, day)) <= 120) return { date: day, end: shifted(e, day), from: "details", quote: lab[0].trim() };
  if (trip) {
    const b = wayBack(body, e);
    if (b) return { date: d, end: b.day, from: "details", quote: b.quote };
  }
  return null;
}
/* words before a date that say it is about something else */
const ELSE = /\b(from|since|due|by|before|after|re|for|until|week of|context)\s*$/i;
const last = (e: DatedEvent): string => (e.end && e.end > String(e.date || "") ? e.end : String(e.date || ""));
const shifted = (e: DatedEvent, to: string): string => (last(e) > String(e.date) ? plus(to, daysBetween(String(e.date), last(e))) : "");

const HOME = "(?:return(?:s|ing)?(?!\\s+(?:the|it|them|to work))|(?:fly|flying|flight|drive|driving|head|heading|come|coming|get|getting|back|travel|train)\\s+(?:back|home)|(?:be|are|am)\\s+back)";
/** the day of the way home, in the same sentence as the words for it, after the trip starts */
function wayBack(text: string, e: DatedEvent): { day: string; quote: string } | null {
  const d = String(e.date || "");
  for (const m of text.matchAll(new RegExp(`\\b${HOME}\\b[^.\\n;!?]{0,60}?\\b${ONE}`, "gi"))) {
    const day = dateOf(month(m[1]), +m[2], m[3], d);
    if (day > d && daysBetween(d, day) <= 60) return { day, quote: m[0].trim() };
  }
  return null;
}
const HOMEWARD = new RegExp(`\\b${HOME}\\b`, "i");

/** the correction to offer for an event, or null when its days already agree with its words */
export function dateHint(e: DatedEvent, linked: LinkedText[] = []): DateHint | null {
  const d = String(e.date || ""), l = last(e);
  if (!DAY.test(d) || (e.datePrec && e.datePrec !== "day")) return null;
  const same = (h: { date: string; end: string }) => h.date === d && (h.end || h.date) === l;
  const own = ownHint(e);
  if (own) return same(own) ? null : own;
  if (!isTrip(e)) return null;
  /* linked items: a range that starts with the trip, or the way home; only to lengthen it, since a note may cover part of it */
  let best: DateHint | null = null;
  const take = (end: string, x: LinkedText, quote: string) => {
    if (end > l && (!best || end > best.end)) best = { date: d, end, from: "linked", source: { id: x.id, title: x.title }, quote };
  };
  for (const x of linked) {
    const t = plain(x.title + "\n" + x.text).slice(0, 6000);
    readRanges(t, d).filter((r) => r.start === d).forEach((r) => take(r.end, x, r.quote));
    const b = wayBack(t, e);
    if (b) take(b.day, x, b.quote);
    if (x.day && DAY.test(x.day) && x.day > d && daysBetween(d, x.day) <= 60 && HOMEWARD.test(x.title)) take(x.day, x, x.title);
  }
  return best;
}
