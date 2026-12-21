/*
  Reading Gmail as whole threads (owner, 2026-12-11: "I definitely want it reading my threads… an initial read from the past week…
  going forward review the last day or two on a sweep… an interface where I can say pull email for these dates, or step back a month at
  a time… mark the dates that it's reviewed so it is not going over material again and again").

  Pure helpers, tested; `app.js` (`mailSweep`, `MS`) does the work, the `google` function's `gmail_threads` action fetches.
  - Which days are reviewed: `ranges`, inclusive [from, to] day pairs, merged. A range is added only once every thread in it was read.
  - Which threads were read: `seen[threadId] = { h: historyId, n: message count }`. A thread whose historyId moved (a new reply) is read
    again, with the messages read before marked, so only what is new is proposed.
  - The automatic sweep: the past week the first time, then from the end of what is reviewed (at most a week back) to today.
*/
import { addDays } from "./basics";

export type Range = [string, string];
export type Seen = Record<string, { h: string; n: number }>;
export type MailState = { ranges: Range[]; seen: Seen; ignore: string[] };
export type MailMsg = { id?: string; from?: string; to?: string; date?: string; subject?: string; body?: string; snippet?: string; labelIds?: string[] };
export type MailThread = { id: string; historyId?: string; messages: MailMsg[] };

const DAY = /^\d{4}-\d\d-\d\d$/;
const ok = (r: unknown): r is Range => Array.isArray(r) && r.length === 2 && DAY.test(String(r[0])) && DAY.test(String(r[1])) && r[0] <= r[1];

/** The stored state, cleaned (anything malformed dropped). */
export function readState(x: unknown): MailState {
  const o = (x && typeof x === "object" ? x : {}) as Partial<MailState>;
  const seen: Seen = {};
  for (const [k, v] of Object.entries(o.seen || {})) if (v && typeof v === "object" && "h" in v) seen[k] = { h: String(v.h), n: Number(v.n) || 0 };
  const ignore = [...new Set((Array.isArray(o.ignore) ? o.ignore : []).map((a) => String(a || "").trim().toLowerCase()).filter((a) => a.includes("@")))];
  return { ranges: mergeRanges((o.ranges || []).filter(ok)), seen, ignore };
}

/** Sorted and merged; ranges that touch (one ends the day before the next starts) become one. */
export function mergeRanges(rs: Range[]): Range[] {
  const s = rs.filter(ok).map((r) => [r[0], r[1]] as Range).sort((a, b) => a[0].localeCompare(b[0]));
  const out: Range[] = [];
  for (const r of s) {
    const last = out[out.length - 1];
    if (last && r[0] <= addDays(last[1], 1)) { if (r[1] > last[1]) last[1] = r[1]; } else out.push(r);
  }
  return out;
}

export const addRange = (rs: Range[], r: Range): Range[] => mergeRanges([...rs, r]);

/** The parts of [from, to] not yet reviewed. */
export function gaps(rs: Range[], from: string, to: string): Range[] {
  const out: Range[] = [];
  let cur = from;
  for (const r of mergeRanges(rs)) {
    if (r[1] < cur) continue;
    if (r[0] > to) break;
    if (r[0] > cur) out.push([cur, addDays(r[0], -1) < to ? addDays(r[0], -1) : to]);
    cur = addDays(r[1], 1);
    if (cur > to) return out;
  }
  if (cur <= to) out.push([cur, to]);
  return out;
}

/** What the automatic sweep reads: the past week (7 days, today included) the first time; after that from the end of the newest reviewed
 *  range (re-reading its last day, where mail kept coming), but never more than a week back and always at least yesterday and today. */
export function autoRange(rs: Range[], today: string, firstDays = 7, maxBack = 7): Range {
  const m = mergeRanges(rs).filter((r) => r[0] <= today);
  if (!m.length) return [addDays(today, -(firstDays - 1)), today];
  const end = m[m.length - 1][1];
  let from = end < addDays(today, -1) ? end : addDays(today, -1);
  if (from < addDays(today, -(maxBack - 1))) from = addDays(today, -(maxBack - 1));
  return [from, today];
}

