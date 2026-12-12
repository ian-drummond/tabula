// Sensitive items (owner, 2026-12-06: "add an icon for 'sensitive' and make it easy to mark/unmark… not sure why this note was
// tagged sensitive"; then "the review process should tell me if it suggests marking something sensitive, with rationale and allow
// yes/no and even a response for why to try and learn").
// The app never hides an item by itself. A word list finds items that may be sensitive; each becomes a suggestion in Review with
// its rationale (the topic, the words that matched, and the sentence around them). The owner says yes or no, with an optional
// reason. A no teaches: those words are not suggested again (unless a later yes outweighs it). Nothing here touches items;
// the legacy app gets this as `window.tabulaSensitive`.

export type Topic = "money" | "religion" | "conflict" | "health";

export const TOPIC_LABEL: Record<Topic, string> = {
  money: "money",
  religion: "faith",
  conflict: "conflict or job loss",
  health: "health",
};

/** what may make an item sensitive; each pattern matches whole phrases so the rationale can quote them */
export const TRIGGERS: [Topic, RegExp][] = [
  [
    "money",
    /\b(salary|paycheck|\$\s?\d[\d,.]*|loan|mortgage|debt|owes?|owed|taxes|tax return|invoice|bonus|severance|credit card|tithe|net worth|savings|settlement)\b/gi,
  ],
  ["religion", /\b(prayer|prayed|praying|my faith|pastor|sermon|baptis\w*|confession|spiritual direction|theolog\w*)/gi],
  [
    "conflict",
    /\b(argument|argued|fight|fought|furious|resent\w*|upset with|conflict|complained|complaint|fired|laid off|layoff|unemploy\w*|lawsuit|divorce\w*|confront\w*|betray\w*)/gi,
  ],
  ["health", /\b(diagnos\w*|therapy|therapist|counsel+ing|mental health|medication|surgery|cancer|anxiety|depress\w*)/gi],
];

/** one yes or no from the owner, kept so the next suggestions follow it */
export interface Decision {
  phrase: string;
  topic: Topic;
  yes: boolean;
  reason?: string;
  at: number;
}

export interface Learned {
  decisions: Decision[];
}

export interface Finding {
  topic: Topic;
  /** the words that matched, lower case */
  phrase: string;
  /** the sentence (or a window of it) around the words */
  snippet: string;
  /** every distinct phrase that matched and was not declined */
  phrases: string[];
}

export const MAX_DECISIONS = 300;
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** phrases the owner has said are not sensitive (more no than yes) */
export function declined(learn?: Learned | null): Set<string> {
  const n: Record<string, number> = {};
  for (const d of learn?.decisions || []) n[d.phrase] = (n[d.phrase] || 0) + (d.yes ? 1 : -1);
  return new Set(Object.keys(n).filter((p) => n[p] < 0));
}

/** phrases the owner has confirmed (more yes than no) */
export function confirmed(learn?: Learned | null): Set<string> {
  const n: Record<string, number> = {};
  for (const d of learn?.decisions || []) n[d.phrase] = (n[d.phrase] || 0) + (d.yes ? 1 : -1);
  return new Set(Object.keys(n).filter((p) => n[p] > 0));
}

function snippetAt(text: string, i: number, len: number): string {
  // a line break ends a sentence (the title is the first line); the prefix is flattened the same way to find the match
  const fl = (s: string) => s.replace(/([.!?])?[ \t]*\n\s*/g, (_m, p) => (p || ".") + " ").replace(/\s+/g, " ");
  const flat = fl(text);
  const at = fl(text.slice(0, i)).length;
  const starts = [". ", "? ", "! "].map((p) => flat.lastIndexOf(p, at)).filter((x) => x >= 0).map((x) => x + 2);
  let s = starts.length ? Math.max(...starts) : 0;
  const ends = [". ", "? ", "! "].map((p) => flat.indexOf(p, at + len)).filter((x) => x >= 0);
  let e = ends.length ? Math.min(...ends) + 1 : flat.length;
  let cut0 = false;
  let cut1 = false;
  if (at - s > 70) {
    s = flat.lastIndexOf(" ", at - 60) + 1;
    cut0 = true;
  }
  if (e - (at + len) > 70) {
    const sp = flat.indexOf(" ", at + len + 60);
    e = sp < 0 ? flat.length : sp;
    cut1 = true;
  }
  return (cut0 ? "…" : "") + flat.slice(s, e).trim() + (cut1 ? "…" : "");
}

