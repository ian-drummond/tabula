/*
  What the push function sends, worked out without any I/O so the app's tests (vitest) and the Deno function share it.

  - A task reminder: an open task with `remindAt` (milliseconds since 1970, an absolute moment) that has come, sent once per
    task and moment (key "r:<id>:<remindAt>"; snoozing sets a new moment, so a new key). One missed by more than 12 hours
    (the server was down, say) is skipped rather than sent late.
  - The morning notification: once a local day (key "m:<YYYY-MM-DD>"), at or after the owner's time, in their time zone,
    and not more than three hours late. It opens the morning review.
  - Close the Day: the same, in the evening (key "e:<YYYY-MM-DD>"), opening the evening review.
  - The badge: open tasks that are overdue or due today, the same tasks as the app's Overdue and Due today lists (a week or
    month task counts for every day of its period, like the app's dueOn()).
*/
export type Task = {
  id: string; kind?: string; text?: string; status?: string; list?: string; due?: string | null; dueKind?: string;
  monthly?: boolean; remindAt?: number | null; recur?: string | null; sensitive?: boolean; archived?: boolean; archivedAt?: unknown; date?: string;
};
export type Push = { key: string; title: string; body: string; tag: string; url: string; id?: string; recur?: boolean };

export const LATE_LIMIT_MS = 12 * 3600e3;
export const MORNING_WINDOW_MIN = 180;

const isYmd = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s);
const pd = (s: string) => { const [a, b, c] = s.split("-").map(Number); return new Date(Date.UTC(a, b - 1, c || 1)); };
const ymdU = (d: Date) => d.toISOString().slice(0, 10);

