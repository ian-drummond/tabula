/* Voice notes (owner, 2026-12-13): "wherever I am, I start the voice memo and I talk; when I'm done it transcribes the text right
   there without asking … then automatically do my light edit plus structure pass … for every audio file there should be a
   corresponding transcript and a corresponding cleaned-up version … the cleaned-up version is what can change if I want to
   regenerate it, but the transcript always stays."

   A recording is an `audio` record (an asset, like an image): its pieces of audio in storage, the transcript (set once, never
   changed), the cleaned-up text (regenerated on request), and what it is attached to (`on`: "item:<id>", "person:<id>",
   "cap:<id>"). The app records in pieces of a few minutes so a locked phone or a lost connection loses at most a few seconds, and
   each piece is transcribed on the server as soon as it is stored. This module holds the rules; app.js draws and records
   (window.tabulaVoice, `VO` there), src/recorder.ts does the browser recording. */

export type Piece = { aid: string; mime?: string; bytes?: number; secs?: number; text?: string | null; err?: string };
export type VoiceRec = {
  id: string;
  title?: string;
  titleBy?: string;
  at?: string;
  created?: number;
  updated?: number;
  src?: string;
  name?: string;
  /** rec: still recording · tr: recorded, words being worked out · new: arrived from Voice Memos · done · err */
  status?: string;
  err?: string;
  pieces?: Piece[];
  transcript?: string;
  clean?: string;
  cleanAt?: number;
  cleanN?: number;
  on?: string[];
  /** where the words go when they are ready: an item's or a person's field, or the capture being written */
  host?: { k: string; id: string; f?: string; pos?: number } | null;
  /** which device is working on it, and since when (two devices never both make the note) */
  workBy?: string;
  workAt?: number;
};

/** A piece is this long; the recorder starts the next one without a gap. */
export const PIECE_SECS = 240;
/** Another device's claim on a recording counts for this long. */
export const CLAIM_MS = 3 * 60 * 1000;

