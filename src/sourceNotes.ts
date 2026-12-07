// Source notes (owner, 2026-12-07: "a long [note] covered multiple spheres… I'm gonna treat this as a source note and tag everything
// and note everything internally to the note… but I'm not going to make the same kind of suggestions that I would if they were
// separate notes"). A Day note, a long reflection that runs across several spheres, and a document kept as raw material (family
// history, an old email thread) are SOURCES. A source stays whole and keeps every person and tag it names, but it is never read as one
// record about one thing:
//   - it is left out of the person × sphere check ("Alex usually appears in personal items");
//   - its people links count as mentions (person timelines show it dimmed, Story folds it);
//   - the assistant's search leaves it out unless asked, so answers come from the notes made from it;
//   - processing splits it into one note per sphere (`part`), each linked back to it by `parent`.
// The owner's choice (`by: "you"`) always wins; a Day note is a source unless the owner says otherwise.

export type SourceKind = "day" | "reflection" | "document";

export interface SourceMark {
  on: boolean;
  /** what kind of source; read through sourceKind */
  k?: SourceKind;
  /** who decided: processing (the AI's reading), the no-AI rule, or the owner */
  by: "ai" | "rule" | "you";
  /** the spheres it covers, as the reading found them */
  areas?: string[];
  at?: number;
}

export interface SrcItem {
  id: string;
  kind?: string;
  text?: string;
  detail?: string;
  dayNote?: boolean;
  journal?: boolean;
  parent?: string;
  source?: SourceMark;
  sphere?: string;
  archivedAt?: unknown;
  deleted_at?: unknown;
  [k: string]: unknown;
}

/** a reflection must be at least this long (title and body) before processing may call it a source; a short note that names two
 *  spheres is just a note */
export const LONG_SRC = 600;

const len = (it: SrcItem) => String(it.text || "").length + String(it.detail || "").length;
const canBe = (it: SrcItem) => it.kind === "note" || it.kind === "document";

/** whether an item is a source. `ruled`: the no-AI rule's answer for it (see ruleSource), passed in by the app, which knows the
 *  items made from it */
export function isSource(it: SrcItem | null | undefined, ruled = false): boolean {
  if (!it || !canBe(it)) return false;
  const m = it.source;
  if (m && m.by === "you") return !!m.on;
  if (it.dayNote) return true;
  if (m && m.on) return true;
  return ruled && it.kind === "note";
}

export function sourceKind(it: SrcItem, ruled = false): SourceKind | null {
  if (!isSource(it, ruled)) return null;
  return it.source?.k || (it.dayNote ? "day" : it.kind === "document" ? "document" : "reflection");
}

/** the words the interface uses for it (never "journal": docs/DESIGN.md Copy) */
export function sourceLabel(it: SrcItem, ruled = false): string {
  const k = sourceKind(it, ruled);
  return k === "day" ? "Day note" : k === "document" ? "Source document" : k ? "Source note" : "";
}

/** the no-AI rule for notes saved before this existed: a long note or Day note whose made items (events, tasks, notes with
 *  `parent` = it) sit in two or more spheres covers several parts of life */
export function ruleSource(it: SrcItem, madeSpheres: string[]): boolean {
  if (it.kind !== "note" || !(it.journal || it.dayNote)) return false;
  return new Set(madeSpheres.filter(Boolean)).size >= 2;
}

