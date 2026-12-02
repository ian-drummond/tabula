/*
  Tags: one object for spheres, collections and any branch the owner adds (docs/product/plan-tags.md).

  Step 1 of the rollout is a READ layer only: the catalog is built from today's data (the SPHERES list and the colls
  records) and an item's tags are worked out from its `sphere` and `colls` fields. Nothing is written in the new shape yet.
  Later steps change where the catalog and an item's tags come from; everything that reads through this module keeps working.

  Rules: any tag may carry rules for its branch; the nearest tag above with rules wins. "one" per item means one tag from
  that branch per item (picking Gordon College replaces Personal). Filtering a tag includes the tags below it.
*/
export type Rules = {
  perItem: "one" | "many";
  required?: boolean;
  default?: string;
  show?: { sidebar?: boolean; rowDot?: boolean; chips?: boolean; todayGroup?: boolean; rows?: boolean }; // rows: a small label on task and note rows
  ai?: "pick-one" | "suggest-many" | "off";
};
export type Tag = {
  id: string;
  name: string;
  parent: string | null;
  rules?: Rules;
  shortcuts?: string[];
  icon?: string;
  img?: string; // an image record id (S.imgs), shown in place of the icon
  color?: string;
  definition?: string;
  archived?: boolean;
  order?: number;
  legacy?: { sphere?: string; coll?: string }; // where it lives today (read layer only)
  group?: boolean; // a tag that only organizes others (Work, Personal); items are filed under it from step 4
  signals?: Signals; // what points to this tag in a capture: words, calendar names, email domains (step 3)
};
export type Signals = { keywords?: string[]; calendars?: string[]; domains?: string[] };
/* stored in the `tags` collection: where a tag sits (parent, order) and anything the old data can't hold. For a sphere or a
   collection the record only places it; a group tag lives entirely here. */
export type TagRec = { id: string; parent?: string | null; order?: number; name?: string; branch?: string; group?: boolean; root?: boolean; color?: string; icon?: string; img?: string; shortcuts?: string[]; signals?: Signals; definition?: string; deletedAt?: number; rules?: Partial<Rules> | null };
export type Catalog = {
  tags: Tag[];
  byId: Map<string, Tag>;
  children: Map<string | null, string[]>;
  bySphere: Map<string, string>; // legacy sphere string → tag id
  shortcutsIn: Map<string, string[]>; // parent id → tags shown there as shortcuts (no rules, never counted)
  defaultSphere: string;
};
type Item = { sphere?: string; colls?: string[]; tags?: string[] };
type Coll = { id: string; name: string; definition?: string; dynamic?: boolean; archivedAt?: number; created?: number };

export const ROOT_SPHERES = "root:spheres";
export const ROOT_COLLS = "root:collections";
/* a branch's settings as the owner may set them (Library › Tags › a branch › Behavior). Spheres stay one per item, required,
   and picked by the AI: every item stores exactly one sphere. */
function cleanRules(r: Partial<Rules> | null | undefined): Partial<Rules> {
  const out: Partial<Rules> = {};
  if (!r || typeof r !== "object") return out;
  if (r.perItem === "one" || r.perItem === "many") out.perItem = r.perItem;
  if (r.ai === "suggest-many" || r.ai === "off") out.ai = r.ai;
  if (r.show && typeof r.show === "object") {
    const sh: NonNullable<Rules["show"]> = {};
    if (typeof r.show.sidebar === "boolean") sh.sidebar = r.show.sidebar;
    if (Object.keys(sh).length) out.show = sh;
  }
  return out;
}
const withRules = (base: Rules, r: Partial<Rules>, fixed = false): Rules => ({
  ...base, ...(fixed ? {} : { perItem: r.perItem || base.perItem, ai: r.ai || base.ai }), show: { ...(base.show || {}), ...(r.show || {}) },
});
export const isRoot = (t: Tag | undefined) => !!t && !t.parent;
export const isBuiltInRoot = (id: string) => id === ROOT_SPHERES || id === ROOT_COLLS;

const EMOJI = /^[\p{Extended_Pictographic}️‍\s]+/u;
export const sphereName = (s: string) => String(s).replace(EMOJI, "") || String(s);
export const sphereIcon = (s: string) => (String(s).match(EMOJI) || [""])[0].trim();
export const slug = (s: string) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tag";
export const sphereTagId = (s: string) => "sph:" + slug(sphereName(s));