const monthBack = (d: string, n: number) => {
  const [y, m, dd] = d.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 - n, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(dd, last)).padStart(2, "0")}`;
};

/** "Step back a month": the month before the earliest reviewed day (or the month to today when nothing is reviewed). */
export function stepBack(rs: Range[], today: string, months = 1): Range {
  const m = mergeRanges(rs);
  const end = m.length ? addDays(m[0][0], -1) : today;
  return [addDays(monthBack(end, months), 1), end];
}

/** Presets for the review sheet. */
export function preset(which: "week" | "month", today: string): Range {
  return which === "week" ? [addDays(today, -6), today] : [addDays(monthBack(today, 1), 1), today];
}

/** Local midnight of a day, in seconds, for Gmail's after:/before: (which then mean exactly those days in the owner's time zone). */
const secs = (d: string) => Math.floor(new Date(d + "T00:00:00").getTime() / 1000);

/** The Gmail search for threads with mail on those days: every folder (archived mail included) except Spam, Trash and chats, without
 *  Promotions, Social and Forums, and without mail to the owner's +capture address (that is read once, as a capture). */
export function threadQuery(from: string, to: string, captureAddr = ""): string {
  return `after:${secs(from)} before:${secs(addDays(to, 1))} -in:spam -in:trash -in:chats -category:promotions -category:social -category:forums` + (captureAddr ? ` -deliveredto:${captureAddr}` : "");
}

/** Threads still to read: never read, or changed (new messages) since. */
export function toRead(list: { id: string; historyId?: string }[], seen: Seen): { id: string; historyId: string; again: boolean }[] {
  return list.filter((t) => t && t.id && (!seen[t.id] || seen[t.id].h !== String(t.historyId || ""))).map((t) => ({ id: t.id, historyId: String(t.historyId || ""), again: !!seen[t.id] }));
}

const mine = (m: MailMsg) => (m.labelIds || []).includes("SENT");
const NOREPLY = /(no-?reply|do-?not-?reply|notifications?|notify|mailer-daemon|bounces?|newsletters?|news|marketing|updates|alerts?|receipts?|billing|info|support|hello|team)@/i;
const BULK = ["CATEGORY_PROMOTIONS", "CATEGORY_SOCIAL", "CATEGORY_FORUMS"];

/* Automated mail that asks the owner to do something (owner, 2026-12-21: "why didn't the inbox pick up an email… from CVS that my
   photo order is ready to pick up? That seems like it should become a task. And others like that"). Read by the AI even from a
   no-reply sender. Shipping news, order confirmations and receipts are not here: they need nothing. */
const ACTION = new RegExp([
  "ready (?:for (?:store |in-store |curbside )?)?pick[- ]?up", "ready to (?:be )?pick(?:ed)? up", "available for pick[- ]?up", "awaiting (?:your )?pick[- ]?up",
  "prescriptions? (?:is |are )?ready", "hold (?:is |are )?(?:ready|available)", "holds? ready",
  "action (?:is )?required", "(?:payment|bill|balance|invoice|amount) (?:is )?(?:now )?(?:due|past due|overdue)", "past due", "due (?:on|by|date)",
  "(?:expires?|expiring|will expire) (?:on|soon|in)", "renew(?:al)? (?:by|before|now|reminder)|time to renew",
  "please (?:sign|confirm|complete|respond|rsvp|reschedule|schedule)", "needs your signature", "(?:sign|review and sign) (?:the |your )?(?:document|form|agreement)",
  "(?:missed|attempted) (?:a )?delivery|delivery attempt", "confirm your appointment|appointment reminder", "check in for your (?:flight|appointment)",
].join("|"), "i");

/** A thread whose subject or text asks the owner to act: an order or prescription ready for pickup, a bill due, a form to sign… */
export function isActionable(t: MailThread): boolean {
  return (t.messages || []).some((m) => ACTION.test(`${m.subject || ""}\n${m.snippet || ""}\n${String(m.body || "").slice(0, 1500)}`));
}

/** A thread not worth an AI reading: Spam, Trash or a bulk category, or only automated senders and the owner never wrote in it.
 *  Automated mail that asks the owner to do something (isActionable) is read. */
export function isNoise(t: MailThread): boolean {
  const ms = t.messages || [];
  if (!ms.length) return true;
  if (ms.some((m) => (m.labelIds || []).some((l) => l === "SPAM" || l === "TRASH"))) return true;
  if (ms.some(mine)) return false;
  if (ms.every((m) => (m.labelIds || []).some((l) => BULK.includes(l)))) return true;
  if (isActionable(t)) return false;
  return ms.every((m) => NOREPLY.test(String(m.from || "")));
}

/** Whether any message is still in the owner's Inbox; undefined when the labels weren't sent (nothing can be said). */
export function inInbox(t: MailThread): boolean | undefined {
  const ms = t.messages || [];
  if (!ms.some((m) => Array.isArray(m.labelIds))) return undefined;
  return ms.some((m) => (m.labelIds || []).includes("INBOX"));
}

/** A reply's own words: the quoted earlier messages ("On … wrote:", "> ", an Outlook "From: … Sent:" block) are cut. */
export function ownWords(body: string): string {
  const lines = String(body || "").replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*On .{4,200}wrote:\s*$/.test(l) || (/^\s*On .{4,200}$/.test(l) && /wrote:\s*$/.test(lines[i + 1] || ""))) break;
    if (/^-{2,}\s*Original Message\s*-{2,}/i.test(l)) break;
    if (/^\s*From:\s.+/.test(l) && lines.slice(i + 1, i + 4).some((x) => /^\s*(Sent|Date):\s/.test(x))) break;
    if (/^\s*>/.test(l)) continue;
    out.push(l);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const nameOf = (from: string) => String(from || "").replace(/<.*>/, "").replace(/"/g, "").trim() || String(from || "").replace(/[<>]/g, "").trim() || "someone";

/** The local day a message's Date header falls on; "" when it can't be read. */
export function dayOf(date: string | undefined): string {
  const t = Date.parse(String(date || ""));
  if (!isFinite(t)) return "";
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The thread as text for the AI, oldest first: who wrote each message (the owner's as "Me"), when, and their own words. Messages read
 *  before (the first `readBefore`) are marked, so only what is new is proposed. Long threads keep the newest messages whole. */
export function threadText(t: MailThread, readBefore = 0, max = 14000, perMsg = 4000): string {
  const ms = t.messages || [];
  const subject = String(ms[0]?.subject || "(no subject)").trim();
  const parts = ms.map((m, i) => {
    const who = mine(m) ? "Me" : nameOf(m.from || "");
    const words = ownWords(m.body || m.snippet || "").slice(0, perMsg);
    return `--- ${i < readBefore ? "(read before) " : ""}${who}, ${String(m.date || "").trim()}${!mine(m) && m.to ? "\nTo: " + m.to : ""}\n${words}`;
  });
  const ib = inInbox(t);
  let head = `Subject: ${subject}\n${ms.length} message${ms.length === 1 ? "" : "s"}${readBefore && readBefore < ms.length ? `; the first ${readBefore} were read before` : ""}.${ib === false ? " The owner has archived it (no longer in the Inbox)." : ib ? " Still in the owner's Inbox." : ""}\n\n`;
  let body = parts.join("\n\n");
  let dropped = 0;
  while (head.length + body.length > max && parts.length - dropped > 1) {
    dropped++;
    body = `[${dropped} earlier message${dropped === 1 ? "" : "s"} left out]\n\n` + parts.slice(dropped).join("\n\n");
  }
  if (head.length + body.length > max) body = body.slice(0, max - head.length).trimEnd() + "…";
  return head + body;
}

/** Who the thread is with, for the Inbox's reason line: the first other sender. */
export function threadWith(t: MailThread): string {
  const o = (t.messages || []).find((m) => !mine(m));
  return o ? nameOf(o.from || "") : "you";
}

export const threadSubject = (t: MailThread) => String((t.messages || [])[0]?.subject || "(no subject)").replace(/^\s*((re|fwd?|fw)\s*:\s*)+/i, "").trim() || "(no subject)";
export const threadDay = (t: MailThread, fallback: string) => { const ms = t.messages || []; return dayOf(ms[ms.length - 1]?.date) || fallback; };
export const repliedIn = (t: MailThread) => (t.messages || []).some(mine);

/** "Nov 4 – Dec 11, 2026" style lines for the reviewed ranges, newest first. */
export function rangeText(r: Range): string {
  const f = (d: string, y: boolean) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", ...(y ? { year: "numeric" } : {}) });
  if (r[0] === r[1]) return f(r[0], true);
  return `${f(r[0], r[0].slice(0, 4) !== r[1].slice(0, 4))} – ${f(r[1], true)}`;
}

/** Forget threads read long ago, so the stored state stays small: keep the newest `keep` by insertion order. */
export function trimSeen(seen: Seen, keep = 3000): Seen {
  const k = Object.keys(seen);
  if (k.length <= keep) return seen;
  const out: Seen = {};
  for (const id of k.slice(k.length - keep)) out[id] = seen[id];
  return out;
}

/** A sender's address, lower case ("Ryan Lee <ryan@x.com>" → "ryan@x.com"); "" when there is none. */
export function addrOf(from: string | undefined): string {
  const s = String(from || "");
  const m = s.match(/<([^>]+)>/) || s.match(/([^\s<>"]+@[^\s<>"]+)/);
  return m ? m[1].trim().toLowerCase() : "";
}

/** Who the thread is with, as an address: the first other sender. */
export function threadAddr(t: MailThread): string {
  const o = (t.messages || []).find((m) => !mine(m));
  return o ? addrOf(o.from) : "";
}

/** A thread the owner said to skip (Ignore mail from this sender): every other sender is on the list and he never wrote in it. */
export function isIgnored(t: MailThread, ignore: string[]): boolean {
  if (!ignore.length) return false;
  const ms = t.messages || [];
  if (ms.some(mine)) return false;
  const set = new Set(ignore.map((a) => a.toLowerCase()));
  return ms.length > 0 && ms.every((m) => set.has(addrOf(m.from)));
}

/** How many threads the tuning round reads before asking the owner about them. */
export const TUNE_N = 10;
