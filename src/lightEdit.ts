/* The ✨ menu's Light edit: a very light edit that asks when it isn't sure (owner, 2026-12-12).

   Owner: "what I'd really like is the top option on that AI review to apply a very light edit for grammar and punctuation and
   things to remove verbal pauses … and to ask me if there's anything that needs clarifying. For example … there's a name missing
   because there are two instances of the word and right next to each other … give me quick options … so I can review what it did."

   The AI returns the edited text with a marker ⟦n⟧ at each spot it isn't sure about, and one question per marker with a few
   short replacements (its best guess first). The text is filled with the best guesses at once; `choose` swaps a spot's words for
   another option later, and `wordDiff` shows what changed. `app.js` (the AI quick-edit block) draws the review under the box. */

export type Question = { n: number; ask: string; original: string; options: string[] };
export type Slot = Question & { start: number; end: number; pick: string };
export type Edit = { text: string; slots: Slot[] };

const MARK = /⟦(\d+)⟧/g;

export type PromptCtx = { text: string; multi: boolean; people?: string[]; owner?: string; gloss?: string };

/** The prompt for one light edit. */
export function prompt(c: PromptCtx): string {
  const ask = c.multi
    ? `When you are NOT sure about something (a word or a name seems to be missing, e.g. two "and"s side by side; a word may be a dictation mis-hearing; a sentence could mean two things; you can't tell which person is meant), do not guess silently. Put a marker ⟦1⟧, ⟦2⟧ … in the text where those words go, and add a question for it:
- "ask": one short, plain question to the owner (e.g. "A name seems to be missing between Mark and Ulli. Who was it?");
- "original": the owner's own words at that spot, exactly as written (may be "");
- "options": two to four short replacements for the marker, your best guess first; each is the whole text that takes the marker's place. Use names from the known people when a name seems missing or misheard.
Ask only real doubts, at most 6. No question when you are sure.`
    : `This is one line: never use markers; "questions" is [].`;
  return `You lightly edit text that the owner typed or dictated into his personal planner and journal.

Do:
- fix grammar, spelling, punctuation and capitalization;
- remove verbal pauses and filler (um, uh, like, you know, I mean, sort of, kind of, basically, so, and so on when used as filler), false starts, words said twice, and the stray "and"s that chain dictated thoughts together;
- split run-on sentences; mend a sentence that doesn't read with the smallest change that makes it clear, when its meaning is clear;
${c.multi ? "- break the text into short paragraphs, one topic each, with a blank line between them; use a list only where the owner is listing things;\n" : ""}Don't: add facts, summarize, drop content, reorder, add headings or commentary, or change the voice or the first person. Keep names, dates, times and numbers, Markdown markers, @[…](…) mentions, #[…](…) tags, URLs and [img:…] tokens exactly as written.

${ask}
${c.owner ? `\nThe owner: ${c.owner}.` : ""}${c.people && c.people.length ? `\nKnown people: ${c.people.slice(0, 200).join("; ")}.` : ""}${c.gloss ? "\n" + c.gloss : ""}

Return JSON {"text":"the edited text${c.multi ? ", with markers" : ""}","questions":[{"n":1,"ask":"…","original":"…","options":["…","…"]}]}

Text to edit (between the markers):
<<<
${c.text}
>>>`;
}

const str = (x: unknown): string => (typeof x === "string" ? x : "");

/** Read the AI's reply into the filled-in text and its open questions. Null when the reply has no text. */
export function parse(reply: unknown): Edit | null {
  if (!reply || typeof reply !== "object") return null;
  const r = reply as { text?: unknown; questions?: unknown };
  let raw = str(r.text).replace(/^<<<\s*/, "").replace(/\s*>>>$/, "");
  if (!raw.trim()) return null;
  const qs = new Map<number, Question>();
  for (const q of Array.isArray(r.questions) ? r.questions : []) {
    if (!q || typeof q !== "object") continue;
    const o = q as Record<string, unknown>, n = Number(o.n);
    const options = [...new Set((Array.isArray(o.options) ? o.options : []).map(str).filter(x => x.trim()))].slice(0, 4);
    if (!Number.isInteger(n) || !str(o.ask).trim() || !options.length || qs.has(n)) continue;
    qs.set(n, { n, ask: str(o.ask).trim(), original: str(o.original), options });
  }
  /* fill each marker with its best guess; a marker with no question (or a second copy of one) is dropped */
  const slots: Slot[] = [], seen = new Set<number>();
  let out = "", last = 0;
  raw = raw.replace(/\r\n/g, "\n");
  for (const m of raw.matchAll(MARK)) {
    out += raw.slice(last, m.index);
    last = (m.index || 0) + m[0].length;
    const n = Number(m[1]), q = qs.get(n);
    if (!q || seen.has(n) || slots.length >= 6) {
      /* a dropped marker between two spaces leaves one */
      if (out.endsWith(" ") && raw[last] === " ") last++;
      continue;
    }
    seen.add(n);
    const start = out.length;
    out += q.options[0];
    slots.push({ ...q, start, end: out.length, pick: q.options[0] });
  }
  out += raw.slice(last);
  return { text: out, slots };
}

