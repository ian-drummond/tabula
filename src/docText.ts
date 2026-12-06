/*
  Documents, step 2 (docs/product/plan-documents.md): getting the stripped-down text out of a web page or a file. All pure
  functions, so they are easy to test; the app gets them through `window.tabulaDocuments`, together with src/documents.ts.

    htmlToText     a web page's title and readable text (main or article first; navigation, scripts and forms dropped)
    docxToText     a Word file's paragraphs
    pdfToText      a PDF's text (the parser loads only when a PDF is read)
    textFromFile   any dropped or picked file, by its name and type
    readFromLink   a web address, through the `fetch-doc` Edge Function (which only fetches; the stripping happens here)
*/
import { readEntries, readFile } from "./zip";
import { parseLink } from "./documents";

export type ReadStatus = "ok" | "none" | "failed";
/* what reading something gave back: status "none" is "nothing to read here" (a scan, a photo, a kind of file we can't read) */
export type ReadResult = { status: ReadStatus; text: string; title?: string; truncated?: boolean; note?: string };

export const MAX_TEXT = 200_000;

const ENT: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", copy: "©", reg: "®", trade: "™", bull: "•", middot: "·", laquo: "«", raquo: "»", eacute: "é",
};
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "";
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

/* tidy text: one newline style, no control characters, no trailing spaces, at most one blank line in a row, capped */
export function cleanText(s: string, max = MAX_TEXT): { text: string; truncated: boolean } {
  let t = String(s || "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/[\t ]+/g, " ");
  t = t.split("\n").map((l) => l.replace(/\s+$/g, "").replace(/ {2,}/g, " ")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (t.length <= max) return { text: t, truncated: false };
  return { text: t.slice(0, max).replace(/\s+\S*$/, "").trimEnd(), truncated: true };
}

/* ---------- web pages ---------- */
const DROP_BLOCKS = /<(script|style|noscript|svg|template|iframe|canvas|form|select|button|nav|footer|aside|head)\b[\s\S]*?<\/\1\s*>/gi;
const metaContent = (h: string, key: string) => {
  const m = h.match(new RegExp(`<meta\\b[^>]*?(?:property|name)\\s*=\\s*["']${key}["'][^>]*?>`, "i"));
  const c = m && m[0].match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  return c ? c[1] ?? c[2] ?? "" : "";
};
function blocksToText(h: string): string {
  return decodeEntities(
    h.replace(DROP_BLOCKS, " ")
      .replace(/<h([1-6])\b[^>]*>/gi, (_m, n: string) => "\n\n" + "#".repeat(+n) + " ")
      .replace(/<li\b[^>]*>/gi, "\n- ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|h[1-6]|ul|ol|blockquote|pre|table|figure)\s*>/gi, "\n\n")
      .replace(/<\/(div|section|article|main|tr|dd|dt|header|figcaption)\s*>/gi, "\n")
      .replace(/<\/t[dh]\s*>/gi, " ")
      .replace(/<[^>]*>/g, ""),
  );
}
export function htmlToText(html: string): { title: string; text: string; truncated: boolean } {
  const h = String(html || "").replace(/<!--[\s\S]*?-->/g, " ");
  const t = h.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  const title = decodeEntities((metaContent(h, "og:title") || (t ? t[1] : "")).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
  const longest = (re: RegExp) => [...h.matchAll(re)].map((m) => m[0]).sort((a, b) => b.length - a.length)[0];
  const body = (h.match(/<body\b[\s\S]*<\/body\s*>/i) || [h])[0];
  const whole = cleanText(blocksToText(body));
  const core = longest(/<main\b[\s\S]*?<\/main\s*>/gi) || longest(/<article\b[\s\S]*?<\/article\s*>/gi);
  const part = core ? cleanText(blocksToText(core)) : null;
  // use the main part unless it is nearly empty beside the whole page
  const pick = part && part.text.length >= 200 ? part : part && part.text.length >= whole.text.length * 0.5 ? part : whole;
  return { title, text: pick.text, truncated: pick.truncated };
}

/* ---------- Word ---------- */
export async function docxToText(bytes: Uint8Array): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const e = readEntries(view).find((x) => x.name === "word/document.xml");
  if (!e) throw new Error("Not a Word document");
  const xml = new TextDecoder().decode(await readFile(view, e));
  let out = "";
  for (const m of xml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>|<\/w:p>/g)) {
    if (m[1] !== undefined) out += decodeEntities(m[1]);
    else if (m[0].startsWith("<w:tab")) out += "\t";
    else if (m[0].startsWith("<w:br")) out += "\n";
    else out += "\n";
  }
  return out;
}

/* ---------- PDF ---------- */
export async function pdfToText(bytes: Uint8Array): Promise<{ text: string; title?: string }> {
  const { getDocumentProxy, extractText, getMeta } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  let title: string | undefined;
  try { const meta = await getMeta(pdf); const t = (meta.info as { Title?: unknown } | undefined)?.Title; if (typeof t === "string" && t.trim()) title = t.trim(); } catch { /* no title */ }
  return { text: Array.isArray(text) ? text.join("\n\n") : String(text || ""), title };
}

/* a file name as a title: no extension, underscores and dashes as spaces when there are no spaces already */
export function stemTitle(name: string): string {
  const s = String(name || "").replace(/\.[A-Za-z0-9]{1,5}$/, "").trim();
  return (/\s/.test(s) ? s : s.replace(/[_-]+/g, " ")).trim().slice(0, 300);
}

const finish = (raw: string, title?: string): ReadResult => {
  const c = cleanText(raw);
  return c.text ? { status: "ok", text: c.text, title, truncated: c.truncated || undefined } : { status: "none", text: "", title, note: "No text was found in it (it may be a scan or a picture)." };
};

/* ---------- files from the computer ---------- */
export type FileLike = { name: string; type?: string; size?: number; arrayBuffer(): Promise<ArrayBuffer>; text(): Promise<string> };
export async function textFromFile(f: FileLike): Promise<ReadResult> {
  const name = String(f.name || ""), type = String(f.type || "").toLowerCase();
  try {
    if (/\.docx$/i.test(name) || type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return finish(await docxToText(new Uint8Array(await f.arrayBuffer())), stemTitle(name));
    if (/\.pdf$/i.test(name) || type === "application/pdf") { const r = await pdfToText(new Uint8Array(await f.arrayBuffer())); return finish(r.text, r.title || stemTitle(name)); }
    if (/\.html?$/i.test(name) || type === "text/html" || type === "application/xhtml+xml") { const r = htmlToText(await f.text()); return finish(r.text, r.title || stemTitle(name)); }
    if (/\.(txt|md|markdown|csv|tsv|log|json|xml|ya?ml|ini|srt|vtt)$/i.test(name) || type.startsWith("text/")) return finish(await f.text(), stemTitle(name));
  } catch {
    return { status: "failed", text: "", note: "Couldn't read this file. It may be damaged or protected." };
  }
  return { status: "none", text: "", note: "This kind of file can't be read yet." };
}

/* ---------- web addresses ---------- */
/* what the Edge Functions hand back: `fetch-doc` for a web address, `google` (action drive_read) for a Drive file, which also names the file */
export type Fetched = { ok: boolean; reason?: string; finalUrl?: string; contentType?: string; text?: string; base64?: string; truncated?: boolean; name?: string; modifiedTime?: string };
export type FetchDoc = (url: string) => Promise<Fetched>;
export type DriveDoc = (fileId: string) => Promise<Fetched>;

const WHY: Record<string, string> = {
  not_connected: "Google isn't connected. Connect it on the Data page to read Drive files.",
  expired: "Google needs to be connected again (Data page › Google).",
  scope_missing: "Google needs to be connected again to allow reading Drive (Data page › Google › Disconnect, then Connect Google).",
  not_found: "Drive couldn't find that file. It may be deleted, or your Google account can't open it.",
  no_access: "Your Google account can't open that file.",
  busy: "Google is busy. Try again in a minute.",
  bad_id: "That doesn't look like a Drive file link.",
  blocked: "That address isn't allowed.", bad_url: "That doesn't look like a web address.", timeout: "The page took too long to answer.",
  too_large: "The page is too large to read.", network: "Couldn't reach the page.", status_401: "The page needs a sign-in, so its text can't be read.",
  status_403: "The page needs a sign-in, so its text can't be read.", status_404: "The page wasn't found (404).", status_410: "The page is gone (410).",
};
export const whyNot = (reason?: string) => WHY[String(reason || "")] || (/^status_\d+$/.test(String(reason || "")) ? "The page answered with an error (" + String(reason).slice(7) + ")." : "Couldn't read the page.");

/* why a file could not be kept in Drive, in plain words (used when the app keeps it in its own storage instead) */
const UP: Record<string, string> = {
  not_connected: "Google isn't connected.", expired: "Google needs to be connected again.", scope_missing: "Google needs to be connected again.",
  too_large: "It is over 500 MB.", bad_file: "It couldn't be read.", no_access: "Google wouldn't allow it.", busy: "Google is busy.", network: "Couldn't reach Google.",
};
export const whyUpload = (reason?: string) => UP[String(reason || "")] || "Drive didn't take it.";

const b64ToBytes = (b64: string) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

/* what a Google file type is called, for "can't be read" notes */
const driveKind = (ct: string) => {
  const k = (ct.match(/vnd\.google-apps\.([a-z-]+)/) || [])[1];
  return k ? ({ folder: "folder", form: "Google Form", drawing: "Google Drawing", shortcut: "shortcut", site: "Google Site" } as Record<string, string>)[k] || "Google " + k : ct.split(";")[0] || "kind of";
};

/* turn what a function fetched into text. `named` is a file name from Drive, used when the content has no title of its own. */
async function fromFetched(r: Fetched, what: "page" | "file", named?: string): Promise<ReadResult> {
  const ct = String(r.contentType || "").toLowerCase();
  const cut = (f: ReadResult, more?: boolean): ReadResult => (r.truncated || more ? { ...f, truncated: true } : f);
  try {
    if (r.base64 && ct.includes("pdf")) { const x = await pdfToText(b64ToBytes(r.base64)); return cut(finish(x.text, named || x.title)); }
    if (r.base64 && ct.includes("wordprocessingml")) return cut(finish(await docxToText(b64ToBytes(r.base64)), named));
    if (typeof r.text === "string") {
      if (ct.includes("html")) { const x = htmlToText(r.text); return cut(finish(x.text, named || x.title), x.truncated); }
      if (ct.startsWith("text/") || ct.includes("json") || ct.includes("xml")) return cut(finish(r.text, named));
    }
  } catch {
    return { status: "failed", text: "", title: named, note: what === "page" ? "Couldn't read the page's contents." : "Couldn't read the file's contents." };
  }
  const kind = driveKind(ct);
  return { status: "none", text: "", title: named, note: /^(folder|shortcut)$/.test(kind) ? "A " + kind + " has no text to save." : "That link is a " + kind + " file, which can't be read yet." };
}

export async function readFromLink(url: string, fetchDoc?: FetchDoc, driveDoc?: DriveDoc): Promise<ReadResult> {
  const p = parseLink(url);
  if (!p) return { status: "failed", text: "", note: WHY.bad_url };
  if (p.provider === "gdrive") {
    if (!p.fileId) return { status: "none", text: "", note: "That Drive link doesn't point to one file." };
    if (!driveDoc) return { status: "failed", text: "", note: "Reading Drive files isn't available here." };
    let d: Fetched;
    try { d = await driveDoc(p.fileId); } catch { return { status: "failed", text: "", note: WHY.network }; }
    if (!d || !d.ok) return { status: "failed", text: "", note: whyNot(d && d.reason) };
    return fromFetched(d, "file", d.name || undefined);
  }
  if (!fetchDoc) return { status: "failed", text: "", note: "Reading web pages isn't available here." };
  let r: Fetched;
  try { r = await fetchDoc(p.url); } catch { return { status: "failed", text: "", note: WHY.network }; }
  if (!r || !r.ok) return { status: "failed", text: "", note: whyNot(r && r.reason) };
  return fromFetched(r, "page");
}
