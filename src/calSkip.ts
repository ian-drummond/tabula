// Which calendar events the sweep should NOT add (owner, 2026-12-08: "the event recommendations aren't taking into account my
// dismissals… it keeps asking me about Jen's events. What I'd like is for it to know what I usually dismiss and err on the side
// of only including my own events and still show them all but with a 'no' icon indicating they won't be added").
//
// Every calendar event still becomes an Inbox proposal; this module only decides which ones are marked "won't add". It is
// worked out each time from the owner's past calls on calendar proposals, so a new dismissal teaches it at once and older
// proposals already waiting are marked too. The owner can flip one (`keep` on the proposal), which always wins.
// Order: the owner's flip, the owner's own reply to the invitation, the same title, the organizer, the calendar, and finally
// "only my own": an event on someone else's calendar (`whose: "other"`) that the owner isn't attending is not added.

/** A sweep proposal, as far as this module reads it */
export interface CalProp {
  status?: string;
  kind?: string;
  calName?: string;
  /** the organizer's email, when the calendar gave one and it isn't the owner */
  org?: string;
  attendees?: unknown[];
  dismissReason?: string;
  /** confirmed by the app itself, not the owner */
  auto?: boolean;
  /** the owner's flip: true = add it anyway, false = don't add it */
  keep?: boolean;
  item?: { kind?: string; text?: string; whose?: string };
}

export type Tally = Record<string, { yes: number; no: number }>;
export interface Model { cal: Tally; org: Tally; title: Tally }
export interface SkipCall { skip: boolean; why: string }

/** a dismissal for one of these reasons says nothing about whether the owner wants events like it */
const NOT_A_NO = new Set(["handled", "wrong", "auto"]);
/** how many calls on a calendar or organizer before it decides, and how lopsided they must be */
const MIN_N = 3, NO_SHARE = 0.75, YES_SHARE = 0.5;

/** an event found on a calendar by the sweep */
export const isCalEvent = (p: CalProp | null | undefined): boolean =>
  !!p && p.kind === "add" && !!p.calName && !!p.item && p.item.kind === "event";

/** the same event week after week: lower case, no digits, times or punctuation ("Jen: Pilates 9:30" → "jen pilates") */
export function titleKey(t: unknown): string {
  return String(t ?? "")
    .toLowerCase()
    .replace(/\b\d{1,2}(:\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?/g, " ")
    .replace(/[^a-z ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** the owner's reply to the invitation, from the attendee Google marks `self` */
export function selfReply(attendees: unknown): string | null {
  for (const a of Array.isArray(attendees) ? attendees : []) {
    if (a && typeof a === "object" && (a as { self?: unknown }).self) return String((a as { responseStatus?: unknown }).responseStatus || "needsAction");
  }
  return null;
}

const bump = (t: Tally, k: string, yes: boolean) => {
  if (!k) return;
  const o = (t[k] = t[k] || { yes: 0, no: 0 });
  if (yes) o.yes++; else o.no++;
};

/** what the owner did with calendar proposals before: per calendar, organizer and title, how many added and how many dismissed */
export function learn(props: readonly CalProp[] | null | undefined): Model {
  const m: Model = { cal: {}, org: {}, title: {} };
  for (const p of props || []) {
    if (!isCalEvent(p)) continue;
    let yes: boolean;
    if (p.status === "accepted" && !p.auto) yes = true;
    else if (p.status === "rejected" && !NOT_A_NO.has(String(p.dismissReason || ""))) yes = false;
    else continue;
    bump(m.cal, String(p.calName).toLowerCase(), yes);
    bump(m.org, String(p.org || "").toLowerCase(), yes);
    bump(m.title, titleKey(p.item!.text), yes);
  }
  return m;
}

const n = (o?: { yes: number; no: number }) => (o ? o.yes + o.no : 0);

/** Should this waiting calendar proposal be marked "won't add"? `ownerName` is whose calendar it is, when known. Returns null
 *  when there is nothing to say (it is added as usual). */
export function skipCall(p: CalProp, m: Model, ctx: { ownerName?: string } = {}): SkipCall | null {
  if (!isCalEvent(p)) return null;
  if (p.keep === true) return { skip: false, why: "You chose to add it" };
  if (p.keep === false) return { skip: true, why: "You chose not to add it" };
  const reply = selfReply(p.attendees);
  if (reply === "declined") return { skip: true, why: "You declined it" };
  if (reply === "accepted" || reply === "tentative") return null;
  const tk = m.title[titleKey(p.item!.text)];
  if (tk && tk.no >= 2 && !tk.yes) return { skip: true, why: `You dismissed it ${tk.no} times before` };
  if (tk && tk.yes && tk.yes >= tk.no) return null;
  const og = p.org ? m.org[p.org.toLowerCase()] : undefined;
  if (og && n(og) >= MIN_N && og.no / n(og) >= NO_SHARE) return { skip: true, why: `You usually dismiss events from ${p.org}` };
  const cl = m.cal[String(p.calName).toLowerCase()];
  if (cl && n(cl) >= MIN_N && cl.no / n(cl) >= NO_SHARE) return { skip: true, why: `You usually dismiss events from the ${p.calName} calendar` };
  if (cl && n(cl) >= MIN_N && cl.yes / n(cl) >= YES_SHARE) return null;
  if (p.item!.whose === "other") return { skip: true, why: `On ${ctx.ownerName || "someone else"}'s calendar, not yours` };
  return null;
}

/** true when the proposal is marked "won't add" */
export const skips = (p: CalProp, m: Model, ctx?: { ownerName?: string }): boolean => !!skipCall(p, m, ctx)?.skip;

/** Did this one press decide everything the owner had to decide? Then the "won't add" rows are set aside with it. False when nothing
 *  was waiting for him: ticking marked rows by hand touches only those. */
export function decidesAll(chosen: readonly string[], waiting: readonly string[]): boolean {
  const s = new Set(chosen);
  return waiting.length > 0 && waiting.every((id) => s.has(id));
}