/** why an item may be sensitive, or null. Declined phrases are skipped; a confirmed phrase is preferred. */
export function findSensitive(text: string, learn?: Learned | null): Finding | null {
  const t = String(text || "");
  if (!t.trim()) return null;
  const no = declined(learn);
  const yes = confirmed(learn);
  const hits: { topic: Topic; phrase: string; i: number; len: number }[] = [];
  for (const [topic, re] of TRIGGERS) {
    re.lastIndex = 0;
    for (const m of t.matchAll(re)) {
      const phrase = norm(m[0]);
      if (no.has(phrase)) continue;
      hits.push({ topic, phrase, i: m.index ?? 0, len: m[0].length });
    }
  }
  if (!hits.length) return null;
  const best = hits.find((h) => yes.has(h.phrase)) || hits[0];
  return {
    topic: best.topic,
    phrase: best.phrase,
    snippet: snippetAt(t, best.i, best.len),
    phrases: [...new Set(hits.map((h) => h.phrase))],
  };
}

/** a short rationale for a row or a tooltip: 'mentions "laid off" (conflict or job loss)' */
export function rationale(f: Finding): string {
  const more = f.phrases.filter((p) => p !== f.phrase);
  return `mentions “${f.phrase}”${more.length ? " and " + more.slice(0, 2).map((p) => `“${p}”`).join(", ") : ""} (${TOPIC_LABEL[f.topic]})`;
}

/** record the owner's yes or no on a suggestion; returns a new record, newest last, capped */
export function learnFrom(learn: Learned | null | undefined, f: Pick<Finding, "phrase" | "topic">, yes: boolean, reason: string, now: number): Learned {
  const d: Decision = { phrase: norm(f.phrase), topic: f.topic, yes, at: now };
  const r = String(reason || "").trim().slice(0, 300);
  if (r) d.reason = r;
  return { decisions: [...(learn?.decisions || []), d].slice(-MAX_DECISIONS) };
}

/* ---------- redaction (owner, 2026-12-12: "title the note descriptively and simply put the icon next to it, then when showing the
   note, scrub out just the part that's considered sensitive and require a click to view, more like redacting a document. Unless the
   entire note is about something sensitive, then it should still have a meaningful but vague title with the entire contents redacted
   behind a click.") A sensitive item keeps its own title (a vague one is shown only while its title itself holds sensitive words).
   Its body hides either the sentences that hold sensitive words (or the ones the owner picked, `sensParts`) or, with `sensWhole`
   or when no sentence can be told apart, the whole body. Nothing here changes an item. ---------- */

export interface Span {
  start: number;
  end: number;
}

export interface SensItem {
  text?: string;
  detail?: string;
  sensitive?: boolean;
  /** the owner chose to hide the whole body */
  sensWhole?: boolean;
  /** passages the owner picked; when absent the word list picks them */
  sensParts?: string[];
}

export interface Plan {
  whole: boolean;
  spans: Span[];
}

