/*
  Suggestions on a record (owner, 2026-12-06: "I really like the suggestions at the top of person records… incorporating that
  throughout the app, making suggestions for updating data right in the app with quick click options. Events, tasks, docs";
  2026-12-07 he chose: what was already found and not answered, plus a few new rules, with no AI call when a record opens).

  A task, event, note, document or person page shows a quiet Suggested box at the top. What goes in it:
  - **Waiting elsewhere** (app.js gathers these): Inbox proposals aimed at this record (updates read from notes, a document's
    people and tags), and every review sweep row about it (task moves, links, event times, things the daily scan found).
    Answering on the record answers it there too, because it is the same proposal or the same sweep row.
  - **Own rules** (`ownRules`, here): a loose-end task (overdue or moved three or more times), known people named in the text
    but not linked, photos taken during an event and not attached anywhere, a recent event with nothing written, and an event
    that happens during a trip or other umbrella event but isn't Part of it yet.

  `pick` orders them and keeps a few. "Not Now" hides one for 30 days and "Not Right" for good; both are stored by the app under
  the suggestion's key (the same `ign` / `skip` maps the sweeps use).
  Pure functions only; app.js gathers, draws and runs the buttons (window.tabulaRecSuggest, `RS` in app.js).
*/

export type Source = "prop" | "rule" | "sweep";

/** one suggestion as the box shows it; `acts` are button ids and labels, the app maps ids to what they do */
export interface Sug {
  key: string;
  source: Source;
  title: string;
  why: string;
  acts: { id: string; label: string; primary?: boolean }[];
  /** the quiet link at the end: "Not Now" (30 days) or "Not Right" (never again) */
  no: "later" | "never";
  noLabel?: string;
  /** a box for a line of text (How did it go?) */
  input?: string;
  /** ids the app needs to run it: people to link, photos to attach */
  ids?: string[];
}

export interface RuleItem {
  id: string;
  kind: string;
  text: string;
  detail?: string;
  date?: string;
  /** "9:30 AM" or "13:00" */
  time?: string;
  /** an event's end time, if known */
  endTime?: string;
  status?: string;
  /** next, waiting, someday */
  list?: string;
  /** the last day a task's due covers (tday in app.js), "" for none */
  dueDay?: string;
  /** times moved, less the moves already settled (carriedN - carryAck) */
  moved?: number;
  people?: string[];
  summary?: string;
  transcript?: string;
  /** the event this one is Part of, if any */
  within?: string;
}

export interface RuleInput {
  it: RuleItem;
  today: string;
  /** known people named in the item's title and text (findPeople in app.js), with display names */
  named?: { id: string; name: string }[];
  /** photos attached to nothing, with when they were taken (YYYY-MM-DDTHH:MM) */
  photos?: { id: string; taken?: string }[];
  /** how many other events share this event's day */
  sameDayEvents?: number;
  /** how many images this item already has */
  imgCount?: number;
  /** for an event that is part of nothing: the umbrella whose days hold it (src/nest.ts umbrellaFor) */
  umbrella?: { id: string; name: string } | null;
  /** an event whose title gives its last day while the event has none (src/nest.ts titleSpan); `label` is that day in words */
  span?: { end: string; title: string; label: string } | null;
  /** for a note or task linked to no event: the trip it is about (src/nest.ts tripFor) */
  trip?: { id: string; name: string } | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "9:30 AM", "9:30am", "13:00", "9 AM" → minutes after midnight, or null */
export function toMin(t: string | undefined): number | null {
  const m = String(t || "").trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m?\.?/i) || String(t || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  let h = +m[1];
  const mi = m[2] ? +m[2] : 0;
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
  } else if (h > 23) return null;
  if (mi > 59) return null;
  return h * 60 + mi;
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 864e5);

/** photos taken during an event: with a time, from 30 minutes before it starts to an hour after it ends (or 3 hours after it
    starts); without a time, any time that day, but only when it is the day's only event */
export function photosDuring(ev: Pick<RuleItem, "date" | "time" | "endTime">, photos: { id: string; taken?: string }[], sameDayEvents = 0): string[] {
  const d = String(ev.date || "");
  if (!DAY.test(d)) return [];
  const st = toMin(ev.time), en = toMin(ev.endTime);
  return photos.filter((p) => {
    const tk = String(p.taken || "");
    if (tk.slice(0, 10) !== d) return false;
    if (st === null) return sameDayEvents === 0;
    const m = toMin(tk.slice(11, 16));
    if (m === null) return false;
    const end = en !== null && en > st ? en : st + 180;
    return m >= st - 30 && m <= end + 60;
  }).map((p) => p.id);
}

const listNames = (n: string[]) => (n.length <= 2 ? n.join(" and ") : n.slice(0, -1).join(", ") + " and " + n[n.length - 1]);

