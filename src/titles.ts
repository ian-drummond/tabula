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

/** a line that starts a list: "- ", "* ", "• ", "1. ", "2) ", a check box "[ ] " (owner, 2026-12-06) */
const BULLET = /^\s*(?:[-*]?\s*\[[ xX]?\]|[-*•–—·▪◦]|\d{1,2}[.)])\s+(\S.*)$/;
/** a lead line that only announces the list ("Two tasks:", "To do:", "Reminders") and says nothing else */
const GENERIC_LEAD =
  /^(?:(?:my|some|a few|the|(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+))\s+)?(?:(?:more|other|quick|small|little)\s+)?(?:tasks?|to-?dos?|to do(?:s| list)?|things(?: to do)?|reminders?|action items?|actions?|items?|errands?|list)(?: for (?:today|tomorrow|this week|the week|later))?\s*:?$/i;

/** the longest line still read as one item of a list rather than a paragraph */
const ITEM_MAX = 160;

/**
 * When a capture is a list of separate things ("Two tasks:\n- Send the photos to Lisa\n- Send the photos to the band"), its
 * items, one per line, so each becomes its own task, event or note (owner, 2026-12-06: "this should have been processed to two
 * separate tasks"). A list is two or more lines that each start with a bullet or number, or two or more short lines under a lead
 * line ending in a colon. At most one lead line may come first; `lead` is it without its colon, and `generic` says it only
 * announces the list, so it is not worth keeping with each item. Anything else (prose after the list, a long line, a single
 * item) is not a list: null.
 */
export function listItems(text: unknown): { lead: string; generic: boolean; items: string[] } | null {
  const lines = String(text ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  let lead = "";
  let rest = lines;
  if (!BULLET.test(lines[0])) {
    lead = lines[0];
    rest = lines.slice(1);
  }
  if (rest.length < 2) return null;
  const bul = rest.map((l) => l.match(BULLET));
  let items: string[];
  if (bul.every(Boolean)) items = bul.map((m) => norm(m![1]));
  else if (bul.some(Boolean)) return null;
  else if (lead && /:\s*$/.test(lead)) items = rest.map(norm);
  else return null;
  if (items.some((x) => !x || x.length > ITEM_MAX)) return null;
  if (lead && (lead.length > ITEM_MAX || (!/:\s*$/.test(lead) && !GENERIC_LEAD.test(norm(lead))))) return null;
  const l = norm(lead).replace(/\s*:\s*$/, "");
  return { lead: l, generic: !l || GENERIC_LEAD.test(l), items };
}
