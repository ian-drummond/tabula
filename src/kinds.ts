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
   - organization: `otype`, free text; a known word reads as its kind, anything else stays the owner's own word.
   - place: `kind` on the place record (src/places.ts). A town, a state or a country is a place too, and holds the places in it. */

export type RecType = "task" | "event" | "note" | "document" | "person" | "org" | "place";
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
  /* places (owner, 2026-12-08: "location should have types… a restaurant or churches or businesses") */
  kFork: '<path d="M4.5 2v4.2a1.8 1.8 0 0 0 3.6 0V2M6.3 2v12M11.5 14V2c-1.7.9-2.4 2.8-2.4 5.3h2.4"/>',
  kCup: '<path d="M3 6h8v3.5A3.5 3.5 0 0 1 7.5 13h-1A3.5 3.5 0 0 1 3 9.5zM11 7h1a1.7 1.7 0 0 1 0 3.4h-1.2M5.5 2.5v1.5M8.5 2.5v1.5"/>',
  kShop: '<path d="M2.5 6 3.7 2.5h8.6L13.5 6M2.5 6h11v1a1.8 1.8 0 0 1-3.6 0 1.8 1.8 0 0 1-3.6 0A1.8 1.8 0 0 1 2.5 7zM3.5 8.5v5.5h9V8.5M6.5 14v-3h3v3"/>',
  kChurch: '<path d="M8 1.5v3.2M6.6 2.8h2.8M4 14V8.2L8 5l4 3.2V14M2.5 14h11M7 14v-2.6h2V14"/>',
  kSchool: '<path d="M1.8 6 8 3l6.2 3L8 9z"/><path d="M4.5 7.5v3.2c1 1 2.2 1.4 3.5 1.4s2.5-.4 3.5-1.4V7.5M14.2 6v3.5"/>',
  kTree: '<path d="M8 14V9M8 2.2 4 8.5h8zM5.5 11.5h5"/>',
  kVenue: '<path d="M2 13.5V6.5l6-3.8 6 3.8v7M2 13.5h12M5 13.5V8.5M8 13.5V8.5M11 13.5V8.5"/>',
  kBed: '<path d="M2 12.5V4M2 10h12v2.5M14 10V8.2A1.7 1.7 0 0 0 12.3 6.5H7.5V10"/><circle cx="4.6" cy="7.6" r="1.3"/>',
  kHome: '<path d="M2.5 7.5 8 3l5.5 4.5M4 6.5v7h8v-7"/><path d="M6.8 13.5v-3.2h2.4v3.2"/>',
  kTown: '<path d="M2 14V7.5l3.5-2.6L9 7.5V14M9 14V9.5h5V14M1 14h14M4.3 10h2.4M4.3 12h2.4M11 11.5h1.4"/>',
  kRegion: '<path d="M2.5 3.5 6 2l4 1.5L13.5 2v10.5L10 14l-4-1.5L2.5 14zM6 2v10.5M10 3.5V14"/>',
  kGlobe: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c1.8 1.8 2.6 3.8 2.6 6S9.8 12.2 8 14M8 2C6.2 3.8 5.4 5.8 5.4 8s.8 4.2 2.6 6"/>',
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
  /* a place's kind; the last three are areas, which hold other places (src/places.ts) */
  place: [
    { id: "restaurant", label: "Restaurant", emoji: "🍽️", icon: "kFork" },
    { id: "cafe", label: "Café or bar", emoji: "☕", icon: "kCup" },
    { id: "shop", label: "Shop or business", emoji: "🛍️", icon: "kShop" },
    { id: "workplace", label: "Workplace", emoji: "🏢", icon: "kOrg" },
    { id: "church", label: "Church", emoji: "⛪", icon: "kChurch" },
    { id: "school", label: "School or campus", emoji: "🎓", icon: "kSchool" },
    { id: "medical", label: "Medical", emoji: "🩺", icon: "kAppt" },
    { id: "park", label: "Park or outdoors", emoji: "🌳", icon: "kTree" },
    { id: "venue", label: "Venue", emoji: "🎭", icon: "kVenue", help: "Theaters, stadiums, museums, halls" },
    { id: "lodging", label: "Hotel or lodging", emoji: "🛏️", icon: "kBed" },
    { id: "home", label: "Home", emoji: "🏠", icon: "kHome", help: "Your home, or someone else's" },
    { id: "other", label: "Other", emoji: "📍", icon: "place" },
    { id: "town", label: "Town or city", emoji: "🏘️", icon: "kTown" },
    { id: "region", label: "State or region", emoji: "🗺️", icon: "kRegion" },
    { id: "country", label: "Country", emoji: "🌐", icon: "kGlobe" },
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
  return ({ task: "Task", event: "Event", note: "Note", document: "Document", person: "Person", org: "Organization", place: "Place" } as Record<string, string>)[type] || "";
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

/* the words of a work meeting, shared by MEETING_RE and MEETING_STRICT_RE ("check in" with a space and "catch-up" were missed) */
const MEET_WORDS = "mtgs?|meetings?|1:1|1-1|1on1|one on one|sync|stand-?up|huddle|zoom|teams call|webinar|interview|office hours|open hours|check[- ]?in|catch[- ]?up|touch ?base|kick-?off|retro|demo|brainstorm\\w*|working session|work session|debrief|walk-?through|convo";
/** Words that make an event a meeting (app.js's MEETRE). */
export const MEETING_RE = new RegExp("\\b(" + MEET_WORDS + "|call w|call with)\\b", "i");
/* a call that is only a call (a phone, a voicemail, a message), not a meeting held on a call */
const CALL_RE = /\b(voicemail|phone call|called|facetime|text from|texted)\b/;
const CALLISH_RE = /\b(call w|call with|video call)\b/;
/* MEETING_RE without "call with": a call with Mom is a call; a sync, a 1:1 or a Zoom is a meeting */
const MEETING_STRICT_RE = new RegExp("\\b(" + MEET_WORDS + ")\\b", "i");
/* two people's names joined by a slash ("Ian/Greg Sync", "Ian D / Mike", "Clay/Ian re: Chatbot"): a work meeting's title.
 *  Capitals matter, so "w/ Mom" and "and/or" are not names. */
const NAME_PAIR_RE = /\b[A-Z][a-z]+(?: [A-Z]\.?)?\s*\/\s*[A-Z][a-z]+\b/;
/** Words that say an event on a meetings calendar is not a meeting: being somewhere, time off, a reserved room. */
const NOT_MEETING_RE = /\b(in the office|wfh|working from home|pto|ooo|out of office|vacation|day off|time off|holiday|save the date|reserve|commute|travel)\b/;
/* word stems take any ending (the old list had "graduat" before a \b, so "graduation" never matched) */
const MILESTONE_RE = /\b(?:graduat|ordain|achiev|certificat|retire|promot)\w*|\b(ordination|belt test|black belt|karate|award|diploma|marathon|triathlon|accepted|offer letter|first day|first time)\b/;
const TRIP_RE = /\b(trip|flight|flying|airport|train to|road trip|vacation|cruise|drive to|driving to|travel|hotel|fly to|ferry)\b/;
const VISITOR_RE = /\b(visit(?:s|ing|ors?)?|in from|house ?guests?|staying with us|come to town|coming to town)\b/;
const GATHER_RE = /\b(birthday|party|farewell|wedding|memorial|funeral|reunion|christmas|thanksgiving|thanksmas|brunch|celebration|holiday|easter|bbq|cookout)\b/;
const APPT_RE = /\b(?:orthodont|dentist|pediatric|physio|dermatolog)\w*|\b(doctor|dr\.?|physical|blood|braces|surgery|x-?ray|appt|appointment|vet|therapy|checkup|check-up|clinic|haircut)\b/;

/** The app's guess at a new event's kind from its words (no AI). A plain call is a Call; a call that is a meeting (with
 *  colleagues, on Zoom) is a Meeting. Most events are plain: "event". */
export function guessEventKind(it: EvLike, ctx: { meetingCal?: boolean } = {}): string {
  const t = (String(it.text || "") + " " + String(it.detail || "").slice(0, 200)).toLowerCase();
  if (CALL_RE.test(t)) return "call";
  if (MEETING_STRICT_RE.test(t) || NAME_PAIR_RE.test(String(it.text || ""))) return "meeting";
  /* on a calendar that is mostly meetings (a work calendar), an event is a meeting unless it says it is time off, being in the
   *  office, or a party; its other words ("awards", "summit") are what the meeting is about */
  if (ctx.meetingCal && !NOT_MEETING_RE.test(t)) return GATHER_RE.test(t) ? "gathering" : "meeting";
  if (CALLISH_RE.test(t)) return "call";
  if (MILESTONE_RE.test(t)) return "milestone";
  if (TRIP_RE.test(t)) return "trip";
  if (VISITOR_RE.test(t) && !/\b(visit the|visit to)\b/.test(t)) return "visitor";
  if (GATHER_RE.test(t)) return "gathering";
  if (APPT_RE.test(t)) return "appointment";
  return "event";
}

/** The calendar an event came from ("Google Calendar: Veracross" → "Veracross"), or "". */
export const calendarOf = (it: { src?: { name?: string } | null } | null | undefined): string => {
  const m = /^Google Calendar: (.+)$/.exec(String(it?.src?.name || ""));
  return m ? m[1] : "";
};

/** Calendars that are mostly meetings (a work calendar), learned from their own events: at least MIN events, and at least SHARE of
 *  them read as meetings by their words or were made meetings by the owner or a transcript. Shared work calendars often come
 *  without attendees, so the words of the calendar's events are the only sign. A personal or family calendar stays below. */
export function meetingCalendars(
  items: readonly (EvLike & { src?: { name?: string } | null; archived?: boolean })[],
  min = 6, share = 0.35,
): Set<string> {
  const tally: Record<string, { n: number; m: number }> = {};
  for (const it of items) {
    if (!it || it.kind !== "event") continue;
    const c = calendarOf(it);
    if (!c) continue;
    const r = (tally[c] = tally[c] || { n: 0, m: 0 });
    r.n++;
    const k = eventKind(it);
    const ownerMeeting = k.id === "meeting" && !k.by;
    const g = guessEventKind(it);
    if (ownerMeeting || g === "meeting") r.m++;
  }
  return new Set(Object.keys(tally).filter((c) => tally[c].n >= min && tally[c].m / tally[c].n >= share));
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

/* ---------- places ---------- */

/** The kinds of place that hold other places: a town or city, a state or region, a country. */
export const AREA_KINDS: readonly string[] = ["town", "region", "country"];
export const isAreaKind = (id: string | null | undefined): boolean => !!id && AREA_KINDS.includes(id);
/** The place kinds as the AI is asked to choose them, for a prompt. */
export const placeKindsForPrompt = (): string => kindsOf("place").map((k) => k.id).join(", ");