/** the suggestions worked out from the record itself, no AI */
export function ownRules(inp: RuleInput): Sug[] {
  const { it, today } = inp, out: Sug[] = [];
  const open = (it.status || "open") === "open";
  /* a loose end: the weekly review's rule (an open next action, overdue or moved 3+ times) */
  if (it.kind === "task" && open && (it.list || "next") === "next") {
    const late = !!it.dueDay && it.dueDay < today, moved = it.moved || 0;
    if (late || moved >= 3) {
      out.push({
        key: "rs|loose|" + it.id,
        source: "rule",
        title: moved >= 3 ? `Moved ${moved} times. Park it?` : "Overdue. Still doing it?",
        why: late ? "Overdue since " + it.dueDay : "Never done on the day it was moved to",
        acts: [
          ...(moved >= 3 ? [] : [{ id: "today", label: "Do Today", primary: true }]),
          { id: "some", label: "Someday" },
          { id: "nextweek", label: "Next Week" },
          { id: "drop", label: "Drop" },
        ],
        no: "later",
      });
    }
  }
  /* known people named in the text but not on the item */
  const linked = new Set(it.people || []);
  const named = (inp.named || []).filter((p) => !linked.has(p.id));
  if (named.length) {
    const names = named.slice(0, 4).map((p) => p.name);
    out.push({
      key: "rs|ppl|" + it.id + "|" + named.map((p) => p.id).sort().join(","),
      source: "rule",
      title: named.length === 1 ? `Add ${names[0]}?` : `Add ${listNames(names)}?`,
      why: "Named in it · already in your people",
      acts: [{ id: "people", label: named.length === 1 ? "Add" : named.length === 2 ? "Add Both" : "Add All", primary: true }],
      no: "never",
      ids: named.map((p) => p.id),
    });
  }
  /* about a trip but not linked to it (owner, 2026-12-27) */
  if (it.kind !== "event" && inp.trip && inp.trip.id) {
    out.push({
      key: "rs|trip|" + it.id + "|" + inp.trip.id,
      source: "rule",
      title: `Link to ${inp.trip.name}?`,
      why: "It is about that trip",
      acts: [{ id: "trip", label: "Link", primary: true }],
      no: "never",
      ids: [inp.trip.id],
    });
  }
  if (it.kind === "event") {
    if (inp.span) {
      out.push({
        key: "rs|span|" + it.id + "|" + inp.span.end,
        source: "rule",
        title: `Runs through ${inp.span.label}?`,
        why: "The title gives the dates, but the event is saved as one day",
        acts: [{ id: "span", label: "Set the Dates", primary: true }],
        no: "never",
      });
    }
    /* Part of: a trip or a weekend whose days hold it (owner, 2026-12-17: travel days and outings sit under the Florida trip) */
    const u = inp.umbrella;
    if (!it.within && u && u.id && u.id !== it.id) {
      out.push({
        key: "rs|nest|" + it.id + "|" + u.id,
        source: "rule",
        title: `Part of ${u.name}?`,
        why: "Happens during it",
        acts: [{ id: "nest", label: "Add", primary: true }],
        no: "never",
        ids: [u.id],
      });
    }
    /* photos taken during it that sit in Images, attached to nothing */
    const ph = photosDuring(it, inp.photos || [], inp.sameDayEvents || 0);
    if (ph.length) {
      out.push({
        key: "rs|ph|" + it.id + "|" + ph.slice().sort().join(","),
        source: "rule",
        title: `Attach ${ph.length === 1 ? "a photo" : ph.length + " photos"} taken during it`,
        why: it.time ? "Taken around " + it.time + (it.endTime ? " to " + it.endTime : "") : "Taken that day, the only event on it",
        acts: [{ id: "photos", label: "Attach", primary: true }],
        no: "never",
        noLabel: "Not These",
        ids: ph,
      });
    }
    /* a recent event with nothing written: the morning review's reflection prompt, on the event itself */
    const ago = it.date && DAY.test(it.date) ? dayDiff(today, it.date) : -1;
    if (ago >= 1 && ago <= 14 && !String(it.detail || "").trim() && !it.summary && !it.transcript) {
      out.push({
        key: "rs|how|" + it.id,
        source: "rule",
        title: "How did it go?",
        why: "Nothing written yet",
        acts: [{ id: "write", label: "Save" }],
        input: "A line about it",
        no: "later",
      });
    }
  }
  return out;
}

const RANK: Record<Source, number> = { prop: 0, rule: 1, sweep: 2 };

/** order (Inbox proposals, then rules, then sweeps), drop repeats by key and hidden ones; `hidden` says if a key is answered */
export function pick(all: Sug[], hidden: (key: string) => boolean): Sug[] {
  const seen = new Set<string>();
  return all
    .filter((s) => s && s.key && !hidden(s.key) && !seen.has(s.key) && (seen.add(s.key), true))
    .map((s, n) => ({ s, n }))
    .sort((a, b) => RANK[a.s.source] - RANK[b.s.source] || a.n - b.n)
    .map((x) => x.s);
}

/** a sweep row's title often repeats the record's own title in quotes ("“Call the plumber”"): on the record, say what the
    sweep says instead */
export function sweepWords(rowTitle: string, rowSub: string, ownTitle: string, sweepTitle: string): { title: string; why: string } {
  const t = String(rowTitle || "").trim(), own = String(ownTitle || "").trim().toLowerCase();
  const q = t.match(/^[“"]([^“”"]+)[”"]$/), bare = q ? q[1].replace(/…$/, "").trim().toLowerCase() : "";
  const self = !!own && !!bare && (own.startsWith(bare) || bare.startsWith(own));
  return self ? { title: rowSub || sweepTitle, why: sweepTitle } : { title: t, why: rowSub || sweepTitle };
}
