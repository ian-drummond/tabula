/*
  Documents (docs/product/plan-documents.md): an item with kind "document" keeps a link to a file or page that lives somewhere
  else, and later its stripped-down text. This file is the pure part: reading a link, reading what a drag or paste carries, and
  building the record. The legacy app gets it as `window.tabulaDocuments`; the assistant's `add_document` command uses it too.

  The record: a normal item (`text` is the title, `detail` the text, `date` the day it was added) plus
    doc: { provider, url, fileId?, label, textStatus }
  A Drive link is built from the file id, never from a folder path, so moving the file in Drive keeps it working.
*/
import type { ReadResult, ScanInfo } from "./docText";

export type DocProvider = "gdrive" | "web" | "upload" | "other";
/* `titleAuto`: the title was made from the address or file name, so a better one read from the page may replace it.
   `textHash`: a fingerprint of the text read into `detail`, so a refresh never overwrites text the owner has edited. */
export type DocInfo = {
  provider: DocProvider; url: string; fileId?: string; label: string; textStatus: "none" | "ok" | "failed";
  titleAuto?: boolean; textHash?: string; fetchedAt?: number; note?: string; truncated?: boolean;
  fileName?: string; mime?: string; bytes?: number; summary?: string;
  /** read from pictures by the AI (src/readPictures.ts): how many pages, and which weren't */
  scan?: ScanInfo;
  /** the image a document was made from (a photo of a page), and when the background pass tried to read it */
  photo?: string; looked?: number;
};
export type ParsedLink = { url: string; provider: DocProvider; fileId?: string; label: string; host: string };

const DRIVE_ID = /^[\w-]{10,}$/;
/* Google Docs, Sheets, Slides, Forms and Drawings: docs.google.com/<kind>/d/<id>/… */
const DOCS_KINDS: Record<string, string> = { document: "Google Doc", spreadsheets: "Google Sheet", presentation: "Google Slides", forms: "Google Form", drawings: "Google Drawing" };

function asUrl(raw: string): URL | null {
  const s = String(raw || "").trim();
  if (!/^https?:\/\/\S+$/i.test(s)) return null;
  try { return new URL(s); } catch { return null; }
}

/* a web address, understood: what it is, where it lives and a link that doesn't depend on a folder */
export function parseLink(raw: string): ParsedLink | null {
  const u = asUrl(raw);
  if (!u) return null;
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const path = u.pathname;
  if (host === "docs.google.com") {
    const m = path.match(/^(?:\/u\/\d+)?\/(document|spreadsheets|presentation|forms|drawings)(?:\/u\/\d+)?\/d\/(?:e\/)?([\w-]+)/);
    if (m && DRIVE_ID.test(m[2])) {
      const [, kind, id] = m;
      return { url: `https://docs.google.com/${kind}/d/${id}/edit`, provider: "gdrive", fileId: id, label: DOCS_KINDS[kind], host };
    }
  }
  if (host === "drive.google.com") {
    const f = path.match(/^(?:\/u\/\d+)?\/file\/d\/([\w-]+)/);
    if (f && DRIVE_ID.test(f[1])) return { url: `https://drive.google.com/file/d/${f[1]}/view`, provider: "gdrive", fileId: f[1], label: "Drive file", host };
    const o = path === "/open" || path === "/uc" ? u.searchParams.get("id") : null;
    if (o && DRIVE_ID.test(o)) return { url: `https://drive.google.com/file/d/${o}/view`, provider: "gdrive", fileId: o, label: "Drive file", host };
    const d = path.match(/\/folders\/([\w-]+)/);
    if (d && DRIVE_ID.test(d[1])) return { url: `https://drive.google.com/drive/folders/${d[1]}`, provider: "gdrive", fileId: d[1], label: "Drive folder", host };
  }
  return { url: u.href, provider: "web", label: host, host };
}

/* a readable placeholder title from the address alone (a later step reads the real title from the file or page) */
export function titleFromLink(p: ParsedLink): string {
  if (p.provider === "gdrive") return "Untitled " + p.label;
  let t = p.host;
  try { t += decodeURIComponent(new URL(p.url).pathname).replace(/\/$/, ""); } catch { /* keep the host */ }
  return t.slice(0, 80);
}

/* what a drag or a paste carries, as named by the browser: text/uri-list, text/x-moz-url, text/plain, text/html */
export type DropData = { uriList?: string; mozUrl?: string; text?: string; html?: string };
export type DroppedLink = { url: string; title?: string };