/** 42 → "0:42", 725 → "12:05", 3723 → "1:02:03". */
export function fmtDur(secs: number | undefined | null): string {
  const s = Math.max(0, Math.round(Number(secs) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(r)}` : `${m}:${p(r)}`;
}

export const totalSecs = (r: VoiceRec): number => (r.pieces || []).reduce((n, p) => n + (Number(p.secs) || 0), 0);
export const linkKey = (k: string, id: string) => k + ":" + id;

/** The recordings attached to a record, oldest first. */
export function audioOf(list: VoiceRec[] | null | undefined, key: string): VoiceRec[] {
  return (list || []).filter((r) => (r.on || []).includes(key)).sort((a, b) => (a.created || 0) - (b.created || 0));
}
/** The same recording attached to one more record (the items a capture became, the note made from a memo). */
export function attach(r: VoiceRec, key: string): boolean {
  const on = r.on || [];
  if (on.includes(key)) return false;
  r.on = [...on, key];
  return true;
}

/** Pieces whose words aren't known yet, in order. */
export const needWords = (r: VoiceRec): Piece[] => (r.pieces || []).filter((p) => p.aid && typeof p.text !== "string");

/** The transcript from the pieces' words, once every piece has them; null while any is missing. Pieces are cut at a fixed
 *  length, often mid-sentence, so they join with a space. */
export function joinWords(r: VoiceRec): string | null {
  const ps = r.pieces || [];
  if (!ps.length || ps.some((p) => typeof p.text !== "string")) return null;
  return ps.map((p) => String(p.text).trim()).filter(Boolean).join(" ").replace(/[ \t]+/g, " ").trim();
}

/** What the recording is doing, in the words the interface shows. */
export function stage(r: VoiceRec): { key: string; word: string } {
  const st = r.status || "";
  if (st === "rec") return { key: "rec", word: "Recording" };
  if (st === "err") return { key: "err", word: "Couldn't finish" };
  if (st === "done" || (typeof r.transcript === "string" && typeof r.clean === "string" && st !== "tr" && st !== "new")) return { key: "done", word: "Ready" };
  if (typeof r.transcript === "string") return { key: "clean", word: "Cleaning up" };
  return { key: "tr", word: "Transcribing" };
}

/** Whether this device may work on the recording now (no other device's fresh claim). */
export function mayWork(r: VoiceRec, me: string, now: number): boolean {
  return !r.workBy || r.workBy === me || !(now - (r.workAt || 0) < CLAIM_MS);
}

/** The prompt for the automatic clean-up: the ✨ menu's Light edit and its structure pass in one reading, with no questions. A spot
 *  it isn't sure about is kept and marked "[?]" so the owner can find it. */
export type CleanCtx = { text: string; owner?: string; people?: string[]; gloss?: string; title?: boolean };
export function cleanPrompt(c: CleanCtx): string {
  return `You tidy a transcript of the owner talking into his personal planner and journal. It was spoken, so it rambles; make it read well without changing what he said.

Do:
- fix grammar, spelling, punctuation and capitalization; spell names the way the owner's lists below spell them;
- remove verbal pauses and filler (um, uh, like, you know, I mean, sort of, kind of, basically, so, okay when used as filler), false starts, words said twice, and the "and"s that chain spoken thoughts together;
- split run-on sentences; mend a sentence that doesn't read with the smallest change that makes it clear;
- give it structure: short paragraphs, one topic each, with a blank line between them; a bulleted or numbered list where he lists things or steps; a short "## " heading before each distinct topic when it covers several; "- [ ] " for things he says he must do.

Don't: add facts, summarize, drop content, reorder topics, add commentary, or change his voice or the first person. Keep names, dates, times and numbers as said.

Where you are not sure (a word that may be misheard, a name that seems missing or wrong, a sentence that could mean two things), keep your best reading and put " [?]" right after it. Never ask; never guess silently.
${c.owner ? `\nThe owner: ${c.owner}.` : ""}${c.people && c.people.length ? `\nKnown people: ${c.people.slice(0, 200).join("; ")}.` : ""}${c.gloss ? "\n" + c.gloss : ""}

Return JSON {"text":"the tidied text, in Markdown"${c.title ? `,"title":"a short descriptive title, 2 to 8 words, at most 60 characters, naming what it is about (\\"Note about A, B and C\\" when it covers several things)"` : ""}}

Transcript (between the markers):
<<<
${c.text}
>>>`;
}

/** A long transcript cut into parts the clean-up reads one at a time (the AI's reply has a length limit): about `max` words each,
 *  cut at the end of a sentence where there is one. */
export function chunks(text: string, max = 1500): string[] {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out: string[] = [];
  let i = 0;
  while (i < words.length) {
    let j = Math.min(words.length, i + max);
    if (j < words.length) {
      /* back up to a sentence end within the last fifth of the part */
      for (let k = j; k > i + Math.floor(max * 0.8); k--) if (/[.!?]["')\]]?$/.test(words[k - 1])) { j = k; break; }
    }
    out.push(words.slice(i, j).join(" "));
    i = j;
  }
  return out;
}

/** The tidied text (and title, when asked) out of the AI's reply; null when it has none. */
export function parseClean(reply: unknown): { text: string; title: string } | null {
  if (!reply || typeof reply !== "object") return null;
  const r = reply as { text?: unknown; title?: unknown };
  const text = (typeof r.text === "string" ? r.text : "").replace(/^<<<\s*/, "").replace(/\s*>>>$/, "").replace(/\r\n/g, "\n").trim();
  if (!text) return null;
  const title = (typeof r.title === "string" ? r.title : "").replace(/\s+/g, " ").trim().slice(0, 60);
  return { text, title };
}

/** `add` put into `cur` at `pos` (the cursor when recording started), as its own paragraph unless it lands mid-line. A position
 *  past the end, or none, appends. */
export function insertAt(cur: string, add: string, pos?: number | null): string {
  const a = String(add || "").trim();
  if (!a) return cur;
  const c = String(cur || "");
  const p = typeof pos === "number" && pos >= 0 && pos <= c.length ? pos : c.length;
  const before = c.slice(0, p), after = c.slice(p);
  const lead = !before.trim() ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const tail = !after.trim() ? "" : after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  return before.replace(/[ \t]+$/, "") + lead + a + tail + after.replace(/^[ \t]+/, "");
}

/** A regenerated clean-up swapped into the text where the old one still stands word for word; null when the owner has changed it
 *  (or it appears more than once), so nothing he typed is overwritten. */
export function swapClean(cur: string, oldClean: string, next: string): string | null {
  const o = String(oldClean || "").trim();
  if (!o) return null;
  const i = cur.indexOf(o);
  if (i < 0 || cur.indexOf(o, i + 1) >= 0) return null;
  return cur.slice(0, i) + next.trim() + cur.slice(i + o.length);
}

/** Why a piece couldn't be transcribed, in plain words. */
export function whyWords(reason: string | undefined): string {
  switch (reason) {
    case "no_key":
      return "Transcription isn't set up yet: add the OPENAI_API_KEY secret in Supabase (Edge Functions › Secrets). The audio is saved.";
    case "key":
      return "The speech service refused the key. Check OPENAI_API_KEY in Supabase. The audio is saved.";
    case "busy":
      return "The speech service is busy. It will try again. The audio is saved.";
    case "too_big":
      return "That recording is too long to send in one go; it will be split and sent in parts.";
    case "format":
      return "The speech service couldn't read this audio's format. The audio is saved and can be downloaded.";
    case "cap":
      return "Today's transcription limit is reached. It carries on tomorrow. The audio is saved.";
    case "offline":
      return "No connection. The recording is kept on this device and sent when you're back online.";
    case "missing":
      return "The audio file couldn't be found in storage.";
    default:
      return "Transcription didn't finish. It will try again. The audio is saved.";
  }
}
/** Reasons worth trying again later by themselves. */
export const retryable = (reason: string | undefined) => !["no_key", "key", "format", "missing", "path"].includes(String(reason || ""));

/** The words the speech service is given to spell the owner's way: his glossary and the people he has. Short on purpose. */
export function speechWords(gloss: string[], people: string[]): string[] {
  const w = [...gloss, ...people].map((s) => String(s || "").trim()).filter((s) => s.length > 1);
  return [...new Set(w)].slice(0, 60);
}

/** A recording's title from a memo's file name ("New Recording 12" says nothing; a place name or a typed name does). */
export function titleFromName(name: string | undefined): string {
  const n = String(name || "").replace(/\.(m4a|mp4|mp3|wav|webm|ogg|oga|opus|flac|aac|caf|amr|aiff?|weba)$/i, "").trim();
  /* names a device made up (New Recording 12, Voice 041, AUD-20231201-WA0003, 20231201_101500) say nothing: the AI names those */
  const words = n.toLowerCase().replace(/[\d_\-.\s()]+/g, " ").trim().split(" ").filter(Boolean);
  if (!words.length || words.every((w) => /^(new|recording|voice|memo|note|audio|rec|aud|ptt|wa|untitled|track|sound|clip)$/.test(w))) return "";
  return n.slice(0, 60);
}

/** The file name for a download: the title, the date, the piece's number when there are several. */
export function fileName(r: VoiceRec, i: number, ext: string): string {
  const base = (r.title || "Voice note").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 50) || "Voice note";
  const day = String(r.at || "").slice(0, 10);
  const n = (r.pieces || []).length > 1 ? ` part ${i + 1}` : "";
  return `${base}${day ? " " + day : ""}${n}.${ext}`;
}

/** The extension that goes with a recorded type. */
export function extOf(mime: string | undefined): string {
  const t = String(mime || "").toLowerCase();
  if (t.includes("webm")) return "webm";
  if (t.includes("ogg")) return "ogg";
  if (t.includes("wav")) return "wav";
  if (t.includes("mpeg")) return "mp3";
  return "m4a";
}

/* ---------- splitting a long memo (over the speech service's 25 MB) into pieces it can take ---------- */

/** Where to cut a recording `total` seconds long into pieces of at most `each` seconds: [start, end] pairs. */
export function cuts(total: number, each = 10 * 60): [number, number][] {
  const out: [number, number][] = [];
  if (!(total > 0)) return out;
  for (let s = 0; s < total; s += each) out.push([s, Math.min(total, s + each)]);
  return out;
}

/** Mono 16-bit PCM samples as a WAV file (speech at 16 kHz is about 1.9 MB a minute, so ten minutes fits). */
export function wav(samples: Float32Array, rate: number): Uint8Array {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, samples[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
  return new Uint8Array(buf);
}

/* ---- importing audio from elsewhere (a dropped or picked file, an Evernote export) ---- */

const IMPORT_EXT = /\.(m4a|mp4|mp3|wav|webm|ogg|oga|opus|flac|aac|caf|amr|aiff?|weba)$/i;
/** The extension a file is stored under: its own when it has an audio one, else from its type. */
export function extFrom(name: string | undefined, mime: string | undefined): string {
  const m = String(name || "").match(IMPORT_EXT);
  if (m) return m[1].toLowerCase();
  const t = String(mime || "").toLowerCase();
  if (t.includes("flac")) return "flac";
  if (t.includes("amr")) return "amr";
  if (t.includes("aiff")) return "aiff";
  if (t.includes("aac")) return "aac";
  return extOf(t);
}

/** A moment as the app writes it (local time, no zone): "2026-12-13T14:05:00". */
export function isoLocal(ms: number): string {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

/** Evernote's "20231201T120000Z" as local time, or "" when it isn't one. */
export function enexDate(s: string | undefined): string {
  const m = String(s || "").trim().match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!m) return "";
  return isoLocal(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
}

const unxml = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const tagIn = (s: string, t: string) => (s.match(new RegExp("<" + t + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + t + ">", "i")) || [])[1] || "";

export type EnexAudio = { title: string; at: string; name: string; mime: string; b64: string };
/** The recordings inside an Evernote export: each audio attachment with its note's title and date. Other notes and files are left. */
export function enexAudio(xml: string): EnexAudio[] {
  const out: EnexAudio[] = [];
  for (const chunk of String(xml || "").split(/<note>/i).slice(1)) {
    const note = chunk.split(/<\/note>/i)[0];
    const title = unxml(tagIn(note, "title")).trim();
    const at = enexDate(tagIn(note, "created"));
    let k = 0;
    for (const rc of note.split(/<resource>/i).slice(1)) {
      const res = rc.split(/<\/resource>/i)[0];
      const mime = tagIn(res, "mime").trim().toLowerCase();
      if (!/^audio\//.test(mime)) continue;
      const b64 = tagIn(res, "data").replace(/\s+/g, "");
      if (!b64) continue;
      k++;
      const file = unxml(tagIn(res, "file-name")).trim();
      out.push({ title: (title || "Evernote audio") + (k > 1 ? " (" + k + ")" : ""), at, name: file || (title || "Evernote audio") + "." + extFrom("", mime), mime, b64 });
    }
  }
  return out;
}

/** Base64 into bytes (Evernote keeps attachments that way). */
export function b64Bytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Already in the app: a recording with the same file name and size (importing the same file twice). */
export const isDuplicate = (list: VoiceRec[], name: string, bytes: number): boolean =>
  !!name && list.some((r) => r.name === name && (r.pieces || []).some((p) => p.bytes === bytes));
