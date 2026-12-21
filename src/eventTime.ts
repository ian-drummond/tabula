// Clock times in event titles, and spotting the same event entered twice.
// Moved out of public/legacy/app.js unchanged in behaviour; the legacy app reads it as `window.tabulaTime` (`TM` in app.js).

/** One clock time as people type it: "9", "9:30", "9am", "9.30 p.m.", "14:00", "noon", "midnight". */
export const TPAT =
  "(?:noon|midnight|\\d{1,2}(?::\\d{2})?\\s*(?:[ap]\\.?m\\.?|[ap](?![a-z]))|(?:[01]?\\d|2[0-3]):[0-5]\\d)";
/** A time or time range at the start of a title, followed by the rest of the title ("9am - 10am Dentist"). */
export const TIMERE = new RegExp("^\\s*(" + TPAT + "(?:\\s*[-–]\\s*" + TPAT + ")?)\\s*[-–:]?\\s+(?=\\S)", "i");
/** The first time anywhere in a text. */
export const TFIND = new RegExp("\\b(" + TPAT + ")", "i");

/** "9am" → "9:00 AM", "all day" → "all day"; "" when the text doesn't start with a time. */
export function normTime(s: unknown): string {
  const str = String(s || "").trim();
  if (/^all[ -]?day$/i.test(str)) return "all day";
  const m = str.match(new RegExp("^[^\\d\\w]*(" + TPAT + ")", "i"));
  if (!m) return "";
  const t = m[1].toLowerCase().replace(/\./g, "");
  if (t === "noon") return "12:00 PM";
  if (t === "midnight") return "12:00 AM";
  const x = t.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])?m?$/);
  if (!x) return "";
  let h = +x[1];
  const mi = x[2] || "00";
  let ap = x[3];
  if (!ap) {
    if (h > 23) return "";
    ap = h >= 12 ? "p" : "a";
    if (h > 12) h -= 12;
    if (h === 0) h = 12;
  } else if (h < 1 || h > 12) return "";
  return h + ":" + mi + " " + (ap === "p" ? "PM" : "AM");
}

/** "9-10am" → "9:00 AM – 10:00 AM"; text that isn't a time comes back as it was. */
export function normRange(s: unknown): string {
  const str = String(s || "").trim();
  const parts = str.split(/\s*[-–]\s*/);
  if (parts[1] && /^\d{1,2}(:\d\d)?$/.test(parts[0])) {
    const ap = (parts[1].match(/[ap]\.?m?\.?$/i) || [""])[0];
    if (ap) parts[0] += ap;
  }
  const a = normTime(parts[0]);
  if (!a) return str;
  let b = parts[1] ? normTime(parts[1]) : "";
  /* an end typed without AM or PM that would fall before the start is the same afternoon: "noon-1:30" ends at 1:30 PM */
  const hb = parts[1] && parts[1].match(/^(\d{1,2})(:\d\d)?$/);
  if (b && hb && +hb[1] >= 1 && +hb[1] <= 12) {
    const sa = timeMin(a), sb = timeMin(b);
    if (sa !== null && sb !== null && sa >= 0 && sb < sa && sb + 720 > sa) b = fmtMin(sb + 720);
  }
  return b ? a + " – " + b : a;
}

/** Splits a leading time off an event's title: `t` is the title without it, `time` the item's time or the one found. */
export function cleanTitle(it: { text?: unknown; time?: unknown }): { t: unknown; time: string } {
  const text = String(it.text || "");
  const m = text.match(TIMERE);
  return { t: m ? text.replace(TIMERE, "") : it.text, time: normRange(it.time || (m ? m[1] : "")) };
}

/** Minutes after midnight; -1 for all day; null when there is no time. */
export function timeMin(s: unknown): number | null {
  const t = normTime(s);
  if (t === "all day") return -1;
  const m = t.match(/^(\d+):(\d\d) (AM|PM)$/);
  if (!m) return null;
  let h = +m[1] % 12;
  if (m[3] === "PM") h += 12;
  return h * 60 + +m[2];
}

/** Minutes after midnight (wrapping past a day either way) → "9:05 PM". */
export function fmtMin(m: number): string {
  m = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60),
    mi = m % 60;
  return (h % 12 || 12) + ":" + String(mi).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
}

