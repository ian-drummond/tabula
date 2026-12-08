// The local reading of a capture before (or instead of) the AI: is it a task, an event or a note, and why.
// `smartParse` in public/legacy/app.js runs these steps in order; they moved here unchanged in behaviour
// (`window.tabulaKind`, `CK` in app.js). Learning from the owner's corrections (`learnedKind`) still runs after `guessKind`.

/** A lone "!" marks a priority and is taken out; words like "urgent" or "asap" mark it too and stay. */
export function readStar(t: string): { t: string; star: boolean } {
  let star = false;
  if (/(^|\s)!(\s|$)/.test(t)) {
    star = true;
    t = t.replace(/(^|\s)!(\s|$)/g, " ").trim();
  }
  if (/\b(urgent|asap|high priority|top priority|important)\b/i.test(t)) star = true;
  return { t, star };
}

export interface Cues {
  /** opens with something to do ("call", "send", "need to"…) */
  taskVerb: boolean;
  /** names an occasion ("lunch", "meeting", "dentist"…) */
  evWord: boolean;
  /** opens like a thought, ends in a question, or is long with no action */
  noteWord: boolean;
}
export function cuesOf(t: string): Cues {
  const taskVerb =
    /^(call|email|send|buy|get|set|schedule|book|pay|finish|write|review|update|prepare|follow up|check|fix|make|order|renew|submit|draft|plan|pick up|drop off|ask|remind|read|clean|talk to|text|need to|have to|remember to|don't forget|todo|to do|should|edit|upload|post|print|return|pack|sort|organize|organise|file|share|publish|record|transcribe|scan|back up|backup|label|archive|create|build|design|proofread|revise|research|find|look up|look into|figure out|decide|choose|confirm|cancel|reschedule|register|sign up|sign|fill out|complete|deliver|mail|ship|wash|repair|replace|install|set up|take|bring|invite|thank|tag|caption)\b/i.test(
      t,
    );
  const evWord =
    /\b(lunch|dinner|breakfast|coffee|meeting|mtg|appointment|party|game|concert|flight|trip|visit|dentist|doctor|reunion|luncheon|wedding|service|class|practice|rehearsal|show|movie|brunch|date night|interview|trivia|drinks|happy hour|game night|cookout|picnic|potluck|bbq|barbecue|hangout|get-together|call w|call with)\b/i.test(
      t,
    );
  const noteWord =
    /^(idea|note|thought|reflection|i (think|realized|noticed|wonder|learned)|remember when|quote)\b|\?\s*$/i.test(t) || (t.length > 140 && !taskVerb);
  return { taskVerb, evWord, noteWord };
}

const wordsOf = (t: string) => (String(t).trim().match(/\S+/g) || []).length;

/**
 * Task, event or note, with the reason shown to the owner. A type the owner picked wins; then a thought or question is a note;
 * a time, or an occasion with no action, is an event; an action word, a priority, a day, a due period, a short line or "need/must/
 * due" is a task; anything else is a note.
 */
export function guessKind(
  t: string,
  o: { preset?: string | null; cues: Cues; when: { date?: string | null; time?: string }; star: boolean; period: unknown },
): { kind: string; why: string } {
  const { taskVerb, evWord, noteWord } = o.cues,
    when = o.when,
    star = o.star;
  const actCue =
    taskVerb || star || when.date || o.period || wordsOf(t) < 6 || /\b(need|needs|must|todo|to do|by (mon|tue|wed|thu|fri|sat|sun)\w*|due)\b/i.test(t);
  if (o.preset) return { kind: o.preset, why: "you chose " + o.preset };
  if (noteWord)
    return {
      kind: "note",
      why: /\?\s*$/.test(t) ? "it ends in a question" : t.length > 140 && !taskVerb ? "it is long and has no action in it" : "it opens like a thought or idea",
    };
  if (when.time || (evWord && !taskVerb))
    return { kind: "event", why: when.time ? "it has a time (" + when.time + ")" : "it mentions an occasion with no action to take" };
  if (actCue)
    return {
      kind: "task",
      why: taskVerb
        ? "it starts with an action word"
        : star
          ? "you marked it important"
          : when.date
            ? "it has a date to act by"
            : wordsOf(t) < 6
              ? "it is short, so I assumed an action"
              : "it says something needs doing",
    };
  return { kind: "note", why: "it describes something and I found no action or date to act on" };
}

/** "Waiting on…"/"wf:" puts a task on Waiting; "someday…"/"maybe:" on Someday. */
export const listCue = (t: string): string =>
  /^\s*(waiting\s+(on|for)\b|wf\s*:)/i.test(t) ? "waiting" : /^\s*(someday\b|maybe\s*:)/i.test(t) ? "someday" : "";

/**
 * Capitalised names after "with", "w/" or "and" that match no one the owner has ("Lunch with Jen Thursday" → "Jen" when there is
 * no Jen). A day or month word after the name is not part of it. A name counts as known when someone's name starts with its first
 * word or one of their other names is the whole of it.
 */
/**
 * Names after "with"/"and" that nobody has. Only whole words count ("with VeraCross friends" is not "Vera"), and a word that is a
 * sphere, organization or collection the owner already has (`known`, any case) is not a person.
 */
export function unknownNames(t: string, people: { name: string; akas?: string[] }[], known: string[] = []): string[] {
  const unknown: string[] = [];
  const knownSet = new Set(known.map((k) => k.toLowerCase().trim()).filter(Boolean));
  const isKnown = (w: string) => knownSet.has(w.toLowerCase()) || [...knownSet].some((k) => k.split(/\s+/)[0] === w.toLowerCase());
  for (const x of t.matchAll(/\b(?:w\/|with|and)\s+([A-Z][a-z]{2,}(?:\s[A-Z][a-z]+)?)(?![A-Za-z])/g)) {
    const nm = x[1].replace(/\s(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Today|Tomorrow|Tonight|Noon|Next|This)[a-z]*$/, "");
    if (isKnown(nm) || isKnown(nm.split(" ")[0])) continue;
    if (
      !people.some(
        (p) => p.name.toLowerCase().startsWith(nm.split(" ")[0].toLowerCase()) || (p.akas || []).some((a) => a.toLowerCase() === nm.toLowerCase()),
      )
    )
      unknown.push(nm);
  }
  return unknown;
}
