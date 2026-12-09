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

export type Target = "task" | "event" | "intoEvent";

export interface Guess {
  to: Target;
  /** shown under the suggestion */
  why: string;
  /** intoEvent: the event it moves into */
  eventId?: string;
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
}

/** a reflection about something that happened ("What I like about …", "How it went", "Reflection on …") */
export const REFLECT_RE =
  /^\s*(what i (really )?(like|liked|love|loved|enjoy|enjoyed|learned|appreciate|appreciated)\b|how (it|that|the \w+|\w+) went\b|reflections?\b|highlights?\b|takeaways?\b|why i (like|liked|love|loved|enjoy|enjoyed)\b)/i;

/* words that start a to-do or an idea for something to build, besides the capture reader's action words */
const MORE_VERBS =
  /^(add|rename|remove|delete|change|improve|define|move|turn|let|allow|support|show|hide|stop|start|try|test|integrate|enable|disable|implement|merge|split|combine|convert|sync|import|export|migrate|redesign|rework|refactor|simplify|clarify|use|switch|keep|avoid|limit|default|investigate|explore|consider|automate|connect|link|unlink|group|filter|sort|rethink|reorganize|reorganise|replace|restore|undo|debug)\b/i;
/* titles that say they are notes about something, not something to do or attend */
const NOTEY = /\b(notes?|thoughts?|ideas?|reflections?|recap|summary|lessons?|takeaways?|journal|log|minutes|transcript|about|on how|re:)\b/i;
/* a title that starts with a verb but reads as a topic ("Plan for the retreat", "Review of the year", "Fix-it list") */
const TOPIC = /^\s*\w+(ing)?\s+(for|of)\b|^\s*\w+-/i;
/* a title naming a collection of thoughts ("Book ideas", "Packing list") is a note even when its first word is also a verb */
const NOUNY = /\b(ideas|notes|list|lists|thoughts|reflections|recap|summary|lessons|log|journal|quotes|recipes?)\b/i;

const LONG = 2500;

/** which linked event a note goes into: the latest one (a reflection on something that keeps happening goes on the last time) */
export function eventFor(n: Pick<NoteIn, "events">): { id: string; title: string; date?: string } | null {
  const L = (n.events || []).filter((e) => e && e.id);
  if (!L.length) return null;
  return L.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
}

/** the one rule-based guess for a note, or null when it looks like a note */
export function guessNote(n: NoteIn): Guess | null {
  if ((n.kind || "note") !== "note") return null;
  if (n.source || n.journal || n.sub === "day" || n.sub === "source") return null;
  const title = String(n.text || "").trim(), body = String(n.detail || "").trim();
  if (!title) return null;
  const ev = eventFor(n);
  /* a reflection on an event belongs in that event's notes (Reflect now writes there itself) */
  if (ev && (REFLECT_RE.test(title) || /^(morning review|close the day)$/i.test(String(n.from || ""))) && body.length <= LONG)
    return { to: "intoEvent", eventId: ev.id, why: "A reflection on “" + ev.title + "”" };
  if (body.length > LONG || title.length > 90) return null;
  const c = cuesOf(title);
  const verb = c.taskVerb || MORE_VERBS.test(title);
  if (verb && !TOPIC.test(title) && !NOUNY.test(title) && !/\?\s*$/.test(title) && !/^(idea|note|thought)s?\b/i.test(title)) {
    const w = (title.match(/^[\w']+(\s+(up|out|to|into|on|off))?/i) || [""])[0];
    return { to: "task", why: "Its title starts with “" + w + "”: something to do" };
  }
  if (c.evWord && !verb && !c.noteWord && !ev && title.length <= 70 && !NOTEY.test(title) && !REFLECT_RE.test(title)) {
    const w = (title.match(/\b(lunch|dinner|breakfast|coffee|meeting|appointment|party|game|concert|flight|trip|visit|dentist|doctor|reunion|wedding|service|class|practice|rehearsal|show|movie|brunch|interview|trivia|drinks|happy hour|cookout|picnic|potluck|bbq|barbecue|hangout|get-together|call)\b/i) || [""])[0];
    return { to: "event", why: "It names an occasion" + (w ? " (" + w.toLowerCase() + ")" : "") + " and nothing to do" };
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

/** what the daily reading said a note really is: "task" or "event", or null when it isn't usable */
export function aiRetype(n: NoteIn, value: unknown): "task" | "event" | null {
  const v = String(value || "").trim().toLowerCase();
  if (v !== "task" && v !== "event") return null;
  if ((n.kind || "note") !== "note" || n.source || n.journal || n.sub === "day" || n.sub === "source") return null;
  if (String(n.detail || "").length > LONG * 2) return null;
  return v;
}

/** the words for a suggestion's main button */
export const actLabel = (g: Guess, eventTitle?: string) =>
  g.to === "task" ? "Make It a Task" : g.to === "event" ? "Make It an Event" : "Move into " + (eventTitle ? "“" + eventTitle.slice(0, 32) + (eventTitle.length > 32 ? "…" : "") + "”" : "the Event");
