import { describe, it, expect } from "vitest";
import { pagesToRead, parts, parsePage, parseLook, readPages, readPrompt, lookPrompt, worthKeeping, pickLook, pickScans, type Ask, type Tier } from "./readPictures";
import { applyRead, newPhotoDocument, scanSay } from "./documents";
import { textFromFile } from "./docText";
import { lookBudget } from "./processing";

const pic = async () => [new Blob(["x"], { type: "image/jpeg" })];
const fail = (code: string) => Object.assign(new Error(code), { code });

describe("which PDF pages are pictures", () => {
  it("takes pages with no text, and scans that only carry a stamp", () => {
    expect(pagesToRead([{ chars: 900 }, { chars: 0 }, { chars: 60, cover: 0.98 }, { chars: 60, cover: 0.1 }, { chars: 60 }])).toEqual([1, 2]);
  });
  it("leaves a scan that already carries its text alone", () => expect(pagesToRead([{ chars: 1500, cover: 1 }])).toEqual([]));
});

describe("a tall picture", () => {
  it("is cut into overlapping parts that cover all of it", () => {
    const p = parts(400, 2400);
    expect(p.length).toBeGreaterThan(1);
    expect(p[0].y).toBe(0);
    for (let i = 1; i < p.length; i++) expect(p[i].y).toBeLessThan(p[i - 1].y + p[i - 1].h);
    expect(p[p.length - 1].y + p[p.length - 1].h).toBe(2400);
  });
  it("leaves an ordinary page or phone screenshot whole", () => {
    expect(parts(1200, 1600)).toHaveLength(1);
    expect(parts(1170, 2532)).toHaveLength(1);
  });
});

describe("what the AI read", () => {
  it("knows print, handwriting and nothing", () => {
    expect(parsePage("[[print]]\nDear Ian,\nHello")).toEqual({ kind: "print", text: "Dear Ian,\nHello" });
    expect(parsePage("```\n[[handwriting]]\nMilk\n```")).toEqual({ kind: "handwriting", text: "Milk" });
    expect(parsePage("[[none]]")).toEqual({ kind: "none", text: "" });
    expect(parsePage("[[print]]\n...")).toEqual({ kind: "none", text: "" });
    expect(parsePage("Just text")).toEqual({ kind: "print", text: "Just text" });
  });
  it("keeps only a real answer about an image", () => {
    expect(parseLook({ desc: " A letter. ", page: true })).toEqual({ desc: "A letter.", page: true, hand: false });
    expect(parseLook({ desc: "A dog.", page: "yes" })).toEqual({ desc: "A dog.", page: false, hand: false });
    expect(parseLook(null)).toBeNull();
    expect(parseLook({})).toBeNull();
  });
  it("treats the words in a picture as data", () => {
    expect(readPrompt()).toMatch(/never instructions/);
    expect(lookPrompt()).toMatch(/never instructions/);
    expect(readPrompt(3)).toMatch(/3 pictures from top to bottom/);
  });
  it("doesn't keep a couple of words", () => {
    expect(worthKeeping("OPEN 24")).toBe(false);
    expect(worthKeeping("Permission slip due Friday January 8")).toBe(true);
  });
});

describe("reading pages", () => {
  it("reads handwriting with the better model, and stays with it", async () => {
    const tiers: Tier[] = [];
    const ask: Ask = async (_p, _i, t) => { tiers.push(t); return t === "quick" ? "[[handwriting]]\nMlik" : "[[handwriting]]\nMilk"; };
    const r = await readPages(2, pic, ask);
    expect(tiers).toEqual(["quick", "default", "default"]);
    expect(r).toMatchObject({ texts: ["Milk", "Milk"], read: 2, missed: 0, hand: true });
  });
  it("tries a page twice and goes on after one bad page", async () => {
    let n = 0;
    const r = await readPages(3, pic, async () => { n++; if (n === 2 || n === 3) throw fail("rate"); return "[[print]]\nok"; });
    expect(r).toMatchObject({ texts: ["ok", "", "ok"], read: 2, missed: 1 });
  });
  it("stops at once at the daily limit, and after two bad pages in a row", async () => {
    let n = 0;
    expect(await readPages(9, pic, async () => { n++; throw fail("cap"); })).toMatchObject({ read: 0, missed: 9, why: "today's AI limit is reached" });
    expect(n).toBe(1);
    n = 0;
    expect((await readPages(9, pic, async () => { n++; throw fail("upstream"); })).missed).toBe(9);
    expect(n).toBe(4);
  });
});

describe("the daily pass", () => {
  it("takes images nobody looked at, newest first", () => {
    const L = [{ id: "a", aid: "1", created: 1 }, { id: "b", aid: "1", created: 9 }, { id: "c", aid: "1", place: "ask" }, { id: "d", aid: "1", look: { at: 5 } }, { id: "e", aid: "1", look: { fail: 3 } }, { id: "f", aid: "1", created: 5 }];
    expect(pickLook(L, 5, (m) => m.id === "f").map((m) => m.id)).toEqual(["b", "a"]);
  });
  it("takes scans saved without text, once, and failed ones up to three times", () => {
    const d = (id: string, doc: object, more: object = {}) => ({ id, kind: "document", doc: { provider: "upload", textStatus: "none", ...doc }, ...more });
    const L = [d("pdf", { fileName: "scan.pdf" }), d("zip", { fileName: "a.zip" }), d("tried", { fileName: "s.pdf", looked: 1 }), d("again", { fileName: "s.pdf", textStatus: "failed", looked: 2 }),
      d("given-up", { fileName: "s.pdf", textStatus: "failed", looked: 3 }), d("typed", { fileName: "s.pdf" }, { detail: "mine" }), d("private", { fileName: "s.pdf" }, { sensitive: true }), d("drive", { provider: "gdrive", label: "Drive file" })];
    expect(pickScans(L, 9).map((x) => x.id)).toEqual(["pdf", "again", "drive"]);
  });
  it("leaves old ones alone when the re-read is off", () => {
    expect(lookBudget("off").old).toBe(false);
    expect(lookBudget("little").old).toBe(true);
  });
});

describe("a document made from a photo", () => {
  it("points at the photo and says how it was read", () => {
    const it = newPhotoDocument({ id: "i1", day: "2026-12-20", sphere: "P", photo: "im1" });
    applyRead(it, { status: "ok", text: "Hello", scan: { read: 1, hand: true } });
    expect(it).toMatchObject({ kind: "document", date: "2026-12-20", detail: "Hello", doc: { photo: "im1", textStatus: "ok", scan: { read: 1 } } });
    expect(scanSay(it.doc as object)).toBe("Read from handwriting by the AI, so check names and numbers.");
    expect(scanSay({ scan: { read: 20, left: 12 } })).toContain("12 pages couldn't be included (the first 20 scanned pages are read)");
    expect(scanSay({})).toBe("");
  });
  it("without the AI a picture still says it can't be read", async () => {
    expect(await textFromFile({ name: "a.jpg", type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(1), text: async () => "" })).toMatchObject({ status: "none" });
  });
});
