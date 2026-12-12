// Is a word in a text really someone's name? The checks the legacy app runs on every name match (docs/product/capture-examples.md).
// Moved out of public/legacy/app.js unchanged in behaviour; the legacy app reads it as `window.tabulaNames` (`NM` in app.js).

/** Escapes a string for use inside a RegExp. */
export const reEsc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Capitalised words beside a name that don't make it someone else's name: verbs, titles, days, months, everyday nouns. */
export const NAMESKIP =
  /^(text|email|ask|tell|see|ping|thank|help|send|remind|invite|review|plan|prep|follow|schedule|check|talk|chat|pray|bring|get|give|take|about|per|re|dr|mr|mrs|ms|coach|pastor|rev|prof|uncle|aunt|the|and|with|for|from|call|meet|meeting|lunch|dinner|coffee|breakfast|visit|trip|party|pick|drop|doctor|dentist|class|school|church|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|today|tomorrow|tonight|morning|afternoon|evening)$/i;

/**
 * A one-word name match at `idx` (length `len`) in `t` belongs to someone else when a capitalised word right before or after it
 * isn't part of this person's full name ("Dan" in "Dan Smith" when the person is Dan Jones).
 */
export function nameClash(t: string, idx: number, len: number, p: { name: unknown }): boolean {
  const toks = String(p.name).toLowerCase().split(/\s+/);
  const before = t.slice(0, idx).match(/([A-Z][a-z]{2,})\s+$/),
    after = t.slice(idx + len).match(/^\s+([A-Z][a-z]{2,})(?![A-Za-z])/);
  const bad = (w: string | undefined) => !!w && !toks.includes(w.toLowerCase()) && !NAMESKIP.test(w);
  return !!((before && bad(before[1])) || (after && bad(after[1])));
}

/** First names that are also everyday words; at the start of a sentence they don't count as a name ("Will you…"). */
export const NAMEWORDS = new Set(
  "will mark may june april august rose joy hope faith grace bill art pat sue don jack frank rich chase drew gene guy ray sky summer autumn dawn amber ruby pearl iris lily daisy holly ivy mercy sunny dale glen reed wade cliff rob carol bob penny sandy dusty rusty buck hunter grant earl major king page lane bud wes ben".split(
    " ",
  ),
);

/**
 * Is this match really a name? A one-word name must be written as a proper noun (capital first letter), must not be part of a
 * contraction ("I don't" is not Don), and a name that is also an everyday word (Will, Mark, May, Grant…) does not count at the
 * start of a sentence ("Will you…", "Mark the date"). Full names ("don humpton") still match in any case.
 * `t` is plain text or escaped HTML; `st`/`len` locate the match.
 */
