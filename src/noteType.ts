/*
  Notes that are really something else (owner, 2026-12-09, looking at his Notes list: "I'd like to be able to change these
  things… most of these notes should probably be other things"). Many of his notes are app ideas and to-dos ("Fix dictate button
  on iPhone", "Rename sort to process"), and the old "What I like about …" reflections belong in their event's own notes.

  What lives here (pure, tested; `window.tabulaNoteType`, `NTY` in app.js):
  - `guessNote`: the no-AI rule for one note: a task (its title starts with something to do), an event (it names an occasion and
    nothing else), or a reflection that belongs in its event's notes. Day notes, sources, journal entries, long notes and titles
    the owner chose to keep are left alone.
  - `eventFor`: which linked event a note moves into (the latest one).
  - `intoEvent`: the event's notes with the note's text added at the end.
  - `aiRetype`: checks what the daily reading (mineNotes, kind "retype") says a note really is.
  The Review sweep "Notes that look like something else" (MAINT.nt in app.js) lists both, so each also shows in the note's own
  Suggested box; the Notes page shows a short line about them.
*/
import { cuesOf } from "./captureKind";
import { splitDayNote } from "./morning";

export type Target = "task" | "event" | "intoEvent" | "document" | "archive";

export interface Guess {
  to: Target;
  /** shown under the suggestion */
  why: string;
  /** intoEvent: the event it moves into */
  eventId?: string;
  /** task: the list it goes on (waiting, someday) */
  list?: string;
  /** task: something already done on its day (a logged activity: "Installing Lovable on my phone") */
  done?: boolean;
}

export interface NoteIn {
  id: string;
  kind?: string;
  text: string;
  detail?: string;
  /** the note kind (src/kinds.ts): "day", "source"… */
  sub?: string;
  /** a source note (src/sourceNotes.ts) */
  source?: boolean;
  journal?: boolean;
  /** the events it is linked to (its `events`, or `parent` when that is an event) */
  events?: { id: string; title: string; date?: string }[];
  /** where it came from (`src.name`): "Morning review", "Close the Day"… */
  from?: string;
  /** the note's day and today, to tell a logged activity (done) from a plan */
  date?: string;
  today?: string;
  /** a Day note (one per day, src/morning.ts) */
  dayNote?: boolean;
  /** images and files attached to it */
  images?: number;
  /** people, related items, links and things made from it */
  linked?: number;
}

/** a Day note with nothing in it but Close the Day's rating ("How it went: Rated Great."): the rating is kept on the day anyway */
export function isDayStub(detail: string | undefined): boolean {
  const { body, how } = splitDayNote(detail);
  return !body && !how.replace(/^Rated \w+( \w+)?\.?\s*/i, "").trim();
}

/** a reflection about something that happened ("What I like about …", "How it went", "Reflection on …") */
export const REFLECT_RE =
  /^\s*(what i (really )?(like|liked|love|loved|enjoy|enjoyed|learned|appreciate|appreciated)\b|how (it|that|the \w+|\w+) went\b|reflections?\b|highlights?\b|takeaways?\b|why i (like|liked|love|loved|enjoy|enjoyed)\b)/i;

/* words that start a to-do or an idea for something to build, besides the capture reader's action words */
const MORE_VERBS =
  /^(add|rename|remove|delete|change|improve|define|move|turn|let|allow|support|show|hide|stop|start|try|test|integrate|enable|disable|implement|merge|split|combine|convert|sync|import|export|migrate|redesign|rework|refactor|simplify|clarify|use|switch|keep|avoid|limit|default|investigate|explore|consider|automate|connect|link|unlink|group|filter|sort|rethink|reorganize|reorganise|replace|restore|undo|debug)\b/i;
/* the same, as something being done ("Installing Lovable on my phone", "Emailing office about…"): a task, done if it was logged
   on a past day */
const DOING =
  /^(emailing|e-mailing|texting|calling|installing|organizing|organising|coordinating|figuring out|clearing|stopping|scheduling|rescheduling|setting up|fixing|updating|sending|writing|preparing|booking|ordering|cleaning|sorting|reviewing|finishing|submitting|filing|paying|buying|renewing|registering|editing|uploading|backing up|migrating|cancelling|canceling|returning|printing|packing|replacing|repairing|researching|drafting|signing up|following up)\b/i;
