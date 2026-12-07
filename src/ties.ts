/*
  Relationships between people, households, and the suggestions that fill them in (docs/product/plan-relationships.md).

  - A **tie** is one relationship between two people, kept as its own record (`ties`): spouse, partner, parent (a is the parent
    of b), sibling, grandparent (a of b), relative, friend, colleague, neighbor or other (with a label). It has an optional start
    and end (a year, a month or a day) and, once it has ended, how (divorced, separated, widowed). Nothing is deleted when a
    marriage ends: the tie gets an end, so the history stays.
  - **The owner's own relationship** to someone stays on the person (`rels`: Spouse, Child, Friend…). For the rules below, family
    words there count as ties with "me" (`meTies`), so "my spouse's children are probably my children" works without new data.
  - A **household** (`households`) is people who live together: one town (`place`) and an optional address, shared by its
    members. A person is in at most one. Where a person lives is read only through `placeOf`.
  - **Suggestions** come from rules only (no AI here): same last name, a spouse's town, a spouse's children, children of one
    parent, a child's home, a divorce in one household, a death. Each has a stable key, so Not Right is remembered. The AI's own
    readings of notes arrive as `TieChange`s and are matched to what is stored by `resolveChange`.

  Pure functions only; app.js draws and saves (window.tabulaTies, `TI` in app.js).
*/

export type TieType = "spouse" | "partner" | "parent" | "sibling" | "grandparent" | "relative" | "friend" | "colleague" | "neighbor" | "other";
export type EndWhy = "divorced" | "separated" | "widowed" | "ended" | "";

export interface Tie {
  id: string;
  a: string;
  b: string;
  type: TieType;
  label?: string;
  start?: string;
  end?: string;
  endWhy?: EndWhy;
  note?: string;
  src?: { type: string; id: string; quote?: string };
  created?: number;
  updated?: number;
}

export interface Household {
  id: string;
  name?: string;
  place?: string;
  address?: string;
  members: string[];
  created?: number;
  updated?: number;
}

export interface PersonLite {
  id: string;
  name: string;
  first?: string;
  last?: string;
  place?: string;
  address?: string;
  rels?: string[];
  rel?: string;
  born?: string;
  died?: string;
  isSelf?: boolean;
  ignored?: boolean;
  kind?: string;
  archivedAt?: unknown;
}

export const ME = "me";

export const TYPES: { type: TieType; label: string; dir?: boolean }[] = [
  { type: "spouse", label: "Spouse" },
  { type: "partner", label: "Partner" },
  { type: "parent", label: "Parent", dir: true },
  { type: "sibling", label: "Sibling" },
  { type: "grandparent", label: "Grandparent", dir: true },
  { type: "relative", label: "Relative" },
  { type: "friend", label: "Friend" },
  { type: "colleague", label: "Colleague" },
  { type: "neighbor", label: "Neighbor" },
  { type: "other", label: "Other" },
];
export const END_WHY: [EndWhy, string][] = [["divorced", "Divorced"], ["separated", "Separated"], ["widowed", "Widowed"], ["ended", "Ended"]];
const FAMILY = new Set<TieType>(["spouse", "partner", "parent", "sibling", "grandparent", "relative"]);
export const isFamily = (t: TieType) => FAMILY.has(t);
export const isCouple = (t: TieType) => t === "spouse" || t === "partner";
const isType = (t: unknown): t is TieType => TYPES.some((x) => x.type === t);

/* "Choices" for a picker, from the point of view of the person whose page it is: "Child" means the other person is their child,
   which is stored as a parent tie from this person to the other. */
export const ROLES: { role: string; type: TieType; flip?: boolean }[] = [
  { role: "Spouse", type: "spouse" },
  { role: "Partner", type: "partner" },
  { role: "Child", type: "parent" },
  { role: "Parent", type: "parent", flip: true },
  { role: "Sibling", type: "sibling" },
  { role: "Grandchild", type: "grandparent" },
  { role: "Grandparent", type: "grandparent", flip: true },
  { role: "Relative", type: "relative" },
  { role: "Friend", type: "friend" },
  { role: "Colleague", type: "colleague" },
  { role: "Neighbor", type: "neighbor" },
  { role: "Other", type: "other" },
];

