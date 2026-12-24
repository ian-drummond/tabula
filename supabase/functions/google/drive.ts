// Reading a file from the owner's Drive for a document (action `drive_read` in index.ts). Pure functions (no Deno calls) so they are
// tested with vitest (drive.test.ts). The function only fetches; the browser turns the bytes into text (src/docText.ts).

export const TEXT_CAP = 3 * 1024 * 1024;
export const BIN_CAP = 10 * 1024 * 1024;

const APPS = "application/vnd.google-apps.";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type Plan =
  | { how: "export"; mime: string }
  | { how: "media"; kind: "text" | "bin"; cap: number }
  | { how: "none" }
  | { how: "too_large" };

/* how to get a file's text, from its Drive type and size (bytes, as Drive reports it; absent for Google's own formats) */
export function planFor(mimeType: string, size?: number | string): Plan {
  const m = String(mimeType || "").toLowerCase();
  const n = size == null || size === "" ? NaN : +size;
  if (m === APPS + "document" || m === APPS + "presentation") return { how: "export", mime: "text/plain" };
  if (m === APPS + "spreadsheet") return { how: "export", mime: "text/csv" }; // Drive exports the first sheet only
  if (m.startsWith(APPS)) return { how: "none" }; // folder, form, drawing, shortcut, map, site…
  // a picture is fetched too: the browser has its text read (src/readPictures.ts)
  if (m === "application/pdf" || m === DOCX || /^image\/(jpeg|png|gif|webp|heic|heif|bmp|avif)$/.test(m)) return n > BIN_CAP ? { how: "too_large" } : { how: "media", kind: "bin", cap: BIN_CAP };
  if (m.startsWith("text/") || m === "application/json" || m.endsWith("+json") || m === "application/xml" || m.endsWith("+xml") || m === "application/xhtml+xml") {
    return { how: "media", kind: "text", cap: TEXT_CAP }; // a larger file is cut off with a Range request
  }
  return { how: "none" };
}

/* a file's own name as a title: a Google file has none to strip, an uploaded one loses its extension */
export function titleOf(name: string, mimeType: string): string {
  const s = String(name || "").trim();
  if (String(mimeType || "").startsWith(APPS)) return s;
  return s.replace(/\.[A-Za-z0-9]{1,5}$/, "").trim() || s;
}

/* a reason code for an error Google sent back, or "" when it is none we know */
export function reasonFor(status: number, message: string): string {
  const m = String(message || "").toLowerCase();
  if (status === 404) return "not_found";
  if (status === 403 && /export.*(limit|large)|too large/.test(m)) return "too_large";
  if (status === 403 && /scope|insufficient|not been used|disabled/.test(m)) return "scope_missing";
  if (status === 403) return "no_access";
  if (status === 429) return "busy";
  return "";
}

/* did the owner allow reading all of Drive? (with only `drive.file`, Drive answers "not found" for a file the app did not make) */
export const canReadDrive = (scope: unknown): boolean =>
  String(scope || "").split(/\s+/).some((s) => /\/auth\/drive(\.readonly)?$/.test(s));

/* the Drive file id in a request, or "" when it is not one (ids are long runs of letters, digits, - and _) */
export const cleanId = (s: unknown): string => {
  const t = String(s || "").trim();
  return /^[A-Za-z0-9_-]{20,200}$/.test(t) ? t : "";
};

/* ---------- upload: the owner's files kept in a "Second Thoughts" folder in their Drive ---------- */
export const FOLDER_NAME = "Second Thoughts";
export const UPLOAD_CAP = 10 * 1024 * 1024;

/* the link to a Drive file is made from its id, never its place, so moving the file in Drive keeps it working */
export const driveLink = (id: string) => "https://drive.google.com/file/d/" + id + "/view";

/* Drive's search for the folder (with `drive.file` it only ever sees folders this app made) */
export const folderQuery = () => `name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;

/* a file name Drive will take: no control characters, not empty, not huge */
export const cleanName = (s: unknown): string => String(s || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200) || "Untitled";

export const cleanMime = (s: unknown): string => (/^[\w.+-]+\/[\w.+-]+$/.test(String(s || "").trim()) ? String(s).trim().toLowerCase() : "application/octet-stream");

/* the body of a Drive multipart upload: the file's details as JSON, then its bytes */
export function multipartBody(meta: Record<string, unknown>, bytes: Uint8Array, mime: string, boundary: string): Uint8Array {
  const enc = new TextEncoder();
  const head = enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${cleanMime(mime)}\r\n\r\n`);
  const tail = enc.encode(`\r\n--${boundary}--`);
  const out = new Uint8Array(head.length + bytes.length + tail.length);
  out.set(head, 0); out.set(bytes, head.length); out.set(tail, head.length + bytes.length);
  return out;
}

/* ---------- big files: a resumable upload. The function starts the session (it holds the token); the browser then sends the bytes
   straight to Drive at the session's address, which needs no token and answers the page's origin (CORS). ---------- */
export const RESUMABLE_CAP = 500 * 1024 * 1024;

/* the page's origin, only when it is one the app runs on (https, or localhost while developing) */
export const cleanOrigin = (s: unknown): string => {
  const t = String(s || "").trim();
  return /^https:\/\/[\w.-]+(:\d+)?$/.test(t) || /^http:\/\/localhost(:\d+)?$/.test(t) ? t : "";
};

/* the request that starts a resumable upload: where to send it and its headers (the body is the file's details as JSON) */
export function resumableStart(size: number, mime: string, origin: string) {
  return {
    url: "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name",
    headers: { "content-type": "application/json; charset=UTF-8", "x-upload-content-type": cleanMime(mime), "x-upload-content-length": String(size), origin },
  };
}