/* something that happened or will happen: travel, meals, outings, shows, gatherings, meetings */
const HAPPEN =
  /\b(flew|flight|flights|flying|train|train ride|drove|walk|walked|hike|hiked|lunch|dinner|breakfast|brunch|coffee|starbucks|watched|watching|movie|concert|show|game|party|birthday|anniversary|visit|visited|arrived|stayed|trip|tour|meeting|meetings|call with|talk with|chat with|demo|appointment|reunion|wedding|funeral|service|class|practice|rehearsal|conference|all-hands|retreat|recital|ceremony|graduation)\b/i;
/* titles that say they are notes about something, not something to do or attend */
const NOTEY = /\b(notes?|thoughts?|ideas?|reflections?|recap|summary|lessons?|takeaways?|journal|log|minutes|transcript|on how|re:|layout|setup|setting|structure|spec)\b/i;
/* a title that ends on the work, not the occasion ("David's PTA info session scheduling", "Junction pricing") */
const WORK_END = /\b(scheduling|email|follow-up|setup|planning|budget|pricing|numbers|options|plans|proposal|feedback|issues?|idea|form|stats)\s*$/i;
/* a title that starts with a verb but reads as a topic ("Plan for the retreat", "Review of the year", "Fix-it list") */
const TOPIC = /^\s*\w+(ing)?\s+(for|of)\b|^\s*\w+-/i;
/* a title naming a collection of thoughts ("Book ideas", "Packing list") is a note even when its first word is also a verb */
const NOUNY = /\b(ideas|notes|list|lists|thoughts|reflections|recap|summary|lessons|log|journal|quotes|recipes?)\b/i;
/* a file kept as a note: "Attachment: Walsh_Recommendation.pdf" (photos stay where they are) */
const FILE = /^\s*attachment:\s*.+\.(pdf|docx?|pptx?|xlsx?|txt|rtf|pages|key|numbers|csv|md)\s*$/i;

const LONG = 2500;
/** a short note about one event reads best in the event's own notes */
const SHORT_ON_EVENT = 800;

/** which linked event a note goes into: the latest one (a reflection on something that keeps happening goes on the last time) */
export function eventFor(n: Pick<NoteIn, "events">): { id: string; title: string; date?: string } | null {
  const L = (n.events || []).filter((e) => e && e.id);
  if (!L.length) return null;
  return L.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
}

