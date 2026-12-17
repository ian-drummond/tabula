// How strongly two records are linked (owner, 2026-12-07: "even if she's tagged in a long note, it's not actually *about* her";
// 2026-12-08: every link "not just the data point of the link, but also the nature of the link", named Key and Mentioned).
// One model for every link: an item to a person, and an item to another item (an event, a task, a note, a document).
// - **Key** ("about" in storage): a main subject. Full row, counts in Highlights, Story and AI context.
// - **Mentioned** ("mention"): named in passing. Faint, folded, left out of Highlights, Story cards and counts.
// - **From** is not a strength: an item made from another (`parent`) is always Key to it.
// A link's call is kept in `plink` on the item, keyed by the other side's id (a person's or an item's), with who made it: the AI or
// the owner. With no entry a link is Key, except a person on a big event (they were there; it isn't about them). A simple rule settles
// the plain cases for free; only a long note that names the other side in its body goes to the AI, once, and the answer is saved.
// The owner's choice always wins. Interface words come from `WORD`; the stored values stay "about" and "mention".

export type LinkKind = "about" | "mention";

/** what the interface calls each strength */
export const WORD: Record<LinkKind, string> = { about: "Key", mention: "Mentioned" };

export interface PLink {
  k: LinkKind;
  by: "ai" | "you";
  /** the text length when the AI judged it, so a much-changed note is asked again */
  n?: number;
  at?: number;
  /** the owner looked at the AI's call in the review list and kept it */
  ok?: boolean;
}

export interface AboutItem {
  id: string;
  kind?: string;
  text?: string;
  detail?: string;
  people?: string[];
  events?: string[];
  related?: string[];
  parent?: string;
  /** the event this one is Part of (src/nest.ts) */
  within?: string;
  plink?: Record<string, PLink>;
  [k: string]: unknown;
}

/** an event with more people than this is a gathering: being on it says they were there, not that it was about them */
export const BIG = 8;

/** how an item is linked to a person: the saved call, else Mentioned on a big event, else Key */
export function linkKind(it: AboutItem, pid: string): LinkKind {
  const s = it.plink?.[pid]?.k;
  if (s) return s;
  const ps = it.people || [];
  if (it.kind === "event" && ps.length > BIG && ps.includes(pid)) return "mention";
  return "about";
}

/** whether two items are linked, either way round (an item's events, or related on either side) */
export function linked(a: AboutItem, b: AboutItem): boolean {
  const has = (x: AboutItem, id: string) => (x.events || []).includes(id) || (x.related || []).includes(id);
  return a.id !== b.id && (has(a, b.id) || has(b, a.id) || a.parent === b.id || b.parent === a.id || a.within === b.id || b.within === a.id);
}

/** one made the other (From) */
export const madeOf = (a: AboutItem, b: AboutItem) => !!a.parent && a.parent === b.id || !!b.parent && b.parent === a.id;

/** one is Part of the other (src/nest.ts): always Key, like From */
export const nestedIn = (a: AboutItem, b: AboutItem) => (!!a.within && a.within === b.id) || (!!b.within && b.within === a.id);

/** how two linked items are linked, and who said so: From is Key; else the owner's newest call on either side, then the AI's, then Key */
export function pairCall(a: AboutItem, b: AboutItem): { k: LinkKind; by?: "ai" | "you" } {
  if (madeOf(a, b) || nestedIn(a, b)) return { k: "about" };
  const xs = [a.plink?.[b.id], b.plink?.[a.id]].filter((x): x is PLink => !!x && (x.k === "about" || x.k === "mention"));
  const you = xs.filter((x) => x.by === "you").sort((x, y) => (y.at || 0) - (x.at || 0))[0];
  if (you) return { k: you.k, by: "you" };
  const ai = xs.find((x) => x.by === "ai");
  if (ai) return { k: ai.k, by: "ai" };
  return { k: "about" };
}

export const pairKind = (a: AboutItem, b: AboutItem): LinkKind => pairCall(a, b).k;

/** the owner's call on a link between two items, written on both so either reads the same */
export function setPair(a: AboutItem, b: AboutItem, k: LinkKind, at: number): void {
  const e: PLink = { k, by: "you", at };
  a.plink = { ...(a.plink || {}), [b.id]: e };
  b.plink = { ...(b.plink || {}), [a.id]: e };
}
/** a note this long (title and body together) is long enough that a passing mention is likely */
export const LONG = 400;

const plain = (s: unknown) =>
  String(s || "")
    .replace(/@\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/#\[([^\]]*)\]\([^)]*\)/g, "$1");
const has = (text: string, terms: string[]) =>
  terms.some((t) => t && new RegExp("(^|[^\\p{L}])" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}])", "iu").test(text));

/** the plain cases: anything but a note, a note that names them (or it) in its title, a short note, or one that never names
 *  them (it was linked on purpose) is Key. null: a long note that names them only in its body, which the AI is asked about. */
export function ruleKind(it: AboutItem, terms: string[]): LinkKind | null {
  if ((it.kind || "task") !== "note") return "about";
  const title = plain(it.text), body = plain(it.detail);
  if (has(title, terms)) return "about";
  if ((title + body).length < LONG) return "about";
  if (!has(body, terms)) return "about";
  return null;
}

/** whether the AI should be asked about this link: not settled by the owner or the rule, and not yet asked (or the note has
 *  changed by more than a fifth since) */
export function needsJudge(it: AboutItem, pid: string, terms: string[]): boolean {
  const p = it.plink?.[pid];
  if (p && p.by === "you") return false;
  if (ruleKind(it, terms) !== null) return false;
  if (!p) return true;
  const n = (plain(it.text) + plain(it.detail)).length;
  return !p.n || Math.abs(n - p.n) > p.n / 5;
}

/** the prompt for one note and the people (and linked things: events, tasks, notes) that need a call; the note is data. A thing's
 *  name says what it is ("the event “Denver trip”"). */
export function aboutPrompt(it: AboutItem, people: { id: string; name: string }[]): string {
  const text = (plain(it.text) + "\n\n" + plain(it.detail)).slice(0, 8000);
  return `A note in a personal planner is linked to the people and things below. For each one, decide whether it is KEY to the note (a main subject: the note is about them or it, something they did, said, need or are part of, a conversation with them, or work on that thing) or only MENTIONED in passing (named once or twice while the note is about something else).

Return JSON {"people":[{"n":number from the list,"about":true if key, false if only mentioned}]} with one entry for each, and nothing else.

PEOPLE AND THINGS:
${people.map((p, i) => `${i + 1}. ${p.name}`).join("\n")}

NOTE:
${text}`;
}

/** the AI's answer as person id → kind; anything outside the list is dropped */
export function parseAbout(x: unknown, people: { id: string }[]): Record<string, LinkKind> {
  const out: Record<string, LinkKind> = {};
  const ps = (x as { people?: unknown } | null)?.people;
  if (!Array.isArray(ps)) return out;
  for (const e of ps as { n?: unknown; about?: unknown }[]) {
    const p = people[Number(e?.n) - 1];
    if (p && typeof e.about === "boolean") out[p.id] = e.about ? "about" : "mention";
  }
  return out;
}

/** the text length the AI's call is tied to */
export function textLen(it: AboutItem): number {
  return (plain(it.text) + plain(it.detail)).length;
}

