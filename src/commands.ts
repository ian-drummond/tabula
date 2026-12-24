/*
  Commands: everything the assistant can do, as named, described actions with typed inputs. A button and the assistant
  call the same command, so anything with a button can also be asked for. See docs/product/plan-mobile-and-assistant.md,
  Part 3.

  kind decides what happens without asking (Settings, Assistant…):
    read      looks something up; runs at once
    navigate  opens a page or Capture; runs at once
    change    one reversible change you asked for by name; runs, says what changed, offers Undo
    risky     several items, or hard to reverse; shows a preview and waits for Confirm

  The legacy app (public/legacy/app.js) hands its functions over as `window.tabulaBridge` once it has loaded.
*/
/* eslint-disable @typescript-eslint/no-explicit-any */
import { tagsOf, pathOf, findTag, hasTag, moveProblem, descendants, rootOf, ROOT_SPHERES, type Catalog } from "./tags";
import { imgSphere, imgTagIds, imgHasTag, fileImage, unfileImage, applyPatch } from "./imageTags";
import { convertItem, kindWord } from "./convert";
import { newDocument, parseLink } from "./documents";
import { normDue, periodLabel, fmtMinutes } from "./dates";
import { builtins, cleanSpec, lensOfRecord, type Lens, type PageKind } from "./lens";
import { DONE_KEY, DONE_MODES, doneModeOf } from "./doneTasks";
import { setPref } from "./prefs";
import { fromLocalInput, remindLabel } from "./reminders";
import { cleanEntry, newId, KINDS as GLOSS_KINDS, type GlossEntry } from "./glossary";
import { roleOf, fromRole, spanText, placeOf, householdOf, ROLES, END_WHY, parseOD, type Tie } from "./ties";
import { keyDatesOf, upcoming, isKeyOD, mergeOD } from "./keyDates";
import { ownerMark } from "./sourceNotes";
import * as PL from "./places";
import type { Place } from "./places";
import { kindsOf } from "./kinds";
export type Kind = "read" | "navigate" | "change" | "risky";
export type Bridge = Record<string, any>;
export type Snap = { coll: string; id: string; data: Record<string, unknown> | null };
export type Result = { summary: string; data?: unknown; created?: [string, string][] };
export type Schema = { type: "object"; properties: Record<string, unknown>; required?: string[] };
export type Command = {
  id: string; title: string; description: string; kind: Kind; input: Schema;
  touches?: (args: any, app: Bridge) => [string, string][]; // records to snapshot for Undo
  run: (args: any, app: Bridge) => Promise<Result>;
};

const str = (description: string, extra: Record<string, unknown> = {}) => ({ type: "string", description, ...extra });
const DATE = "A date as YYYY-MM-DD.";
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/* the tag catalog (src/tags.ts), when the app provides one */
const catOf = (app: Bridge): Catalog | null => (typeof app.tagCat === "function" ? app.tagCat() : null);

/* what the assistant sees of an item: enough to answer and to refer to it, never the whole record */
export function brief(app: Bridge, it: any) {
  const S = app.S, p = (id: string) => (S.people.find((x: any) => x.id === id) || {}).name;
  const c = (id: string) => (S.colls.find((x: any) => x.id === id) || {}).name;
  const o: Record<string, unknown> = { id: it.id, kind: it.kind, title: String(it.text || "").slice(0, 200), date: it.kind === "task" ? app.tday(it) : it.date };
  if (it.time) o.time = it.time;
  if (it.kind === "task") { o.status = it.status || "open"; o.list = app.listOf(it); if (it.star) o.priority = true; if (app.isOpen(it) && app.tday(it) < app.today()) o.overdue = true; const n = app.carriedN(it); if (n) o.moved = n; if (it.remindAt) o.reminder = remindLabel(it.remindAt); }
  if (it.sphere) o.sphere = app.sphName(it.sphere);
  const ppl = (it.people || []).map(p).filter(Boolean); if (ppl.length) o.people = ppl;
  const cs = (it.colls || []).map(c).filter(Boolean); if (cs.length) o.collections = cs;
  const cat = catOf(app);
  if (cat) { const tg = tagsOf(it, cat).filter((x) => cat.byId.has(x)).map((x) => pathOf(x, cat, false)); if (tg.length) o.tags = tg; }
  if (it.journal) o.journal = true;
  if (typeof app.isSrc === "function" && app.isSrc(it)) o.sourceNote = true;
  if (it.parent) { const s = app.itemById(it.parent); if (s) o.madeFrom = { id: s.id, title: String(s.text || "").slice(0, 120) }; }
  if (it.kind === "document" && it.doc?.url) { o.link = it.doc.url; o.source = it.doc.label || it.doc.provider; }
  if (it.kind === "document" && it.doc?.summary) o.summary = it.doc.summary;
  return o;
}
const needItem = (app: Bridge, id: string) => { const it = app.itemById(id); if (!it) throw new Error("No item with id " + id); return it; };
const needTask = (app: Bridge, id: string) => { const it = needItem(app, id); if (it.kind !== "task") throw new Error("That item is a " + it.kind + ", not a task"); return it; };
const label = (it: any) => "“" + String(it.text || "").slice(0, 60) + "”";
/* what reading a document gave: "1,204 words saved", or why nothing was */
const readSay = (r: { status: string; words: number; note?: string; edited?: boolean }) =>
  r.status === "ok" ? (r.edited ? "its text was edited, so it was left as it is" : r.words.toLocaleString("en-US") + " words saved") : r.note || "no text";

/* ---------- people, organizations and collections ---------- */
const namesOf = (p: any): string[] => [p.name, p.preferred, p.nick, ...(p.akas || [])].filter(Boolean).map(String);
/* tag ids as paths ("Personal › Family"), leaving out any the catalog no longer has */
const tagPaths = (app: Bridge, ids: string[] | undefined) => { const cat = catOf(app); return cat ? (ids || []).filter((x) => cat.byId.has(x)).map((x) => pathOf(x, cat, false)) : []; };
/* a person's organizations: the newer `orgs` list, or the older single company field */
function orgsOfPerson(app: Bridge, p: any): { id?: string; name: string; role?: string; start?: string; end?: string }[] {
  const L = Array.isArray(p.orgs) ? p.orgs : p.company ? [{ org: p.org || null, name: p.company, role: p.role || "" }] : [];
  return L.map((e: any) => { const o = e.org ? (app.S.orgs || []).find((x: any) => x.id === e.org) : null; return { id: o?.id, name: String(o?.name || e.name || ""), role: e.role, start: e.start, end: e.end }; }).filter((e: any) => e.name);
}
const peopleAt = (app: Bridge, o: any) => (app.S.people || []).filter((p: any) => p && !p.ignored && (p.org === o.id || orgsOfPerson(app, p).some((e) => e.id === o.id)));
const personBrief = (app: Bridge, p: any) => {
  const orgs = orgsOfPerson(app, p), tags = tagPaths(app, p.tags);
  return { id: p.id, name: p.name, relationship: p.rel || undefined, organizations: orgs.length ? orgs.map((o) => o.name) : undefined, role: p.role || orgs[0]?.role || undefined, tags: tags.length ? tags : undefined };
};
const orgBrief = (app: Bridge, o: any) => { const tags = tagPaths(app, o.tags); return { id: o.id, name: o.name, type: o.type || undefined, tags: tags.length ? tags : undefined }; };
/* the newest items that pass `f` (up to 15), with how many there are */
const recent = (app: Bridge, f: (i: any) => boolean) => {
  const L = app.V().filter(f).sort((x: any, y: any) => String(y.date || "").localeCompare(String(x.date || "")));
  return { total: L.length, items: L.slice(0, 15).map((i: any) => brief(app, i)) };
};
const needPerson = (app: Bridge, id: string) => { const p = (app.S.people || []).find((x: any) => x.id === id); if (!p) throw new Error("No person with id " + id); return p; };
/* a person's relationships, birth and death, biography and home, for get_person */
function lifeOf(app: Bridge, p: any) {
  const today = app.today(), ties: Tie[] = (app.S.ties || []).filter((t: any) => t.a === p.id || t.b === p.id);
  const name = (id: string) => ((app.S.people || []).find((x: any) => x.id === id) || {}).name;
  const rels = ties.map((t) => ({ person_id: t.a === p.id ? t.b : t.a, name: name(t.a === p.id ? t.b : t.a), role: roleOf(t, p.id, today), dates: spanText(t, (v) => v) || undefined })).filter((r) => r.name);
  const h = householdOf(app.S.households || [], p.id), lives = placeOf(p, app.S.households || []);
  return { born: p.born || undefined, died: p.died || undefined, biography: p.bio || undefined, livesIn: lives || undefined,
    household: h ? h.members.filter((id: string) => id !== p.id).map(name).filter(Boolean) : undefined, relationships: rels.length ? rels : undefined,
    keyDates: (() => { const k = keyDatesOf(p, app.S.ties || [], app.S.people || []).map((x) => ({ label: x.label, date: x.date, with: x.who.filter((id) => id !== p.id).map(name).filter(Boolean) })); return k.length ? k : undefined; })() };
}
/* "Mar 22" / "--03-22" / "March 22, 1985" read as a stored date; a month and day with no year becomes --MM-DD */
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function keyOD(v: string): string {
  const s = String(v || "").trim();
  if (isKeyOD(s)) return s;
  const m = s.match(/^([a-z]+)\.?\s+(\d{1,2})$/i) || s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (m) {
    const mo = /^\d/.test(m[1]) ? +m[1] : MON.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, d = +m[2];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return "--" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }
  return parseOD(s);
}
/* the stored ties between two people that a command means: the same kind (any kind when removing without a role) */
function tieMatch(app: Bridge, a: any, any = false): any[] {
  const shape = a.role ? fromRole(a.person_id, a.other_id, a.role) : null;
  return (app.S.ties || []).filter((t: any) => ((t.a === a.person_id && t.b === a.other_id) || (t.a === a.other_id && t.b === a.person_id)) && (shape ? t.type === shape.type && (t.type !== "parent" && t.type !== "grandparent" || t.a === shape.a) : any));
}
const livePlaces = (app: Bridge): Place[] => (app.S.places || []).filter((p: any) => p && !p.archivedAt && !p.deleted_at);
const placeKindIds = () => kindsOf("place").map((k) => k.id);
const needPlace = (app: Bridge, id: string): Place => {
  const all = livePlaces(app), p = all.find((x) => x.id === id) || PL.byName(all, id);
  if (!p) throw new Error("No place called " + id + "; add it with add_place"); return p;
};
const placeBrief = (app: Bridge, p: Place, all: Place[]) => {
  const st = app.plStats ? app.plStats(p) : null;
  return { id: p.id, name: p.name, kind: PL.kindWord(p), in: p.parent ? PL.areaLabel(all.find((x) => x.id === p.parent), all) || undefined : undefined, visits: st?.visits || undefined, last: st?.last || undefined, next: st?.next || undefined };
};
const needOrg = (app: Bridge, id: string) => { const o = (app.S.orgs || []).find((x: any) => x.id === id); if (!o) throw new Error("No organization with id " + id); return o; };
/* the record a Suggested box sits on: an item, a person or an organization */
const recOf = (app: Bridge, kind: string, id: string) => (kind === "person" ? needPerson(app, id) : kind === "org" ? needOrg(app, id) : needItem(app, id));
/* the person or organization a tag command is about, and where it is stored */
const contactOf = (app: Bridge, a: any): [string, any] => (a.org_id ? ["orgs", needOrg(app, a.org_id)] : a.person_id ? ["people", needPerson(app, a.person_id)] : (() => { throw new Error("Give person_id or org_id"); })());
const contactTouches = (a: any): [string, string][] => (a.org_id ? [["orgs", a.org_id]] : a.person_id ? [["people", a.person_id]] : []);
/* a tag that can go on a person or organization: any tag but the branches themselves (Spheres, Collections) */
const needContactTag = (app: Bridge, q: string) => {
  const cat = catOf(app), t = cat && findTag(q, cat);
  if (!cat || !t) throw new Error("No tag named " + q);
  if (!t.parent) throw new Error("Pick a tag inside " + t.name + ", not the branch itself");
  return t;
};
/* a live collection by name (or id) */
const needColl = (app: Bridge, q: string) => {
  const k = String(q || "").trim().toLowerCase(), L = app.S.colls || [];
  const c = L.find((x: any) => String(x.name).toLowerCase() === k) || L.find((x: any) => x.id === q);
  if (!c) throw new Error("No collection named " + q + ((app.S.arch_colls || []).some((x: any) => String(x.name).toLowerCase() === k) ? " (it is archived)" : ""));
  return c;
};
const collTouches = (app: Bridge, q: string): [string, string][] => { try { return [["colls", needColl(app, q).id]]; } catch { return []; } };
const saveRec = async (app: Bridge, coll: string, rec: any) => { app.upsertLocal(coll, rec); await app.save(coll, rec); app.render?.(); };

