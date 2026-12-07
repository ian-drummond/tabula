// Lenses: named ways to look at one page's connected items (docs/product/plan-connected-views.md). A lens is a small saved
// setting made of the parts the related-items view already has (kinds, rules, group, layout) plus a time span and a detail
// level. This module decides which lenses a page offers, which one it opens on, what a lens lets through, and which chips the
// page suggests; the legacy app draws them (`lensRow`, `tlBody` in app.js).

export type Span = "30d" | "90d" | "year" | "all";
export type Detail = "all" | "digest" | "highlights";
export type PageKind = "person" | "org" | "coll" | "tag";

export interface Rule {
  f: string;
  o: string;
  v?: string;
}

export interface LensSpec {
  /** which kinds show; empty or missing means every kind */
  kinds?: string[];
  /** items that name the page's person without a link: shown with the rest, alone, or left out */
  mentions?: "with" | "only" | "no";
  /** "open" keeps only what is still ahead: open tasks and events to come */
  scope?: "all" | "open";
  /** the list's rules (S.adv), matched all or any */
  adv?: { m: "all" | "any"; c: Rule[] };
  span?: Span;
  detail?: Detail;
  group?: string;
  /** layout: list, cards, board, timeline */
  mode?: string;
}

export interface Lens {
  id: string;
  name: string;
  spec: LensSpec;
  builtin?: boolean;
  /** a saved lens belongs to one kind of page, and to one page (`page`), the pages a rule picks (`where`), or all of them */
  pageKind?: PageKind;
  page?: string;
  where?: { f: string; v: string };
  /** the page opens on it */
  def?: boolean;
  order?: number;
}

/** what a lens needs to know about the page it is on: its kind, id and the values a `where` rule can test */
export interface PageInfo {
  kind: PageKind;
  id: string;
  attrs?: Record<string, string[]>;
}

export const SPANS: [Span, string][] = [
  ["30d", "Last 30 Days"],
  ["90d", "Last 90 Days"],
  ["year", "This Year"],
  ["all", "All Time"],
];
export const DETAILS: [Detail, string][] = [
  ["digest", "Story"],
  ["highlights", "Highlights"],
  ["all", "Everything"],
];
const KINDS = ["task", "event", "note", "document", "image"]; // images show as a photo strip above the rows
const MODES = ["list", "cards", "board", "timeline"];
const GROUPS = ["", "sphere", "kinds", "person", "coll", "status", "list", "source"];
const RULE_OPS = ["is", "not", "has", "nothas", "empty", "set", "before", "after", "on"];

const L = (id: string, name: string, spec: LensSpec): Lens => ({ id, name, spec: { mode: "timeline", ...spec }, builtin: true });

/** the lenses every page of a kind starts with; "Between us" only makes sense for a person */
export function builtins(kind: PageKind): Lens[] {
  const all: Lens[] = [
    L("recent", "Recent", { span: "90d", detail: "digest", mentions: "with" }),
    L("between", "Between Us", { scope: "open", span: "all", detail: "all", mentions: "no" }),
    L("highlights", "Highlights", { span: "all", detail: "highlights", mentions: "no" }),
    L("notes", "Notes", { kinds: ["note"], span: "all", detail: "all", mentions: "with" }),
    L("sphere", "By Sphere", { span: "all", detail: "digest", group: "sphere", mentions: "no" }),
    { id: "all", name: "Everything", builtin: true, spec: kind === "person" ? { mode: "timeline", span: "all", detail: "all", mentions: "with" } : { span: "all", detail: "all" } },
  ];
  return kind === "person" ? all : all.filter((l) => l.id !== "between");
}

const lc = (s: unknown) => String(s ?? "").trim().toLowerCase();

/** does a saved lens belong on this page? one page, the pages its rule picks, or every page of the kind */
export function lensFits(l: Lens, p: PageInfo): boolean {
  if (l.builtin) return true;
  if (l.pageKind !== p.kind) return false;
  if (l.page) return l.page === p.id;
  if (l.where && l.where.f) return ((p.attrs || {})[l.where.f] || []).some((v) => lc(v) === lc(l.where!.v));
  return true;
}