/* the catalog, from today's data */
export function buildCatalog(o: { spheres: string[]; colls: Coll[]; archColls?: Coll[]; defaultSphere: string; colors?: Record<string, string>; records?: TagRec[] }): Catalog {
  const tags: Tag[] = [
    { id: ROOT_SPHERES, name: "Spheres", parent: null, order: 0,
      rules: { perItem: "one", required: true, default: sphereTagId(o.defaultSphere), show: { sidebar: true, rowDot: true, todayGroup: true }, ai: "pick-one" } },
    { id: ROOT_COLLS, name: "Collections", parent: null, order: 1, rules: { perItem: "many", show: { chips: true }, ai: "suggest-many" } },
  ];
  const bySphere = new Map<string, string>();
  o.spheres.forEach((s, i) => {
    const id = sphereTagId(s);
    bySphere.set(s, id);
    if (tags.some((t) => t.id === id)) return;
    tags.push({ id, name: sphereName(s), parent: ROOT_SPHERES, icon: sphereIcon(s) || undefined, color: o.colors?.["sphere:" + sphereName(s)], order: i, legacy: { sphere: s } });
  });
  const addColl = (c: Coll, archived: boolean) => {
    if (tags.some((t) => t.id === c.id)) return;
    tags.push({ id: c.id, name: c.name, parent: ROOT_COLLS, definition: c.definition || undefined, archived: archived || !!c.archivedAt || undefined, order: c.created, legacy: { coll: c.id } });
  };
  o.colls.forEach((c) => addColl(c, false));
  (o.archColls || []).forEach((c) => addColl(c, true));
  // the owner's settings on the two built-in branches
  const live = (o.records || []).filter((r) => r && r.id && !r.deletedAt);
  for (const r of live) {
    if (r.id === ROOT_SPHERES) tags[0].rules = withRules(tags[0].rules!, cleanRules(r.rules), true);
    if (r.id === ROOT_COLLS) tags[1].rules = withRules(tags[1].rules!, cleanRules(r.rules));
  }
  // tags the owner made as branches (Context, Energy…, before 2026-12-02's redesign) are ordinary tags now, at the top level
  for (const r of live) if (r.root && !isBuiltInRoot(r.id) && !tags.some((t) => t.id === r.id)) {
    tags.push({ id: r.id, name: r.name || "Untitled", parent: ROOT_COLLS, group: true, color: r.color, icon: r.icon, order: r.order ?? 2 });
  }
  const roots = new Set(tags.filter((t) => !t.parent).map((t) => t.id));
  // stored records: group tags first, then placements (parent and order) for every tag
  const recs = live.filter((r) => !roots.has(r.id));
  for (const r of recs) if (r.group && !tags.some((t) => t.id === r.id)) {
    const branch = r.branch && roots.has(r.branch) ? r.branch : ROOT_COLLS;
    tags.push({ id: r.id, name: r.name || "Untitled", parent: branch, group: true, color: r.color, icon: r.icon, order: r.order });
  }
  const byId = new Map(tags.map((t) => [t.id, t]));
  const branchOf = (id: string) => { let x = byId.get(id); const seen = new Set<string>(); while (x && x.parent && !seen.has(x.id)) { seen.add(x.id); x = byId.get(x.parent); } return x ? x.id : id; };
  for (const r of recs) {
    const t = byId.get(r.id);
    if (!t) continue;
    if (r.order !== undefined) t.order = r.order;
    if (r.color) t.color = r.color;
    if (r.icon !== undefined) t.icon = r.icon || undefined;
    if (r.img !== undefined) t.img = r.img || undefined;
    if (r.signals) t.signals = r.signals;
    if (r.definition !== undefined) t.definition = r.definition || undefined;
    if (r.parent === undefined || r.parent === t.parent) continue;
    // a tag stays in its branch, and never goes inside itself
    const home = branchOf(t.id), to = r.parent ? byId.get(r.parent) : null;
    if (!to || branchOf(to.id) !== home || to.id === t.id) continue;
    const old = t.parent;
    t.parent = to.id;
    const seen = new Set<string>([t.id]);
    let x: Tag | undefined = to;
    while (x && x.parent) { if (seen.has(x.parent)) { t.parent = old; break; } seen.add(x.id); x = byId.get(x.parent); }
  }
  // spheres are a field, not tags (owner, 2026-12-02): a group in Spheres that holds no sphere (Family, Friends, Church) is an
  // ordinary tag, shown at the top level of the tags. Groups that hold spheres (Work) stay with the spheres.
  const holdsSphere = new Set<string>();
  for (const t of tags) if (t.legacy?.sphere) { let x = t.parent ? byId.get(t.parent) : undefined; const seen = new Set<string>(); while (x && !seen.has(x.id)) { seen.add(x.id); holdsSphere.add(x.id); x = x.parent ? byId.get(x.parent) : undefined; } }
  const loose = new Set(tags.filter((t) => t.parent && !t.legacy && !holdsSphere.has(t.id) && branchOf(t.id) === ROOT_SPHERES).map((t) => t.id));
  for (const id of loose) { const t = byId.get(id)!; if (!loose.has(t.parent!)) t.parent = ROOT_COLLS; }
  const children = new Map<string | null, string[]>();
  for (const t of tags) {
    const p = t.parent && byId.has(t.parent) ? t.parent : null;
    if (!children.has(p)) children.set(p, []);
    children.get(p)!.push(t.id);
  }
  // a tag's own settings: one per item for the tags inside it, shown in the sidebar, kept from the AI (not for spheres)
  for (const r of recs) {
    const t = byId.get(r.id);
    if (!t || r.rules === undefined || branchOf(t.id) === ROOT_SPHERES) continue;
    const cr = cleanRules(r.rules);
    if (Object.keys(cr).length) t.rules = cr as Rules; else delete t.rules;
  }
  for (const ids of children.values()) ids.sort((a, b) => ((byId.get(a)!.order ?? 1e15) - (byId.get(b)!.order ?? 1e15)) || byId.get(a)!.name.localeCompare(byId.get(b)!.name));
  // shortcuts: a tag also shown under other tags of its branch (never inside itself, never where it already lives)
  const tmp = { tags, byId, children, bySphere, defaultSphere: o.defaultSphere, shortcutsIn: new Map<string, string[]>() } as Catalog;
  for (const r of recs) {
    const t = byId.get(r.id);
    if (!t || !Array.isArray(r.shortcuts)) continue;
    const below = descendants(t.id, tmp), home = rootOf(t.id, tmp);
    t.shortcuts = [...new Set(r.shortcuts)].filter((p) => byId.has(p) && p !== t.id && p !== t.parent && !below.has(p) && rootOf(p, tmp) === home);
    for (const p of t.shortcuts) { if (!tmp.shortcutsIn.has(p)) tmp.shortcutsIn.set(p, []); tmp.shortcutsIn.get(p)!.push(t.id); }
  }
  return tmp;
}

