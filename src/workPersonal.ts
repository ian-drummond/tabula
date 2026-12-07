/* Work or Personal, worked out per link (owner, 2026-12-07: "maybe work/personal should be derivative… based on relationship
   (friend or colleague) and then organization (do they work at the same place I do?)… 'work friends' who are at several different
   orgs, and some of them are also personal friends… not quite right as binary but would depend on the context").

   A person is no longer stored as Work or Personal. Each link says something: the owner's relationship to them (Colleague says
   Work, Friend says Personal, "Work friend" says both), being family, and organizations they share with the owner (a shared
   workplace says Work, a shared church says Personal). Both can be true. Which one an item is about is the item's own business
   (its sphere); this only describes the person.

   The owner can still set it by hand: a stored `ptype` the owner chose (not `ptypeAuto`) wins. The older stored guess (from an
   email domain or the spheres of their items) is used only when no link says anything. No AI and no I/O, so vitest tests it;
   app.js builds the input (`wpOf` there, window.tabulaWP, `WP`). */

export type Side = "Work" | "Personal";
export type OrgLink = { id?: string | null; org?: string | null; name?: string; rel?: string; role?: string; end?: string };
export type WPInput = {
  /** the owner's relationship(s) to them: "Friend", "Colleague", "Work friend" */
  rels: string[];
  /** family, as TI.familyTiers works it out */
  family?: boolean;
  /** their organizations (p.orgs; an entry with `end` is past) */
  orgs?: OrgLink[];
  /** the owner's own organizations (the Me page) */
  myOrgs?: OrgLink[];
  /** what the owner set by hand, if anything (an empty list means "work it out") */
  override?: string[] | null;
  /** the older stored guess, used only when no link says anything */
  weak?: string[] | null;
  /** "how I know them", in full: naming one of the owner's organizations there counts like sharing it ("Director at Hackett") */
  context?: string;
};
export type WPBy = "you" | "rule" | "guess" | "";
export type WP = { types: Side[]; work: string[]; personal: string[]; by: WPBy };

const WORK_REL = /\b(colleague|co-?worker|manager|boss|direct report|report|student|teacher|professor|client|mentor|mentee|employee|employer|work|business|vendor|consultant|coach)\b/i;
/* a job title or "works at" in how the owner knows them says Work ("Director of Technology at Hackett", "Partner at Hackett") */
const JOB = /\b(works? (?:at|for|with)|director|head of|president|ceo|cfo|cto|coo|vp|vice president|dean|provost|principal|superintendent|administrator|engineer|developer|analyst|sales|account (?:manager|executive)|(?:managing|founding|senior|junior|equity) partner|partner (?:at|with|in))\b/i;
/* "Partner at Hackett" and "family business" are not a life partner or family */
const NOT_PERSONAL = /client\s*\/\s*partner|business partner|(?:managing|founding|senior|junior|equity) partner|partner (?:at|with|in)\b|family (?:business|office|foundation|firm)/gi;
const PERSONAL_REL = /\b(spouse|wife|husband|partner|child|son|daughter|parent|mother|father|mom|dad|sibling|brother|sister|family|friend|neighbou?r|church|cousin|aunt|uncle|grand\w*|niece|nephew|in-law|godparent|godchild)\b/i;
/** how the owner belongs to an organization: these say it is a workplace; anything else (member, attends, volunteer, parent,
 *  alumnus, neighbour) says it is part of personal life. An entry with no relation and no role reads as a workplace, since that is
 *  what an organization on someone's own record usually is. */
const WORK_ORG_REL = /\b(employ\w*|works?|teach\w*|board|client|staff|faculty|student|studies|founder|owner|consult\w*|contractor|intern|partner)\b/i;

const norm = (s: unknown) => String(s || "").trim().toLowerCase();
const current = (o: OrgLink) => !String(o.end || "").trim();
const orgKey = (o: OrgLink) => (o.org ? "id:" + o.org : "n:" + norm(o.name));
const sameOrg = (a: OrgLink, b: OrgLink) => (!!a.org && !!b.org && a.org === b.org) || (!!norm(a.name) && norm(a.name) === norm(b.name));
export const isWorkPlace = (mine: OrgLink): boolean => {
  const r = String(mine.rel || "").trim();
  return r ? WORK_ORG_REL.test(r) : true;
};

/** Is the relationship a work one, a personal one, both or neither? "Client / partner" is work, not a life partner. */
export function relSides(rel: string): Side[] {
  const r = String(rel || "");
  const out: Side[] = [];
  if (WORK_REL.test(r) || JOB.test(r)) out.push("Work");
  if (PERSONAL_REL.test(r.replace(NOT_PERSONAL, ""))) out.push("Personal");
  return out;
}

/** Work and Personal for one person, with the reasons for each. */
export function workPersonal(x: WPInput): WP {
  const work: string[] = [], personal: string[] = [];
  for (const r of x.rels || []) {
    const s = relSides(r);
    if (s.includes("Work")) work.push(r);
    if (s.includes("Personal")) personal.push(r);
  }
  if (x.family && !personal.some((w) => /family/i.test(w))) personal.unshift("Family");
  const mine = (x.myOrgs || []).filter(current);
  const seen = new Set<string>();
  for (const o of (x.orgs || []).filter(current)) {
    const m = mine.find((y) => sameOrg(o, y));
    if (!m) continue;
    const key = orgKey(m);
    if (seen.has(key)) continue;
    seen.add(key);
    const nm = String(m.name || o.name || "").trim() || "an organization of yours";
    (isWorkPlace(m) ? work : personal).push("also at " + nm);
  }
  /* an organization of the owner's named in how they know them, when it isn't on their record yet */
  const ctx = norm(x.context);
  if (ctx)
    for (const m of mine) {
      const nm = String(m.name || "").trim();
      if (nm.length < 3 || seen.has(orgKey(m))) continue;
      const re = new RegExp("(^|[^a-z0-9])" + norm(nm).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^a-z0-9])");
      if (!re.test(ctx)) continue;
      seen.add(orgKey(m));
      (isWorkPlace(m) ? work : personal).push("also at " + nm);
    }
  const ruled: Side[] = [...(work.length ? ["Work" as Side] : []), ...(personal.length ? ["Personal" as Side] : [])];
  const own = (x.override || []).filter((t): t is Side => t === "Work" || t === "Personal");
  if (own.length) return { types: own, work, personal, by: "you" };
  if (ruled.length) return { types: ruled, work, personal, by: "rule" };
  const weak = (x.weak || []).filter((t): t is Side => t === "Work" || t === "Personal");
  if (weak.length) return { types: weak, work, personal, by: "guess" };
  return { types: [], work, personal, by: "" };
}

/** One line saying why, for a person's page: "Work (Colleague, also at Gordon College) · Personal (Friend)". */
export function wpWhy(r: WP): string {
  if (r.by === "you") return "Set by you: " + (r.types.join(" and ") || "neither");
  if (r.by === "guess") return r.types.join(" and ") + " (a guess; a relationship or organization would say for sure)";
  if (r.by === "") return "Not known yet: add a relationship or an organization";
  const part = (t: Side, ws: string[]) => (r.types.includes(t) ? t + " (" + ws.join(", ") + ")" : "");
  return [part("Work", r.work), part("Personal", r.personal)].filter(Boolean).join(" · ");
}
