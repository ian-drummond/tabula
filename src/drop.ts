/* What happens to files dragged into the app from the computer (or another app): which are pictures, which are other files, and
   which are refused, with the reason in plain words. The legacy app (`window.tabulaDrop`) does the adding:
   - a picture is shrunk and kept in the app (so grids and timelines load fast); with My Google Drive on, its original also goes to Drive;
   - any other file becomes a document (or attaches to the item it lands on); its original goes where Settings › Appearance says.
   Drive keeps files up to DRIVE_MAX; the app's own storage up to APP_MAX. Text is read from files up to READ_MAX; a bigger file is
   still kept, without its text. */

import { linkFromDrop, type DropData, type DroppedLink } from "./documents";

export const MB = 1024 * 1024;
export const IMAGE_MAX = 50 * MB;
export const DRIVE_MAX = 500 * MB;
export const APP_MAX = 25 * MB;
export const READ_MAX = 25 * MB;
/* audio becomes a voice note (src/voice.ts): kept in the app's storage, whose per-file limit is 50 MB */
export const AUDIO_MAX = 50 * MB;
/* an Evernote export (.enex) is read for the recordings inside it */
export const ENEX_MAX = 300 * MB;

export type Mode = "app" | "drive" | "link";
export type DropFile = { name: string; type?: string; size: number; dir?: boolean };
export type Refused = { name: string; why: string };

const IMG_EXT = /\.(jpe?g|png|gif|webp|heic|heif|bmp|avif|tiff?)$/i;
export const isImage = (f: DropFile): boolean => /^image\//i.test(String(f.type || "")) || IMG_EXT.test(String(f.name || ""));

const AUDIO_EXT = /\.(m4a|mp3|wav|aac|caf|ogg|oga|opus|flac|amr|aiff?|weba)$/i;
export const isAudio = (f: DropFile): boolean => /^audio\//i.test(String(f.type || "")) || AUDIO_EXT.test(String(f.name || ""));
export const isEnex = (f: DropFile): boolean => /\.enex$/i.test(String(f.name || ""));

/* a dropped folder arrives as a file too; the app marks it `dir` (from the drop's entry) */
const looksLikeFolder = (f: DropFile): boolean => !!f.dir;

export const sizeText = (n: number): string => (n >= MB ? Math.round(n / MB).toLocaleString("en-US") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");

/* the most a file can be to be kept in this mode (links only keeps nothing, so only text is taken and the read limit applies) */
export const fileMax = (mode: Mode): number => (mode === "drive" ? DRIVE_MAX : mode === "app" ? APP_MAX : READ_MAX);

export function sortDrop<F extends DropFile>(files: Iterable<F>, mode: Mode): { images: F[]; files: F[]; audio: F[]; enex: F[]; refused: Refused[] } {
  const images: F[] = [], out: F[] = [], audio: F[] = [], enex: F[] = [], refused: Refused[] = [];
  for (const f of files) {
    const name = String(f.name || "File");
    if (looksLikeFolder(f)) { refused.push({ name, why: "is a folder. Drop the files inside it instead." }); continue; }
    if (!f.size) { refused.push({ name, why: "is empty." }); continue; }
    if (isImage(f)) {
      if (f.size > IMAGE_MAX) refused.push({ name, why: `is ${sizeText(f.size)}, too large for a picture (the limit is ${sizeText(IMAGE_MAX)}).` });
      else images.push(f);
      continue;
    }
    if (isAudio(f)) {
      if (f.size > AUDIO_MAX) refused.push({ name, why: `is ${sizeText(f.size)}, too large for a voice note (the limit is ${sizeText(AUDIO_MAX)}).` });
      else audio.push(f);
      continue;
    }
    if (isEnex(f)) {
      if (f.size > ENEX_MAX) refused.push({ name, why: `is ${sizeText(f.size)}, too large to read (the limit is ${sizeText(ENEX_MAX)}). Export fewer notes at a time.` });
      else enex.push(f);
      continue;
    }
    const max = fileMax(mode);
    if (f.size > max) {
      const hint = mode === "drive" ? "" : " Choose My Google Drive in Settings › Appearance › Attachments to keep files up to " + sizeText(DRIVE_MAX) + ".";
      refused.push({ name, why: `is ${sizeText(f.size)}, over the ${sizeText(max)} limit.${hint}` });
      continue;
    }
    out.push(f);
  }
  return { images, files: out, audio, enex, refused };
}

/* one toast line for everything refused */
export function refusedText(r: Refused[]): string {
  if (!r.length) return "";
  if (r.length === 1) return `Not added: ${r[0].name} ${r[0].why}`;
  return `Not added (${r.length}): ` + r.map((x) => `${x.name} ${x.why}`).join(" ");
}

/* is a file small enough to read its text in the browser? */
export const canRead = (f: DropFile): boolean => f.size <= READ_MAX;

/* dropped text with no link in it becomes a capture: trimmed, and nothing when it is only whitespace */
export const dropText = (text: unknown): string => String(text || "").replace(/\r\n?/g, "\n").trim();


/* dropped words or a link: a dragged link (or text that is only an address) becomes a document; dragged prose becomes a capture, even
   when the selection happens to hold a link; nothing usable is "none" */
export type DropIntent = { kind: "link"; link: DroppedLink } | { kind: "text"; text: string } | { kind: "none" };
export function dropIntent(d: DropData): DropIntent {
  const link = linkFromDrop(d), text = dropText(d.text);
  const dragged = !!String(d.uriList || "").trim() || !!String(d.mozUrl || "").trim();
  if (link && (dragged || !text || text === link.url || text === link.title)) return { kind: "link", link };
  if (text) return { kind: "text", text };
  return link ? { kind: "link", link } : { kind: "none" };
}