/* a tie seen from one person: who the other one is to them */
export function roleOf(t: Pick<Tie, "a" | "b" | "type" | "label" | "end" | "endWhy">, viewer: string, today = ""): string {
  const ended = !!t.end && (!today || t.end <= today);
  if (t.type === "spouse") return ended || t.endWhy ? "Former spouse" : "Spouse";
  if (t.type === "partner") return ended || t.endWhy ? "Former partner" : "Partner";
  if (t.type === "parent") return t.a === viewer ? "Child" : "Parent";
  if (t.type === "grandparent") return t.a === viewer ? "Grandchild" : "Grandparent";
  if (t.label) return t.label;
  return (TYPES.find((x) => x.type === t.type) || TYPES[TYPES.length - 1]).label;
}

/* the tie a role on a person's page stands for: "Child" on Dan's page with Nora is parent(Dan, Nora) */
export function fromRole(viewer: string, other: string, role: string): Pick<Tie, "a" | "b" | "type"> | null {
  const r = ROLES.find((x) => x.role.toLowerCase() === String(role).toLowerCase());
  if (!r) return null;
  return r.flip ? { a: other, b: viewer, type: r.type } : { a: viewer, b: other, type: r.type };
}
export function roleKey(t: Pick<Tie, "a" | "type">, viewer: string): string {
  if (t.type === "parent") return t.a === viewer ? "Child" : "Parent";
  if (t.type === "grandparent") return t.a === viewer ? "Grandchild" : "Grandparent";
  return (ROLES.find((x) => x.type === t.type) || ROLES[ROLES.length - 1]).role;
}

export const isActive = (t: Pick<Tie, "end" | "endWhy">, today: string) => !t.endWhy && (!t.end || t.end > today);
export const other = (t: Pick<Tie, "a" | "b">, id: string) => (t.a === id ? t.b : t.a);
export const touches = (t: Pick<Tie, "a" | "b">, id: string) => t.a === id || t.b === id;
const pairKey = (x: string, y: string) => (x < y ? x + "+" + y : y + "+" + x);

/* the dates of a tie as one phrase. `od` formats a year, month or day the way the rest of the app does. */
export function spanText(t: Pick<Tie, "type" | "start" | "end" | "endWhy">, od: (v: string) => string): string {
  const s = t.start ? od(t.start) : "", e = t.end ? od(t.end) : "";
  const why = (END_WHY.find((x) => x[0] === t.endWhy) || ["", ""])[1].toLowerCase();
  const verb = t.type === "spouse" ? "married" : "";
  if (!e && !why) return s ? (verb ? "married " + s : "since " + s) : "";
  const range = s && e ? s + " – " + e : e ? "until " + e : s ? (verb ? "married " + s : "from " + s) : "";
  return [range, why].filter(Boolean).join(" · ");
}

/* the owner's family words (`rels` on a person) as ties with "me" */
export function meTies(people: PersonLite[]): Tie[] {
  const out: Tie[] = [];
  for (const p of people) {
    if (p.isSelf) continue;
    const r = relsOf(p).map((x) => x.toLowerCase());
    if (r.includes("spouse")) out.push({ id: "me-s-" + p.id, a: ME, b: p.id, type: "spouse" });
    if (r.includes("child")) out.push({ id: "me-c-" + p.id, a: ME, b: p.id, type: "parent" });
    if (r.includes("parent")) out.push({ id: "me-p-" + p.id, a: p.id, b: ME, type: "parent" });
    if (r.includes("sibling")) out.push({ id: "me-b-" + p.id, a: ME, b: p.id, type: "sibling" });
  }
  return out;
}
export const relsOf = (p: PersonLite) => (Array.isArray(p.rels) ? p.rels : String(p.rel || "").split(/[;,]/).map((x) => x.trim()).filter(Boolean));

/* ---------- households ---------- */
export const householdOf = (hh: Household[], pid: string) => hh.find((h) => (h.members || []).includes(pid)) || null;
export function placeOf(p: PersonLite, hh: Household[]): string {
  const h = householdOf(hh, p.id);
  return (h && h.place) || p.place || "";
}
/* "The Hales" when everyone shares a last name, else "Kate and Dan" */
export function householdName(h: Household, people: PersonLite[]): string {
  if (h.name) return h.name;
  const ms = (h.members || []).map((id) => people.find((p) => p.id === id)).filter(Boolean) as PersonLite[];
  if (!ms.length) return "Household";
  const lasts = [...new Set(ms.map(lastOf).filter(Boolean))];
  if (lasts.length === 1 && ms.length > 1) return "The " + plural(lasts[0]);
  const firsts = ms.map(firstOf);
  return firsts.length <= 2 ? firsts.join(" and ") : firsts.slice(0, -1).join(", ") + " and " + firsts[firsts.length - 1];
}
function plural(n: string) {
  return /(s|x|z|ch|sh)$/i.test(n) ? n + "es" : n + "s";
}

