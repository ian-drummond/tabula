import { describe, it, expect } from "vitest";
import { planFor, titleOf, reasonFor, cleanId, canReadDrive, TEXT_CAP, BIN_CAP } from "./drive";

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
  it("leaves pictures, archives and old Word files alone", () => {
    for (const k of ["image/png", "application/zip", "application/msword", "video/mp4", "", "application/octet-stream"]) expect(planFor(k), k).toEqual({ how: "none" });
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
