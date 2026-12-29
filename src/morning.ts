/*
  The morning review (`#morning`, plan: docs/product/plan-morning-review.md): what to set up the day with, and the
  reflection prompts about recent things that have nothing written about them yet.

  Everything here is pure so it can be tested; `pageMorning` in public/legacy/app.js only draws it and saves answers.
  The legacy app gets this module as `window.tabulaMorning` (`MR` in app.js), and `open()` is what a notification tap calls.
*/

export type Item = {
  id: string; kind: string; text?: string; date?: string; time?: string; detail?: string; status?: string;
  people?: string[]; events?: string[]; sphere?: string; whose?: string; src?: { name?: string } | null;
  sensitive?: boolean; transcript?: unknown; star?: boolean; deleted_at?: unknown; archived?: unknown;
};
export type Person = { id: string; name: string; isSelf?: boolean };

/** A reflection prompt. `ev`: about one event or task, the answer goes into its notes. `pat`: about something
 *  that keeps happening, the answer becomes a new note linked to those events. */
export type Prompt = {
  key: string; type: "ev" | "pat"; q: string; sub: string; ids: string[]; people: string[]; date: string;
  placeholder: string;
  /** For the pick list (owner, 2026-12-08: "show me the list and then I pick the ones I want to say something about"):
   *  the thing's own title, one quiet line (when, with whom), and the short question shown once it is picked. */
  label: string; meta: string; ask: string;
};

/** How many things a day's Reflect list offers to pick from. */
export const REFLECT_LIST = 8;

/** Where reflection prompts show (synced setting `bj_reflect`). */
export const WHERE = [["morning", "Day reviews"], ["inbox", "Inbox"], ["both", "Both"], ["off", "Off"]] as const;
export type Where = (typeof WHERE)[number][0];
export const whereOf = (v: unknown): Where => (WHERE.some(([k]) => k === v) ? (v as Where) : "morning");
export const showsIn = (where: Where, place: "morning" | "inbox") => where === "both" || where === place;

const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pd = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const ymd = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export const addDays = (s: string, n: number) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 864e5);

