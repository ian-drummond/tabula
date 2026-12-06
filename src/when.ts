// Reading a day and a time of day out of typed words ("lunch with Jen Friday at noon", "call 2-3pm tomorrow").
// Moved out of public/legacy/app.js unchanged in behaviour; the legacy app reads it as `window.tabulaWhen` (`WH` in app.js).
import { addDays, today, pd, ymd } from "./basics";
import { fmtMin } from "./eventTime";

const WDLOW = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MNL3 = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export interface When {
  /** "YYYY-MM-DD", or null when the words name no day */
  date: string | null;
  /** "9:00 AM" or "2:00 PM – 3:00 PM", or "" */
  time: string;
  /** the words with the day and time taken out (the words as typed, trimmed, if nothing is left) */
  clean: string;
}

/**
 * The day and time in a text. A bare range ("2-3") counts only with "from/between/at", a part of day ("afternoon"), or `loose`
 * (the text is an event); counts like "chapters 2-3" never do. Hours without am/pm are guessed: 7 to 11 is morning, else afternoon,
 * unless the words say morning or evening. A month day already past this year means next year.
 */
export function parseWhen(t: unknown, loose?: boolean): When {
  let s = " " + String(t || "") + " ",
    date: string | null = null,
    time = "";
  const lc0 = s.toLowerCase();
  const part = /\b(tonight|tomorrow night|this evening|this afternoon|afternoon|evening)\b/.test(lc0)
    ? "pm"
    : /\b(this morning|morning)\b/.test(lc0)
      ? "am"
      : "";
  const apOf = (x: string | undefined) => (x ? (/^p/i.test(x) ? "pm" : "am") : "");
  const guess = (h: number) => (part === "am" ? "am" : part === "pm" ? "pm" : h >= 7 && h <= 11 ? "am" : "pm");
  const to24 = (h: number, ap: string) => (ap === "pm" ? (h % 12) + 12 : h % 12);
  const RNG =
    /(^|[^\d/:.-])(?:(from|between|at)\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*(-|–|—|to|until|till|and)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?(?![\d/:-]|\s*(?:am|pm|a\.m|p\.m)\b)/i;
  const m = s.match(RNG);
  if (m && m.index !== undefined) {
    const pre = (m[2] || "").toLowerCase(),
      sep = m[6].toLowerCase(),
      H1 = +m[3],
      H2 = +m[7],
      M1 = +(m[4] || 0),
      M2 = +(m[8] || 0);
    let a1 = apOf(m[5]);
    const a2 = apOf(m[9]);
    const before = s.slice(0, m.index + m[1].length);
    const bare = !a1 && !a2 && !m[4] && !m[8];
    let ok =
      H1 <= 24 &&
      H2 <= 24 &&
      M1 < 60 &&
      M2 < 60 &&
      !(sep === "and" && pre !== "between") &&
      !/\b(chapters?|ch|pages?|pp|sections?|lessons?|weeks?|days?|verses?|lines?|vol|no|ex|exercises?|units?|#)\.?\s*$/i.test(before);
    if (ok && bare && !(pre || part || loose)) ok = false;
    if (ok) {
      let st: number, en: number;
      if (H1 > 12 || H2 > 12) {
        st = H1 * 60 + M1;
        en = H2 * 60 + M2;
      } else {
        if (!a1 && a2) {
          a1 = a2;
          if (to24(H1, a1) * 60 + M1 >= to24(H2, a2) * 60 + M2) a1 = a1 === "pm" ? "am" : "pm";
        }
        if (!a1) a1 = guess(H1);
        st = to24(H1, a1) * 60 + M1;
        if (a2) en = to24(H2, a2) * 60 + M2;
        else {
          en = (H2 % 12) * 60 + M2 + (st >= 720 ? 720 : 0);
          while (en <= st) en += 720;
        }
      }
      time = fmtMin(st) + " – " + fmtMin(en);
      s = s.replace(RNG, "$1 ");
    }
  }
  if (!time) {
    const one = (re: RegExp, fn: (mm: RegExpMatchArray) => string) => {
      if (time) return;
      const mm = s.match(re);
      if (mm) {
        const r = fn(mm);
        if (r) {
          time = r;
          s = s.replace(re, "$1 ");
        }
      }
    };
    one(/(^|[^\d/:.-])(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?![a-z])/i, (mm) => {
      const h = +mm[2];
      if (h < 1 || h > 12) return "";
      return fmtMin(to24(h, apOf(mm[4])) * 60 + +(mm[3] || 0));
    });
    one(/(^|[^\w])(?:at\s+)?(noon|midnight)\b/i, (mm) => (/noon/i.test(mm[2]) ? "12:00 PM" : "12:00 AM"));
    one(/(^|[^\d/:.-])(\d{1,2}):(\d{2})(?![\d:])/, (mm) => {
      const h = +mm[2],
        mi = +mm[3];
      if (h > 23 || mi > 59) return "";
      return h > 12 || h === 0 ? fmtMin(h * 60 + mi) : fmtMin(to24(h, guess(h)) * 60 + mi);
    });
    one(/(^|[^\d/:.-])at\s+(\d{1,2})(?![\d/:-])/i, (mm) => {
      const h = +mm[2];
      if (h < 1 || h > 12) return "";
      return fmtMin(to24(h, guess(h)) * 60);
    });
  }
  const D = (re: RegExp, fn: (mm: RegExpMatchArray) => string | null) => {
    if (date) return;
    const mm = s.match(re);
    if (mm) {
      const d = fn(mm);
      if (d) {
        date = d;
        s = s.replace(re, " ");
      }
    }
  };
  D(/\b(?:the )?day after tomorrow\b/i, () => addDays(today(), 2));
  D(/\btomorrow\b/i, () => addDays(today(), 1));
  D(/\byesterday\b/i, () => addDays(today(), -1));
  D(/\b(?:today|tonight|this (?:morning|afternoon|evening))\b/i, () => today());
  D(/\bin (\d+) (day|week)s?\b/i, (mm) => addDays(today(), +mm[1] * (mm[2].toLowerCase() === "week" ? 7 : 1)));
  D(/\b(?:(next|this|on|by|before)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i, (mm) => {
    const idx = WDLOW.indexOf(mm[2].toLowerCase());
    let n = (idx - pd(today()).getDay() + 7) % 7;
    if (n === 0 && /next/i.test(mm[1] || "")) n = 7;
    return addDays(today(), n);
  });
  D(
    /\b(?:on\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s*(\d{4}))?/i,
    (mm) => {
      const mi = MNL3.indexOf(mm[1].slice(0, 3).toLowerCase()),
        dd = +mm[2];
      if (dd < 1 || dd > 31) return null;
      const y0 = pd(today()).getFullYear();
      if (mm[3]) return ymd(new Date(+mm[3], mi, dd));
      let d = ymd(new Date(y0, mi, dd));
      if (d < today()) d = ymd(new Date(y0 + 1, mi, dd));
      return d;
    },
  );
  D(/\b(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/, (mm) => {
    const mo = +mm[1],
      dd = +mm[2];
    if (mo < 1 || mo > 12 || dd < 1 || dd > 31) return null;
    const y0 = pd(today()).getFullYear();
    if (mm[3]) return ymd(new Date(mm[3].length === 2 ? 2000 + +mm[3] : +mm[3], mo - 1, dd));
    let d = ymd(new Date(y0, mo - 1, dd));
    if (d < today()) d = ymd(new Date(y0 + 1, mo - 1, dd));
    return d;
  });
  if (date || time) s = s.replace(/\b(?:in the |this )?(?:morning|afternoon|evening|tonight)\b/gi, " ");
  let clean = s
    .replace(/\s+,/g, ",")
    .replace(/([,;])\s*(?=[,;])/g, "")
    .replace(/,\s*(with|w\/)\b/gi, " $1")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,;:\-–]+|[\s,;:\-–]+$/g, "");
  clean = clean.replace(/\s+\b(?:at|on|from|by|for|this|next|until|till)\s*$/i, "").trim();
  return { date, time, clean: clean || String(t || "").trim() };
}
