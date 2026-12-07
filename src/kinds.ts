/* Types and kinds (owner, 2026-12-07: "a single 'event' type with subtypes… standardize how those are built"; after Capacities'
   object types). Every record has a fixed **type** (task, event, note, document, person, organization) and may have one **kind**
   within it: an event is a Meeting, a Call or a Trip; a note is a Day note or a Source. Kinds are a short fixed list per type, each
   with a name, an emoji (the phone's tiles) and a drawn icon (the desktop's tiles), kept only here. app.js draws them
   (window.tabulaKinds, `KN` there). Types are not user-made: a kind adds an icon and a word, never a new kind of record.

   Where a kind is stored differs by type, so read it only through the functions here:
   - event: `sub` (the field that already said "meeting"), with `subAuto` / `subAI` while it is a guess. Older events also carry
     `etype` (a second, separate Type list: local, trip, family, work…); `eventKind` reads it when `sub` says nothing more than
     "event", and `setEventKind` folds it away the first time the kind is set. Family and Work were never kinds of event: the
     sphere and the people say that, so they read as a plain Event.
   - note: Day note (`dayNote`) and Source (src/sourceNotes.ts) are worked out by app.js, which passes the answer in.
   - organization: `otype`, free text; a known word reads as its kind, anything else stays the owner's own word. */

export type RecType = "task" | "event" | "note" | "document" | "person" | "org";
/** `fields`: what this kind adds to its type's page (a meeting's transcript and summary). A type's own fields are always there. */
export type Kind = { id: string; label: string; emoji: string; icon?: string; help?: string; fields?: string[] };

/** 16×16 stroked paths, the same grid and stroke as src/visual.ts's ICONS (merged into app.js's ICON on load). */
export const KIND_ICONS: Record<string, string> = {
  kCall: '<path d="M5.3 2.4 3.5 3.1c-.7.3-1.1 1-1 1.8.7 4.3 4.3 7.9 8.6 8.6.8.1 1.5-.3 1.8-1l.7-1.8-2.6-1.6-1.3 1.2C8 9.5 6.5 8 5.7 6.3l1.2-1.3z"/>',
  kAppt: '<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="M8 5.2v5.6M5.2 8h5.6"/>',
  kTrip: '<path d="M14 2 2 7.2l4.6 1.6L8.3 14z"/><path d="M14 2 6.6 8.8"/>',
  kParty: '<path d="M2.5 13.5 5.6 4.6l5.8 5.8z"/><path d="M9.3 3.6c.3-1 1.1-1.5 2-1.3M12.4 6.6c1-.3 1.8 0 2.1.7M11.6 2.2v.1M14.2 4.4v.1"/>',
  kMile: '<path d="M5 2.5h6v3.4a3 3 0 0 1-6 0z"/><path d="M5 3.4H3.2a2 2 0 0 0 2 2.9M11 3.4h1.8a2 2 0 0 1-2 2.9M8 9v3M5.5 13.5h5"/>',
  kVisit: '<path d="M2.5 7.5 8 3l5.5 4.5M4 6.5v7h8v-7"/><path d="M6.8 13.5v-3.2h2.4v3.2"/>',
  kDay: '<circle cx="8" cy="8" r="2.7"/><path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1"/>',
  kSource: '<path d="M8 4.4C6.5 3.3 4.5 3 2.5 3.2v9.4c2-.2 4 .1 5.5 1.3 1.5-1.2 3.5-1.5 5.5-1.3V3.2C11.5 3 9.5 3.3 8 4.4zM8 4.4v9.5"/>',
};

export const KINDS: Record<RecType, Kind[]> = {
  task: [],
  event: [
    { id: "event", label: "Event", emoji: "🗓️", icon: "kEvent" },
    { id: "meeting", label: "Meeting", emoji: "🤝", icon: "kMeet", help: "Can hold a transcript and a summary", fields: ["transcript"] },
    { id: "call", label: "Call", emoji: "📞", icon: "kCall", help: "Phone and video calls, voicemails, messages", fields: ["transcript"] },
    { id: "appointment", label: "Appointment", emoji: "🩺", icon: "kAppt", help: "Doctor, dentist, vet, a fitting, a haircut" },
    { id: "trip", label: "Trip", emoji: "✈️", icon: "kTrip", help: "Travel away from home" },
    { id: "gathering", label: "Gathering", emoji: "🎉", icon: "kParty", help: "Parties, birthdays, holidays, weddings, memorials" },
    { id: "milestone", label: "Milestone", emoji: "🏆", icon: "kMile", help: "Graduations, firsts, achievements, retirements" },
    { id: "visitor", label: "Visitor", emoji: "🏠", icon: "kVisit", help: "Someone staying with you or in from out of town" },
  ],
  note: [
    { id: "note", label: "Note", emoji: "📝", icon: "kNote" },
    { id: "day", label: "Day note", emoji: "☀️", icon: "kDay", help: "One per day: intention, writing, how it went" },
    { id: "source", label: "Source note", emoji: "📚", icon: "kSource", help: "Kept whole; split into one note per sphere" },
  ],
  document: [],
  person: [],
  org: [
    { id: "school", label: "School", emoji: "🏫" },
    { id: "college", label: "College", emoji: "🎓" },
    { id: "business", label: "Business", emoji: "🏢" },
    { id: "nonprofit", label: "Nonprofit", emoji: "🤲" },
    { id: "church", label: "Church", emoji: "⛪" },
    { id: "government", label: "Government", emoji: "🏛️" },
    { id: "club", label: "Club or group", emoji: "👥" },
    { id: "restaurant", label: "Restaurant", emoji: "🍽️" },
    { id: "medical", label: "Medical", emoji: "🩺" },
    { id: "other", label: "Other", emoji: "•" },
  ],
};