/* an item's tags. Its sphere and colls fields stay the record for spheres and collections (dozens of places still write them),
   so they always win; an item's own `tags` adds only what those fields can't hold (a group, another branch). A copy can't go stale. */
export function tagsOf(it: Item, cat: Catalog): string[] {
  const sp = it.sphere || cat.defaultSphere;
  const out = [cat.bySphere.get(sp) || sphereTagId(sp)];
  for (const c of it.colls || []) if (!out.includes(c)) out.push(c);
  for (const x of Array.isArray(it.tags) ? it.tags : []) {
    const t = cat.byId.get(x);
    if (!t || t.legacy || !t.parent || out.includes(x)) continue;
    // a group in Spheres (Family) counts only while the item is in the sphere above it; changing the sphere drops it
    if (rootOf(x, cat) === ROOT_SPHERES && sphereOfTags([x], cat) !== sp) continue;
    out.push(x);
  }
  return out;
}
/* can an item be filed under this tag? spheres and collections, groups in Collections, and groups inside a sphere (Family under
   Personal), and any tag in a branch of the owner's own (Context › @home). A group that holds spheres (Work) can't: an item has one sphere, so it goes in one of them. */
export function fileable(id: string, cat: Catalog): boolean {
  const t = cat.byId.get(id);
  if (!t || !t.parent || t.archived) return false;
  if (t.legacy) return true;
  return rootOf(id, cat) !== ROOT_SPHERES || !!sphereOfTags([id], cat);
}
/* file an item under a tag, honoring the rules: a sphere (or a group inside one) replaces the item's sphere; a tag under a
   "one per item" rule replaces its siblings. Returns the item's new sphere, collections and stored extra tags. */
