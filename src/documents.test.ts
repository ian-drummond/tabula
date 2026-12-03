import { describe, it, expect } from "vitest";
import { parseLink, titleFromLink, linkFromDrop, newDocument, docUrl } from "./documents";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";

describe("reading a link", () => {
  it("builds a Google Doc link from the file id, whatever the tail or account number", () => {
    const want = { provider: "gdrive", fileId: ID, label: "Google Doc", url: `https://docs.google.com/document/d/${ID}/edit` };
    expect(parseLink(`https://docs.google.com/document/d/${ID}/edit?usp=sharing`)).toMatchObject(want);
    expect(parseLink(`https://docs.google.com/document/u/1/d/${ID}/edit`)).toMatchObject(want);
    expect(parseLink(`https://docs.google.com/u/1/document/d/${ID}/view#heading=h.x`)).toMatchObject(want);
  });
  it("knows Sheets, Slides, Drive files, open?id= links and folders", () => {
    expect(parseLink(`https://docs.google.com/spreadsheets/d/${ID}/edit#gid=0`)).toMatchObject({ label: "Google Sheet", fileId: ID });
    expect(parseLink(`https://docs.google.com/presentation/d/${ID}/edit`)).toMatchObject({ label: "Google Slides" });
    expect(parseLink(`https://drive.google.com/file/d/${ID}/view?usp=drive_link`)).toMatchObject({ label: "Drive file", url: `https://drive.google.com/file/d/${ID}/view` });
    expect(parseLink(`https://drive.google.com/open?id=${ID}`)).toMatchObject({ provider: "gdrive", fileId: ID, label: "Drive file" });
    expect(parseLink(`https://drive.google.com/drive/folders/${ID}`)).toMatchObject({ label: "Drive folder" });
  });
  it("any other address is a web link, unchanged apart from the www", () => {
    expect(parseLink("https://www.example.com/a/b?x=1")).toMatchObject({ provider: "web", url: "https://www.example.com/a/b?x=1", host: "example.com", label: "example.com" });
  });
  it("refuses anything that is not a plain http or https address", () => {
    for (const s of ["", "hello", "javascript:alert(1)", "ftp://x.org/a", "https://a.com/ with space", "file:///etc/passwd"]) expect(parseLink(s)).toBeNull();
  });
  it("a Google Docs address with a too-short id is just a web link", () => {
    expect(parseLink("https://docs.google.com/document/d/abc/edit")).toMatchObject({ provider: "web" });
  });
});

describe("a placeholder title", () => {
  it("Drive files are 'Untitled …'; web pages show host and path", () => {
    expect(titleFromLink(parseLink(`https://docs.google.com/document/d/${ID}/edit`)!)).toBe("Untitled Google Doc");
    expect(titleFromLink(parseLink("https://www.example.com/reports/2026%20plan/")!)).toBe("example.com/reports/2026 plan");
  });
});

describe("what a drag or paste carries", () => {
  it("takes the first address in a uri-list and skips comments", () => {
    expect(linkFromDrop({ uriList: "# comment\r\nhttps://example.com/a\r\nhttps://example.com/b" })).toEqual({ url: "https://example.com/a", title: undefined });
  });
  it("reads a dragged link's text from the html as its title", () => {
    const html = `<meta charset="utf-8"><a href="https://example.com/a?x=1&amp;y=2">Budget &amp; plan <b>2027</b></a>`;
    expect(linkFromDrop({ html })).toEqual({ url: "https://example.com/a?x=1&y=2", title: "Budget & plan 2027" });
    expect(linkFromDrop({ uriList: "https://example.com/a?x=1&y=2", html })).toEqual({ url: "https://example.com/a?x=1&y=2", title: "Budget & plan 2027" });
  });
  it("reads the Firefox url-and-title pair and plain pasted text", () => {
    expect(linkFromDrop({ mozUrl: "https://example.com/a\nA page" })).toEqual({ url: "https://example.com/a", title: "A page" });
    expect(linkFromDrop({ text: "  https://example.com/a \n" })).toEqual({ url: "https://example.com/a", title: undefined });
  });
  it("ignores ordinary text, even text that holds an address among words", () => {
    expect(linkFromDrop({ text: "see https://example.com/a for details" })).toBeNull();
    expect(linkFromDrop({})).toBeNull();
  });
});

describe("a new document", () => {
  const o = { id: "i_1", today: "2026-12-03", sphere: "Personal", now: 5 };
  it("keeps the link, the file id and an empty text, with the ordinary item fields", () => {
    const d = newDocument(`https://docs.google.com/document/d/${ID}/edit?usp=sharing`, o)!;
    expect(d).toMatchObject({ id: "i_1", kind: "document", text: "Untitled Google Doc", date: "2026-12-03", sphere: "Personal", people: [], colls: [], created: 5 });
    expect(d.doc).toEqual({ provider: "gdrive", url: `https://docs.google.com/document/d/${ID}/edit`, fileId: ID, label: "Google Doc", textStatus: "none" });
  });
  it("uses the title it is given, trimmed and capped", () => {
    expect(newDocument("https://example.com/a", { ...o, title: "  Budget \n 2027 " })!.text).toBe("Budget 2027");
    expect((newDocument("https://example.com/a", { ...o, title: "x".repeat(500) })!.text as string).length).toBe(300);
  });
  it("returns nothing for a bad link", () => {
    expect(newDocument("nope", o)).toBeNull();
  });
  it("docUrl returns the link or an empty string", () => {
    expect(docUrl({ doc: { url: "https://example.com/a" } })).toBe("https://example.com/a");
    expect(docUrl({})).toBe("");
    expect(docUrl({ doc: { url: "javascript:alert(1)" } })).toBe("");
  });
});
