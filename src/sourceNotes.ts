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

/** what the reader is asked for a journal entry or a source document: the spheres it covers, and when it covers two or more, one
 *  note per sphere. Added to the reading's guide; the text itself stays data. */
export const SPLIT_RULE = `Also return "areas": the spheres the text really covers (where it says something of substance about that part of life, not a name in passing). When it covers two or more spheres, the text is a SOURCE: besides the events and tasks, output one note per sphere it covers ("kind":"note","part":true,"sphere": that sphere), titled for what the text says about that sphere (e.g. "Release planning and the case form", "Weekend with the kids"), whose "detail" gathers every passage about that sphere VERBATIM with Markdown structure, and whose "people" are only the people in those passages. These sphere notes may retell the text and do not count toward the note limit. When it covers one sphere, return that one in "areas" and no sphere notes.`;