/** how narrowly a saved lens is aimed: this page (3), a rule (2), the whole kind (1) */
const reach = (l: Lens) => (l.page ? 3 : l.where && l.where.f ? 2 : 1);

/** the lenses a page offers: its own saved ones (narrowest first, then the owner's order), then the built-in ones */
export function lensesFor(saved: Lens[], p: PageInfo): Lens[] {
  const mine = saved.filter((l) => !l.builtin && lensFits(l, p));
  mine.sort((a, b) => reach(b) - reach(a) || (a.order ?? 1e15) - (b.order ?? 1e15) || a.name.localeCompare(b.name));
  return [...mine, ...builtins(p.kind)];
}

/** the lens a page opens on: the narrowest saved one marked as the default, else Recent for a person and Everything elsewhere */
export function defaultLens(list: Lens[], p: PageInfo): Lens {
  const d = list.filter((l) => !l.builtin && l.def).sort((a, b) => reach(b) - reach(a))[0];
  if (d) return d;
  return list.find((l) => l.builtin && l.id === (p.kind === "person" ? "recent" : "all")) || list[list.length - 1];
}

const addDays = (day: string, n: number) => {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};

/** the first day a span covers ("" for all time) */
export function spanStart(span: Span | undefined, today: string): string {
  if (span === "30d") return addDays(today, -30);
  if (span === "90d") return addDays(today, -90);
  if (span === "year") return today.slice(0, 4) + "-01-01";
  return "";
}

export interface LensItem {
  id: string;
  kind?: string;
  [k: string]: unknown;
}

export interface PassOptions {
  today: string;
  dayOf: (it: LensItem) => string;
  /** still ahead: an open task, or an event today or later (src/timeline.ts `isUpcoming`) */
  upcoming: (it: LensItem) => boolean;
}

/** what a lens lets through, before the list's own search, filters and rules: kinds, scope and span. What is coming up is
    always kept, whatever the span; an item with no date is kept only when the span is all time. */
export function lensPass<T extends LensItem>(items: T[], spec: LensSpec, o: PassOptions): T[] {
  const kinds = (spec.kinds || []).filter(Boolean);
  const from = spanStart(spec.span, o.today);
  return items.filter((it) => {
    if (kinds.length && !kinds.includes(it.kind || "task")) return false;
    const up = o.upcoming(it);
    if (spec.scope === "open") return up;
    if (!from || up) return true;
    const d = o.dayOf(it);
    return !!d && d >= from;
  });
}

export interface Facet {
  f: string;
  v: string;
  n: number;
}

/** The chips a page suggests: the values (tags, spheres, other people…) that most often appear on its items, with counts.
    A value on nearly every item narrows nothing, and a value seen once is noise, so both are left out. */
export function facets<T>(items: T[], fields: string[], valsOf: (it: T, f: string) => string[], opts: { skip?: (f: string, v: string) => boolean; max?: number } = {}): Facet[] {
  const total = items.length;
  if (total < 4) return [];
  const m = new Map<string, Facet>();
  for (const it of items)
    for (const f of fields)
      for (const v of new Set(valsOf(it, f))) {
        if (!v || v === "—" || (opts.skip && opts.skip(f, v))) continue;
        const k = f + "\u0000" + v;
        const e = m.get(k);
        if (e) e.n++;
        else m.set(k, { f, v, n: 1 });
      }
  const out = [...m.values()].filter((x) => x.n >= 2 && x.n <= total * 0.9);
  out.sort((a, b) => b.n - a.n || a.v.localeCompare(b.v));
  return out.slice(0, opts.max ?? 8);
}

/** Anything (a stored record, the AI's answer) as a clean spec: unknown keys dropped, unknown values ignored. `fields` are the
    rule fields the list knows (ADVF in app.js). */
