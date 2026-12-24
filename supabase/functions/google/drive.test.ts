import { describe, it, expect } from "vitest";
import { planFor, titleOf, reasonFor, cleanId, canReadDrive, driveLink, folderQuery, cleanName, cleanMime, multipartBody, cleanOrigin, resumableStart, TEXT_CAP, BIN_CAP } from "./drive";

describe("google drive_read: how a file is read", () => {
  it("exports Google Docs and Slides as text and Sheets as CSV", () => {
    expect(planFor("application/vnd.google-apps.document")).toEqual({ how: "export", mime: "text/plain" });
    expect(planFor("application/vnd.google-apps.presentation")).toEqual({ how: "export", mime: "text/plain" });
    expect(planFor("application/vnd.google-apps.spreadsheet")).toEqual({ how: "export", mime: "text/csv" });
  });
  it("has no text for folders, forms, drawings and shortcuts", () => {
    for (const k of ["folder", "form", "drawing", "shortcut", "site"]) expect(planFor("application/vnd.google-apps." + k)).toEqual({ how: "none" });
  });
  it("downloads PDFs and Word files as bytes, up to the cap", () => {
    expect(planFor("application/pdf", 1000)).toEqual({ how: "media", kind: "bin", cap: BIN_CAP });
    expect(planFor("application/vnd.openxmlformats-officedocument.wordprocessingml.document", "2048")).toMatchObject({ how: "media", kind: "bin" });
    expect(planFor("application/pdf", BIN_CAP + 1)).toEqual({ how: "too_large" });
  });
  it("downloads text files as text, cutting a long one off", () => {
    expect(planFor("text/plain", TEXT_CAP * 5)).toEqual({ how: "media", kind: "text", cap: TEXT_CAP });
    expect(planFor("text/html")).toMatchObject({ how: "media", kind: "text" });
    expect(planFor("application/json")).toMatchObject({ how: "media", kind: "text" });
  });
  it("downloads a photo or scan, so its text can be read", () => {
    for (const k of ["image/jpeg", "image/png", "image/heic"]) expect(planFor(k, 5000), k).toEqual({ how: "media", kind: "bin", cap: BIN_CAP });
  });
  it("leaves odd pictures, archives and old Word files alone", () => {
    for (const k of ["image/tiff", "application/zip", "application/msword", "video/mp4", "", "application/octet-stream"]) expect(planFor(k), k).toEqual({ how: "none" });
  });
});

describe("google drive_read: titles, errors, ids", () => {
  it("keeps a Google file's name and drops an uploaded file's extension", () => {
    expect(titleOf("Budget plan", "application/vnd.google-apps.document")).toBe("Budget plan");
    expect(titleOf("v2.5 notes", "application/vnd.google-apps.document")).toBe("v2.5 notes");
    expect(titleOf("Annual report.pdf", "application/pdf")).toBe("Annual report");
    expect(titleOf(".pdf", "application/pdf")).toBe(".pdf");
  });
  it("names the reasons a read can fail", () => {
    expect(reasonFor(404, "File not found: abc")).toBe("not_found");
    expect(reasonFor(403, "The file is too large to be exported.")).toBe("too_large");
    expect(reasonFor(403, "Request had insufficient authentication scopes.")).toBe("scope_missing");
    expect(reasonFor(403, "The user does not have sufficient permissions for this file.")).toBe("no_access");
    expect(reasonFor(429, "rate")).toBe("busy");
    expect(reasonFor(500, "oops")).toBe("");
  });
  it("knows whether the connection may read all of Drive", () => {
    const base = "openid email https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/drive.file";
    expect(canReadDrive(base)).toBe(false);
    expect(canReadDrive(base + " https://www.googleapis.com/auth/drive.readonly")).toBe(true);
    expect(canReadDrive(base + " https://www.googleapis.com/auth/drive")).toBe(true);
    expect(canReadDrive("https://www.googleapis.com/auth/drive.metadata.readonly")).toBe(false);
    expect(canReadDrive(null)).toBe(false);
  });
  it("accepts only something shaped like a Drive file id", () => {
    expect(cleanId("1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789")).toBe("1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789");
    for (const s of ["", "short", "../../etc/passwd", "a/b" + "c".repeat(30), "id with space and more than twenty chars", null, undefined]) expect(cleanId(s), String(s)).toBe("");
  });
});

describe("google drive_upload: what is sent to Drive", () => {
  it("builds the link from the file id", () => {
    expect(driveLink("1AbC")).toBe("https://drive.google.com/file/d/1AbC/view");
  });
  it("looks for the Second Thoughts folder by name, not in the bin", () => {
    expect(folderQuery()).toContain("name = 'Second Thoughts'");
    expect(folderQuery()).toContain("trashed = false");
    expect(folderQuery()).toContain("application/vnd.google-apps.folder");
  });
  it("makes a safe name and type", () => {
    expect(cleanName("  Report\n\t2026.pdf ")).toBe("Report 2026.pdf");
    expect(cleanName("")).toBe("Untitled");
    expect(cleanName("x".repeat(500)).length).toBe(200);
    expect(cleanMime("Application/PDF")).toBe("application/pdf");
    expect(cleanMime("text/plain\r\nX-Evil: 1")).toBe("application/octet-stream");
    expect(cleanMime(undefined)).toBe("application/octet-stream");
  });
  it("wraps the details and the bytes in a multipart body", () => {
    const body = multipartBody({ name: "a.txt", parents: ["F1"] }, new TextEncoder().encode("hello"), "text/plain", "BB");
    const s = new TextDecoder().decode(body);
    expect(s).toBe('--BB\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{"name":"a.txt","parents":["F1"]}\r\n--BB\r\nContent-Type: text/plain\r\n\r\nhello\r\n--BB--');
  });
  it("keeps bytes that are not text intact", () => {
    const bytes = new Uint8Array([0, 255, 13, 10, 128]);
    const body = multipartBody({}, bytes, "application/pdf", "BB");
    const at = body.findIndex((_, i) => body[i] === 0 && body[i + 1] === 255);
    expect([...body.slice(at, at + 5)]).toEqual([0, 255, 13, 10, 128]);
  });
});

describe("google drive_upload_start: a big file goes straight from the browser to Drive", () => {
  it("only answers the app's own kind of origin", () => {
    expect(cleanOrigin("https://ian-drummond.github.io")).toBe("https://ian-drummond.github.io");
    expect(cleanOrigin("http://localhost:5173")).toBe("http://localhost:5173");
    for (const s of ["http://evil.example", "https://a.b/path", "javascript:alert(1)", "", undefined]) expect(cleanOrigin(s), String(s)).toBe("");
  });
  it("asks Drive for a resumable session that names the size, the type and the page's origin", () => {
    const r = resumableStart(123456789, "video/quicktime", "https://ian-drummond.github.io");
    expect(r.url).toContain("uploadType=resumable");
    expect(r.headers).toMatchObject({ "x-upload-content-type": "video/quicktime", "x-upload-content-length": "123456789", origin: "https://ian-drummond.github.io" });
    expect(resumableStart(1, "bad type\r\nX: 1", "").headers["x-upload-content-type"]).toBe("application/octet-stream");
  });
});