/* ---------- names ---------- */
const SUF = /^(jr\.?|sr\.?|ii|iii|iv)$/i;
export function lastOf(p: PersonLite): string {
  if (p.last !== undefined && p.last !== null) return String(p.last).trim();
  const t = String(p.name || "").trim().split(/\s+/).filter(Boolean);
  if (t.length < 2) return "";
  let i = t.length - 1;
  if (SUF.test(t[i]) && t.length > 2) i--;
  return t[i];
}
export function firstOf(p: PersonLite): string {
  if (p.first) return String(p.first).trim();
  return String(p.name || "").trim().split(/\s+/)[0] || "";
}
/* the most common US surnames: sharing one of these says little */
const COMMON = new Set(
  "smith johnson williams brown jones garcia miller davis rodriguez martinez hernandez lopez gonzalez wilson anderson thomas taylor moore jackson martin lee perez thompson white harris sanchez clark ramirez lewis robinson walker young allen king wright scott torres nguyen hill flores green adams nelson baker hall rivera campbell mitchell carter roberts kim patel shah".split(" "),
);
export const commonSurname = (n: string) => COMMON.has(String(n).toLowerCase());

/* ---------- ages ---------- */
export function ageOf(born: string | undefined, at: string): number | null {
  if (!born || !/^\d{4}/.test(born) || !/^\d{4}-\d\d-\d\d$/.test(at)) return null;
  const by = +born.slice(0, 4), ay = +at.slice(0, 4);
  let a = ay - by;
  if (/^\d{4}-\d\d/.test(born)) {
    const bmd = born.length >= 10 ? born.slice(5, 10) : born.slice(5, 7) + "-01";
    if (at.slice(5, 10) < bmd) a--;
  }
  return a >= 0 && a < 130 ? a : null;
}
/* "Born March 2014 · 12" or "1931 – 2019 · died at 88" */
export function lifeText(p: Pick<PersonLite, "born" | "died">, today: string, od: (v: string) => string): string {
  if (!p.born && !p.died) return "";
  if (p.died) {
    const at = /^\d{4}-\d\d-\d\d$/.test(p.died) ? p.died : p.died.slice(0, 4) + "-12-31";
    const a = ageOf(p.born, at);
    return (p.born ? od(p.born) + " – " + od(p.died) : "Died " + od(p.died)) + (a !== null ? " · died at " + a : "");
  }
  const a = ageOf(p.born, today);
  return "Born " + od(p.born!) + (a !== null ? " · " + a : "");
}

/* ---------- suggestions ---------- */
export type SugKind = "tie" | "home" | "homeMe" | "moveOut" | "end";
export interface Suggestion {
  key: string;
  kind: SugKind;
  a: string;
  b: string;
  /* tie: the type to add (null: the owner picks); end: the tie to end */
  type: TieType | null;
  why: string;
  sure: number;
  tieId?: string;
  household?: string;
  place?: string;
  end?: string;
  endWhy?: EndWhy;
  /* homeMe: who goes in the owner's household with them */
  members?: string[];
}

export interface SugInput {
  people: PersonLite[];
  ties: Tie[];
  households: Household[];
  today: string;
  /* keys the owner said Not Right to */
  dismissed?: Set<string> | string[];
}

const usable = (p: PersonLite) => !p.isSelf && !p.ignored && p.kind !== "group" && !p.archivedAt;

