// Short descriptive titles (owner, 2026-12-05: "every object should have a fairly short descriptive title"). A title says what
// an item is about in a few words; the full text lives in the body (`detail`). The AI writes the title when it processes a
// capture; these helpers are the local rule and fallback: when a title is really the whole text, the text moves into the body
// and the title becomes its first short sentence, or its first words.

/** the longest title that still reads as a title in a list row */
export const TITLE_MAX = 60;

const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

/** true when a title holds a whole passage rather than naming it: long, several lines, or several sentences */
export function needsTitle(text: unknown): boolean {
  const raw = String(text ?? "").trim();
  if (!raw) return false;
  if (/\n\s*\S/.test(raw) && raw.length > 30) return true;
  const t = norm(raw);
  if (t.length > TITLE_MAX) return true;
  const sentences = t.split(/(?<=[.!?])\s+(?=\S)/).filter(Boolean);
  return sentences.length >= 2 && t.length > 40;
}

/** a full stop after "Dr", "Mr", "St", "e.g" or a lone initial does not end a sentence */
const ABBR = /(?:^|\s)(?:dr|mr|mrs|ms|prof|st|sr|jr|vs|etc|e\.g|i\.e|approx|no|[a-z])$/i;

/** the first sentence of a line (without its end mark), or "" when the line is one sentence or starts too short */
function firstSentence(line: string): string {
  const re = /[.!?](?=\s|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    const head = line.slice(0, m.index);
    if (m[0] === "." && ABBR.test(head)) continue;
    return head.trim().length >= 6 ? head.trim() : "";
  }
  return "";
}

const TAIL = /\s+(?:i|a|an|the|and|or|but|to|of|for|in|on|at|with|because|so|that|which|who|my|our|is|was|are)$/i;

/** a short title from the text itself, with no AI: its first sentence when that is short, else its first words */
export function localTitle(text: unknown, max = TITLE_MAX): string {
  const first = norm(String(text ?? "").replace(/^\s*#+\s*/, "").split(/\n/).find((l) => l.trim()) || "");
  if (!first) return "";
  const sent = firstSentence(first);
  if (sent && sent.length <= max) return sent.trim();
  const clause = (first.match(/^(.{12,}?)[,;:–—](\s|$)/) || [])[1];
  if (clause && clause.length <= max) return clause.trim();
  if (first.length <= max) return first.replace(/[.!?]+$/, "");
  const cut = first.slice(0, max - 1);
  const i = cut.lastIndexOf(" ");
  let out = (i > 16 ? cut.slice(0, i) : cut).replace(/[\s,;:.–—-]+$/, "");
  // a title never ends on a joining word ("…because I…")
  while (TAIL.test(out) && out.replace(TAIL, "").length > 16) out = out.replace(TAIL, "").replace(/[\s,;:.–—-]+$/, "");
  return out + "…";
}

/** whether the body already holds the text (so moving it there would only repeat it) */
function bodyHas(detail: string, text: string): boolean {
  const d = norm(detail).toLowerCase(), t = norm(text).toLowerCase().replace(/…$/, "");
  return !!t && d.includes(t);
}

/**
 * When `text` is the whole passage, move it into the body and give it a short title.
 * `title` is a better title when one is known (the AI's); otherwise the local one is used.
 * Nothing is lost: the full text always ends up in the body, ahead of any body there was.
 */
export function splitTitle(text: unknown, detail?: unknown, title?: unknown): { text: string; detail: string; changed: boolean } {
  const t = String(text ?? "").trim(), d = String(detail ?? "");
  if (!needsTitle(t)) return { text: t, detail: d, changed: false };
  let nt = norm(title);
  if (!nt || nt.length > TITLE_MAX || nt === norm(t)) nt = localTitle(t);
  if (!nt) return { text: t, detail: d, changed: false };
  const nd = bodyHas(d, t) ? d : d.trim() ? t + "\n\n" + d : t;
  return { text: nt, detail: nd, changed: true };
}