/**
 * Put `value` in slot `n`. `cur` is the box's text now: when the owner has typed since, the slot is found again by its words
 * nearest where it was. Returns the new text and slots, or null when the slot's words can't be found any more.
 */
export function choose(e: Edit, cur: string, n: number, value: string): Edit | null {
  const i = e.slots.findIndex(s => s.n === n);
  if (i < 0) return null;
  const s = e.slots[i];
  let start = s.start;
  if (cur !== e.text || cur.slice(s.start, s.end) !== s.pick) {
    start = nearest(cur, s.pick, s.start);
    if (start < 0) return null;
  }
  const end = start + s.pick.length, delta = value.length - s.pick.length;
  const text = cur.slice(0, start) + value + cur.slice(end);
  const slots = e.slots.map((x, j) =>
    j === i ? { ...x, start, end: start + value.length, pick: value } : x.start >= end ? { ...x, start: x.start + delta, end: x.end + delta } : x,
  );
  return { text, slots };
}

function nearest(hay: string, needle: string, near: number): number {
  if (!needle) return Math.min(near, hay.length);
  let best = -1;
  for (let k = hay.indexOf(needle); k >= 0; k = hay.indexOf(needle, k + 1)) if (best < 0 || Math.abs(k - near) < Math.abs(best - near)) best = k;
  return best;
}

export type DiffPart = { t: "=" | "+" | "-"; s: string };

/** Word by word, what changed from `a` to `b` (spaces kept with the words). Very long texts fall back to one swap. */
export function wordDiff(a: string, b: string, cap = 4_000_000): DiffPart[] {
  const A = a.match(/\s+|[^\s]+/g) || [], B = b.match(/\s+|[^\s]+/g) || [];
  let p = 0;
  while (p < A.length && p < B.length && A[p] === B[p]) p++;
  let q = 0;
  while (q < A.length - p && q < B.length - p && A[A.length - 1 - q] === B[B.length - 1 - q]) q++;
  const a2 = A.slice(p, A.length - q), b2 = B.slice(p, B.length - q);
  const out: DiffPart[] = [];
  const push = (t: DiffPart["t"], s: string) => {
    if (!s) return;
    const l = out[out.length - 1];
    if (l && l.t === t) l.s += s;
    else out.push({ t, s });
  };
  push("=", A.slice(0, p).join(""));
  if (a2.length * b2.length > cap) {
    push("-", a2.join(""));
    push("+", b2.join(""));
  } else {
    const n = a2.length, m = b2.length;
    const L: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a2[i] === b2[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (a2[i] === b2[j]) { push("=", a2[i]); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) push("-", a2[i++]);
      else push("+", b2[j++]);
    }
    while (i < n) push("-", a2[i++]);
    while (j < m) push("+", b2[j++]);
  }
  push("=", A.slice(A.length - q).join(""));
  return out;
}

/** How many words were changed, added or removed, for the review's heading. */
export function changeCount(d: DiffPart[]): number {
  return d.filter(x => x.t !== "=").reduce((n, x) => n + (x.s.match(/[^\s]+/g) || []).length, 0);
}

/** Long unchanged runs folded to their ends, so the review shows the changes and a little around them. */
export function foldDiff(d: DiffPart[], keep = 6): (DiffPart | { t: "…" })[] {
  const out: (DiffPart | { t: "…" })[] = [];
  d.forEach((x, k) => {
    if (x.t !== "=") { out.push(x); return; }
    const w = x.s.match(/\s+|[^\s]+/g) || [];
    const words = w.filter(s => /\S/.test(s)).length;
    if (words <= keep * 2 + 2) { out.push(x); return; }
    const first = k === 0, lastOne = k === d.length - 1;
    let cnt = 0, headEnd = 0, tailStart = w.length;
    if (!first) { for (headEnd = 0; headEnd < w.length && cnt < keep; headEnd++) if (/\S/.test(w[headEnd])) cnt++; }
    cnt = 0;
    if (!lastOne) { for (tailStart = w.length; tailStart > 0 && cnt < keep; tailStart--) if (/\S/.test(w[tailStart - 1])) cnt++; }
    if (!first) out.push({ t: "=", s: w.slice(0, headEnd).join("") });
    out.push({ t: "…" });
    if (!lastOne) out.push({ t: "=", s: w.slice(tailStart).join("") });
  });
  return out;
}
