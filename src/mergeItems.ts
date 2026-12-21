// What merging tasks, notes or events carries over from the ones folded in, and how everything that pointed at them is pointed
// at the one that is kept. The legacy app reads it as `window.tabulaMerge`.

interface Call {
  k: string;
  by?: string;
  at?: number;
}
export interface MergeItem {
  id: string;
  people?: string[];
  events?: string[];
  related?: string[];
  colls?: string[];
  tags?: string[];
  places?: string[];
  orgs?: string[];
  files?: { aid?: string; name?: string }[];
  links?: { url?: string; label?: string }[];
  plink?: Record<string, Call>;
  within?: string;
  parent?: string;
  transcript?: string;
}

const LISTS = ["people", "events", "related", "colls", "tags", "places", "orgs"] as const;

/** Of two calls on the same link (Key or Mentioned): the owner's over the AI's, then the newer one. */
const better = (a: Call | undefined, b: Call): Call => {
  if (!a) return b;
  if ((a.by === "you") !== (b.by === "you")) return a.by === "you" ? a : b;
  return (b.at || 0) > (a.at || 0) ? b : a;
};

/** Everything the folded items were linked to goes on the kept one: people, tags, places, organizations, files, links, and what
 *  it is Part of or made from. Titles, details and dates are the caller's to settle. Changes `keep`. */
export function carryOver(keep: MergeItem, others: MergeItem[]): void {
  const mine = new Set([keep.id, ...others.map((o) => o.id)]);
  LISTS.forEach((f) => {
    const all = [...new Set([...(keep[f] || []), ...others.flatMap((o) => o[f] || [])])];
    if (all.length || keep[f]) keep[f] = f === "events" || f === "related" ? all.filter((x) => !mine.has(x)) : all;
  });
  const files = [...(keep.files || [])], links = [...(keep.links || [])];
  others.forEach((o) => {
    (o.files || []).forEach((f) => files.some((x) => (x.aid || x.name) === (f.aid || f.name)) || files.push(f));
    (o.links || []).forEach((l) => links.some((x) => x.url === l.url) || links.push(l));
    Object.entries(o.plink || {}).forEach(([id, c]) => {
      if (!mine.has(id)) keep.plink = { ...(keep.plink || {}), [id]: better(keep.plink?.[id], c) };
    });
    (["within", "parent"] as const).forEach((f) => {
      const v = o[f];
      if (!keep[f] && v && !mine.has(v)) keep[f] = v;
    });
    if (!keep.transcript && o.transcript) keep.transcript = o.transcript;
  });
  if (files.length) keep.files = files;
  if (links.length) keep.links = links;
  (["within", "parent"] as const).forEach((f) => {
    const v = keep[f];
    if (v && mine.has(v)) delete keep[f];
  });
}

/** Whether an item points at any of these: linked, inside, or made from. */
export const pointsAt = (i: MergeItem, gone: Set<string>): boolean =>
  [...(i.related || []), ...(i.events || [])].some((x) => gone.has(x)) ||
  (!!i.within && gone.has(i.within)) || (!!i.parent && gone.has(i.parent)) || Object.keys(i.plink || {}).some((x) => gone.has(x));

/** Point an item at the kept one wherever it pointed at one that was folded in. Changes `i`. */
export function repoint(i: MergeItem, gone: Set<string>, keep: string): void {
  const mv = (a?: string[]) => [...new Set((a || []).map((x) => (gone.has(x) ? keep : x)))].filter((x) => x !== i.id);
  if (i.related) i.related = mv(i.related);
  if (i.events) i.events = mv(i.events);
  (["within", "parent"] as const).forEach((f) => {
    const v = i[f];
    if (v && gone.has(v)) {
      if (keep === i.id) delete i[f];
      else i[f] = keep;
    }
  });
  if (i.plink) {
    const out: Record<string, Call> = {};
    Object.entries(i.plink).forEach(([id, c]) => {
      const to = gone.has(id) ? keep : id;
      if (to !== i.id) out[to] = better(out[to], c);
    });
    i.plink = out;
  }
}