export function suggest(inp: SugInput): Suggestion[] {
  const { today } = inp;
  const people = inp.people.filter(usable);
  const byId = new Map(people.map((p) => [p.id, p]));
  const name = (id: string) => (id === ME ? "you" : firstOf(byId.get(id) || { id, name: "?" }));
  const real = inp.ties.filter((t) => (byId.has(t.a) || t.a === ME) && (byId.has(t.b) || t.b === ME));
  const all = real.concat(meTies(people).filter((m) => !real.some((t) => samePair(t, m) && t.type === m.type)));
  const dis = new Set(inp.dismissed || []);
  const out = new Map<string, Suggestion>();
  const tied = (x: string, y: string) => all.some((t) => (t.a === x && t.b === y) || (t.a === y && t.b === x));
  const has = (x: string, y: string, type: TieType) => all.some((t) => t.type === type && ((t.a === x && t.b === y) || (type !== "parent" && type !== "grandparent" && t.a === y && t.b === x)));
  const add = (s: Suggestion) => {
    if (dis.has(s.key) || s.a === s.b) return;
    const ex = out.get(s.key);
    if (!ex || ex.sure < s.sure) out.set(s.key, s);
  };
  const tieKey = (x: string, y: string, type: TieType | null) => "rl|tie|" + (type === "parent" || type === "grandparent" ? x + ">" + y : pairKey(x, y)) + "|" + (type || "family");
  const couples = all.filter((t) => isCouple(t.type) && isActive(t, today));
  const spouseOf = (id: string) => couples.filter((t) => touches(t, id)).map((t) => other(t, id));
  const parentsOf = (id: string) => all.filter((t) => t.type === "parent" && t.b === id).map((t) => t.a);
  const childrenOf = (id: string) => all.filter((t) => t.type === "parent" && t.a === id).map((t) => t.b);
  const hhOf = (id: string) => householdOf(inp.households, id);
  const placeId = (id: string) => (byId.has(id) ? placeOf(byId.get(id)!, inp.households) : "");
  const dead = (id: string) => !!(byId.get(id) || ({} as PersonLite)).died;

  /* 1. a spouse's children are probably theirs too */
  for (const c of couples) {
    for (const [x, y] of [[c.a, c.b], [c.b, c.a]]) {
      if (y === ME) continue;
      for (const kid of childrenOf(x)) {
        if (kid === ME || kid === y || has(y, kid, "parent") || tied(y, kid)) continue;
        add({ key: tieKey(y, kid, "parent"), kind: "tie", a: y, b: kid, type: "parent", sure: 0.75,
          why: x === ME ? name(y) + " is your " + roleOf(c, x).toLowerCase() + ", and " + name(kid) + " is your child" : name(y) + " is " + name(x) + "'s " + roleOf(c, x).toLowerCase() + ", and " + name(x) + " is " + name(kid) + "'s parent" });
      }
    }
  }
  /* 2. two children of one parent are probably siblings */
  const seenPar = new Set<string>();
  for (const t of all.filter((t) => t.type === "parent")) {
    if (seenPar.has(t.a)) continue;
    seenPar.add(t.a);
    const kids = childrenOf(t.a).filter((k) => k !== ME);
    for (let i = 0; i < kids.length; i++)
      for (let j = i + 1; j < kids.length; j++) {
        const [x, y] = [kids[i], kids[j]];
        if (tied(x, y)) continue;
        add({ key: tieKey(x, y, "sibling"), kind: "tie", a: x, b: y, type: "sibling", sure: 0.8,
          why: t.a === ME ? "both are your children" : "both are " + name(t.a) + "'s children" });
      }
  }
  /* 3. a spouse lives where the other one does */
  for (const c of couples) {
    if (c.a === ME || c.b === ME) continue;
    for (const [x, y] of [[c.a, c.b], [c.b, c.a]]) {
      const px = placeId(x);
      if (!px || placeId(y) || hhOf(y) || dead(y) || dead(x)) continue;
      const h = hhOf(x);
      add({ key: "rl|home|" + y + "|" + (h ? h.id : x), kind: "home", a: y, b: x, type: null, sure: 0.8, household: h ? h.id : undefined, place: px,
        why: name(x) + ", " + (byId.get(y) ? firstOf(byId.get(y)!) + "'s " : "") + roleOf(c, y).toLowerCase() + ", lives in " + px });
    }
  }
  /* 4. a child with no home of their own probably lives with a parent (only while under 18, or when the age isn't known) */
  for (const t of all.filter((t) => t.type === "parent" && t.a !== ME && t.b !== ME)) {
    const kid = byId.get(t.b);
    if (!kid || hhOf(kid.id) || placeId(kid.id) || kid.died) continue;
    const age = ageOf(kid.born, today);
    if (age !== null && age >= 18) continue;
    const h = hhOf(t.a);
    if (!h) continue;
    add({ key: "rl|home|" + kid.id + "|" + h.id, kind: "home", a: kid.id, b: t.a, type: null, sure: 0.55, household: h.id, place: h.place || "",
      why: name(t.a) + " is " + firstOf(kid) + "'s parent" + (h.place ? " and lives in " + h.place : "") });
  }
  /* 5. a marriage that ended while both still share a household: who moved out? */
  for (const t of real.filter((t) => isCouple(t.type) && !isActive(t, today) && t.endWhy !== "widowed")) {
    const h = hhOf(t.a);
    if (!h || hhOf(t.b) !== h) continue;
    add({ key: "rl|move|" + t.id, kind: "moveOut", a: t.a, b: t.b, type: null, sure: 0.7, household: h.id, tieId: t.id,
      why: (t.endWhy === "separated" ? "separated" : "no longer together") + ", but both are still in one household" });
  }
  /* 6. a death ends a marriage: widowed */
  for (const t of real.filter((t) => isCouple(t.type) && isActive(t, today))) {
    const d = [t.a, t.b].find(dead);
    if (!d) continue;
    const died = byId.get(d)!.died!;
    add({ key: "rl|end|" + t.id, kind: "end", a: t.a, b: t.b, type: t.type, tieId: t.id, end: died, endWhy: "widowed", sure: 0.9,
      why: name(d) + " died, so the marriage ends then" });
  }
  /* 8. the owner's own household: their own person record ("This Is Me"), a current spouse or partner and children under 18.
        Suggested once as a whole; once it exists, a spouse or minor child with no home of their own is suggested into it. */
  const self = inp.people.find((p) => p.isSelf && !p.archivedAt);
  if (self) {
    const minor = (id: string) => {
      const p = byId.get(id);
      if (!p || p.died) return false;
      const a = ageOf(p.born, today);
      return a === null || a < 18;
    };
    const near = [...spouseOf(ME).filter((id) => byId.has(id) && !dead(id)), ...childrenOf(ME).filter(minor)];
    const mine = hhOf(self.id);
    if (!mine && near.length) {
      /* someone already living elsewhere (a household with people outside this family) stays out of it */
      const free = near.filter((id) => !hhOf(id) || hhOf(id)!.members.every((m) => near.includes(m)));
      const joinH = near.map(hhOf).find((h) => h && h.members.every((m) => near.includes(m))) || null;
      if (free.length)
        add({ key: "rl|homeMe|" + self.id, kind: "homeMe", a: self.id, b: free[0], type: null, sure: 0.85, members: free, household: joinH ? joinH.id : undefined,
          place: placeOf(self, inp.households) || (joinH && joinH.place) || placeId(free[0]),
          why: whoList(near.map((id) => firstOf(byId.get(id)!) + " is your " + (spouseOf(ME).includes(id) ? roleOf(couples.find((c) => touches(c, ME) && touches(c, id))!, ME).toLowerCase() : "child"))) });
    } else if (mine) {
      for (const id of near) {
        if (mine.members.includes(id) || hhOf(id) || placeId(id)) continue;
        add({ key: "rl|home|" + id + "|" + mine.id, kind: "home", a: id, b: self.id, type: null, sure: 0.75, household: mine.id, place: mine.place || "",
          why: firstOf(byId.get(id)!) + " is your " + (spouseOf(ME).includes(id) ? "spouse" : "child") });
      }
    }
  }
  /* 7. the same last name: family? A guess at what kind, from what else is known */
  const byLast = new Map<string, PersonLite[]>();
  for (const p of people) {
    const l = lastOf(p).toLowerCase();
    if (l.length < 2) continue;
    byLast.set(l, [...(byLast.get(l) || []), p]);
  }
  for (const [l, ps] of byLast) {
    if (ps.length < 2 || ps.length > 8) continue;
    const common = commonSurname(l);
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        const [x, y] = [ps[i], ps[j]];
        if (tied(x.id, y.id) || x.died || y.died) continue;
        if ([...out.values()].some((s) => s.kind === "tie" && samePair(s, { a: x.id, b: y.id }))) continue; // a better guess is already there
        let type: TieType | null = null, sure = common ? 0.2 : 0.4;
        const sameHome = (hhOf(x.id) && hhOf(x.id) === hhOf(y.id)) || (!!placeId(x.id) && placeId(x.id).toLowerCase() === placeId(y.id).toLowerCase());
        const ax = ageOf(x.born, today), ay = ageOf(y.born, today);
        if (ax !== null && ay !== null && Math.abs(ax - ay) >= 18) {
          type = "parent";
          sure += 0.15;
        } else if (sameHome && !spouseOf(x.id).length && !spouseOf(y.id).length && (ax === null || ax >= 18) && (ay === null || ay >= 18)) {
          type = "spouse";
          sure += 0.25;
        } else if (parentsOf(x.id).length && parentsOf(y.id).length === 0 && spouseOf(y.id).length === 0) type = null;
        const [a, b] = type === "parent" && ax !== null && ay !== null && ay > ax ? [y.id, x.id] : [x.id, y.id];
        add({ key: tieKey(a, b, null), kind: "tie", a, b, type, sure, why: "same last name" + (sameHome ? ", same home" : "") });
      }
  }
  return [...out.values()].sort((p, q) => q.sure - p.sure);
}
const whoList = (a: string[]) => (a.length <= 2 ? a.join(", and ") : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1]);