export function fileTag(it: Item, id: string, cat: Catalog): { sphere: string; colls: string[]; tags: string[] } | null {
  if (!fileable(id, cat)) return null;
  const ids = withTag(tagsOf(it, cat), id, cat);
  const sphere = ids.map((x) => cat.byId.get(x)?.legacy?.sphere).find(Boolean) || sphereOfTags(ids, cat) || it.sphere || cat.defaultSphere;
  return split({ ...it, sphere }, ids, cat);
}
/* take a tag off an item (a sphere can't be taken off: every item has one) */
export function unfileTag(it: Item, id: string, cat: Catalog): { sphere: string; colls: string[]; tags: string[] } | null {
  if (cat.byId.get(id)?.legacy?.sphere) return null;
  return split(it, tagsOf(it, cat).filter((x) => x !== id), cat);
}
function split(it: Item, ids: string[], cat: Catalog) {
  const sphere = it.sphere || cat.defaultSphere;
  const colls = ids.filter((x) => { const t = cat.byId.get(x); return t ? !!t.legacy?.coll : !x.startsWith("sph:") && !x.startsWith("root:"); });
  const tags = ids.filter((x) => { const t = cat.byId.get(x); return !!t && !t.legacy && !!t.parent; });
  return { sphere, colls, tags };
}
/* what an item stores in `tags` when it's saved (tags step 5): everything tagsOf reads, sphere and collections included, so the
   record can later drop the old fields without losing anything. Ids the catalog doesn't know yet (tags still loading) are kept,
   except a sphere or branch id, which tagsOf has already written out. */
export function storedTags(it: Item, cat: Catalog): string[] {
  const out = tagsOf(it, cat);
  for (const x of Array.isArray(it.tags) ? it.tags : []) {
    if (typeof x === "string" && !cat.byId.has(x) && !x.startsWith("sph:") && !x.startsWith("root:") && !out.includes(x)) out.push(x);
  }
  return out;
}
/* tags step 5b: an item is stored with its collections only in `tags` (no `colls`). On load it gets `colls` back for the code
   that still reads it; ids the catalog doesn't know yet count as collections, so nothing is dropped while tags are loading (a
   group is sorted out when the tags arrive: call again). `sphere` is still stored; it's filled from the tags only if missing. */
export function hydrate(it: Item, cat: Catalog): boolean {
  if (!Array.isArray(it.tags)) return false;
  const l = toLegacy(it.tags.filter((x) => typeof x === "string"), cat);
  let did = false;
  if (it.colls === undefined) { it.colls = l.colls; did = true; }
  if (it.sphere === undefined && it.tags.some((x) => typeof x === "string" && cat.byId.get(x)?.legacy?.sphere)) { it.sphere = l.sphere; did = true; }
  return did;
}
/* what an item is stored as: everything but `colls`, with the full tag list */
export function itemRecord<T extends Item>(it: T, cat: Catalog): Omit<T, "colls"> & { tags: string[] } {
  const src: T = it.colls === undefined && Array.isArray(it.tags) ? { ...it } : it;
  if (src !== it) hydrate(src, cat); // never saved without its collections having been read back first
  const { colls: _c, ...rest } = it;
  return { ...rest, tags: storedTags(src, cat) };
}
/* the sphere a set of tags points to: the first tag that is a sphere, or sits under one (people tagged Family → Personal) */
export function sphereOfTags(ids: string[], cat: Catalog): string | null {
  for (const id of ids || []) for (const x of [id, ...ancestors(id, cat)]) { const s = cat.byId.get(x)?.legacy?.sphere; if (s) return s; }
  return null;
}