/* ---------- the sidebar's Views: saved views and pins are `views` records without a lens or groupings (app.js sbViews) ---------- */
const LIST_KEYS = ["all", "tasks", "today", "week", "next", "prio", "notes", "documents", "overdue", "lnext", "lwait", "lsome"];
const VIEW_GROUPS = ["", "kinds", "sphere", "list", "due", "dueband", "date", "star", "person", "event", "coll", "carried"];
const RULE_OPS = ["is", "not", "has", "nothas", "empty", "set", "before", "after", "on"];
const PIN_PAGES = ["people", "events", "tags", "images", "audio", "colls", "review", ...LIST_KEYS.map((k) => "list:" + k)];
const PAGE_NAMES: Record<string, string> = { people: "People", events: "Events", tags: "Tags", images: "Images", colls: "Collections", review: "Inbox" };
const sideViews = (app: Bridge) => (app.S.views || []).filter((v: any) => v && !v.lens && !v.dg);
/* a saved view's record from the assistant's settings; rules on fields the lists don't know are dropped */
export function viewSpec(a: any, fields: string[]) {
  const c = (Array.isArray(a.rules) ? a.rules : []).filter((r: any) => r && (!fields.length || fields.includes(r.f)) && RULE_OPS.includes(r.o))
    .map((r: any) => ({ f: String(r.f), o: String(r.o), v: r.o === "empty" || r.o === "set" ? "" : String(r.v ?? "") }));
  return { list: LIST_KEYS.includes(a.list) ? a.list : "all", filt: {}, fq: String(a.search || "").trim(), adv: { m: a.match === "any" ? "any" : "all", c }, group: VIEW_GROUPS.includes(a.group) ? a.group : "", mode: "list", sort: { f: "date", d: 1 } };
}
const needView = (app: Bridge, q: string) => {
  const k = String(q || "").trim().toLowerCase(), L = sideViews(app).filter((v: any) => !v.pin);
  const v = L.find((x: any) => String(x.name).toLowerCase() === k) || L.find((x: any) => x.id === q) || L.find((x: any) => String(x.name).toLowerCase().includes(k));
  if (!k || !v) throw new Error("No saved view named " + q);
  return v;
};
/* what a pin command means, as the [kind, id] a pin record keeps */
function pinKey(app: Bridge, a: any): [string, string] {
  if (a.what === "page") { const p = String(a.page || a.id || ""); if (!PIN_PAGES.includes(p)) throw new Error("Pick a page: " + PIN_PAGES.join(", ")); return ["page", p]; }
  if (a.what === "tag") {
    const cat = catOf(app), t = cat && findTag(String(a.id || ""), cat);
    if (!t) throw new Error("No tag or collection named " + a.id);
    if (!t.parent) throw new Error("Pick a tag inside " + t.name + ", not the branch itself");
    if (rootOf(t.id, cat!) === ROOT_SPHERES) throw new Error("Spheres are always in the sidebar's Library; pin a tag or collection instead");
    return ["tag", t.id];
  }
  if (a.what === "person") return ["person", needPerson(app, a.id).id];
  if (a.what === "org") return ["org", needOrg(app, a.id).id];
  const it = needItem(app, a.id);
  if (it.sensitive) throw new Error("A sensitive item can't be pinned");
  return ["item", it.id];
}
function pinLabel(app: Bridge, k: string, id: string, saved: string): string {
  const S = app.S;
  if (k === "item") return String(app.itemById(id)?.text || saved || "Pinned").slice(0, 60);
  if (k === "person") return (S.people || []).find((p: any) => p.id === id)?.name || saved || "Pinned";
  if (k === "org") return (S.orgs || []).find((o: any) => o.id === id)?.name || saved || "Pinned";
  if (k === "tag") { const cat = catOf(app); return cat?.byId.get(id)?.name || saved || "Pinned"; }
  if (k === "page") return id.startsWith("list:") ? app.listNames?.()[id.slice(5)] || saved || id : PAGE_NAMES[id] || saved || id;
  return saved || "Pinned";
}
/* ---------- meetings: an event with a transcript and a summary (app.js › meeting transcripts) ---------- */
const SUM_FORMATS = ["para", "bullets", "decisions", "brief", "detailed", "recap"];
const needEvent = (app: Bridge, id: string) => { const it = needItem(app, id); if (it.kind !== "event") throw new Error(label(it) + " is a " + it.kind + ", not a meeting or event"); return it; };