/* ---------- starting a household ---------- */
/* Who probably lives with someone, for the Start a Household sheet: a current spouse or partner and children under 18 (or of
   unknown age) come ticked, and so does anyone at the same address; grown children, former spouses and parents are listed
   unticked. Someone already in another household is listed unticked, with where they live now. */
export interface HouseholdCandidate {
  id: string;
  why: string;
  on: boolean;
}
export function householdCandidates(pid: string, inp: Omit<SugInput, "dismissed">): HouseholdCandidate[] {
  const { today } = inp;
  const people = inp.people.filter((p) => !p.ignored && p.kind !== "group" && !p.archivedAt);
  const byId = new Map(people.map((p) => [p.id, p]));
  const self = people.find((p) => p.isSelf);
  /* the owner's family words tie to "me"; on the owner's own page "me" is them */
  const alias = (id: string) => (id === ME && self ? self.id : id);
  const all = [...inp.ties, ...meTies(people.filter((p) => !p.isSelf))].map((t) => ({ ...t, a: alias(t.a), b: alias(t.b) }));
  const out = new Map<string, HouseholdCandidate>();
  const put = (id: string, why: string, on: boolean) => {
    const p = byId.get(id);
    if (!p || id === pid || p.died || out.has(id)) return;
    const h = householdOf(inp.households, id);
    const mine = householdOf(inp.households, pid);
    if (h && h !== mine) {
      out.set(id, { id, why: why + " · lives with " + householdName(h, people), on: false });
      return;
    }
    out.set(id, { id, why, on });
  };
  const age = (id: string) => ageOf(byId.get(id)?.born, today);
  for (const t of all.filter((t) => touches(t, pid))) {
    const o = other(t, pid);
    if (isCouple(t.type)) put(o, roleOf(t, pid, today), isActive(t, today));
  }
  for (const t of all.filter((t) => t.type === "parent" && t.a === pid)) {
    const a = age(t.b);
    put(t.b, a === null ? "Child" : a < 18 ? "Child, " + a : "Child, " + a + ", grown", a === null || a < 18);
  }
  const mineAge = age(pid);
  for (const t of all.filter((t) => t.type === "parent" && t.b === pid)) put(t.a, "Parent", mineAge !== null && mineAge < 18);
  const me = byId.get(pid);
  const addr = String((me && (householdOf(inp.households, pid)?.address || me.address)) || "").trim().toLowerCase();
  if (addr)
    for (const p of people) if (String(p.address || "").trim().toLowerCase() === addr) put(p.id, "Same address", true);
  const order = (c: HouseholdCandidate) => (c.on ? 0 : 1);
  return [...out.values()].sort((x, y) => order(x) - order(y));
}