/** where a span may start: past spaces, list marks, heading marks and quote marks, so Markdown still reads the line */
const LEAD = /^(\s*(?:#{1,4}\s+|>\s?|(?:[-*+•]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)?)/;

/** the sentences of a body, as offsets: a line break ends one, and so does . ! ? followed by a space */
export function sentences(text: string): Span[] {
  const t = String(text || "");
  const out: Span[] = [];
  let off = 0;
  for (const line of t.split("\n")) {
    const lead = (line.match(LEAD) || [""])[0].length;
    const re = /[.!?]+["”’)]*(?=\s)/g;
    let s = lead;
    const push = (a: number, b: number) => {
      while (a < b && /\s/.test(line[a])) a++;
      while (b > a && /\s/.test(line[b - 1])) b--;
      if (b > a) out.push({ start: off + a, end: off + b });
    };
    for (const m of line.matchAll(re)) {
      const e = (m.index ?? 0) + m[0].length;
      if (e <= s) continue;
      push(s, e);
      s = e;
    }
    push(s, line.length);
    off += line.length + 1;
  }
  return out;
}

/** does this text hold a sensitive word the owner hasn't declined? */
export function hasTrigger(text: string, learn?: Learned | null): boolean {
  const t = String(text || "");
  if (!t.trim()) return false;
  const no = declined(learn);
  for (const [, re] of TRIGGERS) {
    re.lastIndex = 0;
    for (const m of t.matchAll(re)) if (!no.has(norm(m[0]))) return true;
  }
  return false;
}

/** the sentences of a body that hold sensitive words, as text (what "Choose parts" starts from) */
export function partsOf(text: string, learn?: Learned | null): string[] {
  const t = String(text || "");
  return sentences(t)
    .map((s) => t.slice(s.start, s.end))
    .filter((s) => hasTrigger(s, learn));
}

function merge(spans: Span[]): Span[] {
  const L = spans.filter((s) => s.end > s.start).sort((a, b) => a.start - b.start);
  const out: Span[] = [];
  for (const s of L) {
    const p = out[out.length - 1];
    if (p && s.start <= p.end) p.end = Math.max(p.end, s.end);
    else out.push({ ...s });
  }
  return out;
}

/** what to hide in an item's body (`detail`). Not sensitive: nothing. Whole when the owner chose it, or when no sentence holds a
 *  sensitive word or a picked passage (he marked it for a reason the word list can't see, so all of it stays hidden). */
export function redactPlan(it: SensItem, learn?: Learned | null): Plan {
  const d = String(it.detail || "");
  if (!it.sensitive) return { whole: false, spans: [] };
  if (it.sensWhole) return { whole: true, spans: [] };
  let spans: Span[] = [];
  if (Array.isArray(it.sensParts)) {
    for (const p of it.sensParts) {
      const q = String(p || "").trim();
      if (!q) continue;
      let i = d.indexOf(q);
      while (i >= 0) {
        spans.push({ start: i, end: i + q.length });
        i = d.indexOf(q, i + q.length);
      }
    }
  } else {
    spans = sentences(d).filter((s) => hasTrigger(d.slice(s.start, s.end), learn));
  }
  spans = merge(spans);
  return spans.length ? { whole: false, spans } : { whole: !!d.trim(), spans: [] };
}

/** may the item's own title be shown? Not when it holds a sensitive word or a picked passage. */
export function titleSafe(it: SensItem, learn?: Learned | null): boolean {
  const t = String(it.text || "");
  if (!it.sensitive) return true;
  if (hasTrigger(t, learn)) return false;
  const tl = t.toLowerCase();
  return !(it.sensParts || []).some((p) => {
    const q = String(p || "").trim().toLowerCase();
    return q.length > 3 && (tl.includes(q) || (tl.length > 12 && q.includes(tl)));
  });
}

/** a meaningful but vague title: "Note about Matthew and James", "Personal note", "Note, Dec 12" */
export function vagueTitle(kind: string, names: string[], sphere?: string, day?: string): string {
  const k = String(kind || "Note").trim() || "Note";
  const n = names.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 3);
  if (n.length) return `${k} about ${n.length === 1 ? n[0] : n.slice(0, -1).join(", ") + " and " + n[n.length - 1]}`;
  if (sphere) return `${sphere} ${k.toLowerCase()}`;
  return day ? `${k}, ${day}` : k;
}

/** marks that pass through Markdown untouched (private-use characters) */
export const R_OPEN = "";
export const R_CLOSE = "";

/** the body with each span between R_OPEN and R_CLOSE, ready for the Markdown renderer */
export function markSpans(text: string, spans: Span[]): string {
  const t = String(text || "");
  let out = "";
  let at = 0;
  for (const s of merge(spans)) {
    if (s.start < at || s.end > t.length) continue;
    // never cross a line: a span closes before each break and opens again after it (Markdown reads lines)
    const seg = t.slice(s.start, s.end).replace(/\n(\s*)/g, (_m, sp) => R_CLOSE + "\n" + sp + R_OPEN);
    out += t.slice(at, s.start) + R_OPEN + seg + R_CLOSE;
    at = s.end;
  }
  return out + t.slice(at);
}

/** turns the marks in rendered HTML into redaction spans. A span never crosses a tag: the text between tags is wrapped piece by
 *  piece, and every piece of one passage shares its number, so one click shows the whole passage. Marks inside tags are dropped.
 *  `lead` (an icon) goes once before each passage. */
export function wrapMarked(html: string, open: (n: number) => string, close = "</span>", lead?: (n: number) => string): string {
  let inside = false;
  let n = -1;
  let fresh = false;
  return String(html || "")
    .split(/(<[^>]*>)/)
    .map((p, i) => {
      if (i % 2) return p.split(R_OPEN).join("").split(R_CLOSE).join("");
      let out = "";
      let buf = "";
      const flush = () => {
        if (buf) out += inside ? (fresh && lead ? lead(n) : "") + open(n) + buf + close : buf;
        if (buf && inside) fresh = false;
        buf = "";
      };
      for (const ch of p) {
        if (ch === R_OPEN) {
          flush();
          if (!inside) {
            n++;
            fresh = true;
          }
          inside = true;
        } else if (ch === R_CLOSE) {
          flush();
          inside = false;
        } else buf += ch;
      }
      flush();
      return out;
    })
    .join("");
}

/** plain text with the spans blacked out as blocks of the same length (for previews, where nothing is clicked open) */
export function blackOut(text: string, spans: Span[]): string {
  const t = String(text || "");
  let out = "";
  let at = 0;
  for (const s of merge(spans)) {
    if (s.start < at) continue;
    out += t.slice(at, s.start) + t.slice(s.start, s.end).replace(/[^\s]/g, "▇").replace(/▇{6,}/g, (m) => m.slice(0, 6));
    at = s.end;
  }
  return out + t.slice(at);
}
