// Names I caught (the New capture sheet): the names a text holds that the owner has no record of, and what each most likely is.
// (Owner, 2026-12-27: "It should have recognized Vero Beach in Florida as places, not organizations or people. When finding new
// things it should offer all options if it doesn't recognize something": a person, an organization, a place, an event.)
// - `freshNames` finds capitalised names in the middle of a sentence, less those already known and words that are never names.
// - `guessName` says what one is from the name itself and the words around it. It only sets which choice comes first and the
//   word on the chip: every kind is always offered, and nothing is made without a tap.
// Pure and local, no AI call. app.js draws (window.tabulaHeard, `HD` there).
import { areaKindOf, kindFromName } from "./places";

export type NameKind = "person" | "place" | "org" | "event";
export interface NameGuess {
  kind: NameKind | "";
  /** place: its kind (src/kinds.ts) */
  placeKind?: string;
  /** place: the state or country the text puts it in ("Vero Beach in Florida") */
  inside?: string;
}

const STOP = new Set(
  ("Mon Tue Wed Thu Fri Sat Sun Monday Tuesday Wednesday Thursday Friday Saturday Sunday Jan Feb Mar Apr Jun Jul Aug Sep Sept Oct Nov Dec " +
    "January February March April June July August September October November December Today Tomorrow Tonight Yesterday Noon Midnight " +
    "Christmas Easter Thanksgiving Home House Internet God").split(" "),
);

/** names in the text that `known` doesn't claim, in order, once each */
export function freshNames(text: string, known: (name: string) => boolean): string[] {
  const out: string[] = [];
  for (const m of String(text).matchAll(/[a-z,;:]\s+([A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,}){0,2})/g)) {
    const n = m[1].split(/\s+/).filter((w) => !STOP.has(w)).join(" ");
    if (n && !out.includes(n) && !known(n)) out.push(n);
  }
  return out;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
const EVENT = /\b(wedding|reunion|conference|festival|retreat|marathon|tournament|concert|recital|graduation|trip)$/i;
const ORG = /\b(inc|llc|corp|company|foundation|association|society|university|college|academy|school|church|bank|committee|council|department|ministries|partners|group|team)$/i;
/* words that end a town's name far more often than a park's when the text says "in" */
const TOWNY = /\s(beach|city|springs|falls|heights|harbor|harbour|hills|lake|park|island|town|village|junction|grove|valley|creek|bay)$/i;
const SPOT = new Set(["restaurant", "cafe", "park", "venue", "lodging", "shop"]);

/** what a new name most likely is; "" when nothing says */
export function guessName(name: string, text: string): NameGuess {
  const area = areaKindOf(name);
  /* a state that is also a first name is a place only where the words say so ("lunch with Georgia") */
  const alsoName = /^(georgia|virginia)$/i.test(name) && !new RegExp("\\b(?:in|to|from|near|around|across|through)\\s+" + name + "\\b", "i").test(text);
  if (alsoName) return { kind: "" };
  if (area) return { kind: "place", placeKind: area };
  if (EVENT.test(name)) return { kind: "event" };
  const n = esc(name);
  /* "Vero Beach, Florida", "Vero Beach in Florida": a town, and where it is */
  const after = new RegExp("\\b" + n + "(?:,\\s*|\\s+in\\s+|\\s+)([A-Z][a-z]+(?:\\s[A-Z][a-z]+)?|[A-Z]{2})\\b", "g");
  for (const m of String(text).matchAll(after))
    for (const w of [m[1], m[1].split(/\s+/)[0]]) if (areaKindOf(w)) return { kind: "place", placeKind: ORG.test(name) ? kindFromName(name) : "town", inside: w };
  if (ORG.test(name)) return { kind: "org" };
  const before = (re: string) => new RegExp("\\b(?:" + re + ")\\s+" + n + "\\b", "i").test(text);
  if (before("in|near|around|outside") || (before("to|from|at|through|visit|visiting|visited") && TOWNY.test(name))) {
    const k = kindFromName(name);
    return { kind: "place", placeKind: SPOT.has(k) && !TOWNY.test(name) ? k : "town" };
  }
  const k = kindFromName(name);
  if (SPOT.has(k)) return { kind: "place", placeKind: TOWNY.test(name) ? "town" : k };
  return { kind: "" };
}

/** the kinds to offer, the likely one first; all of them every time */
export function kindOrder(g: NameGuess): NameKind[] {
  const all: NameKind[] = ["person", "place", "org", "event"];
  return g.kind ? [g.kind, ...all.filter((k) => k !== g.kind)] : all;
}