/* the chain from a tag up to its root, nearest first (cycle-safe) */
export function ancestors(id: string, cat: Catalog): string[] {
  const out: string[] = [], seen = new Set([id]);
  let p = cat.byId.get(id)?.parent || null;
  while (p && !seen.has(p) && cat.byId.has(p)) { out.push(p); seen.add(p); p = cat.byId.get(p)!.parent; }
  return out;
}
export function descendants(id: string, cat: Catalog): Set<string> {
  const out = new Set<string>(), stack = [id];
  while (stack.length) { const x = stack.pop()!; for (const c of cat.children.get(x) || []) if (!out.has(c) && c !== id) { out.add(c); stack.push(c); } }
  return out;
}
export const rootOf = (id: string, cat: Catalog) => { const a = ancestors(id, cat); return a.length ? a[a.length - 1] : id; };
export function pathOf(id: string, cat: Catalog, withRoot = true): string {
  const t = cat.byId.get(id);
  if (!t) return id;
  const names = [...ancestors(id, cat)].reverse().map((a) => cat.byId.get(a)!.name);
  return [...(withRoot ? names : names.slice(1)), t.name].join(" › ");
}
/* the tag whose rules apply here: itself or the nearest tag above with rules */
export function ruleOwner(id: string, cat: Catalog): string | null {
  for (const x of [id, ...ancestors(id, cat)]) if (cat.byId.get(x)?.rules?.perItem) return x; // only a per-item rule makes an owner
  return null;
}
export const rulesFor = (id: string, cat: Catalog): Rules => { const o = ruleOwner(id, cat); return (o && cat.byId.get(o)!.rules) || { perItem: "many" }; };

/* does the item carry this tag (or, unless exact, a tag below it)? */
export function hasTag(it: Item, tagId: string, cat: Catalog, exact = false): boolean {
  const mine = tagsOf(it, cat);
  if (mine.includes(tagId)) return true;
  if (exact) return false;
  const below = descendants(tagId, cat);
  return mine.some((m) => below.has(m));
}
/* the item's tags inside one branch (e.g. its sphere) */
export const tagsUnder = (it: Item, rootId: string, cat: Catalog) => tagsOf(it, cat).filter((t) => t !== rootId && (rootOf(t, cat) === rootId || ancestors(t, cat).includes(rootId)));

/* add a tag, honoring "one per item": other tags under the same rule owner are dropped */
export function withTag(ids: string[], tagId: string, cat: Catalog): string[] {
  const owner = ruleOwner(tagId, cat);
  let out = ids.filter((x) => x !== tagId);
  if (owner && rulesFor(tagId, cat).perItem === "one") out = out.filter((x) => ruleOwner(x, cat) !== owner);
  return [...out, tagId];
}

/* find a tag by name or path, case-insensitive ("Gordon College", "Spheres › Gordon College", "gordon college") */
export function findTag(q: string, cat: Catalog): Tag | undefined {
  const k = String(q || "").trim().toLowerCase().replace(/\s*[›>/]\s*/g, " › ");
  if (!k) return undefined;
  const live = cat.tags.filter((t) => !t.archived);
  return live.find((t) => pathOf(t.id, cat).toLowerCase() === k) || live.find((t) => pathOf(t.id, cat, false).toLowerCase() === k)
    || live.find((t) => t.name.toLowerCase() === k) || live.find((t) => t.legacy?.sphere?.toLowerCase() === k);
}

/* back to today's fields, for writing until the migration (step 4) */
export function toLegacy(ids: string[], cat: Catalog): { sphere: string; colls: string[] } {
  let sphere = cat.defaultSphere;
  const colls: string[] = [];
  for (const id of ids) {
    const t = cat.byId.get(id);
    if (t?.legacy?.sphere) sphere = t.legacy.sphere;
    else if (t && !t.parent) continue; // a branch itself (Spheres, Collections) is never stored on an item
    else if (!t && id.startsWith("sph:")) continue; // a sphere that was deleted from the list: not a collection
    else if (!t || t.legacy?.coll) colls.push(id); // a group (in either branch) is not a collection: it stays in `tags`
  }
  return { sphere, colls };
}

/* the catalog as text, for AI prompts (step 3 switches the prompts to it) */
export function catalogText(cat: Catalog): string {
  const lines: string[] = [];
  const walk = (id: string, depth: number) => {
    const t = cat.byId.get(id)!;
    if (t.archived) return;
    const r = t.rules ? ` [${t.rules.perItem === "one" ? "pick at most one" : "any number"}]` : "";
    lines.push("  ".repeat(depth) + "- " + t.name + r + (t.definition ? ": " + t.definition : ""));
    for (const c of cat.children.get(id) || []) walk(c, depth + 1);
  };
  for (const r of cat.children.get(null) || []) walk(r, 0);
  return lines.join("\n");
}