/** the AI's "areas" as the owner's sphere names: unknown names are dropped, each sphere once */
export function readAreas(raw: unknown, resolve: (v: string) => string | null | undefined): string[] {
  const out: string[] = [];
  for (const v of Array.isArray(raw) ? raw : []) {
    const s = resolve(String(v || "").trim());
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}

/** after processing reads a note: the mark to save, or null to leave it as it is. A note becomes a source when the reading found it
 *  covers two or more spheres (its areas and the spheres of the parts it split out) and it is long enough, or it is a Day note. The
 *  owner's call is never changed; a reading that finds one sphere does not undo an earlier mark (processing again must not flap). */
export function markFromReading(it: SrcItem, areas: string[], partSpheres: string[], now = Date.now()): SourceMark | null {
  if (!canBe(it)) return null;
  if (it.source && it.source.by === "you") return null;
  const all = [...new Set([...areas, ...partSpheres].filter(Boolean))];
  const kind: SourceKind = it.dayNote ? "day" : it.kind === "document" ? "document" : "reflection";
  if (all.length >= 2 && (it.dayNote || it.kind === "document" || len(it) >= LONG_SRC)) return { on: true, k: kind, by: "ai", areas: all, at: now };
  return null;
}

/** a document the owner asked to process is raw material (family history, letters, an old email thread): a source, whatever
 *  spheres it covers, unless the owner said not or it already is one */
export function processedDocMark(it: SrcItem, now = Date.now()): SourceMark | null {
  if (it.kind !== "document" || (it.source && (it.source.by === "you" || it.source.on))) return null;
  return { on: true, k: "document", by: "rule", at: now };
}

/** the owner turns it on or off from the item's menu */
export function ownerMark(it: SrcItem, on: boolean, now = Date.now()): SourceMark {
  const kind: SourceKind = it.dayNote ? "day" : it.kind === "document" ? "document" : "reflection";
  return { on, k: kind, by: "you", ...(it.source?.areas?.length ? { areas: it.source.areas } : {}), at: now };
}

/** how a source's link to a person reads: a mention, unless the owner said the source is about them */
export function sourceLinkKind<K extends string>(it: SrcItem, base: K, ownerSet: boolean, ruled = false): K | "mention" {
  if (!isSource(it, ruled) || ownerSet) return base;
  return "mention";
}

/** the items made from a source, parts (one note per sphere) first, then by day */
export function madeFrom<T extends SrcItem>(items: T[], id: string): T[] {
  const live = items.filter((i) => i.parent === id && i.id !== id && !i.archivedAt && !i.deleted_at);
  return live.sort((a, b) => Number(!!b.part) - Number(!!a.part) || String(a.date || "").localeCompare(String(b.date || "")));
}

/** one note per sphere made from a source, as the internal check reads it */
export interface PartInfo {
  id: string;
  title: string;
  people: string[];
}

/** a suggestion on the source's own page (the Suggested box's shape, src/recSuggest.ts Sug) */
export interface SrcSug {
  key: string;
  source: "rule";
  title: string;
  why: string;
  acts: { id: string; label: string; primary?: boolean }[];
  no: "never";
  ids: string[];
}

/** The check inside a source (owner, 2026-12-07: "I might be talking mostly about family… mentioning my son David… then veer over to
 *  a thought about Veracross, mentioning David with whom I work. I'd want the note to figure out that those are different Davids
 *  based on the internal evidence of the note, but not flag it because 'David usually appears in family notes'"). A source is checked
 *  only against itself and its parts, never against the rest of the owner's notes:
 *  - someone a part names but the source doesn't link: add them;
 *  - someone the source links whom no part names, while a part names someone else with the same first name: probably that one
 *    (the reading of each passage decided who it was from that passage's context), so offer the swap.
 *  Two people with one first name, each in their own part, is the normal case and needs nothing. */
export function sourceChecks(src: { id: string; people?: string[] }, parts: PartInfo[], who: (pid: string) => { name: string; first: string } | null): SrcSug[] {
  if (!parts.length) return [];
  const on = new Set(src.people || []), out: SrcSug[] = [];
  const partOf = (pid: string) => parts.find((p) => p.people.includes(pid));
  const inParts = [...new Set(parts.flatMap((p) => p.people))];
  const swapped = new Set<string>();
  for (const pid of src.people || []) {
    if (partOf(pid)) continue;
    const me = who(pid);
    if (!me) continue;
    const twin = inParts.find((q) => q !== pid && !on.has(q) && who(q)?.first.toLowerCase() === me.first.toLowerCase());
    if (!twin) continue;
    const t = who(twin)!, pt = partOf(twin)!;
    swapped.add(twin);
    out.push({
      key: "sn|swap|" + src.id + "|" + pid + "|" + twin,
      source: "rule",
      title: `${t.name}, not ${me.name}?`,
      why: `The “${pt.title}” part means ${t.name}; ${me.name} isn't in any part`,
      acts: [{ id: "swap", label: "Swap to " + t.first, primary: true }],
      no: "never",
      ids: [pid, twin],
    });
  }
  const add = inParts.filter((q) => !on.has(q) && !swapped.has(q) && who(q));
  if (add.length) {
    const names = add.slice(0, 4).map((q) => who(q)!.name);
    out.push({
      key: "sn|add|" + src.id + "|" + add.slice().sort().join(","),
      source: "rule",
      title: add.length === 1 ? `Add ${names[0]}?` : `Add ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}?`,
      why: add.length === 1 ? `Named in the “${partOf(add[0])!.title}” part` : "Named in the notes made from it",
      acts: [{ id: "people", label: add.length === 1 ? "Add" : "Add All", primary: true }],
      no: "never",
      ids: add,
    });
  }
  return out;
}

/** the plain-words line a source shows on its own page, so it is clear why it is treated differently */
export function sourceExplain(it: SrcItem, ruled = false): string {
  const k = sourceKind(it, ruled);
  if (!k) return "";
  const what = k === "day" ? "Day note, kept whole as a source." : k === "document" ? "Kept whole as a source document." : "Covers several parts of your life, so it is kept whole as a source.";
  return `${what} Checked only against itself and the notes made from it, never against your other notes.`;
}

/** what the reader is asked for a journal entry or a source document: the spheres it covers, and when it covers two or more, one
 *  note per sphere. Added to the reading's guide; the text itself stays data. */
export const SPLIT_RULE = `Also return "areas": the spheres the text really covers (where it says something of substance about that part of life, not a name in passing). When it covers two or more spheres, the text is a SOURCE: besides the events and tasks, output one note per sphere it covers ("kind":"note","part":true,"sphere": that sphere), titled for what the text says about that sphere (e.g. "Release planning and the case form", "Weekend with the kids"), whose "detail" gathers every passage about that sphere VERBATIM with Markdown structure, and whose "people" are only the people in those passages. The same first name can be two different people in different parts (a son called David at home, a colleague called David at work): decide who each passage means from that passage's own context, give that person's full name, and never assume one person because the name repeats. These sphere notes may retell the text and do not count toward the note limit. When it covers one sphere, return that one in "areas" and no sphere notes.`;