function samePair(t: Pick<Tie, "a" | "b">, u: Pick<Tie, "a" | "b">) {
  return (t.a === u.a && t.b === u.b) || (t.a === u.b && t.b === u.a);
}

/* ---------- changes read from a note or capture ---------- */
export interface TieChange {
  a: string;
  b: string;
  type: string;
  change?: "new" | "ended" | string;
  start?: string;
  end?: string;
  why?: string;
}
export type Resolved =
  | { op: "add"; tie: Omit<Tie, "id"> }
  | { op: "end"; id: string; end: string; endWhy: EndWhy }
  | { op: "dates"; id: string; start?: string; end?: string }
  | { op: "none"; reason: string };

const od = (v: unknown) => (typeof v === "string" && /^\d{4}(-\d\d(-\d\d)?)?$/.test(v) ? v : "");
const WHY: Record<string, EndWhy> = { divorced: "divorced", divorce: "divorced", separated: "separated", widowed: "widowed", died: "widowed", death: "widowed", ended: "ended", "broke up": "ended" };

/* What a reading means against what is stored: a new tie, the end of one (a divorce), new dates, or nothing new. */
export function resolveChange(c: TieChange, ties: Tie[], today: string): Resolved {
  const type = String(c.type || "").toLowerCase() as TieType;
  if (!isType(type)) return { op: "none", reason: "unknown type" };
  if (!c.a || !c.b || c.a === c.b) return { op: "none", reason: "needs two people" };
  const dir = type === "parent" || type === "grandparent";
  const match = ties.filter((t) => t.type === type && (dir ? t.a === c.a && t.b === c.b : samePair(t, c)));
  const why = WHY[String(c.why || "").toLowerCase()] || "";
  const ended = c.change === "ended" || !!why || !!od(c.end);
  if (ended) {
    const live = match.find((t) => isActive(t, today));
    if (live) return { op: "end", id: live.id, end: od(c.end) || today.slice(0, 4), endWhy: why || "ended" };
    if (match.length) return { op: "none", reason: "already ended" };
    return { op: "add", tie: { a: c.a, b: c.b, type, start: od(c.start), end: od(c.end) || today.slice(0, 4), endWhy: why || "ended" } };
  }
  if (match.length) {
    const t = match[0], s = od(c.start);
    if (s && !t.start) return { op: "dates", id: t.id, start: s };
    return { op: "none", reason: "already known" };
  }
  return { op: "add", tie: { a: c.a, b: c.b, type, start: od(c.start) } };
}