const first = (t: string) => (t.match(/^[\w']+(\s+(up|out|to|into|on|off))?/i) || [""])[0];

/** the one rule-based guess for a note, or null when it looks like a note */
export function guessNote(n: NoteIn): Guess | null {
  if ((n.kind || "note") !== "note") return null;
  /* stubs (owner, 2026-12-09: "part of the review should be to cull these kinds of stubs and recommend archiving") */
  if (n.dayNote || n.sub === "day")
    return isDayStub(n.detail) && !n.images ? { to: "archive", why: "Nothing in it but the day's rating, which the day keeps anyway" } : null;
  const g = retype(n);
  if (g) return g;
  const title = String(n.text || "").trim();
  if (n.source || n.journal || n.sub === "source" || String(n.detail || "").trim() || n.images || n.linked) return null;
  if (title.length > 80 || /^(thinking|idea|ideas|plan|plans|quote)\b/i.test(title)) return null;
  if (/^attachment:/i.test(title)) return { to: "archive", why: "Names a file that isn't attached, and holds nothing else" };
  return { to: "archive", why: title ?"Only a title: nothing written in it and nothing linked to it" : "Empty: no title, nothing written and nothing linked" };
}

function retype(n: NoteIn): Guess | null {
  if (n.source || n.journal || n.sub === "day" || n.sub === "source") return null;
  const title = String(n.text || "").trim(), body = String(n.detail || "").trim();
  if (!title) return null;
  if (FILE.test(title)) return { to: "document", why: "It is a file kept as a note" };
  const ev = eventFor(n), nEv = (n.events || []).length;
  /* a reflection on an event belongs in that event's notes (Reflect now writes there itself) */
  if (ev && (REFLECT_RE.test(title) || /^(morning review|close the day)$/i.test(String(n.from || ""))) && body.length <= LONG)
    return { to: "intoEvent", eventId: ev.id, why: "A reflection on “" + ev.title + "”" };
  /* a short note about one event: context, a detail, the occasion logged twice */
  if (ev && nEv === 1 && body.length <= SHORT_ON_EVENT && !NOUNY.test(title))
    return { to: "intoEvent", eventId: ev.id, why: "A short note about “" + ev.title + "”, linked to nothing else" };
  if (body.length > LONG || title.length > 90) return null;
  if (/^\s*(waiting (on|for)|wf:)/i.test(title)) return { to: "task", list: "waiting", why: "It says you are waiting on someone" };
  const c = cuesOf(title);
  const verb = c.taskVerb || MORE_VERBS.test(title);
  const plain = !TOPIC.test(title) && !NOUNY.test(title) && !/\?\s*$/.test(title) && !/^(idea|note|thought)s?\b/i.test(title);
  if (verb && plain) return { to: "task", why: "Its title starts with “" + first(title) + "”: something to do" };
  if (DOING.test(title) && plain) {
    const past = !!n.date && !!n.today && n.date < n.today;
    return { to: "task", done: past, why: "“" + first(title) + "” is something to do" + (past ? ", logged as done that day" : "") };
  }
  const occ = (c.evWord || HAPPEN.test(title) || /\(with [^)]+\)\s*$/i.test(title)) && !verb && !DOING.test(title);
  if (occ && !c.noteWord && !ev && !NOTEY.test(title) && !WORK_END.test(title) && !REFLECT_RE.test(title)) {
    const m = title.match(HAPPEN) || title.match(/\b(lunch|dinner|breakfast|coffee|meeting|appointment|party|game|concert|trip|visit|dentist|doctor|reunion|wedding|show|movie|interview|trivia|drinks|happy hour|cookout|picnic|call)\b/i);
    return { to: "event", why: m ? "It describes something that happened or will happen (" + m[0].toLowerCase() + ")" : "It describes something you did with someone" };
  }
  return null;
}

/** the event's notes with the note added at the end, dated; a reflection title is left out (the event already says what it was) */
export function intoEvent(evDetail: string | undefined, note: { text: string; detail?: string; date?: string }): string {
  const t = String(note.text || "").trim(), b = String(note.detail || "").trim();
  const keepTitle = !!t && !REFLECT_RE.test(t) && !(b && b.toLowerCase().startsWith(t.toLowerCase().replace(/…$/, "")));
  const body = [keepTitle ? "**" + t + "**" : "", b].filter(Boolean).join("\n");
  if (!body) return String(evDetail || "");
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(note.date || "")) ? String(note.date) : "";
  const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const stamp = REFLECT_RE.test(t) ? "*Reflection" + (d ? ", " + MN[+d.slice(5, 7) - 1] + " " + +d.slice(8, 10) : "") + ":* " : d ? "*From a note, " + MN[+d.slice(5, 7) - 1] + " " + +d.slice(8, 10) + ":*\n" : "";
  const old = String(evDetail || "").trim();
  return (old ? old + "\n\n" : "") + stamp + body;
}

/** what an AI reading said a note really is: task, event, document or intoEvent (only with an event), or null when unusable */
export function aiRetype(n: NoteIn, value: unknown): "task" | "event" | "document" | "intoEvent" | null {
  const v = String(value || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  const to = v === "task" ? "task" : v === "event" ? "event" : v === "document" ? "document" : v === "intoevent" || v === "eventnotes" ? "intoEvent" : null;
  if (!to) return null;
  if ((n.kind || "note") !== "note" || n.source || n.journal || n.sub === "day" || n.sub === "source") return null;
  if (String(n.detail || "").length > LONG * 2) return null;
  if (to === "intoEvent" && !eventFor(n)) return null;
  return to;
}

/** the words for a suggestion's main button */
export const actLabel = (g: Guess, eventTitle?: string) =>
  g.to === "archive" ? "Archive It" : g.to === "task" ? (g.list === "waiting" ? "Make It a Waiting For" : g.done ? "Make It a Done Task" : "Make It a Task") : g.to === "event" ? "Make It an Event" : g.to === "document" ? "Make It a Document" : "Move into " + (eventTitle ? "“" + eventTitle.slice(0, 32) + (eventTitle.length > 32 ? "…" : "") + "”" : "the Event");