/** The last day a task's due covers (src/dates.ts effDay, for tasks): the day, the Saturday of its week, the month's last day. */
export function dueEnd(t: Task): string {
  const raw = String(t.due || "").slice(0, 10);
  if (!isYmd(raw)) return "";
  const kind = t.dueKind === "week" || t.dueKind === "month" ? t.dueKind : t.monthly ? "month" : "day";
  const d = pd(raw);
  if (kind === "week") { d.setUTCDate(d.getUTCDate() - d.getUTCDay() + 6); return ymdU(d); }
  if (kind === "month") return ymdU(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
  return raw;
}

export const isOpenTask = (t: Task) => (t.kind || "task") === "task" && (t.status || "open") === "open" && !t.archived && !t.archivedAt;

/** The first day a task's due covers (src/dates.ts dueFrom, for tasks): the day, the Sunday its week starts, the month's 1st. */
export function dueStart(t: Task): string {
  const raw = String(t.due || "").slice(0, 10);
  if (!isYmd(raw)) return "";
  const kind = t.dueKind === "week" || t.dueKind === "month" ? t.dueKind : t.monthly ? "month" : "day";
  const d = pd(raw);
  if (kind === "week") { d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return ymdU(d); }
  if (kind === "month") return raw.slice(0, 8) + "01";
  return raw;
}

/** Overdue or due today: the app icon's badge. The same tasks as the app's Overdue and Due today lists, so a week or month
    task counts from its period's first day (Someday tasks left out, as the app does). */
export function badgeCount(tasks: Task[], today: string): number {
  let n = 0;
  for (const t of tasks) { if (!isOpenTask(t) || t.list === "someday") continue; const s = dueStart(t); if (s && s <= today) n++; }
  return n;
}

/** A task's title as a notification shows it: a sensitive task says only that something is due. */
export const pushTitle = (t: Task) => (t.sensitive ? "A private task" : String(t.text || "").trim().slice(0, 120) || "A task");

/** The reminders that are due now and not yet sent. */
export function dueReminders(tasks: Task[], now: number, sent: Set<string>): Push[] {
  const out: Push[] = [];
  for (const t of tasks) {
    const at = Number(t.remindAt);
    if (!isOpenTask(t) || !isFinite(at) || at <= 0 || at > now || now - at > LATE_LIMIT_MS) continue;
    const key = `r:${t.id}:${at}`;
    if (sent.has(key)) continue;
    out.push({ key, id: t.id, recur: !!t.recur, title: pushTitle(t), body: "Task reminder. Tap to open it.", tag: "task-" + t.id, url: "/#item:" + encodeURIComponent(t.id) });
  }
  return out;
}

/** The local date and minutes past midnight of a moment in a time zone (a bad zone falls back to UTC). */
export function localParts(now: number, tz: string): { day: string; min: number } {
  let f: Intl.DateTimeFormat;
  try { f = new Intl.DateTimeFormat("en-CA", { timeZone: tz || "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
  catch { f = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(now))) p[x.type] = x.value;
  return { day: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + +p.minute };
}

/** "07:30" → 450; anything else (off, empty, nonsense) → null. */
export function clockMin(s: unknown): number | null {
  const m = typeof s === "string" && /^(\d{1,2}):(\d\d)$/.exec(s.trim());
  if (!m) return null;
  const h = +m[1], mi = +m[2];
  return h < 24 && mi < 60 ? h * 60 + mi : null;
}

/** A daily notification's key if it is due now, else null: "m:<day>" for the morning review, "e:<day>" for Close the Day. */
export function morningDue(time: unknown, tz: string, now: number, sent: Set<string>, prefix = "m"): string | null {
  const at = clockMin(time);
  if (at === null) return null;
  const { day, min } = localParts(now, tz);
  if (min < at || min - at > MORNING_WINDOW_MIN) return null;
  const key = prefix + ":" + day;
  return sent.has(key) ? null : key;
}
export const eveningDue = (time: unknown, tz: string, now: number, sent: Set<string>) => morningDue(time, tz, now, sent, "e");

/** Open tasks due today (or the last day of their week or month): what is still open when the day closes. */
export function openToday(tasks: Task[], today: string): number {
  return tasks.filter((t) => isOpenTask(t) && t.list !== "someday" && dueEnd(t) === today).length;
}

/** Close the Day's line, saying what a tap opens: "3 tasks still open · 2 events tomorrow. Tap to close the day." */
export function eveningBody(c: { open: number; tomorrow: number }): string {
  const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const parts = [c.open ? pl(c.open, "task") + " still open" : "", c.tomorrow ? pl(c.tomorrow, "event") + " tomorrow" : ""].filter(Boolean);
  return (parts.length ? parts.join(" · ") + "." : "Everything due today is done.") + " Tap to close the day.";
}

/** The morning line, saying what a tap opens and nothing sensitive: "3 events · 5 tasks due · 2 in Inbox. Tap to start the day." */
export function morningBody(c: { events: number; due: number; inbox: number }): string {
  const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const parts = [c.events ? pl(c.events, "event") : "", c.due ? pl(c.due, "task") + " due" : "", c.inbox ? c.inbox + " in Inbox" : ""].filter(Boolean);
  return (parts.length ? parts.join(" · ") + "." : "Nothing due yet.") + " Tap to start the day.";
}

/* ---------- signed links for Done and Snooze from a notification (no sign-in in a service worker) ---------- */
const b64u = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(secret: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
}
export type ActToken = { o: string; id: string; exp: number; sig: string };
export async function signAct(secret: string, owner: string, id: string, exp: number): Promise<ActToken> {
  return { o: owner, id, exp, sig: await hmac(secret, `${owner}|${id}|${exp}`) };
}
export async function checkAct(secret: string, t: Partial<ActToken> | null | undefined, now: number): Promise<boolean> {
  if (!t || typeof t.o !== "string" || typeof t.id !== "string" || typeof t.exp !== "number" || typeof t.sig !== "string") return false;
  if (t.exp < now) return false;
  const want = await hmac(secret, `${t.o}|${t.id}|${t.exp}`);
  if (want.length !== t.sig.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ t.sig.charCodeAt(i);
  return d === 0;
}

/** A local "YYYY-MM-DDTHH:MM:SS" for a moment in a time zone, the way the app writes doneAt. */
export function localIsoIn(now: number, tz: string): string {
  let f: Intl.DateTimeFormat;
  const o: Intl.DateTimeFormatOptions = { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" };
  try { f = new Intl.DateTimeFormat("en-CA", { ...o, timeZone: tz || "UTC" }); } catch { f = new Intl.DateTimeFormat("en-CA", { ...o, timeZone: "UTC" }); }
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(now))) p[x.type] = x.value;
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

/** When the push tick should check that the Google connection still works: every 3 hours from 7 AM to 9:59 PM local, so a
 *  connection Google ends (Testing mode, about every 7 days) is told within hours and never at night (owner, 2026-12-11: "Can the
 *  app tell me when that happens?"). The key is claimed in push_sent so each slot checks once. */
export function googleCheckKey(now: number, tz: string): string | null {
  const { day, min } = localParts(now, tz);
  const h = Math.floor(min / 60);
  if (h < 7 || h > 21) return null;
  return `gchk:${day}:${Math.floor((h - 7) / 3)}`;
}
/** The notification for an ended Google connection; a tap opens the app's Google settings (#data) */
export const googleEndedPush = (day: string): Push => ({
  key: `google-ended:${day}`,
  title: "Reconnect Google",
  body: "Google ended Second Thoughts' connection, so calendar events and mail have stopped coming in. Tap to reconnect.",
  tag: "google",
  url: "/?why=google#data",
});