/** "yesterday", "on Friday" (within the week), else "on Dec 1". */
export function whenWords(date: string, today: string): string {
  const n = daysBetween(date, today);
  if (n === 0) return "today";
  if (n === 1) return "yesterday";
  if (n > 1 && n < 7) return "on " + WD[pd(date).getDay()];
  const d = pd(date);
  return "on " + MN[d.getMonth()] + " " + d.getDate();
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const norm = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const firstName = (n: string) => String(n || "").trim().split(/\s+/)[0] || "";
const blank = (s: unknown) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().length < 15;

/** Names of known people that the text mentions: a full name, or a first name only one person has. */
export function namesIn(text: string, people: Person[]): string[] {
  const t = " " + norm(text) + " ", out = new Set<string>();
  const live = people.filter((p) => p && p.name && !p.isSelf);
  const byFirst = new Map<string, Person[]>();
  live.forEach((p) => { const f = norm(firstName(p.name)); if (f.length >= 3) byFirst.set(f, [...(byFirst.get(f) || []), p]); });
  live.forEach((p) => { const n = norm(p.name); if (n.includes(" ") && t.includes(" " + n + " ")) out.add(p.id); });
  byFirst.forEach((ps, f) => { if (ps.length === 1 && t.includes(" " + f + " ")) out.add(ps[0].id); });
  return [...out];
}

export type Skip = Record<string, string>; // key -> the day it may be asked again ("9999-12-31": never)

export type Opts = {
  today: string; people: Person[]; skip?: Skip; max?: number;
  /** Close the Day asks about today too. */
  withToday?: boolean;
  title?: (it: Item) => string; vis?: (it: Item) => boolean;
  /** Whether an event is the owner's own; defaults to `whose !== "other"` (the app passes its guess for unset ones). */
  mine?: (it: Item) => boolean;
};

/**
 * The reflection prompts for a day: at most one about something that keeps happening (the same event on three or more
 * days of the last five weeks, the latest in the last eight days), then recent events (and finished priority tasks) from
 * the last week that have no notes, nothing written in them, and are the owner's own. Newest first.
 */
export function reflectPrompts(items: Item[], o: Opts): Prompt[] {
  const td = o.today, skip = o.skip || {}, max = o.max ?? 3;
  const title = o.title || ((i: Item) => String(i.text || ""));
  const vis = o.vis || ((i: Item) => !i.deleted_at && !i.archived);
  const asked = (k: string) => !!skip[k] && skip[k] > td;
  const past = (d: string) => d < td || (!!o.withToday && d === td);
  const pname = (id: string) => { const p = o.people.find((x) => x.id === id); return p ? firstName(p.name) : ""; };
  const live = items.filter((i) => vis(i) && !i.sensitive);
  const noted = new Set<string>();
  live.forEach((i) => { if (i.kind === "note") (i.events || []).forEach((e) => noted.add(e)); });
  const mine = o.mine || ((i: Item) => i.whose !== "other");
  const evs = live.filter((i) => i.kind === "event" && i.date && past(i.date) && mine(i));
  const out: Prompt[] = [];

  // something that keeps happening
  const groups = new Map<string, Item[]>();
  evs.filter((i) => daysBetween(i.date!, td) <= 35).forEach((i) => {
    const k = norm(title(i)); if (k.length < 3) return;
    groups.set(k, [...(groups.get(k) || []), i]);
  });
  const pats = [...groups.entries()].map(([k, L]) => {
    const days = [...new Set(L.map((i) => i.date!))].sort();
    return { k, L, days, last: days[days.length - 1] };
  }).filter((g) => g.days.length >= 3 && daysBetween(g.last, td) <= 8 && !asked("pat:" + g.k))
    .sort((a, b) => b.days.length - a.days.length || b.last.localeCompare(a.last));
  const inPat = new Set<string>();
  if (pats.length) {
    const g = pats[0], latest = g.L.find((i) => i.date === g.last)!;
    const wd = new Set(g.days.map((d) => pd(d).getDay()));
    const weekly = wd.size === 1 && g.days.slice(1).every((d, n) => daysBetween(g.days[n], d) === 7);
    const freq = wd.size === 1
      ? (weekly ? "the last " + g.days.length + " " + WD[pd(g.last).getDay()] + "s" : g.days.length + " " + WD[pd(g.last).getDay()] + "s this past month")
      : g.days.length + " times this past month";
    const people = [...new Set(g.L.flatMap((i) => i.people || []))];
    out.push({
      key: "pat:" + g.k, type: "pat", date: g.last, ids: g.L.map((i) => i.id), people,
      q: title(latest) + ", " + freq + ". What do you like most about it?",
      sub: "Goes in the notes of the latest one, " + whenWords(g.last, td).replace(/^on /, ""),
      placeholder: "A few words…",
      label: title(latest), meta: cap(freq), ask: "What do you like most about it?",
    });
    g.L.forEach((i) => inPat.add(i.id));
  }

  // recent things with nothing written about them
  const recent = live.filter((i) => i.date && past(i.date) && daysBetween(i.date, td) <= 7 && !noted.has(i.id) && blank(i.detail) && !i.transcript && mine(i)
    && (i.kind === "event" || (i.kind === "task" && i.status === "done" && i.star)) && !inPat.has(i.id) && !asked("ev:" + i.id))
    .sort((a, b) => b.date!.localeCompare(a.date!) || String(b.time || "").localeCompare(String(a.time || "")));
  for (const i of recent) {
    if (out.length >= max) break;
    const t = title(i), when = whenWords(i.date!, td), names = (i.people || []).map(pname).filter(Boolean);
    const named = names.filter((n) => !norm(t).split(" ").includes(norm(n)));
    let q: string, sub: string, ph = "A few words…", ask = "How was it?", meta = cap(when.replace(/^on /, ""));
    if (i.kind === "task") { q = "You finished " + t + " " + when + ". How did it go?"; sub = "Goes in the task's notes"; ask = "How did it go?"; meta = "Finished " + when.replace(/^on /, ""); }
    else if (!names.length) { q = "How was " + t + " " + when + ", and who was there?"; sub = "Goes in the event's notes; people you name are linked"; ph = "How it went, who was there…"; ask = "How was it, and who was there?"; }
    else { q = "How was " + t + (named.length ? " with " + named.slice(0, 2).join(" and ") : "") + " " + when + "?"; sub = "Goes in the event's notes"; if (named.length) meta += " · with " + named.slice(0, 2).join(" and "); }
    out.push({ key: "ev:" + i.id, type: "ev", date: i.date!, ids: [i.id], people: i.people || [], q, sub, placeholder: ph, label: t, meta, ask });
  }
  return out.slice(0, max);
}

/**
 * The day's set of prompts. The first time a day (and mode) is shown, up to `max` prompts are picked from the pool and
 * kept; after that only the picked ones that are still unanswered show, so answering or Not Now never pulls in the next
 * one and the count only goes down. `fresh`: a new pick the caller should keep (owner, 2026-12-08: "the 'reflect' says 3 but they just keep going").
 */
export function dayPrompts(pool: Prompt[], picked: string[] | undefined, max = REFLECT_LIST): { picked: string[]; prompts: Prompt[]; fresh: boolean } {
  if (Array.isArray(picked)) return { picked, prompts: pool.filter((p) => picked.includes(p.key)), fresh: false };
  const prompts = pool.slice(0, max); // nothing to ask yet (or the data hasn't loaded): pick nothing, try again later
  return { picked: prompts.map((p) => p.key), prompts, fresh: prompts.length > 0 };
}

/** The text an answer adds to an item's notes: kept apart from what was there, with the day it was written. */
export function appendReflection(detail: string | undefined, answer: string, today: string): string {
  const a = String(answer || "").trim(); if (!a) return String(detail || "");
  const d = pd(today), stamp = "*Reflection, " + MN[d.getMonth()] + " " + d.getDate() + ":* ";
  const old = String(detail || "").trim();
  return (old ? old + "\n\n" : "") + stamp + a;
}

/** A short note title for an answer about something that keeps happening (at most 60 characters). */
export const patternTitle = (t: string) => { const s = "What I like about " + String(t || "").trim(); return s.length > 60 ? s.slice(0, 57).trimEnd() + "…" : s; };

/** One line for the morning notification and the page's header: "3 events · 5 tasks · 2 new in Inbox". */
export function summaryLine(n: { events: number; tasks: number; inbox: number }): string {
  const bit = (k: number, one: string, many: string) => (k ? k + " " + (k === 1 ? one : many) : "");
  return [bit(n.events, "event", "events"), bit(n.tasks, "task", "tasks"), n.inbox ? n.inbox + " new in Inbox" : ""].filter(Boolean).join(" · ") || "A clear day";
}

/* ---------- Start the Day as one list and one button (owner, 2026-12-29: "There should be a single click to start the day once
   I've chosen or confirmed the things I wanna bring in") ----------
   What's new is open first; the other parts are folded and optional. The pinned button is Start the Day the whole time, never
   "Next". It replaced the numbered steps of 2026-12-15. */
export type StartStep = "new" | "carry" | "plan" | "ref";
export const STEP_LABEL: Record<StartStep, string> = { new: "Bring in what's new", carry: "Close yesterday", plan: "Plan today", ref: "Reflect" };

/** The parts this morning has, in order: what's new, yesterday (only when it wasn't closed), today's plan, reflect (only when on
 *  and there is something to reflect on). */
export function startSteps(o: { carry: boolean; reflect: boolean }): StartStep[] {
  return ["new", o.carry && "carry", "plan", o.reflect && "ref"].filter(Boolean) as StartStep[];
}

/** The open part: the one picked on this page if it still exists, else what's new while anything is left to decide, else today's
 *  plan. Yesterday and Reflect never open by themselves: they would look like more to get through. */
export function currentStep(steps: StartStep[], picked: StartStep | null | undefined, newLeft: number): StartStep {
  if (picked && steps.includes(picked)) return picked;
  return newLeft > 0 ? "new" : "plan";
}

/** The line beside the Start the Day button: what pressing it now does with anything not decided. */
export function startHint(newLeft: number, looking = false): string {
  if (newLeft > 0) return newLeft === 1 ? "1 not decided yet; it waits in the Inbox" : newLeft + " not decided yet; they wait in the Inbox";
  return looking ? "Still looking for anything new…" : "All set. The rest is optional.";
}

/* ---------- Close the Day, the same way (owner, 2026-12-29: "Yes please" to simplifying it like Start the Day) ----------
   Tasks still open come first; how it went, Reflect and Tomorrow are folded and optional; Close the Day is pinned throughout. */
export type CloseStep = "open" | "how" | "ref" | "tom";
export const CLOSE_LABEL: Record<CloseStep, string> = { open: "Still open", how: "How today went", ref: "Reflect", tom: "Set up tomorrow" };

/** The parts this evening has, in order, leaving out what is switched off (or, for Reflect, has nothing to pick from). */
export function closeSteps(o: Record<CloseStep, boolean>): CloseStep[] {
  return (["open", "how", "ref", "tom"] as CloseStep[]).filter(s => o[s]);
}

/** The open part: the one picked, else tasks still open while there are any, else how today went. Null when neither applies (the
 *  rest stays folded). */
export function closeStep(steps: CloseStep[], picked: CloseStep | null | undefined, openLeft: number): CloseStep | null {
  if (picked && steps.includes(picked)) return picked;
  if (openLeft > 0 && steps.includes("open")) return "open";
  return steps.includes("how") ? "how" : null;
}

/** The line beside the Close the Day button: what pressing it now does with tasks still open. */
export function closeHint(openLeft: number): string {
  return openLeft > 0 ? (openLeft === 1 ? "1 task still open; it carries over" : openLeft + " tasks still open; they carry over") : "All set. The rest is optional.";
}

/** Morning before 2 PM and the review not marked done today: Today's attention row offers it. */
export const reviewDue = (doneOn: string | undefined, today: string, hour: number) => doneOn !== today && hour >= 4 && hour < 14;

/** Evening from 5 PM until the day is closed: Today's attention row offers Close the Day. */
export const closeDue = (closedOn: string | undefined, today: string, hour: number) => closedOn !== today && hour >= 17;

/** Opens the review: what a notification tap (and `?open=morning-review`) calls. */
export function open() { if (location.hash !== "#morning") location.hash = "#morning"; }
/** Opens Close the Day: what the evening notification tap calls. */
export function openClose() { if (location.hash !== "#evening") location.hash = "#evening"; }

/** On load: `?open=morning-review` becomes `#morning`, `?open=close-the-day` becomes `#evening` (and leaves the address clean). */
export function takeOpenParam(): boolean {
  try {
    const u = new URL(location.href);
    const to = ({ "morning-review": "#morning", "close-the-day": "#evening" } as Record<string, string>)[u.searchParams.get("open") || ""];
    if (!to) return false;
    // only a notification tap uses this address: the page says so (app.js mrFrom)
    try { sessionStorage.setItem("st-from", JSON.stringify({ view: to.slice(1), at: Date.now() })); } catch { /* private mode */ }
    u.searchParams.delete("open"); u.hash = to;
    history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
    return true;
  } catch { return false; }
}

/** The sections of each review that can be switched off in Settings › Planning (synced `bj_review`, JSON). The sweep's
 *  "New to bring in" is the minimum and always shows (owner: "the minimum should be basically an inbox for a sweep"). */
export const SECTIONS = {
  start: [["today", "Today's events"], ["due", "Tasks due"], ["prio", "Top priorities"], ["int", "Intention"], ["carry", "Yesterday, when it wasn't closed"]],
  close: [["how", "How the intention went"], ["done", "What got done"], ["open", "Tasks still open"], ["tom", "Set up tomorrow"]],
} as const;
export type ReviewCfg = { start: Record<string, boolean>; close: Record<string, boolean> };
export function reviewCfg(raw: unknown): ReviewCfg {
  let o: Record<string, Record<string, unknown>> = {};
  try { o = typeof raw === "string" ? JSON.parse(raw) || {} : {}; } catch { o = {}; }
  const pick = (k: keyof typeof SECTIONS) => Object.fromEntries(SECTIONS[k].map(([s]) => [s, !(o[k] && o[k][s] === false)]));
  return { start: pick("start"), close: pick("close") };
}

/* ---------- the day reviews out in the open (owner, 2026-12-07: "need the review out into the open", like Akiflow's rituals) ----------
   Start the Day and Close the Day show in a small box at the foot of the sidebar and as a strip at the top of Today. */
export type RitualState = "due" | "done" | "later" | "missed";
export type Rituals = { start: RitualState; close: RitualState; week: RitualState; lead: "start" | "close" | "week" | null };
/** Where each review stands: due (offered now), done, later (not yet its time) or missed (the morning passed). `lead` is the one
 *  Today's strip offers in full; with none, the strip is one quiet line. Same hours as reviewDue and closeDue. Plan the Week
 *  (owner, 2026-12-07) is due on Sunday, the first day of his week, until it is done that week, and also any later day of a
 *  week it was skipped; it leads only when neither day review is due. */
export function rituals(day: { done?: unknown; closed?: unknown } | undefined, hour: number, wk?: { dow: number; done: boolean }): Rituals {
  const d = day || {};
  const start: RitualState = d.done ? "done" : hour >= 4 && hour < 14 ? "due" : hour < 4 ? "later" : "missed";
  const close: RitualState = d.closed ? "done" : hour >= 17 ? "due" : "later";
  const week: RitualState = !wk ? "later" : wk.done ? "done" : wk.dow === 0 ? (hour >= 4 ? "due" : "later") : "missed";
  return { start, close, week, lead: start === "due" ? "start" : close === "due" ? "close" : week === "due" ? "week" : null };
}

/** Rate the day (owner, 2026-12-07): four words, no numbers. */
export const RATINGS = [["rough", "Rough"], ["meh", "Meh"], ["good", "Good"], ["great", "Great"]] as const;
export const ratingLabel = (v: unknown) => (RATINGS.find(([k]) => k === v) || [, ""])[1] as string;

/** Each rated day of a year, for the Year page's "How it went" tints (owner, 2026-12-08). The Day note's `rating` wins over the
 *  morning record's `rate` (the same answer, kept in both places); anything not one of the four words is left out. */
export function yearRatings(
  year: string | number,
  notes: { date?: string; rating?: unknown; dayNote?: unknown; deleted_at?: unknown }[],
  days: Record<string, { rate?: unknown } | undefined>,
): Map<string, string> {
  const y = String(year) + "-", out = new Map<string, string>(), ok = (v: unknown) => !!ratingLabel(v);
  for (const [d, m] of Object.entries(days || {})) if (d.startsWith(y) && m && ok(m.rate)) out.set(d, String(m.rate));
  for (const n of notes || []) {
    const d = String(n.date || "").slice(0, 10);
    if (n.dayNote && !n.deleted_at && d.startsWith(y) && ok(n.rating)) out.set(d, String(n.rating));
  }
  return out;
}

/** Start the Day leads with yesterday when it wasn't closed (owner, 2026-12-07, after Akiflow): only when yesterday was used
 *  (started, an intention, or something still open from it or before) and not closed or skipped. */
export function carryDue(y: { done?: unknown; closed?: unknown; intention?: string } | undefined, openBefore: number): boolean {
  const d = y || {};
  return !d.closed && (!!d.done || !!d.intention || openBefore > 0);
}

/* The Day note: one note per day, shown at the top of Today (owner, 2026-12-07, after Capacities' daily note). What he writes is
   the body; Close the Day keeps its "How it went" part as the last section, so editing the body never touches it. */
const HOW_HEAD = "**How it went**";
const HOW_RE = /\n*\*\*How it went\*\*\n[\s\S]*$/;
/** The note's text in two parts: what the owner wrote, and the "How it went" section Close the Day wrote (or ""). */
export function splitDayNote(detail: string | undefined): { body: string; how: string } {
  const s = String(detail || ""), m = s.match(HOW_RE);
  if (!m) return { body: s.trim(), how: "" };
  return { body: s.slice(0, m.index).trim(), how: m[0].replace(/^\n*\*\*How it went\*\*\n/, "").trim() };
}
/** Puts the two parts back together (an empty part is left out). */
export function joinDayNote(body: string, how: string): string {
  const b = String(body || "").trim(), h = String(how || "").trim();
  return h ? (b ? b + "\n\n" : "") + HOW_HEAD + "\n" + h : b;
}
/** The words Close the Day keeps about the day: the intention and how it went, then the owner's line. */
export function howText(o: { intention?: string; how?: string; howNote?: string; rate?: string }): string {
  const hw = ({ good: "went well", partly: "went partly", no: "didn't really happen" } as Record<string, string>)[o.how || ""] || "";
  return [ratingLabel(o.rate) ? "Rated " + ratingLabel(o.rate) + "." : "", o.intention ? "Intention: " + o.intention + (hw ? " (" + hw + ")" : "") : "", String(o.howNote || "").trim()].filter(Boolean).join("\n\n");
}
/** The lines added since the last save, so processing reads only what is new (the rest was read already). */
export function addedText(before: string, after: string): string {
  const old = new Set(String(before || "").split("\n").map((l) => l.trim()).filter(Boolean));
  return String(after || "").split("\n").filter((l) => l.trim() && !old.has(l.trim())).join("\n").trim();
}

/** "Skip the Rest" in a Reflect list: every shown thing not picked, with the day it may be asked again (a pattern in 60 days,
 *  anything else in 30, by when it is too old to be asked about anyway). */
export function skipRest(shown: Prompt[], picked: string[], today: string): Skip {
  const out: Skip = {};
  shown.forEach((p) => { if (!picked.includes(p.key)) out[p.key] = addDays(today, p.type === "pat" ? 60 : 30); });
  return out;
}