export function nameHit(t: string, st: number, len: number): boolean {
  const w = t.slice(st, st + len);
  if (/\s/.test(w)) return true;
  if (w[0] === w[0].toLowerCase()) return false;
  if (
    (/^(['’]|&#39;)[a-z]/i.test(t.slice(st + len, st + len + 6)) && !/^(['’]|&#39;)s(?![a-z])/i.test(t.slice(st + len, st + len + 7))) ||
    /(['’]|&#39;)$/.test(t.slice(Math.max(0, st - 5), st))
  )
    return false;
  if (NAMEWORDS.has(w.toLowerCase()) && !/^(['’]|&#39;)s(?![a-z])/i.test(t.slice(st + len, st + len + 7))) {
    const pre = t.slice(0, st).replace(/(["“(\s]|&quot;)+$/, "");
    if (pre === "" || /[.!?:;\n]$/.test(pre)) return false;
  }
  return true;
}

/**
 * How many people share each first name, for deciding whether a first name alone may tag someone. The owner counts as one of
 * them (their record, or `ownerName` when there is none), so the owner's own first name alone never tags another person with it
 * ("Ian: Latin 1" is the owner, not Ian Browne).
 */
export function firstNameCounts(people: { name: unknown; isSelf?: boolean }[], ownerName = ""): Record<string, number> {
  const fc: Record<string, number> = {};
  const first = (n: unknown) => String(n || "").trim().split(/\s+/)[0].toLowerCase();
  people.filter((p) => !p.isSelf).forEach((p) => {
    const f = first(p.name);
    if (f) fc[f] = (fc[f] || 0) + 1;
  });
  const me = people.find((p) => p.isSelf);
  const f = first(me ? me.name : ownerName);
  if (f) fc[f] = (fc[f] || 0) + 1;
  return fc;
}

/**
 * Which words in an item's text stand for the people tagged on it, for linking their names in the text (`linkTerms` in app.js).
 * Each person gives their full name, other names and nicknames, and their first name. A word two tagged people both answer to
 * (two Marks) is left out, so a name is never linked to the wrong one; their full names still link. Words under three letters and
 * words with HTML characters are skipped. Returns lower-cased word → person id.
 */
export function tagTerms(people: { id: string; names: unknown[]; first?: unknown }[]): Map<string, string> {
  const owners = new Map<string, Set<string>>();
  const add = (n: unknown, id: string) => {
    const w = String(n || "").trim().replace(/\s+/g, " ");
    if (w.length < 3 || /[&<>"']/.test(w)) return;
    const k = w.toLowerCase();
    if (!owners.has(k)) owners.set(k, new Set());
    owners.get(k)!.add(id);
  };
  people.forEach((p) => {
    p.names.forEach((n) => add(n, p.id));
    add(p.first, p.id);
  });
  const out = new Map<string, string>();
  owners.forEach((ids, k) => {
    if (ids.size === 1) out.set(k, [...ids][0]);
  });
  return out;
}

/**
 * Shortening a linked name keeps its link, as when mentioning people on Facebook: when one edit only deletes letters from the end
 * of a linked span ("Sam Rivera" → "Sam"), the words left (at least two letters, a start of the old words) get the same link.
 * `ranges` are the linked spans in `before` (start, end, where they point). Returns the words left and where they point, or null.
 */
export function shortRef(
  before: string,
  after: string,
  ranges: { st: number; en: number; go: string }[],
): { words: string; go: string } | null {
  const d = before.length - after.length;
  if (d <= 0) return null;
  for (const r of ranges) {
    // one stretch deleted inside the span, leaving its start (it may sit anywhere the letters around it repeat)
    let ok = false;
    for (let k = r.st + 1; k + d <= r.en && !ok; k++) ok = before.slice(0, k) + before.slice(k + d) === after;
    if (!ok) continue;
    const words = after.slice(r.st, r.en - d).trim();
    const old = before.slice(r.st, r.en);
    if (words.length < 2 || !old.toLowerCase().startsWith(words.toLowerCase())) return null;
    return { words, go: r.go };
  }
  return null;
}

/**
 * The shorter forms a linked name steps through when Backspace is pressed at its end (owner, 2026-12-12: "deleting a linked name…
 * single-deletes the last name so it moves to the first name, then… to nickname, then finally deleting the whole thing"):
 * full name → first (or preferred) name → nickname. Each form appears once.
 */
export function nameSteps(p: { name: unknown; preferred?: unknown; nicks?: unknown[] }): string[] {
  const full = String(p.name || "").trim().replace(/\s+/g, " ");
  const first = String(p.preferred || "").trim() || full.split(" ")[0];
  const out: string[] = [];
  for (const n of [full, first, ...(p.nicks || []).map((x) => String(x || "").trim())])
    if (n && !out.some((o) => o.toLowerCase() === n.toLowerCase())) out.push(n);
  return out;
}

/**
 * What a linked name becomes on Backspace at its end: the next of its steps, or, for words that aren't one of them, the words
 * without their last word. "" means the link goes entirely.
 */
export function nextName(words: string, steps: string[]): string {
  const w = String(words || "").trim();
  const i = steps.findIndex((s) => s.toLowerCase() === w.toLowerCase());
  if (i >= 0) return steps[i + 1] || "";
  const parts = w.split(/\s+/);
  return parts.length > 1 ? parts.slice(0, -1).join(" ") : "";
}
