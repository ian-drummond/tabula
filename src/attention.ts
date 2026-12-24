/*
  "Needs your attention" on Today, the daily priority cap, and the Waiting for follow-up rule. Pure functions, no
  document or storage access, so they are easy to test. The legacy app gets this as `window.tabulaAttention`.
*/

export const DEFAULT_PRIORITY_CAP = 3;
export const FOLLOW_UP_DAYS = 7;
export const SWEEP_STALE_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface WaitingLike {
  kind?: string;
  status?: string;
  list?: string;
  due?: string | null;
  date?: string;
  updated?: number;
  created?: number;
  people?: string[];
}

const isOpenTask = (i: WaitingLike) => i.kind === "task" && (i.status || "open") === "open";
export const isWaiting = (i: WaitingLike) => isOpenTask(i) && i.list === "waiting";

/** The day the owner last touched a waiting item (edit, Chased, or creation); undefined when unknown. */
function touchedMs(i: WaitingLike): number | undefined {
  return i.updated || i.created || undefined;
}

/** Follow up when the check-back day has come, or the item has been untouched for 7 days. `today` is YYYY-MM-DD. */
export function needsFollowUp(i: WaitingLike, today: string, nowMs: number): boolean {
  if (!isWaiting(i)) return false;
  const due = i.due || i.date || "";
  if (due && due <= today) return true;
  const t = touchedMs(i);
  return t !== undefined && nowMs - t >= FOLLOW_UP_DAYS * DAY_MS;
}

/** The daily cap from the setting (a whole number from 1 to 12), else the default. */
export function priorityCap(setting: unknown): number {
  const n = Math.floor(Number(setting));
  return Number.isFinite(n) && n >= 1 && n <= 12 ? n : DEFAULT_PRIORITY_CAP;
}

/** The gentle toast for marking one more priority; null while at or under the cap. */
export function priorityToast(count: number, cap: number): string | null {
  return count > cap ? `That's ${count} priorities for today; the limit is ${cap}` : null;
}

export function priorityMeter(count: number, cap: number): string {
  return `${count} of ${cap} ${cap === 1 ? "priority" : "priorities"}`;
}

/** A person's tasks split in two: tasks on your own lists, and tasks on the Waiting for list that name them. */
export function splitPersonTasks<T extends WaitingLike>(items: T[], personId: string) {
  const mine = items.filter((i) => isOpenTask(i) && (i.people || []).includes(personId));
  return {
    onYourList: mine.filter((i) => i.list !== "waiting"),
    waitingOnThem: mine.filter((i) => i.list === "waiting"),
  };
}

export interface AttentionInput {
  overdue: number;
  inbox: number;
  /** Inbox proposals created after the owner last opened the Inbox. */
  inboxNew: number;
  followUps: number;
  /** Open priorities on today, and the cap. */
  prioToday: number;
  cap: number;
  /** When the last sweep finished (ms); undefined or 0 when never. */
  lastSweepAt?: number;
  nowMs: number;
}

export interface AttentionTile {
  id: "overdue" | "inbox" | "followup" | "priorities";
  count?: number;
  title: string;
  detail: string;
  /** Only urgent and warn get a colour. */
  tone: "urgent" | "warn" | "";
  /** Where a click goes: a hash route. */
  go: string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function attentionTiles(a: AttentionInput): AttentionTile[] {
  const t: AttentionTile[] = [];
  if (a.overdue > 0)
    t.push({ id: "overdue", count: a.overdue, title: "Overdue", detail: plural(a.overdue, "task is", "tasks are") + " past due", tone: "urgent", go: "list:overdue" });
  if (a.inbox > 0)
    t.push({
      id: "inbox", count: a.inbox, title: "Inbox to sort",
      detail: a.inboxNew > 0 ? `${a.inboxNew} new since you looked` : "Nothing new since you looked",
      tone: "", go: "review",
    });
  if (a.followUps > 0)
    t.push({ id: "followup", count: a.followUps, title: "Follow up", detail: "Waiting for items due or quiet for 7 days", tone: "warn", go: "list:lwait" });
  if (a.prioToday > a.cap)
    t.push({ id: "priorities", count: a.prioToday, title: "Too many priorities", detail: `${a.prioToday} marked; the limit is ${a.cap}`, tone: "warn", go: "list:prio" });
  /* No sweep tile (owner, 2026-12-06): "sweep is due" is not something that needs attention, and the tile opened the
     Sweeps settings page instead of sweeping. The refresh button on the Sweeps line shows it instead (sweepDue). */
  return t;
}

/** True when the last sweep is over a day old, or never ran: the Sweeps line's refresh button turns orange. */
export function sweepDue(lastSweepAt: number | undefined, nowMs: number): boolean {
  return !lastSweepAt || nowMs - lastSweepAt > SWEEP_STALE_MS;
}

/** How often the app sweeps by itself while it is open (calendars, then mail). */
export const BG_SWEEP_MS = 45 * 60e3;
/** True when a background sweep may run: the last one was 45 minutes ago or more, or never. */
export const bgSweepDue = (lastAt: number | null | undefined, nowMs: number): boolean => !lastAt || nowMs - lastAt >= BG_SWEEP_MS;

export type SweepRecord = { at: number; n?: number | null };
/** The sweep record to show: whichever of the two ran last. A record read from the database (at start, on return to the
 *  app, or from another device) never replaces a newer sweep this device has already run (owner, 2026-12-07: "I have
 *  done a sweep very recently, why does it say last one 12 hours ago?"). */
export function newerSweep(cur: SweepRecord | null | undefined, got: unknown): SweepRecord | null {
  const g = got as SweepRecord | null | undefined;
  const ok = !!g && typeof g.at === "number" && isFinite(g.at);
  if (!ok) return cur || null;
  if (!cur || !(cur.at >= g!.at)) return { at: g!.at, n: g!.n ?? null };
  return cur;
}
