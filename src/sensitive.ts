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
    /\b(argument|argued|fight|fought|furious|resent\w*|upset with|conflict|complained|complaint|fired|laid off|layoff|lawsuit|divorce\w*|confront\w*|betray\w*)/gi,
  ],
  ["health", /\b(diagnos\w*|therapy|therapist|medication|surgery|cancer|anxiety|depress\w*)/gi],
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