export const COMMANDS: Command[] = [
  /* ---------- read ---------- */
  {
    id: "search_items", title: "Search", kind: "read",
    description: "Find tasks, events, notes and documents (a link plus its saved text). Every filter is optional; with none, returns recent items. Words in query must all appear (title, details, people, collections). `tag` matches a sphere or collection by name and includes the tags under it. Source notes (Day notes, long reflections across several parts of life, source documents) are left out unless include_sources is true: the notes made from them hold the same words, one part of life each. Returns up to `limit` items (default 25) and the total count.",
    input: { type: "object", properties: {
      query: str("Words to look for."), kind: str("task, event, note or document.", { enum: ["task", "event", "note", "document"] }),
      include_sources: { type: "boolean", description: "Also return source notes (the whole Day note or reflection), e.g. when the owner asks for that note itself." },
      status: str("For tasks: open, done, dropped, overdue, waiting, someday or priority.", { enum: ["open", "done", "dropped", "overdue", "waiting", "someday", "priority"] }),
      sphere: str("Sphere name, e.g. Personal."), tag: str("A tag's name or path, e.g. Gordon College or Collections › Reading."), person: str("A person's name."), from: str("Earliest date. " + DATE), to: str("Latest date. " + DATE),
      limit: { type: "integer", description: "At most this many (1 to 100)." } } },
    async run(a, app) {
      const S = app.S, t = app.today();
      let L: any[] = app.V().filter((i: any) => !a.kind || i.kind === a.kind);
      if (!a.include_sources && typeof app.isSrc === "function") L = L.filter((i: any) => !app.isSrc(i));
      if (a.query) L = L.filter((i: any) => app.matches(i, {}, a.query));
      if (a.status) L = L.filter((i: any) => i.kind === "task" && ({
        open: () => app.isOpen(i), done: () => i.status === "done", dropped: () => i.status === "dropped",
        overdue: () => app.isOpen(i) && app.tday(i) < t, waiting: () => app.isOpen(i) && app.listOf(i) === "waiting",
        someday: () => i.list === "someday" && (i.status || "open") === "open", priority: () => app.isOpen(i) && i.star,
      } as Record<string, () => boolean>)[a.status]?.());
      if (a.sphere) { const q = String(a.sphere).toLowerCase(); L = L.filter((i: any) => app.sphName(i.sphere || app.DEFAULT_SPHERE).toLowerCase().includes(q)); }
      if (a.tag) { const cat = catOf(app), tg = cat && findTag(a.tag, cat); if (!cat || !tg) throw new Error("No tag named " + a.tag); L = L.filter((i: any) => hasTag(i, tg.id, cat)); }
      if (a.person) { const q = String(a.person).toLowerCase(); const ids = new Set(S.people.filter((p: any) => String(p.name).toLowerCase().includes(q)).map((p: any) => p.id)); L = L.filter((i: any) => (i.people || []).some((x: string) => ids.has(x))); }
      const d = (i: any) => (i.kind === "task" ? app.tday(i) : i.date) || "";
      if (a.from) L = L.filter((i: any) => d(i) >= a.from);
      if (a.to) L = L.filter((i: any) => d(i) <= a.to);
      L.sort((x: any, y: any) => d(y).localeCompare(d(x)));
      const n = Math.max(1, Math.min(100, a.limit || 25));
      return { summary: L.length + " found", data: { total: L.length, items: L.slice(0, n).map((i: any) => brief(app, i)) } };
    },
  },
  {
    id: "get_item", title: "Open an item's details", kind: "read",
    description: "Everything about one item: title, details (Markdown, up to 6,000 characters), dates, people, collections, linked events.",
    input: { type: "object", properties: { id: str("The item's id.") }, required: ["id"] },
    async run(a, app) {
      const it = needItem(app, a.id);
      return { summary: label(it), data: { ...brief(app, it), details: String(it.detail || "").slice(0, 6000), due: it.due || undefined, summary: it.summary ? String(it.summary).slice(0, 3000) : undefined, linkedEvents: (it.events || []).map((e: string) => { const x = app.itemById(e); return x ? { id: e, title: x.text, date: x.date } : null; }).filter(Boolean) } };
    },
  },
  {
    id: "list_day", title: "A day's log", kind: "read",
    description: "The events, open tasks and notes on one day (tasks: those sitting on or due that day).",
    input: { type: "object", properties: { date: str(DATE + " Defaults to today.") } },
    async run(a, app) {
      const d = a.date || app.today(), V = app.V();
      const ev = V.filter((i: any) => i.kind === "event" && i.date === d).sort((x: any, y: any) => String(x.time || "").localeCompare(String(y.time || "")));
      const tk = V.filter((i: any) => app.isOpen(i) && app.tday(i) === d), nt = V.filter((i: any) => i.kind === "note" && i.date === d);
      return { summary: d, data: { date: d, events: ev.map((i: any) => brief(app, i)), tasks: tk.map((i: any) => brief(app, i)), notes: nt.map((i: any) => brief(app, i)) } };
    },
  },
  {
    id: "list_inbox", title: "Inbox", kind: "read",
    description: "Proposals waiting in the Inbox (things captured, or found in calendars and mail, that the owner has not confirmed yet).",
    input: { type: "object", properties: {} },
    async run(_a, app) {
      const L = app.inboxNew().map((p: any) => ({ id: p.id, kind: p.kind, item: p.item ? { kind: p.item.kind, title: p.item.text, date: p.item.date, time: p.item.time, sphere: p.item.sphere ? app.sphName(p.item.sphere) : undefined } : undefined, reason: p.reason, confidence: p.confidence, ...(app.skipOf && app.skipOf(p) ? { wont_add: app.skipOf(p).why } : {}) }));
      return { summary: L.length + " waiting", data: { total: L.length, proposals: L.slice(0, 60) } };
    },
  },
  {
    id: "search_people", title: "Find people", kind: "read",
    description: "People whose name matches, optionally only those with a tag (or a tag under it) or at an organization. Each comes with organizations, role, relationship, tags, and how many items mention them. People the owner stopped tracking are left out. With no filter, the most mentioned.",
    input: { type: "object", properties: { query: str("Part of a name."), tag: str("A tag's name or path, e.g. Family or Gordon College."), organization: str("Part of an organization's name."), limit: { type: "integer", description: "At most this many (1 to 50, default 20)." } } },
    async run(a, app) {
      const V = app.V();
      let L: any[] = (app.S.people || []).filter((p: any) => p && !p.ignored);
      if (a.query) { const q = String(a.query).toLowerCase(); L = L.filter((p: any) => namesOf(p).some((n) => n.toLowerCase().includes(q))); }
      if (a.tag) { const cat = catOf(app), tg = cat && findTag(a.tag, cat); if (!cat || !tg) throw new Error("No tag named " + a.tag); const ok = new Set([tg.id, ...descendants(tg.id, cat)]); L = L.filter((p: any) => (p.tags || []).some((x: string) => ok.has(x))); }
      if (a.organization) { const q = String(a.organization).toLowerCase(); L = L.filter((p: any) => orgsOfPerson(app, p).some((o) => o.name.toLowerCase().includes(q))); }
      const rows = L.map((p: any) => { const its = V.filter((i: any) => (i.people || []).includes(p.id)); return { p, n: its.length, last: its.map((i: any) => i.date || "").sort().pop() || undefined }; });
      rows.sort((x, y) => y.n - x.n || String(x.p.name).localeCompare(String(y.p.name)));
      const n = Math.max(1, Math.min(50, a.limit || 20));
      return { summary: rows.length + " found", data: { total: rows.length, people: rows.slice(0, n).map(({ p, n: mentions, last }) => ({ ...personBrief(app, p), mentions, lastMentioned: last })) } };
    },
  },
  {
    id: "get_person", title: "Open a person", kind: "read",
    description: "Everything about one person: names, relationship, organizations (with role and dates), tags, email and phone, and the most recent items that mention them (up to 15) with the total.",
    input: { type: "object", properties: { id: str("The person's id (from search_people).") }, required: ["id"] },
    async run(a, app) {
      const p = needPerson(app, a.id), its = recent(app, (i) => (i.people || []).includes(p.id));
      return { summary: p.name, data: { ...personBrief(app, p), aka: (p.akas || []).length ? p.akas : undefined, preferred: p.preferred || undefined, email: p.email || undefined, phone: p.phone || undefined,
        organizations: orgsOfPerson(app, p).map((o) => ({ id: o.id || undefined, name: o.name, role: o.role || undefined, from: o.start || undefined, to: o.end || undefined })),
        mentions: its.total, recentItems: its.items, ...lifeOf(app, p) } };
    },
  },
  {
    id: "set_relationship", title: "Record a relationship between two people", kind: "change",
    description: "Add or change how two people are related (src/ties.ts). role is what OTHER is to PERSON: " + ROLES.map((r) => r.role).join(", ") + ". Give start and end as YYYY, YYYY-MM or YYYY-MM-DD, and ended_how (divorced, separated, widowed, ended) when it is over, e.g. a divorce: role Spouse, end 2026-03, ended_how divorced. An existing relationship of the same kind between them is updated, so the history stays.",
    input: { type: "object", properties: { person_id: str("One person's id."), other_id: str("The other person's id."), role: str("What the other person is to the first: Spouse, Child, Parent, Sibling…"), start: str("When it began."), end: str("When it ended."), ended_how: str("divorced, separated, widowed or ended.") }, required: ["person_id", "other_id", "role"] },
    touches: (a, app) => tieMatch(app, a).map((t: any): [string, string] => ["ties", t.id]),
    async run(a, app) {
      const p = needPerson(app, a.person_id), o = needPerson(app, a.other_id);
      const shape = fromRole(p.id, o.id, a.role);
      if (!shape) throw new Error("Role must be one of " + ROLES.map((r) => r.role).join(", "));
      const why = END_WHY.some(([k]) => k === a.ended_how) ? a.ended_how : "";
      const ex = tieMatch(app, a)[0], t: any = ex || { id: app.uid("ti"), src: { type: "assistant" }, created: Date.now() };
      Object.assign(t, shape, { updated: Date.now() });
      if (a.start) t.start = parseOD(a.start);
      if (a.end) t.end = parseOD(a.end);
      if (why) { t.endWhy = why; if (!t.end) t.end = app.today().slice(0, 4); }
      await saveRec(app, "ties", t);
      return { summary: o.name + " is " + p.name + "'s " + roleOf(t, p.id, app.today()).toLowerCase() + (spanText(t, (v) => v) ? " (" + spanText(t, (v) => v) + ")" : ""), created: ex ? [] : [["ties", t.id]] };
    },
  },
  {
    id: "upcoming_key_dates", title: "Upcoming birthdays and key dates", kind: "read",
    description: "Birthdays, wedding anniversaries, anniversaries of a death and people's own key dates that fall in the next days (src/keyDates.ts), soonest first, each with who, the day and how many years.",
    input: { type: "object", properties: { days: { type: "integer", description: "How many days ahead, from today (1 to 366, default 30)." } } },
    async run(a, app) {
      const n = Math.max(1, Math.min(366, a.days || 30)), people = app.S.people || [];
      const name = (id: string) => (people.find((x: any) => x.id === id) || {}).name;
      const L = upcoming(people, app.S.ties || [], app.today(), n).map((u) => ({ label: u.label, people: u.who.map(name).filter(Boolean), on: u.on || "this month", years: u.years ?? undefined }));
      return { summary: L.length + " in the next " + n + " days", data: { dates: L } };
    },
  },
  {
    id: "set_key_date", title: "Set a birthday or key date", kind: "change",
    description: "Record a day to remember on a person. label Birthday sets their birthday (fills in what is known: a year already stored plus March 22 makes a full date); any other label (Anniversary, Memorial, Adoption day…) adds or updates that key date. Wedding anniversaries come from set_relationship's start. date is YYYY-MM-DD, YYYY-MM, YYYY, or a month and day with no year (--03-22 or Mar 22). Give remove true to drop a key date with that label.",
    input: { type: "object", properties: { person_id: str("The person's id."), label: str("Birthday, Anniversary, Memorial, Adoption day…"), date: str("The date."), remove: { type: "boolean", description: "Remove the key date with this label instead." } }, required: ["person_id", "label"] },
    touches: (a) => [["people", a.person_id]],
    async run(a, app) {
      const p = needPerson(app, a.person_id), label = String(a.label || "").trim(), isB = /^birth/i.test(label);
      const L: any[] = Array.isArray(p.dates) ? p.dates : [], i = L.findIndex((r: any) => String(r.label || "").toLowerCase() === label.toLowerCase());
      if (a.remove) {
        if (isB) delete p.born; else if (i >= 0) L.splice(i, 1); else return { summary: p.name + " has no key date called " + label };
      } else {
        const d = keyOD(a.date);
        if (!d) throw new Error("Give the date as YYYY-MM-DD, YYYY-MM, YYYY or a month and day like Mar 22");
        if (isB) p.born = mergeOD(p.born, d);
        else if (i >= 0) L[i].date = d;
        else L.push({ id: app.uid("kd"), label, date: d });
      }
      if (L.length) p.dates = L; else delete p.dates;
      p.edited = true;
      await saveRec(app, "people", p);
      return { summary: a.remove ? "Removed " + label + " from " + p.name : p.name + ": " + (isB ? "birthday " + p.born : label + " " + keyOD(a.date)) };
    },
  },
  {
    id: "remove_relationship", title: "Remove a relationship", kind: "change",
    description: "Remove a relationship recorded between two people by mistake. To record that one ended (a divorce), use set_relationship with an end instead.",
    input: { type: "object", properties: { person_id: str("One person's id."), other_id: str("The other person's id."), role: str("Only this kind, if they have more than one.") }, required: ["person_id", "other_id"] },
    touches: (a, app) => tieMatch(app, a, true).map((t: any): [string, string] => ["ties", t.id]),
    async run(a, app) {
      const L = tieMatch(app, a, true);
      if (!L.length) return { summary: "No relationship recorded between them" };
      for (const t of L) { app.S.ties = (app.S.ties || []).filter((x: any) => x.id !== t.id); await app.del("ties", t.id); }
      app.render?.();
      return { summary: "Removed " + L.length + " relationship" + (L.length > 1 ? "s" : "") };
    },
  },
  {
    id: "list_organizations", title: "Organizations", kind: "read",
    description: "Organizations (workplaces, schools, churches and the like), optionally only those whose name matches, each with its type, tags and how many people are at it. Organizations the owner stopped tracking are left out.",
    input: { type: "object", properties: { query: str("Part of a name.") } },
    async run(a, app) {
      const q = String(a.query || "").toLowerCase();
      const L = (app.S.orgs || []).filter((o: any) => o && !o.ignored && String(o.name || "").toLowerCase().includes(q))
        .map((o: any) => ({ ...orgBrief(app, o), people: peopleAt(app, o).length }))
        .sort((x: any, y: any) => y.people - x.people || String(x.name).localeCompare(String(y.name)));
      return { summary: L.length + " found", data: { total: L.length, organizations: L.slice(0, 60) } };
    },
  },
  {
    id: "get_organization", title: "Open an organization", kind: "read",
    description: "One organization: its type and tags, the people at it (with their role there), and the most recent items that mention any of them (up to 15).",
    input: { type: "object", properties: { id: str("The organization's id (from list_organizations or get_person).") }, required: ["id"] },
    async run(a, app) {
      const o = needOrg(app, a.id), ppl = peopleAt(app, o), ids = new Set(ppl.map((p: any) => p.id));
      const its = recent(app, (i) => (i.people || []).some((x: string) => ids.has(x)));
      return { summary: o.name, data: { ...orgBrief(app, o), people: ppl.slice(0, 60).map((p: any) => ({ id: p.id, name: p.name, role: orgsOfPerson(app, p).find((e) => e.id === o.id)?.role || undefined })), mentions: its.total, recentItems: its.items } };
    },
  },
  /* ---------- places (src/places.ts): restaurants, churches, shops, towns, states ---------- */
  {
    id: "list_places", title: "Places", kind: "read",
    description: "The owner's places (restaurants, churches, shops, parks, offices, and the towns and states they sit in), optionally only those whose name or town matches, or of one kind, each with its kind, town and how often the owner has been there.",
    input: { type: "object", properties: { query: str("Part of a name or town."), kind: str("Only this kind.", { enum: placeKindIds() }) } },
    async run(a, app) {
      const all = livePlaces(app), q = String(a.query || "").toLowerCase();
      const L = all.filter((p) => (!a.kind || p.kind === a.kind) && (!q || (p.name + " " + PL.placeLine(p, all)).toLowerCase().includes(q)))
        .map((p) => placeBrief(app, p, all)).sort((x: any, y: any) => (y.visits || 0) - (x.visits || 0) || String(x.name).localeCompare(String(y.name)));
      return { summary: L.length + " found", data: { total: L.length, places: L.slice(0, 80) } };
    },
  },
  {
    id: "get_place", title: "Open a place", kind: "read",
    description: "One place: kind, address, town, note, linked people, the places inside it (for a town or state), and the most recent items there (up to 15).",
    input: { type: "object", properties: { id: str("The place's id or exact name.") }, required: ["id"] },
    async run(a, app) {
      const all = livePlaces(app), p = needPlace(app, a.id), st = app.plStats ? app.plStats(p) : null;
      const its = (st?.items || []).slice().sort((x: any, y: any) => String(y.date || "").localeCompare(String(x.date || "")));
      const ppl = (p.people || []).map((id) => (app.S.people || []).find((x: any) => x.id === id)).filter(Boolean).map((x: any) => ({ id: x.id, name: x.name }));
      return { summary: p.name, data: { ...placeBrief(app, p, all), address: p.address || undefined, note: p.note || undefined, people: ppl, inside: PL.isArea(p) ? PL.inside(p, all).slice(0, 60).map((x) => ({ id: x.id, name: x.name, kind: PL.kindWord(x) })) : undefined, items: its.length, recentItems: its.slice(0, 15).map((i: any) => brief(app, i)) } };
    },
  },
  {
    id: "add_place", title: "Add a place", kind: "change",
    description: "Add a place the owner named (a restaurant, church, shop, park, office, a town…), in a town when given, e.g. town \"Danvers, MA\". A place with the same name in the same town is reused, not doubled. Addresses and map pins are added by the owner on the place's page.",
    input: { type: "object", properties: { name: str("The place's name."), kind: str("What it is.", { enum: placeKindIds() }), town: str("The town it is in, optionally with the state, e.g. Danvers, MA."), note: str("A short note.") }, required: ["name"] },
    async run(a, app) {
      const name = String(a.name || "").trim().slice(0, 120); if (!name) throw new Error("Give the place's name");
      const all = livePlaces(app), made: Place[] = [];
      let town: Place | null = null;
      if (a.town) {
        const [tn, st] = String(a.town).split(",").map((s) => s.trim());
        town = PL.byName(all.filter((p) => PL.isArea(p)), tn);
        if (!town) {
          let state: Place | null = st ? PL.byName(all.filter((p) => PL.isArea(p)), st) : null;
          if (st && !state) { state = { id: app.uid("pl"), name: st.length <= 3 ? st.toUpperCase() : st, kind: "region", short: st.length <= 3 ? st.toUpperCase() : undefined, src: "you" }; made.push(state); }
          town = { id: app.uid("pl"), name: tn, kind: "town", parent: state?.id, src: "you" }; made.push(town);
        }
      }
      const had = all.find((p) => p.name.toLowerCase() === name.toLowerCase() && (!town || p.parent === town.id || p.id === town.id));
      if (had) return { summary: had.name + " is already a place", data: placeBrief(app, had, all) };
      const p: Place = { id: app.uid("pl"), name, kind: a.kind || PL.kindFromName(name) || undefined, parent: town?.id, note: a.note ? String(a.note).slice(0, 500) : undefined, src: "you" };
      for (const m of made) await app.plSave(m);
      await app.plSave(p);
      return { summary: "Added " + name + (town ? " in " + town.name : ""), data: placeBrief(app, p, livePlaces(app)), created: [...made, p].map((x): [string, string] => ["places", x.id]) };
    },
  },
  {
    id: "set_item_place", title: "Say where something happens", kind: "change",
    description: "Link a task, event or note to a place (its Where), or remove that link with remove=true. The place must exist; add it first with add_place.",
    input: { type: "object", properties: { id: str("Item id."), place: str("The place's id or exact name."), remove: { type: "boolean", description: "Remove the link instead." } }, required: ["id", "place"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needItem(app, a.id), p = needPlace(app, a.place), was: string[] = it.places || [];
      if (a.remove) { it.places = was.filter((x) => x !== p.id); if (it.plink) delete it.plink[p.id]; }
      else if (!was.includes(p.id)) it.places = [...was, p.id];
      await app.saveItem(it);
      return { summary: (a.remove ? "Removed " + p.name + " from " : label(it) + " at ") + (a.remove ? label(it) : p.name) };
    },
  },
  {
    id: "list_collections", title: "Collections", kind: "read",
    description: "The owner's collections (the tags under Collections that hold items), optionally only those whose name matches, with how many items each holds. To see the items, use search_items with tag.",
    input: { type: "object", properties: { query: str("Part of a name.") } },
    async run(a, app) {
      const q = String(a.query || "").toLowerCase(), V = app.V();
      const L = (app.S.colls || []).filter((c: any) => c && String(c.name || "").toLowerCase().includes(q))
        .map((c: any) => ({ id: c.id, name: c.name, items: V.filter((i: any) => (i.colls || []).includes(c.id)).length, definition: c.definition || undefined }))
        .sort((x: any, y: any) => String(x.name).localeCompare(String(y.name)));
      return { summary: L.length + " found", data: { total: L.length, collections: L.slice(0, 100) } };
    },
  },
  /* ---------- lenses: how a page shows its connected items (src/lens.ts) ---------- */
  {
    id: "set_page_lens", title: "Set how a page shows its connected items", kind: "change",
    description: "Open a person, organization, tag or collection page on a lens: a way to look at the items connected to it. Name a lens (recent, between, highlights, notes, sphere, all, or a saved lens by its name), or give settings for a new one. With keep, the settings are saved as a lens for that page, for people with a relationship, or for every page of the kind; with open_on_it, those pages open on it from now on. It never writes text about the page.",
    input: { type: "object", properties: {
      page_kind: str("What kind of page.", { enum: ["person", "org", "tag", "coll"] }), page_id: str("The id of the person, organization, tag or collection."),
      lens: str("A built-in lens id or a saved lens's name. Leave out to give settings instead."), name: str("A short name for a new lens."),
      kinds: { type: "array", items: { type: "string", enum: ["task", "event", "note", "document"] }, description: "Kinds to show; leave out for all." },
      span: str("How far back.", { enum: ["30d", "90d", "year", "all"] }), detail: str("all: every row. digest: repeated things and earlier years fold into single lines. highlights: only main events and starred things.", { enum: ["all", "digest", "highlights"] }),
      scope: str("open keeps only open tasks and events to come.", { enum: ["all", "open"] }), group: str("Group by.", { enum: ["", "sphere", "kinds", "person", "coll", "status"] }),
      match: str("Match all or any of the rules.", { enum: ["all", "any"] }),
      rules: { type: "array", description: "Rules on the items.", items: { type: "object", properties: { f: str("Field: text, coll, sphere, person, kind, list, status, source."), o: str("is, not, has, nothas, empty or set."), v: str("Value.") }, required: ["f", "o"] } },
      keep: str("Save it as a lens: for this page, for people with a relationship, or for every page of this kind.", { enum: ["page", "relationship", "all"] }), relationship: str("With keep relationship: which one, for example Child or Colleague."),
      open_on_it: { type: "boolean", description: "With keep: those pages open on this lens." },
    }, required: ["page_kind", "page_id"] },
    async run(a, app) {
      const kind = a.page_kind as PageKind, S = app.S, fields: string[] = app.lensFields();
      const page = kind === "person" ? (S.people || []).find((x: any) => x.id === a.page_id) : kind === "org" ? (S.orgs || []).find((x: any) => x.id === a.page_id) : catOf(app)?.byId.get(a.page_id);
      if (!page) throw new Error("No " + kind + " with id " + a.page_id);
      const saved = (S.views || []).map((v: any) => lensOfRecord(v, fields)).filter(Boolean) as Lens[];
      let lens: Lens | undefined;
      if (a.lens) {
        const want = String(a.lens).toLowerCase();
        lens = builtins(kind).find((l) => l.id === want || l.name.toLowerCase() === want) || saved.find((l) => l.pageKind === kind && l.name.toLowerCase() === want);
        if (!lens) throw new Error("No lens called " + a.lens + ". Built in: " + builtins(kind).map((l) => l.id).join(", "));
      } else {
        const spec = cleanSpec({ mode: "timeline", ...a, adv: { m: a.match, c: Array.isArray(a.rules) ? a.rules : [] } }, fields);
        lens = { id: "described", name: String(a.name || "Described View").slice(0, 40), spec };
      }
      const created: [string, string][] = [];
      if (a.keep) {
        const rec: any = { id: app.uid("v"), order: (S.views || []).length, lens: { name: String(a.name || lens.name).slice(0, 40), pageKind: kind, def: !!a.open_on_it, spec: lens.spec } };
        if (a.keep === "page") rec.lens.page = a.page_id;
        else if (a.keep === "relationship") { if (!a.relationship) throw new Error("Give the relationship"); rec.lens.where = { f: "rel", v: String(a.relationship) }; }
        app.upsertLocal("views", rec); await app.save("views", rec);
        created.push(["views", rec.id]);
        lens = { ...lens, id: rec.id, name: rec.lens.name };
      }
      app.lensOpen(kind, a.page_id, lens);
      return { summary: "Showing " + String(page.name || "the page") + " through " + lens.name + (a.keep ? ", saved as a lens" : ""), created };
    },
  },
  /* ---------- navigate ---------- */
  {
    id: "open_page", title: "Open a page", kind: "navigate",
    description: "Show a page: today, start the day (the morning review), close the day (the evening review), a day (date), tasks, inbox, notes, people, events, collections, more, or an item or person by id.",
    input: { type: "object", properties: { page: str("Which page.", { enum: ["today", "morning", "evening", "day", "tasks", "inbox", "notes", "people", "events", "collections", "more", "item", "person", "week", "month"] }), date: str(DATE), id: str("Item or person id.") }, required: ["page"] },
    async run(a, app) {
      const h: Record<string, string> = { today: "day:" + app.today(), morning: "morning", evening: "evening", day: "day:" + (a.date || app.today()), tasks: "list:tasks", inbox: "review", notes: "list:notes", people: "people", events: "events", collections: "colls", more: "more", item: "item:" + a.id, person: "person:" + a.id, week: "list:week", month: "month:" + String(a.date || app.today()).slice(0, 7) };
      location.hash = h[a.page] || "";
      return { summary: "Opened " + a.page };
    },
  },
  {
    id: "show_completed_tasks", title: "Choose where completed tasks show", kind: "navigate",
    description: "How every list shows completed tasks, on every device: keep them in place, move them to the bottom of their section, or hide them (the Done tab and a Status filter still show them). The twin of More (…) › Completed Tasks.",
    input: { type: "object", properties: { mode: str("keep, bottom or hide.", { enum: ["keep", "bottom", "hide"] }) }, required: ["mode"] },
    async run(a, app) {
      const mode = doneModeOf(a.mode);
      setPref(DONE_KEY, mode);
      app.render?.();
      return { summary: (DONE_MODES.find(([m]) => m === mode) || DONE_MODES[0])[1] };
    },
  },
  {
    id: "start_capture", title: "Start a capture", kind: "navigate",
    description: "Open Capture, optionally with text already in it, and optionally start dictation so the owner can talk.",
    input: { type: "object", properties: { text: str("Text to start with."), listen: { type: "boolean", description: "Start dictation at once." }, kind: str("auto, task, event or note.", { enum: ["auto", "task", "event", "note"] }) } },
    async run(a, app) { app.openCapture({ text: a.text, listen: !!a.listen, kind: a.kind }); return { summary: "Capture is open" + (a.listen ? " and listening" : "") }; },
  },
  {
    id: "process_note", title: "Process a note", kind: "navigate",
    description: "Have the AI read a note (a dictated or typed capture, or any note) again, or for the first time if processing failed or it was saved without processing, and open the From your note card with the events, tasks, notes and people it found. Nothing is added until the owner decides on the card (unless their capture setting adds sure things).",
    input: { type: "object", properties: { id: str("Note id.") }, required: ["id"] },
    async run(a, app) {
      const it = app.itemById(a.id);
      if (!it || it.kind !== "note") throw new Error("No note with that id.");
      await app.processNote(a.id);
      return { summary: "Processing: " + label(it) };
    },
  },
  /* ---------- change: one reversible change ---------- */
  {
    id: "complete_task", title: "Complete a task", kind: "change", description: "Mark a task done.",
    input: { type: "object", properties: { id: str("Task id.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needTask(app, a.id); await app.completeTask(it); return { summary: "Done: " + label(it) }; },
  },
  {
    id: "reopen_task", title: "Reopen a task", kind: "change", description: "Mark a done or dropped task open again.",
    input: { type: "object", properties: { id: str("Task id.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needTask(app, a.id); await app.reopenTask(it); return { summary: "Reopened " + label(it) }; },
  },
  {
    id: "move_task", title: "Move a task to another day", kind: "change", description: "Carry a task to another day (it keeps its history).",
    input: { type: "object", properties: { id: str("Task id."), date: str(DATE) }, required: ["id", "date"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needTask(app, a.id); await app.migrate(it, a.date, true); return { summary: "Moved " + label(it) + " to " + app.shortDate(a.date) }; },
  },
  {
    id: "set_start_date", title: "Set a task's start date", kind: "change",
    description: "Give a task an optional start date: it then shows on every day from the start to its due day, marked \"Due …\" so the due day stands out. Leave date out to clear it.",
    input: { type: "object", properties: { id: str("Task id."), date: str("Start date. " + DATE + " Omit to clear.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needTask(app, a.id); if (a.date) it.start = a.date; else delete it.start; await app.saveItem(it); return { summary: a.date ? label(it) + " starts " + app.shortDate(a.date) : "No start date on " + label(it) }; },
  },
  {
    id: "set_due_period", title: "Make a task due within a week or a month", kind: "change",
    description: "Make a task due any time within a week or a month instead of on one day. It shows on every day of that period and is overdue only once the period ends. date is any day in the week or month. To put it back on one day, use move_task.",
    input: { type: "object", properties: { id: str("Task id."), period: str("week or month.", { enum: ["week", "month"] }), date: str("Any day in the week or month. " + DATE) }, required: ["id", "period", "date"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needTask(app, a.id), k = a.period === "month" ? "month" : "week";
      it.due = normDue(k, String(a.date)); it.dueKind = k;
      if (k === "month") it.monthly = true; else delete it.monthly;
      await app.saveItem(it);
      const l = periodLabel(k, it.due, app.today());
      return { summary: label(it) + " is due " + (/^(This|Next|Last) /.test(l) ? l.toLowerCase() : l.startsWith("Week of") ? "the w" + l.slice(1) : "in " + l) };
    },
  },
  {
    id: "set_duration", title: "Set how long a task takes", kind: "change",
    description: "Say how many minutes a task should take (it shows as 30m or 1h30 on the row and counts toward the day's planned time). Leave minutes out to clear it.",
    input: { type: "object", properties: { id: str("Task id."), minutes: { type: "number", description: "Minutes, 1 to 1440. Omit to clear." } }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needTask(app, a.id), m = Math.round(Number(a.minutes));
      if (m > 0 && m <= 1440) it.minutes = m; else delete it.minutes;
      await app.saveItem(it);
      return { summary: it.minutes ? label(it) + " takes " + fmtMinutes(it.minutes) : "No duration on " + label(it) };
    },
  },
  {
    id: "set_reminder", title: "Remind me about a task", kind: "change",
    description: "Set when to be reminded about a task: a notification at that moment on every device with notifications on (Settings › Notifications). Leave at out to remove the reminder.",
    input: { type: "object", properties: { id: str("Task id."), at: str("Local day and time as YYYY-MM-DDTHH:MM, e.g. 2026-12-09T15:00. Omit to remove.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needTask(app, a.id);
      if (a.at) {
        const at = fromLocalInput(String(a.at));
        if (!at) throw new Error("Give the time as YYYY-MM-DDTHH:MM");
        it.remindAt = at;
      } else delete it.remindAt;
      await app.saveItem(it);
      return { summary: it.remindAt ? "Reminder " + remindLabel(it.remindAt) + ": " + label(it) : "No reminder on " + label(it) };
    },
  },
  {
    id: "set_task_list", title: "Put a task on a list", kind: "change", description: "Put a task on Next actions, Waiting for or Someday.",
    input: { type: "object", properties: { id: str("Task id."), list: str("next, waiting or someday.", { enum: ["next", "waiting", "someday"] }) }, required: ["id", "list"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needTask(app, a.id); app.setList(it, a.list); await app.saveItem(it); return { summary: label(it) + " is on " + ({ next: "Next actions", waiting: "Waiting for", someday: "Someday" } as Record<string, string>)[a.list] }; },
  },
  {
    id: "convert_item", title: "Convert an item to another kind", kind: "change",
    description: "Turn a task, note, event or document into another of those kinds. Fields only the old kind uses (a task's status and dates, an event's time, a document's link) are put aside and come back if it is converted back; a task becomes a note or event on its due day; a past note or event becomes a task on today.",
    input: { type: "object", properties: { id: str("Item id."), kind: str("task, note, event or document.", { enum: ["task", "note", "event", "document"] }) }, required: ["id", "kind"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needItem(app, a.id), from = it.kind;
      if (!convertItem(it, a.kind, app.today())) return { summary: label(it) + " is already a " + kindWord(a.kind) };
      await app.saveItem(it);
      return { summary: label(it) + " is now a" + (a.kind === "event" ? "n " : " ") + kindWord(a.kind) + " (was a " + kindWord(from) + ")" };
    },
  },
  {
    id: "move_note_into_event", title: "Move a note into its event's notes", kind: "change",
    description: "Move a note that is linked to an event (a reflection such as \"What I like about …\") into that event's own description: its text is added at the end, dated, its people join the event, and the note is archived. When it is linked to several events, the latest one gets it.",
    input: { type: "object", properties: { id: str("Note id.") }, required: ["id"] },
    touches: (a, app) => { const ev = app.noteEventOf(app.itemById(a.id)); return [["items", a.id], ...(ev ? [["items", ev.id] as [string, string]] : [])]; },
    async run(a, app) {
      const it = needItem(app, a.id);
      if (it.kind !== "note") throw new Error(label(it) + " is not a note");
      const ev = app.noteEventOf(it);
      if (!ev) throw new Error(label(it) + " is not linked to an event; link it first with link_items");
      await app.moveIntoEvents([it]);
      return { summary: "Moved " + label(it) + " into the notes of “" + ev.title + "”" };
    },
  },
  {
    id: "set_priority", title: "Set a task's priority", kind: "change", description: "Mark a task as a priority, or not.",
    input: { type: "object", properties: { id: str("Task id."), on: { type: "boolean" } }, required: ["id", "on"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needTask(app, a.id); it.star = !!a.on; await app.saveItem(it); return { summary: (a.on ? "Priority: " : "No longer a priority: ") + label(it) }; },
  },
  {
    id: "set_source", title: "Mark a note as a source note", kind: "change",
    description: "Mark a note or document as a source note, or not. A source note (a Day note, a long reflection across several parts of life, a family history document) is kept whole as the source of the notes made from it: its people count as mentions, it is not checked for people in the wrong sphere, and search_items leaves it out unless include_sources is set.",
    input: { type: "object", properties: { id: str("Note or document id."), on: { type: "boolean" } }, required: ["id", "on"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needItem(app, a.id);
      if (it.kind !== "note" && it.kind !== "document") throw new Error("Only a note or a document can be a source");
      it.source = ownerMark(it, !!a.on); await app.saveItem(it);
      return { summary: (a.on ? "Now a source note: " : "No longer a source note: ") + label(it) };
    },
  },
  {
    id: "create_item", title: "Add a task, event or note", kind: "change",
    description: "Add one item the owner asked for by name. For a longer entry to read and split, use start_capture instead.",
    input: { type: "object", properties: { kind: str("task, event or note.", { enum: ["task", "event", "note"] }), text: str("Title."), date: str(DATE + " Defaults to today."), time: str("HH:MM, 24-hour, for events."), detail: str("Details, Markdown."), sphere: str("Sphere name.") }, required: ["kind", "text"] },
    async run(a, app) {
      const sp = a.sphere ? app.SPHERES.find((x: string) => app.sphName(x).toLowerCase() === String(a.sphere).toLowerCase()) : undefined;
      const it: any = { id: app.uid("i"), kind: a.kind, text: String(a.text).slice(0, 300), date: a.date || app.today(), sphere: sp || app.DEFAULT_SPHERE, people: [], events: [], colls: [], related: [], created: Date.now(), history: [], src: { name: "Assistant", loc: "asked" } };
      if (a.kind === "task") it.status = "open";
      if (a.time) it.time = a.time;
      if (a.detail) it.detail = String(a.detail);
      await app.saveItem(it);
      return { summary: "Added " + a.kind + " " + label(it), data: brief(app, it), created: [["items", it.id]] };
    },
  },
  {
    id: "add_document", title: "Add a document from a link", kind: "change",
    description: "Add a document: an item that keeps a link (a Google Doc, a Drive file or any web page) and later its saved text. Give the address; a title is optional. A link already saved as a document is not added twice.",
    input: { type: "object", properties: { url: str("The web address of the document."), title: str("Title. Defaults to a name made from the address."), sphere: str("Sphere name.") }, required: ["url"] },
    async run(a, app) {
      const p = parseLink(String(a.url || ""));
      if (!p) throw new Error("That doesn't look like a web address (it must start with http:// or https://)");
      const have = app.V().find((i: any) => i.kind === "document" && i.doc && (p.fileId ? i.doc.fileId === p.fileId : i.doc.url === p.url));
      if (have) return { summary: "Already saved as a document: " + label(have), data: brief(app, have) };
      const sp = a.sphere ? app.SPHERES.find((x: string) => app.sphName(x).toLowerCase() === String(a.sphere).toLowerCase()) : undefined;
      const it: any = newDocument(p.url, { id: app.uid("i"), today: app.today(), sphere: sp || app.DEFAULT_SPHERE, title: a.title, src: { name: "Assistant", loc: "asked" } });
      await app.saveItem(it);
      // read its text now; a page that can't be read is still saved, with the reason noted on it
      const r = await app.readDocument?.(it);
      if (r?.status === "ok") await app.aiDocument?.(it); // a clear title when it had none, and a one-line summary
      return { summary: "Added document " + label(it) + (r ? " · " + readSay(r) : ""), data: brief(app, it), created: [["items", it.id]] };
    },
  },
  {
    id: "summarize_document", title: "Summarize a document", kind: "change",
    description: "Give a document a one-line summary from its saved text, and a clear title if its title says nothing (\"Untitled document\", \"IMG_1234\"). A title that already says something is kept.",
    input: { type: "object", properties: { id: str("Document id.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needItem(app, a.id);
      if (it.kind !== "document") throw new Error(label(it) + " is not a document");
      if (!app.aiDocument) throw new Error("AI is not available here");
      const r = await app.aiDocument(it);
      if (!r.summarized && !r.titled) throw new Error(r.why || "Nothing to add");
      return { summary: (r.titled ? "Summarized and renamed " : "Summarized ") + label(it), data: brief(app, it) };
    },
  },
  {
    id: "refresh_document", title: "Read the text of a document or an image", kind: "change",
    description: "Read a document's link, file, scan or photo again and save its text (text the owner has edited is never replaced). Given an image's id from search_images instead, reads the text in that picture (a letter, a receipt, a flyer, handwriting) into a new document; new images that are pages of text are read by themselves.",
    input: { type: "object", properties: { id: str("Document id, or an image's id.") }, required: ["id"] },
    touches: (a, app) => ((app.S.imgs || []).some((m: any) => m.id === a.id) ? [["imgs", a.id]] : [["items", a.id]]),
    async run(a, app) {
      const m = (app.S.imgs || []).find((x: any) => x.id === a.id);
      if (m) {
        const had = app.V().find((i: any) => i.kind === "document" && i.doc?.photo === m.id);
        if (had) return { summary: "Already read into " + label(had), data: brief(app, had) };
        const made = await app.readImage?.(m);
        if (!made) throw new Error("No text could be read in that image");
        return { summary: "Read the image into document " + label(made), data: brief(app, made), created: [["items", made.id]] };
      }
      const it = needItem(app, a.id);
      if (it.kind !== "document") throw new Error(label(it) + " is not a document");
      if (!app.readDocument) throw new Error("Reading documents isn't available here");
      const r = await app.readDocument(it);
      return { summary: "Read " + label(it) + " · " + readSay(r), data: brief(app, it) };
    },
  },
  {
    id: "update_item", title: "Change an item", kind: "change", description: "Change an item's title, details, date, time or sphere.",
    input: { type: "object", properties: { id: str("Item id."), text: str("New title."), detail: str("New details (replaces them)."), date: str(DATE), time: str("HH:MM, 24-hour."), sphere: str("Sphere name.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needItem(app, a.id);
      if (a.text) it.text = String(a.text).slice(0, 300);
      if (a.detail != null) it.detail = String(a.detail);
      if (a.date) { if (it.kind === "task") await app.migrate(it, a.date, true); else it.date = a.date; }
      if (a.time) it.time = a.time;
      if (a.sphere) { const sp = app.SPHERES.find((x: string) => app.sphName(x).toLowerCase() === String(a.sphere).toLowerCase()); if (sp) it.sphere = sp; }
      await app.saveItem(it);
      return { summary: "Changed " + label(it) };
    },
  },
  {
    id: "confirm_proposal", title: "Confirm an Inbox proposal", kind: "change", description: "Accept one Inbox proposal, so it becomes a real item.",
    input: { type: "object", properties: { id: str("Proposal id (from list_inbox).") }, required: ["id"] },
    touches: (a) => [["props", a.id]],
    async run(a, app) { const p = app.S.props.find((x: any) => x.id === a.id); if (!p) throw new Error("No proposal " + a.id); await app.acceptProp(a.id, true); const made = app.S.props.find((x: any) => x.id === a.id)?.createdId; return { summary: "Confirmed " + label(p.item || {}), created: made ? [["items", made]] : [] }; },
  },
  {
    id: "dismiss_proposal", title: "Dismiss an Inbox proposal", kind: "change", description: "Dismiss one Inbox proposal. It stays under Dismissed and can be restored.",
    input: { type: "object", properties: { id: str("Proposal id.") }, required: ["id"] },
    touches: (a) => [["props", a.id]],
    async run(a, app) { const p = app.S.props.find((x: any) => x.id === a.id); if (!p) throw new Error("No proposal " + a.id); await app.rejectProp(a.id, true); return { summary: "Dismissed " + label(p.item || {}) }; },
  },
  {
    id: "set_calendar_suggestion", title: "Add or skip a calendar suggestion", kind: "change",
    description: "Flip the \"won't add\" mark on a calendar event waiting in the Inbox (list_inbox shows wont_add): add true to add it after all, false to mark it won't be added. It still waits for Confirm.",
    input: { type: "object", properties: { id: str("Proposal id (from list_inbox)."), add: { type: "boolean", description: "true: add it; false: won't add." } }, required: ["id", "add"] },
    touches: (a) => [["props", a.id]],
    async run(a, app) { const p = app.S.props.find((x: any) => x.id === a.id); if (!p) throw new Error("No proposal " + a.id); await app.setPropKeep(p, !!a.add); return { summary: (a.add ? "Will add " : "Won't add ") + label(p.item || {}) }; },
  },
  {
    id: "list_glossary", title: "List the glossary", kind: "read",
    description: "The owner's glossary: words processing should know and spell their way (a company, places, names with unusual spellings), what each is, and the ways dictation or typing gets them wrong.",
    input: { type: "object", properties: {} },
    async run(_a, app) { const L: GlossEntry[] = app.S.gloss || []; return { summary: L.length + " words", data: { words: L.map((e) => ({ id: e.id, term: e.term, kind: e.kind, heard_as: e.heard, note: e.note })) } }; },
  },
  {
    id: "add_glossary_word", title: "Add a word to the glossary", kind: "change",
    description: "Add a word to the owner's glossary, or change one with the same spelling: how it is spelled, what it is, the wrong spellings dictation or typing produce (changed to this spelling when captured), and a note. An organization or place in the glossary is never taken for a new person.",
    input: { type: "object", properties: {
      term: str("How it is spelled, e.g. Veracross."), kind: str("What it is.", { enum: GLOSS_KINDS.map(([k]) => k) }),
      heard_as: { type: "array", items: { type: "string" }, description: "Wrong spellings, e.g. Vera Cross." }, note: str("A short note, e.g. a restaurant in Beverly.") }, required: ["term"] },
    async run(a, app) {
      const L: GlossEntry[] = app.S.gloss || [], had = L.find((e) => e.term.toLowerCase() === String(a.term || "").trim().toLowerCase());
      const e = cleanEntry(had ? had.id : newId(), { term: a.term, kind: a.kind || had?.kind || "word", heard: [...(had?.heard || []), ...(Array.isArray(a.heard_as) ? a.heard_as : [])], note: a.note ?? had?.note });
      if (!e) throw new Error("Give the word's spelling");
      await app.glossPut(e);
      return { summary: (had ? "Updated " : "Added ") + e.term + " in the glossary" };
    },
  },
  {
    id: "remove_glossary_word", title: "Remove a word from the glossary", kind: "change",
    description: "Remove a word from the owner's glossary by its spelling or id.",
    input: { type: "object", properties: { term: str("The word's spelling or id.") }, required: ["term"] },
    async run(a, app) {
      const k = String(a.term || "").trim().toLowerCase(), L: GlossEntry[] = app.S.gloss || [], e = L.find((x) => x.id === a.term || x.term.toLowerCase() === k);
      if (!e) throw new Error("No glossary word " + a.term);
      await app.glossDel(e.id);
      return { summary: "Removed " + e.term + " from the glossary" };
    },
  },
  {
    id: "format_note", title: "Format and light edit", kind: "change", description: "Tidy an item's details: short paragraphs, lists, light grammar and spelling fixes. Uses AI.",
    input: { type: "object", properties: { id: str("Item id.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needItem(app, a.id); if (!it.detail) throw new Error("That item has no details to format"); it.detail = await app.formatLight(it.detail); await app.saveItem(it); return { summary: "Formatted " + label(it) }; },
  },
  {
    id: "run_sweep", title: "Sweep for new proposals", kind: "change", description: "Check calendars, mail and duplicates now. New things arrive as Inbox proposals.",
    input: { type: "object", properties: {} },
    async run(_a, app) { await app.runSweep(); return { summary: "Swept. " + app.inboxNew().length + " waiting in the Inbox." }; },
  },
  {
    id: "review_email", title: "Review email for some dates", kind: "change", description: "Read whole Gmail threads from these days (archived mail and the owner's replies included). Suggestions are held for the owner to keep or skip in Review Email…, not put in the Inbox. Days already reviewed are skipped unless a thread has new messages; each thread is one AI reading. Same as Data › Google › Review Email….",
    input: { type: "object", properties: { from: str("First day, YYYY-MM-DD."), to: str("Last day, YYYY-MM-DD.") }, required: ["from", "to"] },
    async run(a, app) {
      const r = await app.mailReview(String(a.from), String(a.to));
      const got = r.n + r.auto;
      return { summary: `Read ${r.read} of ${r.found} threads${r.skipped ? `, skipped ${r.skipped} automated` : ""}. ${got ? got + " suggestions wait to be kept or skipped in Data › Google › Review Email…." : "Nothing to suggest."}${r.left ? ` ${r.left} not read yet.` : ""}` };
    },
  },
  /* ---------- risky: always previewed ---------- */
  {
    id: "drop_task", title: "Drop a task", kind: "risky", description: "Drop a task (it stays under Dropped and can be reopened).",
    input: { type: "object", properties: { id: str("Task id.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needTask(app, a.id); it.status = "dropped"; it.droppedOn = app.today(); await app.saveItem(it); return { summary: "Dropped " + label(it) }; },
  },
  {
    id: "archive_item", title: "Archive an item", kind: "risky", description: "Archive an item. It is kept for 30 days under Archived, then removed.",
    input: { type: "object", properties: { id: str("Item id.") }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) { const it = needItem(app, a.id); await app.archiveItem(it); return { summary: "Archived " + label(it) }; },
  },
  {
    id: "link_items", title: "Link two items", kind: "change",
    description: "Link two items (tasks, notes or events) so each shows on the other's page. Nothing is merged or removed.",
    input: { type: "object", properties: { a: str("First item id."), b: str("Second item id.") }, required: ["a", "b"] },
    touches: (a) => [["items", a.a], ["items", a.b]],
    async run(a, app) { const x = needItem(app, a.a), y = needItem(app, a.b); await app.linkItems(x, y); return { summary: "Linked " + label(x) + " and " + label(y) }; },
  },
  {
    /* one command for both, since the assistant's function takes at most 80 */
    id: "link_person", title: "Link a person, item or organization", kind: "change",
    description: "Give item_id to link a person to an event, task, note or document the owner already has (they attended it, or it is about them), as Key. Or give org_id (from list_organizations) to say they work at, studied at or belong to an organization: relationship is how (Student, Alumnus, Employee, Member…), and end stays out while it is current. An organization they already have is updated. Give item_id and org_id with no person_id to link an item to an organization itself.",
    input: { type: "object", properties: { person_id: str("The person's id."), item_id: str("The item's id."), org_id: str("The organization's id, instead of item_id, or with it to link the two."), relationship: str("With org_id: Student, Alumnus, Employee, Member…"), role: str("With org_id: job title."), start: str("With org_id, when it began: YYYY, YYYY-MM or YYYY-MM-DD."), end: str("With org_id, when it ended.") }, required: [] },
    touches: (a) => (a.item_id ? [["items", a.item_id]] : [["people", a.person_id]]),
    async run(a, app) {
      if (!a.person_id && a.item_id && a.org_id) {
        const it = needItem(app, a.item_id), o = needOrg(app, a.org_id);
        if ((it.orgs || []).includes(o.id)) return { summary: label(it) + " is already linked to " + o.name };
        it.orgs = [...(it.orgs || []), o.id];
        await app.saveItem(it);
        return { summary: "Linked " + label(it) + " to " + o.name };
      }
      const p = needPerson(app, a.person_id);
      if (!!a.item_id === !!a.org_id) throw new Error("Give either item_id or org_id");
      if (a.item_id) {
        const it = needItem(app, a.item_id);
        if ((it.people || []).includes(p.id)) return { summary: p.name + " is already on " + label(it) };
        it.people = [...(it.people || []), p.id];
        it.plink = { ...(it.plink || {}), [p.id]: { k: "about", by: "you", at: Date.now() } };
        await app.saveItem(it);
        return { summary: "Put " + p.name + " on " + label(it) };
      }
      const o = needOrg(app, a.org_id);
      const list = clone(Array.isArray(p.orgs) ? p.orgs : p.company ? [{ id: app.uid("po"), org: p.org || null, name: p.company, role: p.role || "" }] : []);
      let e = list.find((x: any) => x.org === o.id);
      if (!e) { e = { id: app.uid("po"), org: o.id, name: o.name, rel: "", role: "", start: "", end: "", notes: "" }; list.push(e); }
      if (a.relationship) e.rel = String(a.relationship);
      if (a.role) e.role = String(a.role);
      if (a.start) e.start = parseOD(a.start);
      if (a.end) e.end = parseOD(a.end);
      p.orgs = list;
      app.syncCurrentOrg?.(p);
      await saveRec(app, "people", p);
      return { summary: "Added " + o.name + " to " + p.name + (e.rel ? " (" + e.rel + ")" : "") };
    },
  },
  {
    id: "set_link_strength", title: "Make a link Key or Mentioned", kind: "change",
    description: "Say how an item is linked to a person or to another linked item: key (a main subject: it is about them or it, or exists because of it) or mentioned (named in passing). Mentioned links are folded away on pages, left out of Highlights and Story. Something made from the other (From) is always key.",
    input: { type: "object", properties: { id: str("Item id (task, note, event or document)."), other: str("The person id, or the id of an item linked to it."), strength: str("key or mentioned.", { enum: ["key", "mentioned"] }) }, required: ["id", "other", "strength"] },
    touches: (a, app) => [["items", a.id], ...(app.itemById(a.other) ? [["items", a.other] as [string, string]] : [])],
    async run(a, app) {
      const it = needItem(app, a.id), k = a.strength === "mentioned" ? "mention" : "about";
      const isP = (it.people || []).includes(a.other);
      if (!isP) { const o = needItem(app, a.other); if (!app.isLinked(it, o)) throw new Error("Those two are not linked; link them first with link_items"); }
      await app.setLinkKind(it, a.other, k);
      return { summary: (k === "about" ? "Key: " : "Mentioned: ") + (isP ? needPerson(app, a.other).name : label(needItem(app, a.other))) + " on " + label(it) };
    },
  },
  {
    id: "merge_tasks", title: "Merge two tasks", kind: "risky",
    description: "Merge one task into another. keep_id stays; drop_id is archived. People, events, collections, links, details and history of both are kept, and it is a priority if either was. Title, details and day are proposed from the two tasks unless you give them.",
    input: { type: "object", properties: { keep_id: str("The task that stays."), drop_id: str("The task folded into it."), title: str("The merged title."), detail: str("The merged details (Markdown)."), date: str("The day for the merged task. " + DATE) }, required: ["keep_id", "drop_id"] },
    touches: (a, app) => [["items", a.keep_id], ["items", a.drop_id], ...app.V().filter((i: any) => (i.related || []).includes(a.drop_id)).map((i: any) => ["items", i.id] as [string, string])],
    async run(a, app) {
      if (a.keep_id === a.drop_id) throw new Error("Pick two different tasks");
      const keep = needTask(app, a.keep_id), drop = needTask(app, a.drop_id), p = app.mergeProposal(keep, drop);
      await app.mergeTasksInto(keep, drop, { title: a.title || p.title, detail: a.detail ?? p.detail, day: a.date || p.day, sphere: p.sphere, star: p.star }, { quiet: true });
      return { summary: "Merged " + label(drop) + " into " + label(keep) };
    },
  },
  {
    id: "merge_items", title: "Merge two notes or two events", kind: "risky",
    description: "Merge one note into another note, or one event into another event (for tasks use merge_tasks). keep_id stays; drop_id is archived. People, collections and links of both are kept. Title, details, day and time are proposed from the two unless you give them.",
    input: { type: "object", properties: { keep_id: str("The note or event that stays."), drop_id: str("The one folded into it."), title: str("The merged title."), detail: str("The merged details (Markdown)."), date: str("The day. " + DATE) }, required: ["keep_id", "drop_id"] },
    touches: (a, app) => [["items", a.keep_id], ["items", a.drop_id], ...app.V().filter((i: any) => (i.related || []).includes(a.drop_id) || (i.events || []).includes(a.drop_id)).map((i: any) => ["items", i.id] as [string, string])],
    async run(a, app) {
      if (a.keep_id === a.drop_id) throw new Error("Pick two different items");
      const keep = needItem(app, a.keep_id), drop = needItem(app, a.drop_id);
      if (keep.kind !== drop.kind || keep.kind === "task") throw new Error("Pick two notes or two events (merge_tasks is for tasks)");
      const p = app.mergeProposalItems(keep, drop);
      await app.mergeItemsInto(keep, drop, { title: a.title || p.title, detail: a.detail ?? p.detail, day: a.date || p.day, time: p.time, sphere: p.sphere }, { quiet: true });
      return { summary: "Merged " + label(drop) + " into " + label(keep) };
    },
  },
  {
    id: "move_tag", title: "Move a tag", kind: "change",
    description: "Move a tag (a sphere, a collection or a group) inside another tag in the same branch, e.g. Gordon College into Work. Only organizes the tag tree; no item changes.",
    input: { type: "object", properties: { tag: str("The tag to move, by name or path."), into: str("The tag to put it in, by name or path (e.g. Spheres for the top of the sphere branch).") }, required: ["tag", "into"] },
    touches: (a, app) => { const cat = catOf(app), t = cat && findTag(a.tag, cat), p = cat && findTag(a.into, cat); return t && p ? (cat!.children.get(p.id) || []).concat(t.id).map((id) => ["tags", id] as [string, string]) : []; },
    async run(a, app) {
      const cat = catOf(app);
      if (!cat || typeof app.tagMove !== "function") throw new Error("Tags aren't available here");
      const t = findTag(a.tag, cat), p = findTag(a.into, cat);
      if (!t) throw new Error("No tag named " + a.tag);
      if (!p) throw new Error("No tag named " + a.into);
      const why = moveProblem(t.id, p.id, cat);
      if (why) throw new Error(why);
      await app.tagMove([t.id], p.id);
      return { summary: "Moved “" + t.name + "” into “" + p.name + "”" };
    },
  },
  {
    id: "create_tag", title: "Add a tag", kind: "change",
    description: "Add a tag inside another: a collection (under Collections), a sphere (under Spheres), or a group that organizes the tags inside it (type group).",
    input: { type: "object", properties: { name: str("The new tag's name."), into: str("Where it goes, by name or path; default Collections."), type: str("leaf (a collection or sphere items can be filed in) or group.", { enum: ["leaf", "group"] }) }, required: ["name"] },
    async run(a, app) {
      const cat = catOf(app);
      if (!cat || typeof app.tagCreate !== "function") throw new Error("Tags aren't available here");
      const p = a.into ? findTag(a.into, cat) : cat.byId.get("root:collections");
      if (!p) throw new Error("No tag named " + a.into);
      const id = await app.tagCreate(a.name, p.id, a.type === "group" ? "group" : "leaf");
      if (!id) throw new Error("Couldn't add “" + a.name + "” (it may already exist)");
      return { summary: "Added “" + a.name + "” in “" + p.name + "”" };
    },
  },
  {
    id: "tag_person_or_org", title: "Tag a person or organization", kind: "change",
    description: "Put a tag on a person or an organization (give person_id or org_id). Any tag may go on them, groups too (Family, Friends, Church). A person's tags, or their organization's, decide the sphere of things about them.",
    input: { type: "object", properties: { person_id: str("The person's id."), org_id: str("The organization's id."), tag: str("The tag's name or path.") }, required: ["tag"] },
    touches: (a) => contactTouches(a),
    async run(a, app) {
      const [coll, rec] = contactOf(app, a), t = needContactTag(app, a.tag);
      if ((rec.tags || []).includes(t.id)) return { summary: rec.name + " already has “" + t.name + "”" };
      rec.tags = [...(rec.tags || []), t.id];
      await saveRec(app, coll, rec);
      return { summary: "Tagged " + rec.name + " “" + t.name + "”" };
    },
  },
  {
    id: "untag_person_or_org", title: "Remove a tag from a person or organization", kind: "change",
    description: "Take a tag off a person or an organization (give person_id or org_id).",
    input: { type: "object", properties: { person_id: str("The person's id."), org_id: str("The organization's id."), tag: str("The tag's name or path.") }, required: ["tag"] },
    touches: (a) => contactTouches(a),
    async run(a, app) {
      const [coll, rec] = contactOf(app, a), cat = catOf(app);
      const t = cat && findTag(a.tag, cat);
      if (!t || !(rec.tags || []).includes(t.id)) return { summary: rec.name + " doesn't have “" + (t?.name || a.tag) + "”" };
      rec.tags = (rec.tags || []).filter((x: string) => x !== t.id);
      await saveRec(app, coll, rec);
      return { summary: "Removed “" + t.name + "” from " + rec.name };
    },
  },
  {
    id: "create_collection", title: "Start a collection", kind: "change",
    description: "Start a new, empty collection (a tag under Collections). To file items in it, use add_to_collection.",
    input: { type: "object", properties: { name: str("The collection's name.") }, required: ["name"] },
    async run(a, app) {
      const name = String(a.name || "").trim().slice(0, 120), k = name.toLowerCase();
      if (!name) throw new Error("A collection needs a name");
      if ((app.S.colls || []).some((c: any) => String(c.name).toLowerCase() === k)) throw new Error("There is already a collection named “" + name + "”");
      if ((app.S.arch_colls || []).some((c: any) => String(c.name).toLowerCase() === k)) throw new Error("A collection named “" + name + "” is archived; restore it from Archived instead");
      const c = { id: app.uid("c"), name, created: Date.now() };
      await saveRec(app, "colls", c);
      return { summary: "Started the collection “" + name + "”", data: { id: c.id, name }, created: [["colls", c.id]] };
    },
  },
  {
    id: "rename_collection", title: "Rename a collection", kind: "change", description: "Give a collection a new name. Its items stay in it.",
    input: { type: "object", properties: { collection: str("The collection's current name."), name: str("The new name.") }, required: ["collection", "name"] },
    touches: (a, app) => collTouches(app, a.collection),
    async run(a, app) {
      const c = needColl(app, a.collection), name = String(a.name || "").trim().slice(0, 120), was = c.name;
      if (!name) throw new Error("A collection needs a name");
      if ((app.S.colls || []).some((x: any) => x !== c && String(x.name).toLowerCase() === name.toLowerCase())) throw new Error("There is already a collection named “" + name + "”");
      c.name = name;
      await saveRec(app, "colls", c);
      return { summary: "Renamed “" + was + "” to “" + name + "”" };
    },
  },
  {
    id: "add_to_collection", title: "Add an item to a collection", kind: "change",
    description: "File one task, note or event in a collection (it keeps its other collections). The collection must exist: start it with create_collection. For several items use apply_changes.",
    input: { type: "object", properties: { id: str("Item id."), collection: str("The collection's name.") }, required: ["id", "collection"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needItem(app, a.id), c = needColl(app, a.collection);
      if ((it.colls || []).includes(c.id)) return { summary: label(it) + " is already in “" + c.name + "”" };
      it.colls = [...(it.colls || []), c.id];
      await app.saveItem(it);
      return { summary: "Added " + label(it) + " to “" + c.name + "”" };
    },
  },
  {
    id: "remove_from_collection", title: "Take an item out of a collection", kind: "change",
    description: "Take one task, note or event out of a collection. The item itself stays, with its other collections.",
    input: { type: "object", properties: { id: str("Item id."), collection: str("The collection's name.") }, required: ["id", "collection"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const it = needItem(app, a.id), c = needColl(app, a.collection);
      if (!(it.colls || []).includes(c.id)) return { summary: label(it) + " isn't in “" + c.name + "”" };
      it.colls = (it.colls || []).filter((x: string) => x !== c.id);
      await app.saveItem(it);
      return { summary: "Took " + label(it) + " out of “" + c.name + "”" };
    },
  },
  {
    id: "search_images", title: "Find images", kind: "read",
    description: "Find images (photos) by words in their description, a sphere, a tag (includes the tags under it) or a person in them. Each comes with its description, sphere, tags, people and what it is attached to. With no filter, the newest.",
    input: { type: "object", properties: { query: str("Words in the description."), sphere: str("Sphere name."), tag: str("A tag's name or path."), person: str("A person's name."), limit: { type: "integer", description: "At most this many (1 to 50, default 20)." } } },
    async run(a, app) {
      const cat = catOf(app);
      if (!cat) throw new Error("Tags aren't available here");
      let L = (app.S.imgs || []).filter((m: any) => !m.place);
      const inh = (m: any) => (typeof app.imgInh === "function" ? app.imgInh(m) : "");
      if (a.query) { const ws = String(a.query).toLowerCase().split(/\s+/).filter(Boolean); L = L.filter((m: any) => { const h = String(m.desc || m.name || "").toLowerCase(); return ws.every((w) => h.includes(w)); }); }
      if (a.sphere) { const k = String(a.sphere).toLowerCase(); L = L.filter((m: any) => app.sphName(imgSphere(m, inh(m), cat)).toLowerCase() === k || imgSphere(m, inh(m), cat).toLowerCase() === k); }
      if (a.tag) { const tg = findTag(a.tag, cat); if (!tg) throw new Error("No tag named " + a.tag); L = L.filter((m: any) => imgHasTag(m, tg.id, inh(m), cat)); }
      if (a.person) { const k = String(a.person).toLowerCase(), ps = (app.S.people || []).filter((p: any) => namesOf(p).some((n) => n.toLowerCase().includes(k))).map((p: any) => p.id); L = L.filter((m: any) => (m.people || []).some((x: string) => ps.includes(x))); }
      L = L.slice().sort((x: any, y: any) => (y.created || 0) - (x.created || 0));
      const n = Math.max(1, Math.min(50, +a.limit || 20)), pn = (id: string) => (app.S.people.find((x: any) => x.id === id) || {}).name;
      return { summary: L.length + " image" + (L.length === 1 ? "" : "s"), data: { total: L.length, images: L.slice(0, n).map((m: any) => {
        const tg = imgTagIds(m, inh(m), cat).filter((x) => cat.byId.has(x) && !cat.byId.get(x)!.legacy?.sphere).map((x) => pathOf(x, cat, false));
        const on = typeof app.imgLinks === "function" ? app.imgLinks(m).map((id: string) => app.itemById(id)).filter(Boolean).map((i: any) => String(i.text || "").slice(0, 80)) : [];
        return { id: m.id, description: String(m.desc || "").slice(0, 200) || undefined, sphere: app.sphName(imgSphere(m, inh(m), cat)), tags: tg.length ? tg : undefined, people: (m.people || []).map(pn).filter(Boolean), attached_to: on.length ? on : undefined };
      }) } };
    },
  },
  {
    id: "tag_image", title: "Tag an image", kind: "change",
    description: "File an image under a tag or a sphere (give its id from search_images). A sphere replaces the image's sphere (every image has one); any other tag is added, honoring one-per-item rules.",
    input: { type: "object", properties: { image_id: str("The image's id."), tag: str("A tag's or sphere's name or path.") }, required: ["image_id", "tag"] },
    touches: (a) => [["imgs", a.image_id]],
    async run(a, app) {
      const cat = catOf(app), m = (app.S.imgs || []).find((x: any) => x.id === a.image_id);
      if (!m) throw new Error("No image with id " + a.image_id);
      const t = cat && findTag(a.tag, cat);
      if (!cat || !t) throw new Error("No tag named " + a.tag);
      const inh = typeof app.imgInh === "function" ? app.imgInh(m) : "";
      if (imgTagIds(m, inh, cat).includes(t.id)) return { summary: "The image already has “" + t.name + "”" };
      const p = fileImage(m, t.id, inh, cat);
      if (!p) throw new Error("An image can't be filed under " + t.name + "; pick a tag or sphere inside it");
      applyPatch(m, p);
      await saveRec(app, "imgs", m);
      return { summary: "Filed the image under “" + t.name + "”" };
    },
  },
  {
    id: "untag_image", title: "Remove a tag from an image", kind: "change",
    description: "Take a tag off an image. Its sphere can't be taken off, only changed with tag_image.",
    input: { type: "object", properties: { image_id: str("The image's id."), tag: str("The tag's name or path.") }, required: ["image_id", "tag"] },
    touches: (a) => [["imgs", a.image_id]],
    async run(a, app) {
      const cat = catOf(app), m = (app.S.imgs || []).find((x: any) => x.id === a.image_id);
      if (!m) throw new Error("No image with id " + a.image_id);
      const t = cat && findTag(a.tag, cat);
      const inh = typeof app.imgInh === "function" ? app.imgInh(m) : "";
      if (!cat || !t || !imgTagIds(m, inh, cat).includes(t.id)) return { summary: "The image doesn't have “" + (t?.name || a.tag) + "”" };
      const p = unfileImage(m, t.id, inh, cat);
      if (!p) throw new Error("An image always has a sphere; change it with tag_image instead");
      applyPatch(m, p);
      await saveRec(app, "imgs", m);
      return { summary: "Removed “" + t.name + "” from the image" };
    },
  },
  {
    id: "archive_collection", title: "Archive a collection", kind: "risky",
    description: "Archive a collection. The items in it stay where they are; the collection moves to Archived and can be restored.",
    input: { type: "object", properties: { collection: str("The collection's name.") }, required: ["collection"] },
    touches: (a, app) => collTouches(app, a.collection),
    async run(a, app) {
      const c = needColl(app, a.collection);
      c.archivedAt = Date.now();
      await saveRec(app, "colls", c);
      return { summary: "Archived the collection “" + c.name + "”. Its items stay where they are." };
    },
  },
  {
    id: "merge_collections", title: "Merge collections", kind: "risky",
    description: "Merge two or more collections. how \"one\" (default): one collection named `name` holds every item and the others are archived. how \"copy\": all are kept and every item is also filed in the collection named `name` (made if new). Items keep their other collections.",
    input: { type: "object", properties: { names: { type: "array", items: { type: "string" }, description: "The collections' names (two or more)." }, name: str("The merged collection's name; defaults to the first."), how: str("one or copy.", { enum: ["one", "copy"] }) }, required: ["names"] },
    touches: (a, app) => {
      const S = app.S, ids = (a.names || []).map((n: string) => (S.colls.find((c: any) => c.name.toLowerCase() === String(n).toLowerCase()) || {}).id).filter(Boolean);
      return [...ids.map((id: string) => ["colls", id] as [string, string]), ...app.V().filter((i: any) => (i.colls || []).some((x: string) => ids.includes(x))).map((i: any) => ["items", i.id] as [string, string])];
    },
    async run(a, app) {
      const S = app.S, L = (a.names || []).map((n: string) => { const c = S.colls.find((x: any) => x.name.toLowerCase() === String(n).toLowerCase()); if (!c) throw new Error("No collection named " + n); return c; });
      if (new Set(L).size < 2) throw new Error("Name at least two different collections");
      const nm = String(a.name || L[0].name), existed = S.colls.some((c: any) => c.name.toLowerCase() === nm.toLowerCase());
      const t = await app.mergeColls(L, nm, a.how === "copy" ? "copy" : "one", { quiet: true });
      return { created: existed || a.how !== "copy" ? [] : [["colls", t.id]], summary:a.how === "copy" ? "Filed every item also in “" + t.name + "”" : "Merged into “" + t.name + "”" };
    },
  },
  /* ---------- the sidebar's Views: pins and saved views (app.js › Views and pins) ---------- */
  {
    id: "list_sidebar", title: "Pins and saved views", kind: "read",
    description: "What is in the sidebar's Views section: saved views (a list with a search and rules) and pinned things (items, people, organizations, pages, tags and collections), in order.",
    input: { type: "object", properties: {} },
    async run(_a, app) {
      const L = sideViews(app), cat = catOf(app);
      const views = L.filter((v: any) => !v.pin).map((v: any) => ({ id: v.id, name: v.name, list: v.list || "tasks", search: v.fq || undefined, rules: v.adv?.c?.length ? v.adv.c : undefined, match: v.adv?.c?.length > 1 ? v.adv.m : undefined, group: v.group || undefined }));
      const pins = L.filter((v: any) => v.pin).map((v: any) => ({ id: v.id, kind: v.pin.k, target_id: v.pin.id, name: pinLabel(app, v.pin.k, v.pin.id, v.name) }));
      const tags = cat ? (app.S.tags || []).filter((t: any) => t.rules?.show?.sidebar && cat.byId.has(t.id)).map((t: any) => ({ kind: "tag", target_id: t.id, name: pathOf(t.id, cat, false) })) : [];
      return { summary: views.length + " saved views, " + (pins.length + tags.length) + " pins", data: { views, pins: pins.concat(tags) } };
    },
  },
  {
    id: "pin_to_sidebar", title: "Pin or unpin something in the sidebar", kind: "change",
    description: "Pin an item, person, organization, tag, collection or page to the sidebar's Views, or unpin it (pinned: false). The twin of … › Pin to Sidebar.",
    input: { type: "object", properties: {
      what: str("What to pin.", { enum: ["item", "person", "org", "tag", "page"] }),
      id: str("The item, person or organization id. For a tag or collection, its name or path."),
      page: str("With what page: which page.", { enum: PIN_PAGES }),
      pinned: { type: "boolean", description: "false unpins. Default true." },
    }, required: ["what"] },
    touches: (a, app) => {
      try { const [k, id] = pinKey(app, a), o = app.pinOf?.(k, id); if (!!o === (a.pinned !== false)) return []; return k === "tag" ? [["tags", id]] : o ? [["views", o.id]] : []; } catch { return []; }
    },
    async run(a, app) {
      const [k, id] = pinKey(app, a), on = a.pinned !== false, name = pinLabel(app, k, id, "");
      const was = !!app.pinOf(k, id);
      if (was === on) return { summary: "“" + name + "” " + (on ? "is already pinned" : "isn't pinned") };
      if (k === "tag") { await app.pinMany([[k, id]]); return { summary: (on ? "Pinned “" : "Unpinned “") + name + "”" }; }
      if (!on) { const o = app.pinOf(k, id); await app.del("views", o.id); app.S.views = app.S.views.filter((v: any) => v !== o); app.render?.(); return { summary: "Unpinned “" + name + "”" }; }
      const rec = { id: app.uid("pn"), name, pin: { k, id }, order: sideViews(app).length };
      app.upsertLocal("views", rec); await app.save("views", rec);
      if (app.S.collapsed) app.S.collapsed.views = false;
      app.render?.();
      return { summary: "Pinned “" + name + "” to the sidebar", created: [["views", rec.id]] };
    },
  },
  {
    id: "save_view", title: "Save a view", kind: "change",
    description: "Save a list with a search, rules and grouping as a view under Views in the sidebar, like Filter › Save as a View. Give the settings, or from_current to save the list page the owner has open as it is now.",
    input: { type: "object", properties: {
      name: str("The view's name, e.g. Gordon priorities."),
      from_current: { type: "boolean", description: "Save the open list page with its search, filters, rules, grouping, layout and sort." },
      list: str("Which list it starts from (default all: every item).", { enum: LIST_KEYS }),
      search: str("Words every item must contain."),
      match: str("Match all or any of the rules.", { enum: ["all", "any"] }),
      rules: { type: "array", description: "Rules on the items.", items: { type: "object", properties: { f: str("Field: text, tag, dueday, person, coll, event, sphere, kind, list, status, star, carried, source."), o: str("is, not, has, nothas, empty, set; for dueday before, after, on."), v: str("Value; for dueday a date as YYYY-MM-DD.") }, required: ["f", "o"] } },
      group: str("Group by.", { enum: VIEW_GROUPS }),
      open_it: { type: "boolean", description: "Open the view once saved." },
    }, required: ["name"] },
    async run(a, app) {
      const S = app.S, name = String(a.name || "").trim().slice(0, 60);
      if (!name) throw new Error("Give the view a name");
      let rec: any;
      if (a.from_current) {
        if (S.view !== "list") throw new Error("The open page isn't a list. Give the settings instead.");
        const key = "list-" + S.arg;
        rec = { list: S.arg, filt: { ...(S.filt?.[key] || {}) }, fq: S.fq?.[key] || "", adv: clone(S.adv?.[key] || { m: "all", c: [] }), group: S.groups?.[key] || "", mode: S.modes?.[key] || "list", sort: S.sorts?.[key] || { f: "date", d: 1 } };
      } else rec = viewSpec(a, typeof app.lensFields === "function" ? app.lensFields() : []);
      rec = { id: app.uid("v"), name, ...rec, order: sideViews(app).length };
      app.upsertLocal("views", rec); await app.save("views", rec);
      if (S.collapsed) S.collapsed.views = false;
      if (a.open_it) location.hash = "view:" + rec.id; else app.render?.();
      return { summary: "Saved the view “" + name + "”", data: { id: rec.id }, created: [["views", rec.id]] };
    },
  },
  {
    id: "open_view", title: "Open a saved view", kind: "navigate",
    description: "Open a saved view from the sidebar's Views by its name.",
    input: { type: "object", properties: { name: str("The view's name.") }, required: ["name"] },
    async run(a, app) { const v = needView(app, a.name); location.hash = "view:" + v.id; return { summary: "Opened “" + v.name + "”" }; },
  },
  {
    id: "remove_view", title: "Remove a saved view", kind: "change",
    description: "Take a saved view out of the sidebar's Views. The items in it are not touched.",
    input: { type: "object", properties: { name: str("The view's name.") }, required: ["name"] },
    touches: (a, app) => { try { return [["views", needView(app, a.name).id]]; } catch { return []; } },
    async run(a, app) {
      const v = needView(app, a.name);
      await app.del("views", v.id); app.S.views = app.S.views.filter((x: any) => x !== v); app.render?.();
      return { summary: "Removed the view “" + v.name + "”" };
    },
  },
  /* ---------- Find More, and meetings ---------- */
  {
    id: "find_more", title: "Find more about a person, organization, event or collection", kind: "navigate",
    description: "Search the owner's records for more about one person, organization, event or collection (the … › Find More About This… sheet): untagged mentions, links, people and organizations. Suggestions wait on the sheet; nothing changes until the owner adds them.",
    input: { type: "object", properties: { kind: str("What it is.", { enum: ["person", "org", "event", "coll"] }), id: str("Its id (a collection by name works too).") }, required: ["kind", "id"] },
    async run(a, app) {
      const S = app.S, k = a.kind;
      const obj = k === "person" ? needPerson(app, a.id) : k === "org" ? needOrg(app, a.id) : k === "coll" ? needColl(app, a.id) : needItem(app, a.id);
      if (k === "event" && obj.kind !== "event") throw new Error(label(obj) + " is a " + obj.kind + ", not an event");
      if (!app.findMore) throw new Error("Find More isn't available here");
      await app.findMore(k, obj.id);
      const n = new Set((S._focus || []).map((x: any) => x.id)).size, title = obj.name || String(obj.text || "").slice(0, 60);
      return { summary: n ? (n === 1 ? "1 suggestion" : n + " suggestions") + " for " + title + (n === 1 ? " is" : " are") + " on the Find More sheet" : "Nothing new found for " + title };
    },
  },
  /* ---------- the Suggested box on a record (src/recSuggest.ts) ---------- */
  {
    id: "get_suggestions", title: "Read the suggestions waiting on a record", kind: "read",
    description: "What the Suggested box at the top of a task, event, note, document, person or organization offers: updates read from notes, moves, people to add, photos to attach, review items. Each has a key and the choices it takes.",
    input: { type: "object", properties: { kind: str("What it is.", { enum: ["item", "person", "org"] }), id: str("Its id.") }, required: ["kind", "id"] },
    async run(a, app) {
      const rec = recOf(app, a.kind, a.id);
      if (!app.recSugs) throw new Error("Suggestions aren't available here");
      const L = app.recSugs(a.kind, rec) as { key: string; title: string; why: string; acts: { id: string; label: string }[]; no: string; input?: string }[];
      const name = rec.name || label(rec);
      return { summary: L.length ? L.length + (L.length === 1 ? " suggestion" : " suggestions") + " on " + name : "No suggestions on " + name,
        data: L.map((s) => ({ key: s.key, suggestion: s.title, why: s.why || undefined, choices: [...s.acts.map((x) => x.id + " (" + x.label + ")"), s.no === "later" ? "later (Not Now, 30 days)" : "never (Not Right, for good)"], needs_text: s.input || undefined })) };
    },
  },
  {
    id: "answer_suggestion", title: "Answer a suggestion on a record", kind: "change",
    description: "Take or turn down one suggestion from get_suggestions: choice is one of its button ids, \"later\" (hide 30 days) or \"never\" (never again). A choice that needs text (How did it go?) takes it in text.",
    input: { type: "object", properties: { kind: str("What the record is.", { enum: ["item", "person", "org"] }), id: str("The record's id."), key: str("The suggestion's key."), choice: str("A choice id, later or never."), text: str("Text, when the suggestion asks for it.") }, required: ["kind", "id", "key", "choice"] },
    touches: (a) => {
      const col = a.kind === "person" ? "people" : a.kind === "org" ? "orgs" : "items", t: [string, string][] = [[col, a.id]];
      const k = String(a.key || "");
      if (k.startsWith("rs|ph|")) k.split("|")[3]?.split(",").filter(Boolean).forEach((x) => t.push(["imgs", x]));
      if (k.startsWith("pr|")) t.push(["props", k.slice(3)]);
      return t;
    },
    async run(a, app) {
      const rec = recOf(app, a.kind, a.id);
      if (!app.recSugs || !app.recSugDo) throw new Error("Suggestions aren't available here");
      const s = (app.recSugs(a.kind, rec) as { key: string; title: string }[]).find((x) => x.key === a.key);
      if (!s) throw new Error("No suggestion with that key on " + (rec.name || label(rec)) + " (it may be answered already)");
      const ok = await app.recSugDo(a.key, a.choice, a.text || "");
      if (!ok) throw new Error("That choice didn't apply to “" + s.title + "”");
      app.render?.();
      return { summary: (a.choice === "later" ? "Hid for 30 days: " : a.choice === "never" ? "Won't suggest again: " : "Done: ") + s.title };
    },
  },
  {
    id: "get_meeting", title: "Read a meeting's summary and transcript", kind: "read",
    description: "A meeting's summary and its transcript (the first 20,000 characters), to answer questions about what was said or decided.",
    input: { type: "object", properties: { id: str("The meeting's (event's) id.") }, required: ["id"] },
    async run(a, app) {
      const ev = needEvent(app, a.id), tr = String(ev.transcript || "");
      return { summary: label(ev) + (ev.summary ? " · summary" : "") + (tr ? " · transcript" : " · no transcript"),
        data: { ...brief(app, ev), summary: ev.summary || undefined, summary_format: ev.summary ? ev.sumFmt || "para" : undefined, transcript_words: tr ? tr.split(/\s+/).length : 0, transcript: tr ? tr.slice(0, 20000) : undefined, transcript_cut: tr.length > 20000 || undefined } };
    },
  },
  {
    id: "summarize_meeting", title: "Summarize a meeting", kind: "change",
    description: "Write (or rewrite) a meeting's summary from its transcript, in a format: para (one paragraph), bullets (key points), decisions (decisions, next steps, open questions), brief (2 to 3 sentences), detailed (notes by topic) or recap (an email body for the attendees). Replaces the current summary.",
    input: { type: "object", properties: { id: str("The meeting's (event's) id."), format: str("The summary's format (default para).", { enum: SUM_FORMATS }) }, required: ["id"] },
    touches: (a) => [["items", a.id]],
    async run(a, app) {
      const ev = needEvent(app, a.id);
      if (!String(ev.transcript || "").trim()) throw new Error(label(ev) + " has no transcript. Add one first with add_meeting_transcript");
      if (!app.summarizeMeeting || !app.S.sample) throw new Error("AI is not available here");
      const before = ev.summary, fmt = SUM_FORMATS.includes(a.format) ? a.format : "para";
      await app.summarizeMeeting(ev, fmt);
      if (!ev.summary || ev.summary === before) throw new Error("Couldn't write the summary right now");
      return { summary: "Summarized " + label(ev), data: { summary: ev.summary } };
    },
  },
  {
    id: "add_meeting_transcript", title: "Add a meeting transcript", kind: "change",
    description: "Attach a meeting transcript (or meeting notes) to its event, then pull the action items into the Inbox and write a summary. The owner first checks the sphere, people and action items on a sheet; this waits for them. Give event_id when known; otherwise the app finds the matching event or makes a new meeting. Undo removes the transcript; action items already in the Inbox stay there.",
    input: { type: "object", properties: { text: str("The transcript or notes."), event_id: str("The meeting's (event's) id, when known.") }, required: ["text"] },
    touches: (a) => (a.event_id ? [["items", a.event_id]] : []),
    async run(a, app) {
      if (!String(a.text || "").trim()) throw new Error("The transcript is empty");
      if (!app.attachTranscript) throw new Error("Transcripts can't be added here");
      const ev = a.event_id ? needEvent(app, a.event_id) : null, had = new Set(app.V().map((i: any) => i.id));
      const got = (await app.attachTranscript(String(a.text), { evId: ev ? ev.id : "auto" })) || ev;
      const made = got && !had.has(got.id) ? got : null;
      return { summary: "Transcript added to " + (got ? label(got) : "a meeting") + ". Action items go to the Inbox.", data: got ? { id: got.id, summary: got.summary || undefined } : undefined, created: made ? [["items", made.id]] : [] };
    },
  },
  {
    id: "apply_changes", title: "Several changes at once", kind: "risky",
    description: "Make several changes in one step (for example, processing the Inbox: confirm some proposals, dismiss others; or moving several tasks). The owner sees the whole list and confirms once. Each change names another command and its arguments.",
    input: { type: "object", properties: { summary: str("One line saying what this does."), changes: { type: "array", items: { type: "object", properties: { command: str("A change command's name."), args: { type: "object" } }, required: ["command", "args"] } } }, required: ["summary", "changes"] },
    touches: (a, app) => (a.changes || []).flatMap((c: any) => { const k = byId(c.command); return k && k.touches ? k.touches(c.args || {}, app) : []; }),
    async run(a, app) {
      const done: string[] = [], failed: string[] = [], created: [string, string][] = [];
      for (const c of a.changes || []) {
        const k = byId(c.command);
        if (!k || (k.kind !== "change" && k.kind !== "risky") || k.id === "apply_changes") { failed.push(c.command + ": not a change"); continue; }
        try { const r = await k.run(c.args || {}, app); done.push(r.summary); created.push(...(r.created || [])); } catch (e) { failed.push(c.command + ": " + (e as Error).message); }
      }
      return { summary: done.length + " done" + (failed.length ? ", " + failed.length + " failed" : ""), data: { done, failed }, created };
    },
  },
];

export const byId = (id: string) => COMMANDS.find((c) => c.id === id);

/* tool definitions for the Claude API (the assistant function passes them through) */
export const tools = () => COMMANDS.map((c) => ({ name: c.id, description: c.description, input_schema: c.input }));

/* what a command will touch, as lines for the preview card */
export function preview(id: string, args: any, app: Bridge) {
  const k = byId(id);
  if (!k) return { lines: [] as string[] };
  const touched = k.touches ? k.touches(args, app) : [];
  const recs = touched.map(([c, i]) => (c === "items" ? app.itemById(i) : (app.S[c] || []).find((x: any) => x.id === i))).filter(Boolean);
  const lines: string[] = id === "apply_changes"
    ? (args.changes || []).map((c: any) => { const t = c.args && c.args.id ? (app.itemById(c.args.id) || (app.S.props || []).find((p: any) => p.id === c.args.id)) : null; return (byId(c.command)?.title || c.command) + (t ? ": " + String(t.text || (t.item && t.item.text) || "").slice(0, 70) : "") + (c.args && (c.args.date || c.args.collection) ? " → " + (c.args.date || c.args.collection) : ""); })
    : recs.map((r: any) => String(r.text || (r.item && r.item.text) || r.name || "").slice(0, 80));
  return { lines };
}

/* ---------- Undo: every change remembers what it touched, so "Undo that" works for the whole session ---------- */
const undoStack: { label: string; snaps: Snap[] }[] = [];
const snapOf = (app: Bridge, coll: string, id: string): Snap => {
  const a = app.S[coll] || [], r = coll === "items" ? app.itemById(id) : a.find((x: any) => x.id === id);
  return { coll, id, data: r ? clone(r) : null };
};
export async function exec(id: string, args: any, app: Bridge): Promise<Result & { undoable: boolean }> {
  const k = byId(id);
  if (!k) throw new Error("Unknown command " + id);
  const snaps = k.touches ? k.touches(args, app).map(([c, i]) => snapOf(app, c, i)) : [];
  const r = await k.run(args, app);
  const all = snaps.concat((r.created || []).map(([c, i]) => ({ coll: c, id: i, data: null })));
  const undoable = (k.kind === "change" || k.kind === "risky") && all.length > 0;
  if (undoable) { undoStack.push({ label: r.summary, snaps: all }); if (undoStack.length > 50) undoStack.shift(); }
  return { ...r, undoable };
}
export async function undo(app: Bridge): Promise<string | null> {
  const u = undoStack.pop();
  if (!u) return null;
  for (const s of u.snaps.slice().reverse()) {
    if (s.data) { const o = clone(s.data); app.upsertLocal(s.coll, o); await app.save(s.coll, o); }
    else { app.S[s.coll] = (app.S[s.coll] || []).filter((x: any) => x.id !== s.id); await app.del(s.coll, s.id); }
  }
  if (app.S) { app.S._m = null; app.S._tc = null; }
  app.render();
  return u.label;
}
export const canUndo = () => undoStack.length > 0;
