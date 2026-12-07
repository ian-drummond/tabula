// The Timeline layout of the related-items view (docs/product/plan-person-timeline.md). A person's page opens on it, so the
// person reads as a story: what is coming up, a Today line, then the past under year and month headings. This module only
// decides what goes on the rail and in what order; the legacy app draws the rows (`itemRow`) and passes in its own date rules.

export interface TLItem {
  id: string;
  kind?: string;
  date?: string;
  text?: string;
  detail?: string;
  people?: string[];
  [k: string]: unknown;
}

/** one organization in a person's history (`orgsOf` in app.js); start and end are "YYYY", "YYYY-MM-DD" or "" */
export interface TLOrg {
  name?: string;
  role?: string;
  rel?: string;
  start?: string;
  end?: string;
}

export type TLEntry =
  | { type: "item"; item: TLItem; day: string; mention?: boolean; hl?: boolean; sub?: boolean }
  | { type: "milestone"; id: string; day: string; prec: "year" | "day"; text: string; sub?: boolean; hl?: boolean; mention?: undefined };

export type TLRow = { type: "year"; label: string } | { type: "month"; label: string; from?: string; to?: string } | { type: "today" } | TLEntry;

export interface TLOptions {
  today: string;
  /** the day an item sits on (app.js `tday`), "" when it has none */
  dayOf?: (it: TLItem) => string;
  /** an open task (app.js `isOpen`) */
  isOpen?: (it: TLItem) => boolean;
  /** newest first (default) or oldest first; Coming up is always soonest first */
  order?: "newest" | "oldest";
  /** how many past entries to show; the rest are counted in `more` */
  limit?: number;
  milestones?: TLEntry[];
  mentions?: TLItem[];
}

export interface TLResult {
  rows: TLRow[];
  upcoming: number;
  past: number;
  more: number;
}

export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = /^\d{4}-\d\d-\d\d/;

const defDay = (it: TLItem) => (DAY.test(String(it.date || "")) ? String(it.date).slice(0, 10) : "");

/** what is still ahead: events today or later, every open task (an overdue one is still owed, so it stays on top), and a task
 * parked for a later day (Someday, Waiting) that is not finished */
export function isUpcoming(it: TLItem, day: string, today: string, isOpen: (it: TLItem) => boolean): boolean {
  if (it.kind === "task") return isOpen(it) || (!!day && day > today && it.status !== "done" && it.status !== "dropped");
  if (it.kind === "event") return !!day && day >= today;
  return false;
}

/** every entry for one page, split into what is coming up (soonest first) and the past (in the asked order, undated last) */
export function splitEntries(items: TLItem[], o: TLOptions): { up: TLEntry[]; past: TLEntry[] } {
  const dayOf = o.dayOf || defDay;
  const isOpen = o.isOpen || ((it: TLItem) => it.kind === "task" && !it.status);
  const newest = o.order !== "oldest";
  const up: TLEntry[] = [];
  const past: TLEntry[] = [];
  const seen = new Set<string>();
  for (const it of items) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    const day = dayOf(it) || "";
    (isUpcoming(it, day, o.today, isOpen) ? up : past).push({ type: "item", item: it, day });
  }
  for (const it of o.mentions || []) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    past.push({ type: "item", item: it, day: dayOf(it) || "", mention: true });
  }
  for (const m of o.milestones || []) (m.day > o.today ? up : past).push(m);

  const asc = (a: TLEntry, b: TLEntry) => (a.day || "9999").localeCompare(b.day || "9999");
  up.sort(asc);
  // undated entries go last either way
  past.sort((a, b) => {
    if (!a.day || !b.day) return a.day ? -1 : b.day ? 1 : 0;
    return newest ? b.day.localeCompare(a.day) : a.day.localeCompare(b.day);
  });
  return { up, past };
}

/** the rail for one page: Coming up (soonest first), a Today line, then the past with year and month headings */
export function buildTimeline(items: TLItem[], o: TLOptions): TLResult {
  const limit = o.limit ?? 60;
  const { up, past } = splitEntries(items, o);

  const rows: TLRow[] = [];
  if (up.length) rows.push({ type: "month", label: "Coming up" }, ...up);
  if (up.length && past.length) rows.push({ type: "today" });
  const shown = past.slice(0, limit);
  let y = "",
    m = "";
  for (const e of shown) {
    const ey = e.day ? e.day.slice(0, 4) : "No date";
    const prec = e.type === "milestone" ? e.prec : e.item.datePrec;
    const em = e.day && prec !== "year" ? e.day.slice(5, 7) : "";
    if (ey !== y) {
      rows.push({ type: "year", label: ey });
      y = ey;
      m = "";
    }
    if (em && em !== m) {
      rows.push({ type: "month", label: MON[+em - 1] || "", from: e.day.slice(0, 7) + "-01", to: e.day.slice(0, 7) + "-31" });
      m = em;
    }
    if (!em) m = "";
    rows.push(e);
  }
  return { rows, upcoming: up.length, past: past.length, more: past.length - shown.length };
}

/** "2004" → a year; "2004-05-01" → that day; anything else → "" */
function normDay(s: string | undefined, end: boolean): { day: string; prec: "year" | "day" } | null {
  const v = String(s || "").trim();
  if (DAY.test(v)) return { day: v.slice(0, 10), prec: "day" };
  if (/^\d{4}$/.test(v)) return { day: v + (end ? "-12-31" : "-01-01"), prec: "year" };
  if (/^\d{4}-\d\d$/.test(v)) return { day: v + "-01", prec: "day" };
  return null;
}

/** a person's organization history as quiet entries on the rail: "Started at X · role" and "Left X" */
export function orgMilestones(orgs: TLOrg[]): TLEntry[] {
  const out: TLEntry[] = [];
  orgs.forEach((o, n) => {
    const name = String(o.name || "").trim();
    if (!name) return;
    const what = [o.role, o.rel].map((x) => String(x || "").trim()).filter(Boolean)[0] || "";
    const s = normDay(o.start, false);
    if (s) out.push({ type: "milestone", id: "ms" + n + "s", ...s, text: "Started at " + name + (what ? " · " + what : "") });
    const e = normDay(o.end, true);
    if (e) out.push({ type: "milestone", id: "ms" + n + "e", ...e, text: "Left " + name });
  });
  return out;
}

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** items that name the person (any of their name terms, as a whole word, 3 letters or more) but are not linked to them */
export function findMentions(
  items: TLItem[],
  personId: string,
  terms: string[],
  textOf: (it: TLItem) => string = (it) => (it.text || "") + " " + (it.detail || ""),
): TLItem[] {
  const ts = [...new Set(terms.map((t) => String(t || "").trim()).filter((t) => t.length >= 3))];
  if (!ts.length) return [];
  ts.sort((a, b) => b.length - a.length);
  const re = new RegExp("(^|[^A-Za-z0-9])(?:" + ts.map(reEsc).join("|") + ")(?![A-Za-z0-9])", "i");
  return items.filter((it) => !(it.people || []).includes(personId) && re.test(textOf(it)));
}

/** mentions are worth computing once per person and data version; the page redraws often (typing, hover, live sync) */
const cache = new Map<string, TLItem[]>();
export function mentionsCached(key: string, make: () => TLItem[]): TLItem[] {
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 20) cache.clear();
  const v = make();
  cache.set(key, v);
  return v;
}
