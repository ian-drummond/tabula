// Is an item really about a person it is linked to, or does it only mention them? (owner, 2026-12-07: "even if she's tagged
// in a long note, it's not actually *about* her".) Each link can carry a kind, About or Mentions, and who set it: the AI or the
// owner (`plink` on the item, keyed by person id). With no entry a link is About. A simple rule settles the plain cases for free;
// only a long note that names someone in its body goes to the AI, once, and the answer is saved. The owner's choice always wins.

export type LinkKind = "about" | "mention";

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
  plink?: Record<string, PLink>;
  [k: string]: unknown;
}

/** how an item is linked to a person: the saved call, else About */
export function linkKind(it: AboutItem, pid: string): LinkKind {
  return it.plink?.[pid]?.k || "about";
}

/** a note this long (title and body together) is long enough that a passing mention is likely */
export const LONG = 400;

const plain = (s: unknown) =>
  String(s || "")
    .replace(/@\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/#\[([^\]]*)\]\([^)]*\)/g, "$1");
const has = (text: string, terms: string[]) =>
  terms.some((t) => t && new RegExp("(^|[^\\p{L}])" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}])", "iu").test(text));

/** the plain cases: anything but a note, a note that names them in its title, a short note, or one that never names them (it
 *  was linked on purpose) is About. null: a long note that names them only in its body, which the AI is asked about. */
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

/** the prompt for one note and the people linked to it who need a call; the note is data */
export function aboutPrompt(it: AboutItem, people: { id: string; name: string }[]): string {
  const text = (plain(it.text) + "\n\n" + plain(it.detail)).slice(0, 8000);
  return `A note in a personal planner is linked to the people below. For each person, decide whether the note is really ABOUT them (they are a main subject: it is about them, something they did, said, need or are part of, or a conversation with them) or only MENTIONS them in passing (named once or twice while the note is about something else).

Return JSON {"people":[{"n":number from the list,"about":true or false}]} with one entry for each person, and nothing else.

PEOPLE:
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