export function cleanSpec(x: unknown, fields: string[]): LensSpec {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const out: LensSpec = {};
  if (Array.isArray(o.kinds)) {
    const k = o.kinds.map((v) => lc(v).replace(/s$/, "")).filter((v) => KINDS.includes(v));
    if (k.length && k.length < KINDS.length) out.kinds = [...new Set(k)];
  }
  if (o.mentions === "with" || o.mentions === "only" || o.mentions === "no") out.mentions = o.mentions;
  if (o.scope === "open") out.scope = "open";
  if (SPANS.some(([s]) => s === o.span)) out.span = o.span as Span;
  if (DETAILS.some(([d]) => d === o.detail)) out.detail = o.detail as Detail;
  if (typeof o.group === "string" && GROUPS.includes(o.group)) out.group = o.group;
  if (typeof o.mode === "string" && MODES.includes(o.mode)) out.mode = o.mode;
  const a = o.adv as { m?: unknown; c?: unknown } | undefined;
  if (a && Array.isArray(a.c)) {
    const c: Rule[] = [];
    for (const r of a.c as Record<string, unknown>[]) {
      if (!r || typeof r !== "object") continue;
      const f = String(r.f || ""), op = String(r.o || "");
      if (!fields.includes(f) || !RULE_OPS.includes(op)) continue;
      const v = r.v == null ? "" : String(r.v).slice(0, 120);
      if (op !== "empty" && op !== "set" && !v.trim()) continue;
      c.push({ f, o: op, v });
      if (c.length >= 12) break;
    }
    if (c.length) out.adv = { m: a.m === "any" ? "any" : "all", c };
  }
  return out;
}

/** a stored `views` record with a `lens` field, as a Lens (null when it is not one) */
export function lensOfRecord(rec: unknown, fields: string[]): Lens | null {
  const r = rec as { id?: unknown; lens?: Record<string, unknown>; order?: unknown } | null;
  if (!r || typeof r.id !== "string" || !r.lens || typeof r.lens !== "object") return null;
  const l = r.lens;
  const kind = String(l.pageKind || "");
  if (!["person", "org", "coll", "tag"].includes(kind)) return null;
  const w = l.where as { f?: unknown; v?: unknown } | undefined;
  return {
    id: r.id,
    name: String(l.name || "Lens").slice(0, 40),
    spec: cleanSpec(l.spec, fields),
    pageKind: kind as PageKind,
    page: typeof l.page === "string" && l.page ? l.page : undefined,
    where: w && typeof w.f === "string" && w.f && typeof w.v === "string" ? { f: w.f, v: w.v } : undefined,
    def: !!l.def,
    order: typeof r.order === "number" ? r.order : undefined,
  };
}

/** do two specs show the same thing? (so the page can say a lens was changed and offer to save it) */
export function sameSpec(a: LensSpec, b: LensSpec): boolean {
  const n = (s: LensSpec) =>
    JSON.stringify([
      [...(s.kinds || [])].sort(),
      s.mentions || "with",
      s.scope || "all",
      s.span || "all",
      s.detail || "all",
      s.group || "",
      s.mode || "",
      s.adv && s.adv.c.length ? [s.adv.m, s.adv.c.map((r) => [r.f, r.o, lc(r.v)])] : null,
    ]);
  return n(a) === n(b);
}

/* ---------- describing a view in words: the AI answers with a lens, never with prose about the page ---------- */

export interface DescribeContext {
  /** "person", and the page's name */
  kind: PageKind;
  name: string;
  /** a person's relationships ("Child", "Colleague") */
  rel?: string[];
  /** the values on this page the rules can use, most common first: field → [value, count][] */
  values: Record<string, [string, number][]>;
  /** field → its label in the interface ("coll" → "Collection") */
  labels: Record<string, string>;
  today: string;
}

export interface Described {
  name: string;
  spec: LensSpec;
  /** where the owner seems to want it: this page, people with this page's relationship, or every page of the kind */
  applies: "page" | "relationship" | "all";
}

