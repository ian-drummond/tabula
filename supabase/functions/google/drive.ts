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
  if (m === "application/pdf" || m === DOCX) return n > BIN_CAP ? { how: "too_large" } : { how: "media", kind: "bin", cap: BIN_CAP };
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