/** The kinds a type offers, in the order a picker shows them (empty: the type has no kinds yet). */
export const kindsOf = (type: string): Kind[] => KINDS[type as RecType] || [];
/** One kind, or null when the type doesn't have it. */
export const kindDef = (type: string, id: string | null | undefined): Kind | null => (id && kindsOf(type).find((k) => k.id === id)) || null;
/** A kind's name for the interface; the type's own word when it has none. */
export const kindLabel = (type: string, id: string | null | undefined): string => {
  const k = kindDef(type, id);
  if (k) return k.label;
  return ({ task: "Task", event: "Event", note: "Note", document: "Document", person: "Person", org: "Organization" } as Record<string, string>)[type] || "";
};
/** Does this kind add the field (a Meeting's transcript)? */
export const kindHas = (type: string, id: string | null | undefined, field: string): boolean => !!kindDef(type, id)?.fields?.includes(field);
/** Is this the type's plain, unmarked kind (an Event, a Note), which rows and chips don't need to name? */
export const isPlain = (type: string, id: string | null | undefined): boolean => !id || id === type || !kindDef(type, id);

/* ---------- events ---------- */

export type EvLike = {
  kind?: string; text?: string; detail?: string; sub?: string; subAuto?: boolean; subAI?: boolean;
  etype?: string; etypeAuto?: boolean; etypeAI?: boolean; transcript?: string; summary?: string;
};
/** How the kind was decided: "" when the owner chose it or it can't be wrong (a transcript makes a meeting), "rule" for the
 *  app's guess from the words, "ai" for the AI's guess. A guess shows as one, and the owner's tap confirms it. */
export type KindBy = "" | "rule" | "ai";
export type EventKind = { id: string; by: KindBy };

/** The older, separate event Type list, read as kinds. local, family, work and other were never kinds: they read as a plain event. */
export const ETYPE_TO_KIND: Record<string, string> = {
  call: "call", health: "appointment", trip: "trip", gathering: "gathering", milestone: "milestone", visitor: "visitor",
  local: "event", family: "event", work: "event", other: "event",
};

/** An event's kind. `sub` wins when it names a real kind; otherwise a transcript or summary makes a meeting; otherwise the old
 *  `etype` is read through ETYPE_TO_KIND; otherwise a plain Event. */
export function eventKind(it: EvLike | null | undefined): EventKind {
  if (!it) return { id: "event", by: "" };
  const sub = String(it.sub || "");
  if (sub && sub !== "event" && kindDef("event", sub)) return { id: sub, by: it.subAuto ? (it.subAI ? "ai" : "rule") : "" };
  if (String(it.transcript || "").trim() || String(it.summary || "").trim()) return { id: "meeting", by: "" };
  const old = it.etype ? ETYPE_TO_KIND[it.etype] : "";
  if (old && old !== "event") return { id: old, by: it.etypeAuto ? (it.etypeAI ? "ai" : "rule") : "" };
  /* a plain Event is never shown as a guess (it would mark most events); `subAuto` stays stored so the AI can still look at it */
  return { id: "event", by: "" };
}
/** Is the kind still the app's or the AI's guess, plain events included (what the AI may look at again)? */
export function kindUnsure(it: EvLike | null | undefined): boolean {
  if (!it) return false;
  if (String(it.transcript || "").trim() || String(it.summary || "").trim()) return false;
  if (it.subAuto) return true;
  if (it.sub && it.sub !== "event") return false; // the owner's kind, or an older meeting
  if (it.etype !== undefined) return !!it.etypeAuto; // the older Type list
  return it.sub === undefined; // never decided
}
export const isMeeting = (it: EvLike | null | undefined): boolean => !!it && (it.kind || "task") === "event" && eventKind(it).id === "meeting";