/** A title boiled down for comparing: no leading time, owner prefix, location or punctuation; "with" and "w/" as "w". */
export function evKey(t: unknown): string {
  return String(t || "")
    .toLowerCase()
    .replace(TIMERE, "")
    .replace(/^\s*ian:\s*/, "")
    .replace(/@.*$/, "")
    .replace(/<>/g, " ")
    .replace(/\bwith\b/g, "w")
    .replace(/\bw\/\s*/g, "w ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Whether two titles name the same thing: equal keys, one a long prefix of the other, or 80% of words shared (at least two). */
export function sameEv(a: unknown, b: unknown): boolean {
  const x = evKey(a),
    y = evKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length >= 8 && y.length >= 8 && (x.startsWith(y) || y.startsWith(x))) return true;
  const A = new Set(x.split(" ")),
    B = new Set(y.split(" "));
  let c = 0;
  A.forEach((w) => B.has(w) && c++);
  return c / Math.max(A.size, B.size) >= 0.8 && Math.min(A.size, B.size) >= 2;
}

export interface DupItem {
  id: string;
  kind?: string;
  date?: string;
  text?: unknown;
  detail?: string;
  people?: unknown[];
  created?: number;
}

/** Which of two copies to keep first: longer notes, then more people, then the older one. */
export const richer = (a: DupItem, b: DupItem): number =>
  (b.detail || "").length - (a.detail || "").length ||
  (b.people || []).length - (a.people || []).length ||
  (a.created || 0) - (b.created || 0);

/** Tasks or events on the same day and of the same kind whose titles match; each group's first is the one to keep. */
export function dupGroups<T extends DupItem>(list: T[]): T[][] {
  const out: T[][] = [],
    byKey = new Map<string, T[]>();
  list
    .filter((i) => i.kind === "task" || i.kind === "event")
    .forEach((i) => {
      const k = i.date + "|" + i.kind;
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k)!.push(i);
    });
  byKey.forEach((arr) => {
    const used = new Set<string>();
    arr.forEach((a) => {
      if (used.has(a.id)) return;
      const g = [a];
      used.add(a.id);
      arr.forEach((b) => {
        if (!used.has(b.id) && sameEv(a.text, b.text)) {
          g.push(b);
          used.add(b.id);
        }
      });
      if (g.length > 1) out.push(g.sort(richer));
    });
  });
  return out;
}

/** Words too ordinary to say two events are the same one. */
const COMMON = new Set(
  ("meeting call lunch dinner breakfast brunch coffee drinks visit appointment event with from about after before " +
    "context schedule session class work home family morning afternoon evening night time team weekly daily monthly " +
    "check sync review party trip prep plan zoom phone next this that then have been will your their").split(" "),
);
const tellingWords = (t: unknown): string[] =>
  String(t || "")
    .toLowerCase()
    .replace(/[’']s\b/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter((w) => w.length >= 4 && !COMMON.has(w) && !/^\d+$/.test(w));

export interface AlikeItem extends DupItem {
  time?: string;
  within?: string;
}

/** Events that may be one event entered more than once: the same day, titles that match or share a telling word ("Reunion",
 *  "YHS 30th reunion"), and start times no more than an hour apart when both have one. Looser than `dupGroups`, so it is only
 *  ever offered to the owner to check, never acted on. An event inside another, or beside it in the same one, is not a copy. */
export function lookAlikes<T extends AlikeItem>(list: T[]): T[][] {
  const evs = list.filter((i) => i.kind === "event" && i.date);
  const words = new Map(evs.map((i) => [i.id, tellingWords(i.text)]));
  const clock = (i: T) => {
    const m = timeMin(i.time || normTime(i.text));
    return m === null || m < 0 ? null : m;
  };
  const alike = (a: T, b: T) => {
    if (a.date !== b.date || a.within === b.id || b.within === a.id || (a.within && a.within === b.within)) return false;
    const ta = clock(a), tb = clock(b);
    if (ta !== null && tb !== null && Math.abs(ta - tb) > 60) return false;
    return sameEv(a.text, b.text) || words.get(a.id)!.some((w) => words.get(b.id)!.includes(w));
  };
  const used = new Set<string>(), out: T[][] = [];
  evs.forEach((a) => {
    if (used.has(a.id)) return;
    const g = [a];
    used.add(a.id);
    for (let n = 0; n < g.length; n++)
      evs.forEach((b) => {
        if (!used.has(b.id) && alike(g[n], b)) {
          g.push(b);
          used.add(b.id);
        }
      });
    if (g.length > 1) out.push(g);
  });
  return out;
}
