/*
  Documents (docs/product/plan-documents.md): an item with kind "document" keeps a link to a file or page that lives somewhere
  else, and later its stripped-down text. This file is the pure part: reading a link, reading what a drag or paste carries, and
  building the record. The legacy app gets it as `window.tabulaDocuments`; the assistant's `add_document` command uses it too.

  The record: a normal item (`text` is the title, `detail` the text, `date` the day it was added) plus
    doc: { provider, url, fileId?, label, textStatus }
  A Drive link is built from the file id, never from a folder path, so moving the file in Drive keeps it working.
*/
export type DocProvider = "gdrive" | "web" | "other";
export type DocInfo = { provider: DocProvider; url: string; fileId?: string; label: string; textStatus: "none" | "ok" | "failed" };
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
  return {
    id: o.id, kind: "document", text: title, date: o.today, sphere: o.sphere,
    people: [], events: [], colls: [], related: [], created: o.now ?? Date.now(), history: [],
    src: o.src || { name: "Link", loc: p.host }, doc,
  };
}

/* the address to open for a document, or "" for one with no link */
export const docUrl = (it: { doc?: { url?: string } }): string => {
  const u = it && it.doc && it.doc.url;
  return u && asUrl(u) ? u : "";
};