/** Set an event's kind. `by` "" is the owner's choice and clears the guess marks; "rule" and "ai" mark it a guess. The old
 *  `etype` is folded away here, so an event never carries two answers. Returns the item, changed in place. */
export function setEventKind<T extends EvLike>(it: T, id: string, by: KindBy = ""): T {
  const k = kindDef("event", id) ? id : "event";
  it.sub = k;
  if (by) { it.subAuto = true; if (by === "ai") it.subAI = true; else delete it.subAI; }
  else { delete it.subAuto; delete it.subAI; }
  delete it.etype; delete it.etypeAuto; delete it.etypeAI;
  return it;
}

/** Words that make an event a meeting (app.js's MEETRE). */
export const MEETING_RE = /\b(mtg|meeting|1:1|1-1|sync|stand-?up|huddle|zoom|teams call|webinar|call w|call with|interview|office hours|check-?in|kickoff|retro|demo)\b/i;
/* a call that is only a call (a phone, a voicemail, a message), not a meeting held on a call */
const CALL_RE = /\b(voicemail|phone call|called|facetime|text from|texted)\b/;
const CALLISH_RE = /\b(call w|call with|video call)\b/;
/* MEETING_RE without "call with": a call with Mom is a call; a sync, a 1:1 or a Zoom is a meeting */
const MEETING_STRICT_RE = /\b(mtg|meeting|1:1|1-1|sync|stand-?up|huddle|zoom|teams call|webinar|interview|office hours|check-?in|kickoff|retro|demo)\b/i;
/* word stems take any ending (the old list had "graduat" before a \b, so "graduation" never matched) */
const MILESTONE_RE = /\b(?:graduat|ordain|achiev|certificat|retire|promot)\w*|\b(ordination|belt test|black belt|karate|award|diploma|marathon|triathlon|accepted|offer letter|first day|first time)\b/;
const TRIP_RE = /\b(trip|flight|flying|airport|train to|road trip|vacation|cruise|drive to|driving to|travel|hotel|fly to|ferry)\b/;
const VISITOR_RE = /\b(visit(?:s|ing|ors?)?|in from|house ?guests?|staying with us|come to town|coming to town)\b/;
const GATHER_RE = /\b(birthday|party|wedding|memorial|funeral|reunion|christmas|thanksgiving|thanksmas|brunch|celebration|holiday|easter|bbq|cookout)\b/;
const APPT_RE = /\b(?:orthodont|dentist|pediatric|physio|dermatolog)\w*|\b(doctor|dr\.?|physical|blood|braces|surgery|x-?ray|appt|appointment|vet|therapy|checkup|check-up|clinic|haircut)\b/;

/** The app's guess at a new event's kind from its words (no AI). A plain call is a Call; a call that is a meeting (with
 *  colleagues, on Zoom) is a Meeting. Most events are plain: "event". */
export function guessEventKind(it: EvLike): string {
  const t = (String(it.text || "") + " " + String(it.detail || "").slice(0, 200)).toLowerCase();
  if (CALL_RE.test(t)) return "call";
  if (MEETING_STRICT_RE.test(t)) return "meeting";
  if (CALLISH_RE.test(t)) return "call";
  if (MILESTONE_RE.test(t)) return "milestone";
  if (TRIP_RE.test(t)) return "trip";
  if (VISITOR_RE.test(t) && !/\b(visit the|visit to)\b/.test(t)) return "visitor";
  if (GATHER_RE.test(t)) return "gathering";
  if (APPT_RE.test(t)) return "appointment";
  return "event";
}

/** The kinds as the AI is asked to choose them, one line each, for a prompt. */
export const eventKindsForPrompt = (): string =>
  kindsOf("event").map((k) => k.id + (k.id === "event" ? " (anything else: an outing, a class, coffee, a walk)" : k.help ? " (" + k.help.toLowerCase() + ")" : "")).join(", ");

/* ---------- notes ---------- */

/** A note's kind, given what app.js knows: a Day note, a Source (src/sourceNotes.ts, through isSrc) or a plain Note. */
export const noteKind = (it: { dayNote?: boolean } | null | undefined, isSource: boolean): string => (it && it.dayNote ? "day" : isSource ? "source" : "note");

/* ---------- organizations ---------- */

/** An organization's kind from its free-text type: a known word (any case, "Church" or "church", "Club" for "Club or group") is that
 *  kind; anything else is the owner's own word and has no kind. */
export function orgKind(otype: string | null | undefined): Kind | null {
  const t = String(otype || "").trim().toLowerCase();
  if (!t) return null;
  return kindsOf("org").find((k) => k.label.toLowerCase() === t || k.id === t || k.label.toLowerCase().split(" ")[0] === t) || null;
}
/** The organization types offered in its Type box (app.js's ORG_TYPES). */
export const ORG_TYPES = kindsOf("org").map((k) => k.label);
