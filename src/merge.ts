/*
  Two devices editing the same record (roadmap 1.4). Every save says which version it started from; if the database has
  moved on (another device saved in between), the three versions are merged field by field:
  - a field only one side changed takes that side's value;
  - a list of plain values (tags, people, collections, links by id) takes both sides' additions and removals;
  - a field both sides changed differently keeps this device's value (the edit just made) and is reported, with the other
    device's value, so the app can offer to keep that one instead.
  Bookkeeping fields (when it was last saved) never count as a conflict.
*/
type Data = Record<string, unknown>;
const QUIET = new Set(["updated", "updatedAt", "at"]);

const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x as Data).sort().map((k) => [k, (x as Data)[k]])) : x));
const same = (a: unknown, b: unknown) => stable(a) === stable(b);
const plainList = (v: unknown): v is (string | number | boolean)[] => Array.isArray(v) && v.every((x) => x === null || ["string", "number", "boolean"].includes(typeof x));

/* base→mine changes applied onto theirs, for lists of plain values; order follows theirs, then my additions */
function mergeList(base: unknown[], mine: unknown[], theirs: unknown[]): unknown[] {
  const key = (x: unknown) => JSON.stringify(x);
  const b = new Set(base.map(key)), m = new Set(mine.map(key));
  const added = mine.filter((x) => !b.has(key(x))), removed = new Set(base.filter((x) => !m.has(key(x))).map(key));
  const out: unknown[] = [], seen = new Set<string>();
  for (const x of [...theirs, ...added]) { const k = key(x); if (removed.has(k) || seen.has(k)) continue; seen.add(k); out.push(x); }
  return out;
}

export type Conflict = { field: string; mine: unknown; theirs: unknown };
export function merge3(base: Data | undefined, mine: Data, theirs: Data): { data: Data; conflicts: Conflict[] } {
  const b = base || {}, out: Data = {}, conflicts: Conflict[] = [];
  const keys = new Set([...Object.keys(b), ...Object.keys(mine), ...Object.keys(theirs)]);
  for (const k of keys) {
    const bv = b[k], mv = mine[k], tv = theirs[k];
    let v: unknown;
    if (same(mv, tv)) v = mv;
    else if (same(mv, bv)) v = tv; // only they changed it
    else if (same(tv, bv)) v = mv; // only I changed it
    else if ((plainList(bv) || bv === undefined) && plainList(mv) && plainList(tv)) v = mergeList(plainList(bv) ? bv : [], mv, tv);
    else { v = mv; if (!QUIET.has(k)) conflicts.push({ field: k, mine: mv, theirs: tv }); }
    if (v !== undefined) out[k] = v;
  }
  return { data: out, conflicts };
}
