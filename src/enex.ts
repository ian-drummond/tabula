/* Reading an Evernote export (.enex): every note with its title, dates, tags, typed text (ENML turned into plain text with
   simple Markdown) and attachments. The legacy app (`enexImport` in app.js) makes each note a note here, its recordings voice
   notes on it, its pictures images and its other files attachments. Pure: no DOM, so it runs in tests. */

import { enexDate, extFrom } from "./voice";

export type EnexRes = { mime: string; name: string; b64: string };
export type EnexNote = { title: string; created: string; updated: string; text: string; tags: string[]; res: EnexRes[]; key: string };

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const decodeEntities = (s: string): string =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
const cdata = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
const tagIn = (s: string, t: string) => (s.match(new RegExp("<" + t + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + t + ">", "i")) || [])[1] || "";
const tagsIn = (s: string, t: string) => [...s.matchAll(new RegExp("<" + t + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + t + ">", "gi"))].map((m) => m[1]);

/** A note's ENML as plain text: paragraphs and line breaks kept, lists as "- ", checkboxes as ☐ / ☑, headings as "## ",
    links as "words (address)", attachments left out (they come in as files). */
export function enmlText(enml: string): string {
  let s = cdata(String(enml || ""));
  const body = s.match(/<en-note[^>]*>([\s\S]*)<\/en-note>/i);
  if (body) s = body[1];
  /* line breaks in the source are only layout (as in HTML): gone between tags, a space inside text */
  s = s.replace(/>\s*\n\s*</g, "><").replace(/\s*\n\s*/g, " ");
  s = s
    .replace(/<en-media[^>]*\/?>(\s*<\/en-media>)?/gi, "")
    .replace(/<en-todo[^>]*checked="true"[^>]*\/?>(\s*<\/en-todo>)?/gi, "☑ ")
    .replace(/<en-todo[^>]*\/?>(\s*<\/en-todo>)?/gi, "☐ ")
    .replace(/<a\s[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, words: string) => {
      const w = words.replace(/<[^>]+>/g, "").trim();
      const h = decodeEntities(href);
      return !w || w === h || decodeEntities(w) === h ? h : w + " (" + h + ")";
    })
    .replace(/<br\s*\/?>/gi, "\n")
    /* Evernote writes one <div> per line: a closing block ends a line, an opening one adds nothing */
    .replace(/<h[1-6][^>]*>/gi, "\n## ")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<\/?(ul|ol|table)[^>]*>/gi, "\n")
    .replace(/<\/(div|p|h[1-6]|li|tr|blockquote|pre)>/gi, "\n")
    .replace(/<(div|p|blockquote|pre|tr)(\s[^>]*)?>/gi, "")
    .replace(/<\/t[dh]>/gi, "\t")
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s).replace(/ /g, " ");
  return s
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Every note in an export. A note's `key` (date and title) tells whether it was imported before. */
export function enexNotes(xml: string): EnexNote[] {
  const out: EnexNote[] = [];
  for (const chunk of String(xml || "").split(/<note>/i).slice(1)) {
    const note = chunk.split(/<\/note>/i)[0];
    /* the text first, so a <title> or <data> inside it can't be mistaken for the note's own */
    const content = tagIn(note, "content");
    const rest = note.replace(/<content(?:\s[^>]*)?>[\s\S]*?<\/content>/i, "");
    const title = decodeEntities(cdata(tagIn(rest, "title"))).trim();
    const created = enexDate(tagIn(rest, "created"));
    const updated = enexDate(tagIn(rest, "updated")) || created;
    const tags = tagsIn(rest, "tag").map((t) => decodeEntities(cdata(t)).trim()).filter(Boolean);
    const res: EnexRes[] = [];
    for (const rc of rest.split(/<resource>/i).slice(1)) {
      const r = rc.split(/<\/resource>/i)[0];
      const b64 = tagIn(r, "data").replace(/\s+/g, "");
      if (!b64) continue;
      const mime = tagIn(r, "mime").trim().toLowerCase() || "application/octet-stream";
      const file = decodeEntities(cdata(tagIn(r, "file-name"))).trim();
      const n = res.filter((x) => x.mime.split("/")[0] === mime.split("/")[0]).length + 1;
      const base = (title || "Evernote") + (n > 1 ? " (" + n + ")" : "");
      res.push({ mime, b64, name: file || base + "." + extFor(mime) });
    }
    out.push({ title, created, updated, text: enmlText(content), tags, res, key: "en:" + created + ":" + title.toLowerCase().slice(0, 60) });
  }
  return out;
}

function extFor(mime: string): string {
  if (/^audio\//.test(mime)) return extFrom("", mime);
  const m: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf", "text/plain": "txt", "text/html": "html" };
  return m[mime] || mime.split("/")[1]?.replace(/[^a-z0-9]/gi, "").slice(0, 5) || "bin";
}

/** Which notes are new: not imported before (by key), counted for the confirm line. */
export function enexPlan(notes: EnexNote[], seen: Set<string>) {
  const fresh = notes.filter((n) => !seen.has(n.key));
  const kind = (n: EnexNote, k: string) => n.res.filter((r) => r.mime.startsWith(k)).length;
  return {
    fresh,
    skipped: notes.length - fresh.length,
    audio: fresh.reduce((a, n) => a + kind(n, "audio/"), 0),
    images: fresh.reduce((a, n) => a + kind(n, "image/"), 0),
    files: fresh.reduce((a, n) => a + n.res.length - kind(n, "audio/") - kind(n, "image/"), 0),
  };
}
