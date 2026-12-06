// A list's search: the one-value filters, the words box, and the rules (docs/DESIGN.md › Views).
// Rules are {m:"all"|"any", c:[{f, o, v}]}: Field · is / is not / contains / is empty / is set (dates: is before / is after /
// is on; text: contains / doesn't contain) · value. One level, no nesting. Filters and rules are what a saved view keeps.
// Moved out of public/legacy/app.js unchanged in behaviour; the legacy app reads it as `window.tabulaRules` (`RU` in app.js),
// passing in how to read an item's field values (`fieldVals`) and its day (`tday`), which still live there.

export interface Rule {
  f?: string;
  o?: string;
  v?: unknown;
}
export interface Rules {
  m?: string;
  c?: Rule[];
}
export interface RuleItem {
  text?: unknown;
  detail?: string;
  src?: { name?: string } | null;
}
export interface RuleCtx<T> {
  /** An item's values for a field, as shown in the list; ["—"] when it has none. */
  fieldVals: (it: T, f: string) => string[];
  /** The day an item falls on ("YYYY-MM-DD"), or "" / null. */
  dayOf: (it: T) => string | null | undefined;
}

/** The conditions a field offers. */
export const advOps = (f: string | undefined): [string, string][] =>
  f === "dueday"
    ? [
        ["before", "is before"],
        ["after", "is after"],
        ["on", "is on"],
        ["empty", "has none"],
        ["set", "has a date"],
      ]
    : f === "text"
      ? [
          ["has", "contains"],
          ["nothas", "doesn't contain"],
        ]
      : [
          ["is", "is"],
          ["not", "is not"],
          ["has", "contains"],
          ["empty", "is empty"],
          ["set", "is set"],
        ];
/** Conditions that take no value. */
export const advNoVal = (o: string | undefined): boolean => o === "empty" || o === "set";
/** The rules that are filled in enough to apply. */
export const advLive = (A: Rules | null | undefined): Rule[] =>
  ((A && A.c) || []).filter((c) => c.f && (advNoVal(c.o) || (c.v != null && String(c.v).trim() !== "")));

/** Does one rule hold for an item? */
export function advTest<T extends RuleItem>(it: T, c: Rule, ctx: RuleCtx<T>): boolean {
  const o = c.o,
    v = String(c.v == null ? "" : c.v)
      .trim()
      .toLowerCase();
  if (c.f === "text") {
    const h = (it.text + " " + (it.detail || "")).toLowerCase(),
      hit = v.split(/\s+/).every((w) => h.includes(w));
    return o === "nothas" ? !hit : hit;
  }
  if (c.f === "dueday") {
    const d = ctx.dayOf(it) || "";
    if (o === "empty") return !d;
    if (o === "set") return !!d;
    if (!d) return false;
    const cv = c.v as string;
    return o === "before" ? d < cv : o === "after" ? d > cv : d === cv;
  }
  const vals = ctx.fieldVals(it, c.f as string).map((x) => x.toLowerCase()),
    none = vals.length === 1 && vals[0] === "—";
  if (o === "empty") return none;
  if (o === "set") return !none;
  if (o === "is") return vals.includes(v);
  if (o === "not") return !vals.includes(v);
  const has = vals.some((x) => x.includes(v));
  return o === "has" ? has : !has;
}

/** Do the rules hold for an item: all of them, or any with m "any"? No live rules always match. */
export function advMatch<T extends RuleItem>(it: T, A: Rules | null | undefined, ctx: RuleCtx<T>): boolean {
  const cs = advLive(A);
  if (!cs.length) return true;
  return A!.m === "any" ? cs.some((c) => advTest(it, c, ctx)) : cs.every((c) => advTest(it, c, ctx));
}

/** The one-value filters ({field: value}) and the words box: every word must appear in the title, notes, people, events,
 *  collections or source. */
export function matches<T extends RuleItem>(it: T, filt: Record<string, string> | null | undefined, q: string | null | undefined, ctx: RuleCtx<T>): boolean {
  for (const [f, v] of Object.entries(filt || {})) {
    if (!v) continue;
    if (!ctx.fieldVals(it, f).includes(v)) return false;
  }
  if (q) {
    const h = (
      it.text +
      " " +
      (it.detail || "") +
      " " +
      ctx.fieldVals(it, "person").join(" ") +
      " " +
      ctx.fieldVals(it, "event").join(" ") +
      " " +
      ctx.fieldVals(it, "coll").join(" ") +
      " " +
      ((it.src && it.src.name) || "")
    ).toLowerCase();
    if (
      !q
        .toLowerCase()
        .split(/\s+/)
        .every((w) => h.includes(w))
    )
      return false;
  }
  return true;
}
