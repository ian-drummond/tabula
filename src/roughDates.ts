// Rough dates: an item that happened in a week, month, season or year rather than on a known day ("summer 1998", "around 2004").
// The item keeps a stand-in `date` in the middle of that span and says how exact it is in `datePrec` (and `dateApprox` for "around").
// Moved out of public/legacy/app.js unchanged in behaviour; the legacy app reads it as `window.tabulaRough` (`RD` in app.js).
import { addDays, pd, shortDate, MON } from "./basics";

export type Prec = "week" | "month" | "season" | "year";
export type Season = "spring" | "summer" | "fall" | "winter";
const PRECS = ["year", "month", "season", "week"];

/** The stand-in day for each season. */
export const SEASON_MID: Record<Season, string> = { spring: "04-15", summer: "07-15", fall: "10-15", winter: "01-15" };
export const seasonOfMonth = (m: number): Season =>
  m >= 3 && m <= 5 ? "spring" : m >= 6 && m <= 8 ? "summer" : m >= 9 && m <= 11 ? "fall" : "winter";

/** The stand-in day for a span: a week's Wednesday, a month's 15th, a season's middle, a year's July 1. */
export function fuzzyNorm(prec: string | undefined, date: string): string {
  const y = +String(date).slice(0, 4);
  if (!y) return date;
  if (prec === "week") {
    const full = /^\d{4}-\d\d-\d\d$/.test(String(date)) ? String(date) : y + "-07-01";
    return addDays(full, -((pd(full).getDay() + 6) % 7) + 2);
  }
  if (prec === "year") return y + "-07-01";
  if (prec === "month") return y + "-" + (String(date).slice(5, 7) || "06") + "-15";
  if (prec === "season") return y + "-" + SEASON_MID[seasonOfMonth(+String(date).slice(5, 7) || 7)];
  return date;
}

export interface Dated {
  date?: string;
  datePrec?: string;
  dateApprox?: boolean;
}
export const isFuzzy = (i: Dated | null | undefined): boolean => !!(i && i.datePrec && i.datePrec !== "day");

/** "Week of Mon, Jun 1", "Jun 1998", "Summer 1998", "c. 2004"; an exact day as shortDate. */
export function dateLabel(i: Dated | null | undefined): string {
  if (!isFuzzy(i)) return i && i.date ? shortDate(i.date) : "";
  const it = i as Dated & { date: string };
  const d = pd(it.date),
    y = d.getFullYear(),
    c = it.dateApprox ? "c. " : "";
  if (it.datePrec === "week") {
    const mon = addDays(it.date, -2),
      my = pd(mon).getFullYear();
    return c + "Week of " + shortDate(mon) + (my !== new Date().getFullYear() ? ", " + my : "");
  }
  if (it.datePrec === "year") return c + y;
  if (it.datePrec === "month") return c + MON[d.getMonth()] + " " + y;
  const se = seasonOfMonth(d.getMonth() + 1);
  return c + se[0].toUpperCase() + se.slice(1) + " " + y;
}

export interface Rough {
  prec: Prec;
  date: string;
  label: string;
  approx?: boolean;
}
const MON3 = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** A rough date written in text ("the week of June 3", "summer of 1998", "March 2001", "around 2004", "back in 1990"), or null. */
export function parseFuzzy(t: string): Rough | null {
  let m: RegExpMatchArray | null;
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
  if (
    (m = t.match(
      /\b(?:the\s+)?week\s+of\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*((?:19|20)\d\d))?/i,
    ))
  ) {
    const mo = MON3.indexOf(m[1].toLowerCase().slice(0, 3)) + 1,
      yr = m[3] || String(new Date().getFullYear()),
      iso = yr + "-" + String(mo).padStart(2, "0") + "-" + String(+m[2]).padStart(2, "0"),
      w = fuzzyNorm("week", iso);
    return { prec: "week", date: w, label: "Week of " + shortDate(addDays(w, -2)) };
  }
  if ((m = t.match(/\b(spring|summer|fall|autumn|winter)\s+(?:of\s+)?((?:19|20)\d\d)\b/i))) {
    const se = m[1].toLowerCase().replace("autumn", "fall") as Season;
    return { prec: "season", date: m[2] + "-" + SEASON_MID[se], label: cap(se) + " " + m[2] };
  }
  if ((m = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?,?\s+(?:of\s+)?((?:19|20)\d\d)\b/i))) {
    const mo = MON3.indexOf(m[1].toLowerCase().slice(0, 3)) + 1;
    return { prec: "month", date: m[2] + "-" + String(mo).padStart(2, "0") + "-15", label: cap(m[1].toLowerCase()) + " " + m[2] };
  }
  if ((m = t.match(/\b(?:around|circa|about|roughly|c\.|ca\.)\s+((?:19|20)\d\d)\b/i)))
    return { prec: "year", date: m[1] + "-07-01", label: "c. " + m[1], approx: true };
  if ((m = t.match(/\b(?:in|during|back in)\s+((?:19|20)\d\d)\b/i))) return { prec: "year", date: m[1] + "-07-01", label: m[1] };
  return null;
}

/** The AI's reading of a rough date (`date` "1998" or "1998-06", or a full day with `datePrec`), or null for an exact day. */
export function fuzzyFromOutput(x: { date?: unknown; datePrec?: unknown; dateText?: unknown; dateApprox?: unknown } | null | undefined): {
  prec: string;
  date: string;
  label: string;
  approx: boolean;
} | null {
  const d = String((x && x.date) || "");
  if (/^\d{4}$/.test(d) || /^\d{4}-\d\d$/.test(d)) {
    const prec = /^\d{4}$/.test(d) ? "year" : "month";
    const p = PRECS.includes(x!.datePrec as string) ? (x!.datePrec as string) : prec;
    return { prec: p, date: fuzzyNorm(p, d), label: String(x!.dateText || "").slice(0, 40), approx: !!x!.dateApprox };
  }
  if (PRECS.includes((x && x.datePrec) as string) && /^\d{4}-\d\d-\d\d$/.test(d))
    return { prec: x!.datePrec as string, date: fuzzyNorm(x!.datePrec as string, d), label: String(x!.dateText || "").slice(0, 40), approx: !!x!.dateApprox };
  return null;
}
