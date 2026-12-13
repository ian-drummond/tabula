/* Voice notes (owner, 2026-12-13): the pieces of the transcription function that have no I/O, so vitest tests them.
   The function (../transcribe/index.ts) and capture-in (Voice Memos from an iPhone Shortcut) both use them.

   Audio lives in the private "images" bucket under the owner's folder (`<uid>/<id>.m4a`); each piece's transcript is kept next to
   it as `<uid>/<id>.m4a.txt`, so asking again never pays twice, and a transcription that finishes after the phone locked is
   still there when the app asks next. */

/** OpenAI's upload limit for one file. */
export const MAX_BYTES = 25 * 1024 * 1024;
/** A piece longer than this goes to the long model (gpt-4o-transcribe stops at about 25 minutes and 2,000 words out). */
export const LONG_SECS = 8 * 60;

export type Models = { short: string; long: string };
export const defaultModels = (env: (k: string) => string | undefined): Models => ({
  short: (env("TRANSCRIBE_MODEL") || "gpt-4o-transcribe").trim(),
  long: (env("TRANSCRIBE_MODEL_LONG") || "whisper-1").trim(),
});

/** Which model reads a piece: the app's own pieces are short; a Voice Memo can be an hour. Unknown length is judged by size
 *  (about a megabyte a minute at the bit rates phones record speech at). */
export function pickModel(m: Models, bytes: number, secs?: number | null): string {
  const s = typeof secs === "number" && secs > 0 ? secs : bytes / (1024 * 1024 / 60);
  return s > LONG_SECS ? m.long : m.short;
}

/** A path the signed-in owner may ask about: inside their own folder, an audio file name, nothing that climbs out. */
export function okPath(path: unknown, uid: string): path is string {
  if (typeof path !== "string" || !uid) return false;
  if (!path.startsWith(uid + "/")) return false;
  const name = path.slice(uid.length + 1);
  return /^[A-Za-z0-9._-]{1,120}$/.test(name) && !name.includes("..") && AUDIO_EXT.test(name);
}

export const AUDIO_EXT = /\.(m4a|mp4|mp3|mpeg|mpga|wav|webm|ogg|oga|opus|flac|aac|caf|amr|aiff?|weba)$/i;
export const textPath = (path: string) => path + ".txt";
export const workPath = (path: string) => path + ".wip";

/** The file name OpenAI is told: it reads the format from the extension. Apple's .caf and .aac aren't on its list, so they go as m4a
 *  (Voice Memos' AAC is the same audio in an mp4 box when shared). */
export function uploadName(path: string): string {
  const base = path.split("/").pop() || "audio.m4a";
  return base.replace(/\.(caf|aac)$/i, ".m4a").replace(/\.opus$/i, ".ogg").replace(/\.weba$/i, ".webm");
}

/** The audio's content type, from its extension, for storage. */
export function audioType(name: string): string {
  const ext = name.includes(".") ? (name.split(".").pop() || "").toLowerCase() : "";
  return ({ m4a: "audio/mp4", mp4: "audio/mp4", aac: "audio/aac", caf: "audio/x-caf", mp3: "audio/mpeg", mpeg: "audio/mpeg", mpga: "audio/mpeg", wav: "audio/wav", webm: "audio/webm", ogg: "audio/ogg" } as Record<string, string>)[ext] || "audio/mp4";
}

/** The extension for an upload, from its content type or its name; m4a when neither says. */
export function extFor(type: string, name = ""): string {
  const n = (name.match(AUDIO_EXT) || [])[1];
  if (n) return n.toLowerCase();
  const t = type.toLowerCase();
  if (t.includes("webm")) return "webm";
  if (t.includes("wav")) return "wav";
  if (t.includes("mpeg") || t.includes("mp3")) return "mp3";
  if (t.includes("ogg")) return "ogg";
  return "m4a";
}

/** The words that help the model spell things the owner's way (his glossary, names) and carry on from the piece before.
 *  OpenAI reads only the last ~224 tokens of a prompt, so it is kept short: the earlier text's tail last. */
export function promptFor(words: unknown, before: unknown): string {
  const w = (Array.isArray(words) ? words : []).filter((x) => typeof x === "string" && x.trim()).map((x) => String(x).trim());
  const uniq = [...new Set(w)].slice(0, 60).join(", ");
  const tail = typeof before === "string" ? before.trim().split(/\s+/).slice(-60).join(" ") : "";
  return [uniq ? "Names and words: " + uniq + "." : "", tail].filter(Boolean).join(" ").slice(0, 900);
}

/** The words out of OpenAI's reply, or why there are none. */
export function readReply(status: number, body: unknown): { ok: true; text: string } | { ok: false; reason: string } {
  const b = (body && typeof body === "object" ? body : {}) as { text?: unknown; error?: { message?: unknown; code?: unknown } };
  if (status === 401 || status === 403) return { ok: false, reason: "key" };
  if (status === 413) return { ok: false, reason: "too_big" };
  if (status === 429) return { ok: false, reason: "busy" };
  if (status >= 400) {
    const m = String((b.error && b.error.message) || "");
    if (/too large|maximum.*(size|length|duration)|longer than/i.test(m)) return { ok: false, reason: "too_big" };
    if (/format|decode|corrupt|invalid file/i.test(m)) return { ok: false, reason: "format" };
    return { ok: false, reason: "upstream" };
  }
  if (typeof b.text !== "string") return { ok: false, reason: "upstream" };
  return { ok: true, text: b.text.trim() };
}

/** A transcription another call started counts as running for this long (the function's own wall-clock limit). */
export const WIP_MS = 6 * 60 * 1000;
export const wipFresh = (startedAt: number, now: number) => Number.isFinite(startedAt) && now - startedAt < WIP_MS;