/* one sentence for a change, for the From your note card and Review */
export function changeText(r: Resolved, nm: (id: string) => string, ties: Tie[], fmt: (v: string) => string): string {
  if (r.op === "add") {
    const t = r.tie, role = roleOf(t, t.a);
    const what = t.type === "parent" ? nm(t.a) + " is " + nm(t.b) + "'s parent" : t.type === "grandparent" ? nm(t.a) + " is " + nm(t.b) + "'s grandparent"
      : t.type === "spouse" && t.endWhy ? nm(t.a) + " and " + nm(t.b) + " were married" : nm(t.a) + " and " + nm(t.b) + ": " + (isFamily(t.type) || t.type === "other" ? roleOf({ ...t, end: "", endWhy: "" }, t.a).toLowerCase() + "s" : role.toLowerCase() + "s");
    const span = spanText(t, fmt);
    return what + (span ? " (" + span + ")" : "");
  }
  if (r.op === "end") {
    const t = ties.find((x) => x.id === r.id);
    if (!t) return "";
    const verb = r.endWhy === "divorced" ? "divorced" : r.endWhy === "separated" ? "separated" : r.endWhy === "widowed" ? "widowed" : "no longer together";
    return nm(t.a) + " and " + nm(t.b) + " " + verb + " (" + fmt(r.end) + ")";
  }
  if (r.op === "dates") {
    const t = ties.find((x) => x.id === r.id);
    return t ? nm(t.a) + " and " + nm(t.b) + ": " + (t.type === "spouse" ? "married " : "since ") + fmt(r.start || "") : "";
  }
  return "";
}

