// The glossary: words the app should know (owner, 2026-12-08: "the app should have a glossary… to recognize weird words like my
// company name or people's names that have weird spellings… and that should be part of the processing"). The legacy app reads it
// as `window.tabulaGloss` (`GL` in app.js).
//
// Two parts:
//  - the owner's own words (stored in `meta/glossary`, one field per entry so two devices' edits merge): a spelling, what it is,
//    the ways dictation or typing gets it wrong ("heard as"), and an optional note;
//  - words already known from the data (people and their other names, organizations, spheres, tags), worked out afresh each time
//    and never stored. Tapping one adds it to the owner's words to give it a spelling or a note.
// Processing uses it three ways: the AI is told the owner's words and their wrong spellings (`promptText`), a quick line has its
// wrong spellings put right before it is read (`respell`), and a word that is not a person is never taken for a new person
// (`notPeople`, passed to `unknownNames`).

export type GlossKind = "word" | "org" | "place" | "person" | "sphere" | "tag";
export interface GlossEntry {
  id: string;
  /** how it is spelled */
  term: string;
  kind: GlossKind;
  /** wrong spellings dictation or typing produce ("Vera Cross", "Double Bull") */
  heard: string[];
  note?: string;
  /** when it was last changed */
  at?: number;
  /** removed (kept as a field so a removal reaches every device) */
  gone?: boolean;
  /** for words known from the data: where they come from */
  from?: "people" | "orgs" | "places" | "spheres" | "tags";
}

/** What the owner can call a word of their own, in menu order. */
export const KINDS: [GlossKind, string][] = [
  ["word", "Word"],
  ["org", "Organization"],
  ["place", "Place"],
  ["person", "Person"],
];
export const KIND_WORD: Record<GlossKind, string> = { word: "Word", org: "Organization", place: "Place", person: "Person", sphere: "Sphere", tag: "Tag" };

const clean = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const isKind = (k: unknown): k is GlossKind => typeof k === "string" && k in KIND_WORD;

/** Splits "Vera Cross, VeraCross; vera-cross" into its spellings, dropping blanks, repeats and the term itself. */
export function heardList(s: unknown, term = ""): string[] {
  const raw = Array.isArray(s) ? s : String(s ?? "").split(/[,;\n]/);
  const out: string[] = [];
  const t = term.toLowerCase();
  for (const h of raw) {
    const c = clean(h).slice(0, 60);
    if (c.length < 2 || c.toLowerCase() === t || out.some((o) => o.toLowerCase() === c.toLowerCase())) continue;
    out.push(c);
  }
  return out.slice(0, 12);
}

/** One entry as kept, from anything (bad fields dropped); null when it has no spelling. */
export function cleanEntry(id: string, x: unknown): GlossEntry | null {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const term = clean(o.term).slice(0, 80);
  if (!term) return null;
  const e: GlossEntry = { id, term, kind: isKind(o.kind) ? o.kind : "word", heard: heardList(o.heard, term) };
  const note = clean(o.note).slice(0, 200);
  if (note) e.note = note;
  if (typeof o.at === "number" && isFinite(o.at)) e.at = o.at;
  if (o.gone === true) e.gone = true;
  return e;
}

/** The stored record (`{ [id]: entry }`) as the owner's words, removed ones left out, A to Z. */
export function readGlossary(rec: unknown): GlossEntry[] {
  const o = (rec && typeof rec === "object" ? rec : {}) as Record<string, unknown>;
  return Object.keys(o)
    .filter((k) => k.startsWith("g"))
    .map((k) => cleanEntry(k, o[k]))
    .filter((e): e is GlossEntry => !!e && !e.gone)
    .sort((a, b) => a.term.localeCompare(b.term, undefined, { sensitivity: "base" }));
}

/** The field to store for one entry. */
export function toField(e: GlossEntry): Record<string, unknown> {
  const f: Record<string, unknown> = { term: e.term, kind: e.kind, heard: e.heard, at: e.at || Date.now() };
  if (e.note) f.note = e.note;
  if (e.gone) f.gone = true;
  return f;
}