/* how many items carry each tag, counting the tags below it (an item counts once per tag) */
export function counts(items: Item[], cat: Catalog): Map<string, number> {
  const n = new Map<string, number>();
  for (const it of items) {
    const hit = new Set<string>();
    for (const t of tagsOf(it, cat)) if (cat.byId.has(t)) { hit.add(t); ancestors(t, cat).forEach((a) => hit.add(a)); }
    hit.forEach((t) => n.set(t, (n.get(t) || 0) + 1));
  }
  return n;
}

/* can this tag move under that one? null if yes, else why not (in words for the owner) */
export function moveProblem(id: string, into: string, cat: Catalog): string | null {
  const t = cat.byId.get(id), to = cat.byId.get(into);
  if (!t || !to) return "That tag no longer exists.";
  if (!t.parent) return "Spheres and Collections stay at the top.";
  if (id === into || descendants(id, cat).has(into)) return "A tag can't go inside itself.";
  if (rootOf(id, cat) !== rootOf(into, cat)) return "For now a tag stays in its own branch (Spheres or Collections). Moving between branches comes with the next tags update.";
  return null;
}
/* the records to save when a tag moves inside another (at the end) or next to one (before or after it) */
export function placeRecords(id: string, target: string, where: "inside" | "before" | "after", cat: Catalog): TagRec[] | string {
  const parent = where === "inside" ? target : cat.byId.get(target)?.parent;
  if (!parent) return "Spheres and Collections stay at the top.";
  const why = moveProblem(id, parent, cat);
  if (why) return why;
  const sibs = (cat.children.get(parent) || []).filter((x) => x !== id);
  const at = where === "inside" ? sibs.length : sibs.indexOf(target) + (where === "after" ? 1 : 0);
  sibs.splice(Math.max(0, at), 0, id);
  return sibs.map((x, i) => ({ id: x, parent, order: i }));
}

/* ---------- AI on the catalog (step 3): signals and choices come from the tags, not from code ---------- */
/* every tag in tree order, from a branch down (a branch first, then its tags in order) */
export function treeOrder(cat: Catalog, from: string | null = null): string[] {
  const out: string[] = [];
  const walk = (id: string) => { out.push(id); for (const k of cat.children.get(id) || []) walk(k); };
  for (const r of cat.children.get(from) || []) walk(r);
  return out;
}
const kwRx = (k: string) => new RegExp("(^|[^\\p{L}\\p{N}])" + k.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "(?=$|[^\\p{L}\\p{N}])", "iu");
/* tags in a branch whose keywords appear in the text, in tree order */
export function keywordTags(text: string, cat: Catalog, branch: string): string[] {
  const t = String(text || "");
  if (!t.trim()) return [];
  return treeOrder(cat, branch).filter((id) => { const x = cat.byId.get(id)!; return !x.archived && (x.signals?.keywords || []).some((k) => k.trim() && kwRx(k).test(t)); });
}
/* the tag that lists this calendar name or email domain among its signals */
export function signalTag(kind: "calendars" | "domains", value: string, cat: Catalog): string | undefined {
  const v = String(value || "").trim().toLowerCase();
  if (!v) return undefined;
  return treeOrder(cat).find((id) => { const x = cat.byId.get(id)!; return !x.archived && (x.signals?.[kind] || []).some((s) => s.trim().toLowerCase() === v); });
}
/* the spheres an AI may pick from: the exact value to return, and what it means in the owner's words */
export function sphereChoices(cat: Catalog): { value: string; name: string; path: string; definition: string }[] {
  return treeOrder(cat, ROOT_SPHERES).map((id) => cat.byId.get(id)!).filter((t) => t.legacy?.sphere && !t.archived)
    .map((t) => ({ value: t.legacy!.sphere!, name: t.name, path: pathOf(t.id, cat, false), definition: t.definition || "" }));
}
/* an AI's answer back to a sphere: the exact value, a name, or a path; anything else is no answer */
export function resolveSphere(answer: unknown, cat: Catalog): string | null {
  if (typeof answer !== "string" || !answer.trim()) return null;
  if (cat.bySphere.has(answer)) return answer;
  const t = findTag(answer, cat);
  return t?.legacy?.sphere || null;
}