/* a word for what someone is to someone else ("wife", "son", "ex-husband", "cousin") as a role on a page */
export function roleFromWord(word: string): { role: string; ex: boolean } | null {
  const raw = String(word || "").trim().toLowerCase();
  const ex = /^(ex-?\s*|former\s+|late\s+)/.test(raw) || /\b(ex|former)\b/.test(raw);
  const w = raw.replace(/^(ex-?\s*|former\s+|late\s+)/, "").replace(/['’]s$/, "").trim();
  const role = /^(husband|wife|spouse)/.test(w) ? "Spouse" : /^(partner|boyfriend|girlfriend|fianc)/.test(w) ? "Partner"
    : /^(grandson|granddaughter|grandchild|grandkid)/.test(w) ? "Grandchild" : /^(grandmother|grandfather|grandparent|grandma|grandpa)/.test(w) ? "Grandparent"
    : /^(son|daughter|child|kid|stepson|stepdaughter)/.test(w) ? "Child" : /^(mother|mom|father|dad|parent|stepmother|stepfather)/.test(w) ? "Parent"
    : /^(brother|sister|sibling)/.test(w) ? "Sibling" : /^(cousin|aunt|uncle|niece|nephew|relative|in-law|\w+-in-law)/.test(w) ? "Relative"
    : /^friend/.test(w) ? "Friend" : /^(colleague|coworker|co-worker)/.test(w) ? "Colleague" : /^neighbou?r/.test(w) ? "Neighbor" : "";
  return role ? { role, ex } : null;
}

/* what the AI read ("Kate is Dan's ex-wife": person Dan, other Kate, relation "ex-wife") as a change to resolve */
export function changeFrom(person: string, otherId: string, relation: string, ended = "", start = "", end = ""): TieChange | null {
  const r = roleFromWord(relation);
  if (!r) return null;
  const t = fromRole(person, otherId, r.role);
  if (!t) return null;
  const why = String(ended || "").toLowerCase();
  return { ...t, change: r.ex || why || od(end) ? "ended" : "new", why: why || (r.ex ? "ended" : ""), start: od(start), end: od(end) };
}

/* the ties that a new person's page should start with, from a phrase like "Maria's husband" or "Dan's daughter" */
export function roleFromPhrase(phrase: string): { owner: string; role: string } | null {
  const m = String(phrase || "").match(/^\s*([A-Z][\w'’.-]*(?:\s+[A-Z][\w'’.-]*)*)['’]s\s+((?:ex-?\s*|former\s+)?[a-z-]+)/);
  if (!m) return null;
  const r = roleFromWord(m[2]);
  if (!r) return null;
  return { owner: m[1], role: r.ex && (r.role === "Spouse" || r.role === "Partner") ? "Former " + r.role.toLowerCase() : r.role };
}

/* a date the owner typed: "2005", "2005-06", "2005-06-12", "6/2005", "6/12/2005", "June 2005" or "June 12, 2005" ("" if none) */
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function parseOD(v: string): string {
  const s = String(v || "").trim(), p2 = (n: string) => n.padStart(2, "0");
  if (/^\d{4}(-\d\d(-\d\d)?)?$/.test(s)) return s;
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m && +m[1] <= 12 && +m[2] <= 31) return m[3] + "-" + p2(m[1]) + "-" + p2(m[2]);
  m = s.match(/^(\d{1,2})\/(\d{4})$/);
  if (m && +m[1] <= 12) return m[2] + "-" + p2(m[1]);
  m = s.match(/^([a-z]+)\.?\s+(?:(\d{1,2}),?\s+)?(\d{4})$/i);
  if (m) {
    const i = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
    if (i >= 0) return m[3] + "-" + p2(String(i + 1)) + (m[2] ? "-" + p2(m[2]) : "");
  }
  return "";
}

/* ---------- the owner's family ---------- */
/* Immediate family is a spouse or partner, a child, a parent or a sibling of the owner. Extended family is anyone else reached
   through family ties within three steps (in-laws, nieces, cousins, grandparents), or marked with a family word such as
   "Extended family" or "Cousin". `fam` on a person ("immediate", "extended" or "none") is the owner's own choice and wins. */
export type FamTier = "immediate" | "extended";
export interface FamPerson extends PersonLite {
  fam?: string;
}
const NEAR = new Set(["spouse", "partner", "child", "parent", "sibling"]);
const KIN = /\b(family|relative|cousin|aunt|uncle|niece|nephew|grand\w*|in-law|step\w*|godparent|godchild)\b/i;
export function familyTiers(people: FamPerson[], ties: Tie[], today: string): Map<string, FamTier> {
  const out = new Map<string, FamTier>();
  const live = people.filter((p) => !p.isSelf && !p.ignored && p.kind !== "group" && !p.archivedAt);
  const byId = new Map(live.map((p) => [p.id, p]));
  const edges = new Map<string, { o: string; t: Tie }[]>();
  const link = (x: string, y: string, t: Tie) => {
    if (!edges.has(x)) edges.set(x, []);
    edges.get(x)!.push({ o: y, t });
  };
  for (const t of [...meTies(live), ...ties]) {
    if (!isFamily(t.type) || (isCouple(t.type) && !isActive(t, today))) continue;
    link(t.a, t.b, t);
    link(t.b, t.a, t);
  }
  const no = (id: string) => byId.get(id)?.fam === "none";
  /* breadth first from the owner: one step on a near tie is immediate, the rest is extended */
  let ring = [ME];
  const seen = new Set([ME]);
  for (let depth = 1; depth <= 3 && ring.length; depth++) {
    const next: string[] = [];
    for (const id of ring) {
      for (const { o, t } of edges.get(id) || []) {
        if (seen.has(o) || !byId.has(o)) continue;
        seen.add(o);
        const near = depth === 1 && (t.type === "spouse" || t.type === "partner" || t.type === "parent" || t.type === "sibling");
        out.set(o, near ? "immediate" : "extended");
        if (!no(o)) next.push(o);
      }
    }
    ring = next;
  }
  for (const p of live) {
    const r = relsOf(p).map((x) => x.toLowerCase());
    if (r.some((x) => NEAR.has(x))) out.set(p.id, "immediate");
    else if (!out.has(p.id) && r.some((x) => KIN.test(x))) out.set(p.id, "extended");
    if (p.fam === "immediate" || p.fam === "extended") out.set(p.id, p.fam);
    else if (p.fam === "none") out.delete(p.id);
  }
  return out;
}