/** Words already known from the data. People bring their other names as "heard as"; the owner is left out. */
export function fromData(d: {
  people?: { name?: unknown; akas?: unknown; isSelf?: boolean; ignored?: boolean }[];
  orgs?: { name?: unknown }[];
  /** places (src/places.ts): their names and the other names they go by */
  places?: { name?: unknown; akas?: unknown; archivedAt?: unknown }[];
  spheres?: string[];
  tags?: string[];
}): GlossEntry[] {
  const out: GlossEntry[] = [];
  const seen = new Set<string>();
  const add = (term: unknown, kind: GlossKind, from: GlossEntry["from"], heard: unknown = []) => {
    const t = clean(term).replace(/^[^A-Za-z0-9]+/, "");
    if (t.length < 2 || seen.has(t.toLowerCase())) return;
    seen.add(t.toLowerCase());
    out.push({ id: from + ":" + t.toLowerCase(), term: t, kind, heard: heardList(heard, t), from });
  };
  (d.orgs || []).forEach((o) => add(o.name, "org", "orgs"));
  (d.places || []).filter((p) => !p.archivedAt).forEach((p) => add(p.name, "place", "places", Array.isArray(p.akas) ? p.akas : []));
  (d.spheres || []).forEach((s) => add(s, "sphere", "spheres"));
  (d.tags || []).forEach((s) => add(s, "tag", "tags"));
  (d.people || []).filter((p) => !p.isSelf && !p.ignored).forEach((p) => add(p.name, "person", "people", Array.isArray(p.akas) ? p.akas : []));
  return out;
}

/** Every spelling that names something other than a person: the owner's words that aren't people, and their wrong spellings. */
export function notPeople(own: GlossEntry[]): string[] {
  return own.filter((e) => e.kind !== "person").flatMap((e) => [e.term, ...e.heard]);
}

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/* a whole word or phrase: not inside another word, an email address, a link or a #tag */
const wordRe = (w: string) => new RegExp("(?<![\\p{L}\\p{N}@/#_.-])" + reEsc(w).replace(/\s+/g, "\\s+") + "(?![\\p{L}\\p{N}@_-]|\\.[\\p{L}\\p{N}])", "giu");

/**
 * Puts the owner's spellings into typed or dictated text: a wrong spelling ("Vera Cross", "Double Bull") and the word in another
 * case ("veracross", "VeraCross") become the word as the owner spells it. Whole words only, never inside a link or an address.
 * Returns the text and what was changed.
 */
export function respell(text: string, own: GlossEntry[]): { text: string; fixed: { from: string; to: string }[] } {
  let t = String(text ?? "");
  const fixed: { from: string; to: string }[] = [];
  /* longest first, so "Vera Cross" is put right before a shorter spelling inside it could be */
  const pairs = own
    .flatMap((e) => [e.term, ...e.heard].map((w) => ({ w, to: e.term })))
    .filter((p) => p.w.length >= 3)
    .sort((a, b) => b.w.length - a.w.length);
  for (const { w, to } of pairs) {
    t = t.replace(wordRe(w), (m) => {
      if (m === to) return m;
      fixed.push({ from: m, to });
      return to;
    });
  }
  return { text: t, fixed };
}

/**
 * The owner's words for an AI prompt, or "" when there are none: how each is spelled, what it is, and the wrong spellings to read
 * as it. Capped so a long glossary can't crowd out the text being read.
 */
export function promptText(own: GlossEntry[], max = 120): string {
  if (!own.length) return "";
  const line = (e: GlossEntry) =>
    e.term + " (" + KIND_WORD[e.kind].toLowerCase() + (e.note ? ": " + e.note : "") + (e.heard.length ? "; heard or typed as " + e.heard.join(", ") : "") + ")";
  return (
    "The owner's glossary (spell these exactly so; a word heard or typed another way is this word; an organization, place or word here is never a person, so never make a new person or contact from it): " +
    own.slice(0, max).map(line).join("; ") +
    "."
  );
}

/** A new id for an entry. */
export const newId = (): string => "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