/** the prompt for Describe a View; the owner's words go last, marked as a request to turn into settings */
export function describePrompt(text: string, c: DescribeContext): string {
  const noun = { person: "person", org: "organization", coll: "collection", tag: "tag" }[c.kind];
  const vals = Object.entries(c.values)
    .filter(([, v]) => v.length)
    .map(([f, v]) => `- ${f} (${c.labels[f] || f}): ${v.slice(0, 30).map(([x, n]) => JSON.stringify(x) + " ×" + n).join(", ")}`)
    .join("\n");
  return `You set up how one page of a personal planner shows the items connected to it (tasks, events, notes, documents, images). The owner says in plain words how they want to see them. Answer with settings as JSON and nothing else. Never write a summary or a story; the app draws the page from the settings.

PAGE: the ${noun} "${c.name}"${c.rel && c.rel.length ? " (relationship: " + c.rel.join(", ") + ")" : ""}. Today is ${c.today}.
VALUES ON THIS PAGE (use these exact spellings as rule values):
${vals || "(none)"}

Return JSON:
{"name": "2 to 4 words in Title Case that name this view",
 "kinds": [] for every kind, or any of "task", "event", "note", "document", "image" (photos),
 "span": "30d" | "90d" | "year" | "all",
 "detail": "all" (every row) | "digest" (Story: each month a chapter with a recap; an event and what is linked to it, repeated things and finished tasks fold into single lines) | "highlights" (only main events and starred things; the rest is counted),
 "scope": "all" | "open" (only open tasks and events still to come),
 "mentions": "with" | "only" | "no" (items that name the person without being linked),
 "group": "" | "sphere" | "kinds" | "person" | "coll" | "status",
 "mode": "timeline" | "list" | "board" | "cards",
 "match": "all" | "any",
 "rules": [{"f": "a field from the list above, or text", "o": "is" | "not" | "has" | "nothas" | "empty" | "set", "v": "value"}],
 "applies": "page" | "relationship" | "all"}

How to choose:
- "leave out", "hide" or "without" something: a rule with "not", and match "all". "Only A or B": rules with "is", and match "any".
- "fold", "condense", "summarize", "don't list every": detail "digest" (shown as Story). "Just the big things": detail "highlights".
- A period ("this year", "lately", "the last month") sets span; otherwise "all".
- "by sphere", "by kind", "by collection" sets group. Keep mode "timeline" unless they ask for a list, board or cards.
- "what's open", "what I owe", "between us": scope "open".
- applies: "relationship" when they speak of a group of people like this one ("my kids", "colleagues"), "all" for everyone or every ${noun}, otherwise "page".
- Leave out any setting they did not ask about; never invent a rule value that is not in the list unless they named it.

REQUEST:
${text.trim().slice(0, 1200)}`;
}

/** the AI's answer as a lens: unknown settings are dropped (cleanSpec), so a bad answer can only give a plainer view */
export function parseDescribed(x: unknown, fields: string[]): Described | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const spec = cleanSpec({ ...o, adv: { m: o.match, c: Array.isArray(o.rules) ? o.rules : [] } }, fields);
  if (!spec.mode) spec.mode = "timeline";
  const name = String(o.name || "").replace(/\s+/g, " ").trim().slice(0, 40) || "Described View";
  const applies = o.applies === "relationship" || o.applies === "all" ? o.applies : "page";
  return { name, spec, applies };
}

/** Rule values the AI spelled a little differently ("personal" for "🏠 Personal") take the spelling the page has. */
export function resolveValues(spec: LensSpec, values: Record<string, string[]>, plain: (v: string) => string = (v) => v): LensSpec {
  if (!spec.adv) return spec;
  const c = spec.adv.c.map((r) => {
    const opts = values[r.f];
    if (!opts || (r.o !== "is" && r.o !== "not") || !r.v) return r;
    const v = lc(r.v);
    const hit = opts.find((x) => lc(x) === v) || opts.find((x) => lc(plain(x)) === v) || opts.find((x) => lc(plain(x)).includes(v) || v.includes(lc(plain(x))));
    return hit ? { ...r, v: hit } : { ...r, o: r.o === "is" ? "has" : "nothas" };
  });
  return { ...spec, adv: { ...spec.adv, c } };
}