const decodeEntities = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const cleanText = (s: string) => decodeEntities(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/* the first web address in what was dropped or pasted, with a title when the source gave one (a dragged link carries its text) */
export function linkFromDrop(d: DropData): DroppedLink | null {
  const fromHtml = (() => {
    const m = String(d.html || "").match(/<a\b[^>]*?\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!m) return null;
    const url = decodeEntities(m[1]);
    return asUrl(url) ? { url, title: cleanText(m[2]) || undefined } : null;
  })();
  for (const line of String(d.uriList || "").split(/\r?\n/)) {
    const l = line.trim();
    if (l && !l.startsWith("#") && asUrl(l)) return { url: l, title: fromHtml && fromHtml.url === l ? fromHtml.title : undefined };
  }
  const moz = String(d.mozUrl || "").split(/\r?\n/);
  if (moz[0] && asUrl(moz[0].trim())) return { url: moz[0].trim(), title: (moz[1] || "").trim() || undefined };
  const t = String(d.text || "").trim();
  if (asUrl(t)) return { url: t, title: fromHtml && fromHtml.url === t ? fromHtml.title : undefined };
  return fromHtml;
}

/* a new document item from a link. Never writes anything; the caller saves it (`save("items", …)`). */
export type NewDocOpts = { id: string; today: string; sphere: string; title?: string; now?: number; src?: { name: string; loc: string } };
export function newDocument(raw: string, o: NewDocOpts): Record<string, unknown> | null {
  const p = parseLink(raw);
  if (!p) return null;
  const title = String(o.title || "").replace(/\s+/g, " ").trim().slice(0, 300) || titleFromLink(p);
  const doc: DocInfo = { provider: p.provider, url: p.url, label: p.label, textStatus: "none" };
  if (p.fileId) doc.fileId = p.fileId;
  if (!String(o.title || "").trim()) doc.titleAuto = true;
  return {
    id: o.id, kind: "document", text: title, date: o.today, sphere: o.sphere,
    people: [], events: [], colls: [], related: [], created: o.now ?? Date.now(), history: [],
    src: o.src || { name: "Link", loc: p.host }, doc,
  };
}

/* a new document from a file on the computer. The original is attached by the caller if it is kept (item.files). */
export type NewFileDocOpts = { id: string; today: string; sphere: string; title: string; fileName: string; mime?: string; bytes?: number; now?: number };
export function newFileDocument(o: NewFileDocOpts): Record<string, unknown> {
  const doc: DocInfo = { provider: "upload", url: "", label: "File", textStatus: "none", fileName: o.fileName };
  if (o.mime) doc.mime = o.mime;
  if (o.bytes) doc.bytes = o.bytes;
  return {
    id: o.id, kind: "document", text: String(o.title || o.fileName).replace(/\s+/g, " ").trim().slice(0, 300) || "Untitled file", date: o.today, sphere: o.sphere,
    people: [], events: [], colls: [], related: [], created: o.now ?? Date.now(), history: [],
    src: { name: "File", loc: o.fileName }, doc,
  };
}

/* a document made from a photo of a page: the photo stays an image and is linked to it, so nothing is stored twice */
export function newPhotoDocument(o: { id: string; day: string; sphere: string; title?: string; photo: string; fileName?: string; now?: number }): Record<string, unknown> {
  const it = newFileDocument({ id: o.id, today: o.day, sphere: o.sphere, title: o.title || "Photo", fileName: o.fileName || "Photo", now: o.now });
  Object.assign(it.doc as DocInfo, { label: "Photo", photo: o.photo, titleAuto: true });
  it.src = { name: "Photo", loc: "" };
  return it;
}
/* in words, how a document's text was read from pictures; "" for ordinary text */
export function scanSay(d: Pick<DocInfo, "scan" | "photo">): string {
  const s = d.scan;
  if (!s) return "";
  const gone = (s.missed || 0) + (s.left || 0), pg = (n: number) => n + (n === 1 ? " page" : " pages");
  return (s.hand ? "Read from handwriting" : d.photo ? "Read from a photo" : "Read from a scan") + " by the AI, so check names and numbers." + (gone ? ` ${pg(gone)} couldn't be included${s.left ? " (the first " + s.read + " scanned pages are read)" : ""}.` : "");
}

/* a short fingerprint (FNV-1a) of some text, kept to tell whether it has been edited since it was read */
export function hashText(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16) + ":" + s.length;
}
export const wordCount = (s: string) => (String(s || "").match(/\S+/g) || []).length;

/* put what was read into a document (mutates it; the caller saves). The text goes in `detail`, which is what the database
   indexes for search, but only into an empty field or one still holding the text last read: text the owner has edited is never
   replaced (`edited` says so). A title made from the address is replaced by the page's own title. */
export function applyRead(it: Record<string, any>, res: ReadResult, now = Date.now()): { edited: boolean } { // eslint-disable-line @typescript-eslint/no-explicit-any
  const doc: DocInfo = (it.doc = it.doc || { provider: "other", url: "", label: "Link", textStatus: "none" });
  doc.textStatus = res.status;
  doc.fetchedAt = now;
  if (res.note) doc.note = res.note; else delete doc.note;
  if (res.scan) doc.scan = res.scan; else if (res.status === "ok") delete doc.scan;
  if (res.truncated) doc.truncated = true; else delete doc.truncated;
  let edited = false;
  if (res.status === "ok") {
    const was = String(it.detail || "");
    if (!was.trim() || (doc.textHash && hashText(was) === doc.textHash)) { it.detail = res.text; doc.textHash = hashText(res.text); }
    else edited = true;
    if (res.title && doc.titleAuto) { it.text = res.title.replace(/\s+/g, " ").trim().slice(0, 300) || it.text; delete doc.titleAuto; }
  }
  // a title the source gave is worth keeping even when there was no text (a Drive folder or picture still has a name)
  if (res.status !== "ok" && res.status !== "failed" && res.title && doc.titleAuto) { it.text = res.title.replace(/\s+/g, " ").trim().slice(0, 300) || it.text; delete doc.titleAuto; }
  return { edited };
}

/* the address to open for a document, or "" for one with no link */
export const docUrl = (it: { doc?: { url?: string } }): string => {
  const u = it && it.doc && it.doc.url;
  return u && asUrl(u) ? u : "";
};
