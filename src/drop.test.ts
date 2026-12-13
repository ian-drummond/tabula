import { describe, it, expect } from "vitest";
import { dropIntent, sortDrop, refusedText, canRead, dropText, isImage, sizeText, MB, DRIVE_MAX, APP_MAX, IMAGE_MAX } from "./drop";

const f = (name: string, size: number, type = "", dir?: boolean) => ({ name, size, type, dir });

describe("sorting what was dropped", () => {
  it("splits pictures from other files", () => {
    const r = sortDrop([f("a.jpg", 3 * MB, "image/jpeg"), f("b.pdf", MB, "application/pdf"), f("IMG_1.HEIC", 2 * MB)], "drive");
    expect(r.images.map((x) => x.name)).toEqual(["a.jpg", "IMG_1.HEIC"]);
    expect(r.files.map((x) => x.name)).toEqual(["b.pdf"]);
    expect(r.refused).toEqual([]);
  });
  it("keeps big files when they go to Drive, up to its limit", () => {
    expect(sortDrop([f("video.mov", 300 * MB, "video/quicktime")], "drive").files).toHaveLength(1);
    const r = sortDrop([f("huge.zip", DRIVE_MAX + 1, "application/zip")], "drive");
    expect(r.files).toEqual([]);
    expect(r.refused[0].why).toContain("over the 500 MB limit.");
    expect(r.refused[0].why).not.toContain("Settings");
  });
  it("holds the app's storage to its own limit and points at Drive", () => {
    const r = sortDrop([f("deck.pptx", APP_MAX + 1)], "app");
    expect(r.refused[0].why).toContain("over the 25 MB limit");
    expect(r.refused[0].why).toContain("My Google Drive");
  });
  it("refuses a picture too large to be a photo, and folders and empty files", () => {
    const r = sortDrop([f("scan.tif", IMAGE_MAX + 1, "image/tiff"), f("Projects", 0, "", true), f("blank.txt", 0, "text/plain")], "drive");
    expect(r.images).toEqual([]);
    expect(r.refused.map((x) => x.why)).toEqual([expect.stringContaining("too large for a picture"), "is a folder. Drop the files inside it instead.", "is empty."]);
  });
  it("says what was refused in one line", () => {
    expect(refusedText([])).toBe("");
    expect(refusedText([{ name: "a.zip", why: "is empty." }])).toBe("Not added: a.zip is empty.");
    expect(refusedText([{ name: "a", why: "x." }, { name: "b", why: "y." }])).toBe("Not added (2): a x. b y.");
  });
});

describe("helpers", () => {
  it("knows a picture by type or name", () => {
    expect(isImage(f("x", 1, "image/png"))).toBe(true);
    expect(isImage(f("photo.webp", 1))).toBe(true);
    expect(isImage(f("notes.txt", 1, "text/plain"))).toBe(false);
  });
  it("reads text only from files of a sensible size", () => {
    expect(canRead(f("a.pdf", 10 * MB))).toBe(true);
    expect(canRead(f("a.pdf", 200 * MB))).toBe(false);
  });
  it("cleans dropped text", () => {
    expect(dropText("  Call Sam\r\nabout the garden \n")).toBe("Call Sam\nabout the garden");
    expect(dropText("   ")).toBe("");
    expect(dropText(undefined)).toBe("");
  });
  it("names sizes plainly", () => {
    expect(sizeText(512)).toBe("1 KB");
    expect(sizeText(300 * 1024)).toBe("300 KB");
    expect(sizeText(1200 * MB)).toBe("1,200 MB");
  });
});

describe("dropped words or a link", () => {
  it("makes a dragged link a document", () => {
    expect(dropIntent({ uriList: "https://example.com/a", text: "https://example.com/a" })).toEqual({ kind: "link", link: { url: "https://example.com/a", title: undefined } });
    expect(dropIntent({ html: '<a href="https://x.org/p">Plan</a>', text: "Plan" })).toMatchObject({ kind: "link", link: { url: "https://x.org/p", title: "Plan" } });
    expect(dropIntent({ text: " https://x.org/q " })).toMatchObject({ kind: "link" });
  });
  it("makes dragged prose a capture, even with a link inside", () => {
    expect(dropIntent({ text: "Call Sam about the garden", html: "<p>Call Sam about the garden</p>" })).toEqual({ kind: "text", text: "Call Sam about the garden" });
    expect(dropIntent({ text: "Read this before Friday: the plan", html: '<p>Read this before Friday: <a href="https://x.org/p">the plan</a></p>' })).toMatchObject({ kind: "text" });
  });
  it("has nothing for an empty drop", () => {
    expect(dropIntent({ text: "  " })).toEqual({ kind: "none" });
  });
});

describe("audio and Evernote files", () => {
  const g = (name: string, size: number, type = "") => ({ name, size, type });
  it("sends audio to voice notes and .enex to the Evernote reader", () => {
    const r = sortDrop([g("memo.m4a", MB), g("talk", MB, "audio/mpeg"), g("export.enex", 3 * MB), g("doc.pdf", MB, "application/pdf")], "app");
    expect(r.audio.map((f) => f.name)).toEqual(["memo.m4a", "talk"]);
    expect(r.enex.map((f) => f.name)).toEqual(["export.enex"]);
    expect(r.files.map((f) => f.name)).toEqual(["doc.pdf"]);
  });
  it("refuses audio over 50 MB with the reason", () => {
    const r = sortDrop([g("long.mp3", 60 * MB, "audio/mpeg")], "drive");
    expect(r.audio).toHaveLength(0);
    expect(r.refused[0].why).toMatch(/too large for a voice note/);
  });
});
