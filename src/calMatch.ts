// Is a calendar event one the owner already has? (owner, 2026-12-06: the calendar pull offered "Ian: AC/DC Tribute
// Photography" at 8 PM although "Photograph AC/DC show at the Larcom" at 8 PM was already on the day.)
// The legacy app first compares titles (`sameEv` in app.js); these rules catch what a title comparison misses:
// - the same Google event: an item or proposal made from it keeps the event's link (`src.link`), whatever its title became;
// - the same start time on the same day and a distinctive word in common, so a retitled event is still known.

/** an existing item or proposal on the same day, as the matcher needs it */
export interface KnownEvent {
  text: string;
  /** start time as written on the item ("8:00 PM", "8 pm – 10 pm", "20:00", "all day"), if any */
  time?: string | null;
  /** the source link the item or proposal was made from (a Google Calendar event's htmlLink) */
  link?: string | null;
}

/** an event the calendar returned */
export interface IncomingEvent {
  title: string;
  time?: string | null;
  link?: string | null;
}

/** minutes after midnight for the first time in the text, -1 for "all day", or null when there is none */
export function startMinutes(time: unknown): number | null {
  const s = String(time ?? "").trim().toLowerCase();
  if (!s) return null;
  if (/^all[ -]?day$/.test(s)) return -1;
  if (/^noon\b/.test(s)) return 12 * 60;
  if (/^midnight\b/.test(s)) return 0;
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?m?\.?/);
  if (!m) return null;
  let h = +m[1];
  const min = m[2] ? +m[2] : 0;
  if (h > 23 || min > 59) return null;
  if (m[3] === "p" && h < 12) h += 12;
  if (m[3] === "a" && h === 12) h = 0;
  // "8 – 10 pm": the first time takes the second one's am or pm
  if (!m[3] && !m[2] && h <= 12) {
    const ap = s.match(/[-–]\s*\d{1,2}(?::\d{2})?\s*([ap])\.?m?\.?/);
    if (ap && ap[1] === "p" && h < 12) h += 12;
  }
  return h * 60 + min;
}

/** words that name the kind of thing, not which thing: sharing one says nothing */
const COMMON = new Set(
  (
    "the a an and or of for to in on at with w by from my our your his her their about into over after before " +
    "meeting meet mtg call zoom teams class lecture lunch dinner breakfast coffee appointment appt event session " +
    "practice game show party review sync check team staff office hours work home day night morning evening " +
    "time week weekly daily monthly group chat catch up drop off pick pickup dropoff visit trip"
  ).split(" "),
);

/** the distinctive words of a title: lower case, "AC/DC" kept as one word, a leading "Ian:"-style owner tag dropped */
export function keyWords(title: unknown): string[] {
  const t = String(title ?? "")
    .toLowerCase()
    .replace(/^\s*[a-z]+:\s+/, "")
    .replace(/(\w)[/'’.&](?=\w)/g, "$1");
  return [...new Set(t.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !COMMON.has(w) && !/^\d+$/.test(w)))];
}

/** "photograph", "photography" and "photographing" are one word; so are "photo" and "photos" */
function wordsMatch(a: string, b: string): boolean {
  if (a === b) return true;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  return s.length >= 5 && l.startsWith(s);
}

/** how many distinctive words two titles share */
export function sharedWords(a: unknown, b: unknown): number {
  const B = keyWords(b);
  return keyWords(a).filter((w) => B.some((x) => wordsMatch(w, x))).length;
}

/** true when the incoming calendar event is the known item or proposal (same day assumed for the time rule) */
export function sameCalEvent(known: KnownEvent, ev: IncomingEvent): boolean {
  if (known.link && ev.link && known.link === ev.link) return true;
  const a = startMinutes(known.time), b = startMinutes(ev.time);
  if (a === null || b === null || a !== b) return false;
  // an all-day event has no time to lean on, so it needs more of the title in common
  return sharedWords(known.text, ev.title) >= (a === -1 ? 2 : 1);
}
