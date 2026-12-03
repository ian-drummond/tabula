import { describe, it, expect } from "vitest";
import { cleanText, decodeEntities, htmlToText, docxToText, textFromFile, readFromLink, stemTitle, whyNot, type FileLike, type FetchDoc, type DriveDoc } from "./docText";

describe("tidying text", () => {
  it("decodes the common entities and numeric ones, and leaves unknown ones alone", () => {
    expect(decodeEntities("Tom &amp; Jerry &mdash; &#8220;hi&#8221; &#x41; &bogus; &#99999999;")).toBe("Tom & Jerry — “hi” A &bogus; ");
  });
  it("normalises newlines, drops control characters, collapses blank lines and trims", () => {
    expect(cleanText("  a\r\n\r\n\r\n\r\nb \u0000 c\t\td  \n").text).toBe("a\n\nb c d");
  });
  it("cuts long text at a word and says so", () => {
    const r = cleanText("word ".repeat(100), 52);
    expect(r.truncated).toBe(true);
    expect(r.text.length).toBeLessThanOrEqual(52);
    expect(r.text.endsWith("word")).toBe(true);
    expect(cleanText("short").truncated).toBe(false);
  });
});

describe("a web page's text", () => {
  const page = `<!doctype html><html><head><title>Budget plan 2027 | Example</title><meta property="og:title" content="Budget plan &amp; hiring 2027"><style>.x{color:red}</style><script>var a="<p>no</p>"</script></head>
  <body><nav><a href="/">Home</a><a href="/about">About</a></nav>
  <article><h1>Budget plan</h1><p>The plan holds spending <b>flat</b> while adding two hires, which is the main change. It was agreed in November after a long discussion between the finance group and the leadership team.</p>
  <ul><li>Hiring: two roles</li><li>Travel: cut by a fifth</li></ul><p>Second paragraph.<br>With a line break.</p></article>
  <aside>Related links</aside><footer>Contact us &copy; 2026</footer></body></html>`;
  it("takes the page's own title (the share title first) and the article's text as light Markdown", () => {
    const r = htmlToText(page);
    expect(r.title).toBe("Budget plan & hiring 2027");
    expect(r.text).toBe("# Budget plan\n\nThe plan holds spending flat while adding two hires, which is the main change. It was agreed in November after a long discussion between the finance group and the leadership team.\n\n- Hiring: two roles\n- Travel: cut by a fifth\n\nSecond paragraph.\nWith a line break.");
  });
  it("leaves out navigation, scripts, styles, the footer and the sidebar", () => {
    const r = htmlToText(page);
    for (const gone of ["Home", "About", "color:red", "<p>no</p>", "Contact us", "Related links"]) expect(r.text.includes(gone), gone).toBe(false);
  });
  it("falls back to the whole body when there is no article, and to the <title> when there is no share title", () => {
    const r = htmlToText("<html><head><title> Plain  page </title></head><body><div>One</div><div>Two<br>three</div></body></html>");
    expect(r.title).toBe("Plain page");
    expect(r.text).toBe("One\nTwo\nthree");
  });
  it("uses the whole page when the article is only a stub", () => {
    const r = htmlToText("<body><main><p>Hi</p></main><div>" + "Real content here. ".repeat(30) + "</div></body>");
    expect(r.text.length).toBeGreaterThan(300);
  });
  it("copes with empty and broken input", () => {
    expect(htmlToText("")).toEqual({ title: "", text: "", truncated: false });
    expect(htmlToText("<p>unclosed <b>bold").text).toBe("unclosed bold");
  });
});

/* a minimal zip with stored (uncompressed) entries, enough for the reader */
function zip(files: Record<string, string>): Uint8Array {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], central: Uint8Array[] = [];
  let off = 0;
  const u16 = (n: number) => [n & 255, (n >> 8) & 255], u32 = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  for (const [name, data] of Object.entries(files)) {
    const nm = enc.encode(name), d = enc.encode(data);
    const local = Uint8Array.from([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(d.length), ...u32(d.length), ...u16(nm.length), ...u16(0), ...nm, ...d]);
    central.push(Uint8Array.from([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(d.length), ...u32(d.length), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off), ...nm]));
    parts.push(local); off += local.length;
  }
  const cd = central.reduce((n, c) => n + c.length, 0);
  const end = Uint8Array.from([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(central.length), ...u16(central.length), ...u32(cd), ...u32(off), ...u16(0)]);
  const all = [...parts, ...central, end], out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}
const DOCX = zip({
  "[Content_Types].xml": "<Types/>",
  "word/document.xml": `<?xml version="1.0"?><w:document><w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Annual report</w:t></w:r></w:p>
    <w:p><w:r><w:t xml:space="preserve">Sales were </w:t></w:r><w:r><w:t>up &amp; steady.</w:t></w:r></w:p>
    <w:p><w:r><w:t>Column A</w:t></w:r><w:r><w:tab/></w:r><w:r><w:t>Column B</w:t></w:r><w:r><w:br/></w:r><w:r><w:t>Next line</w:t></w:r></w:p>
  </w:body></w:document>`,
});
const file = (name: string, data: string | Uint8Array, type = ""): FileLike => ({
  name, type,
  arrayBuffer: async () => { const b = typeof data === "string" ? new TextEncoder().encode(data) : data; return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; },
  text: async () => (typeof data === "string" ? data : new TextDecoder().decode(data)),
});

describe("a Word file's text", () => {
  it("joins runs into paragraphs, keeps tabs and line breaks, and decodes entities", async () => {
    expect(await docxToText(DOCX)).toBe("Annual report\nSales were up & steady.\nColumn A\tColumn B\nNext line\n");
  });
  it("refuses a zip that is not a Word file", async () => {
    await expect(docxToText(zip({ "a.txt": "x" }))).rejects.toThrow("Not a Word document");
  });
});

describe("a file from the computer", () => {
  it("reads a .docx, with the file name as its title", async () => {
    expect(await textFromFile(file("Annual_report-2026.docx", DOCX))).toMatchObject({ status: "ok", title: "Annual report 2026", text: "Annual report\nSales were up & steady.\nColumn A Column B\nNext line" });
  });
  it("reads plain text and Markdown by name or type", async () => {
    expect(await textFromFile(file("notes.md", "# Hi\n\nthere"))).toMatchObject({ status: "ok", text: "# Hi\n\nthere", title: "notes" });
    expect(await textFromFile(file("data", "a,b\n1,2", "text/csv"))).toMatchObject({ status: "ok", text: "a,b\n1,2" });
  });
  it("reads an .html file's own title and text", async () => {
    expect(await textFromFile(file("page.html", "<title>T</title><body><p>Body text</p></body>"))).toMatchObject({ status: "ok", title: "T", text: "Body text" });
  });
  it("says 'none' for an empty file and for a kind it can't read, 'failed' for damage", async () => {
    expect(await textFromFile(file("empty.txt", "  \n "))).toMatchObject({ status: "none" });
    expect(await textFromFile(file("sheet.xlsx", "x"))).toMatchObject({ status: "none", note: "This kind of file can't be read yet." });
    expect(await textFromFile(file("bad.docx", "not a zip"))).toMatchObject({ status: "failed" });
    expect(await textFromFile(file("bad.pdf", "not a pdf"))).toMatchObject({ status: "failed" });
  });
});

describe("a web address", () => {
  const ok = (over: object): FetchDoc => async () => ({ ok: true, contentType: "text/html; charset=utf-8", ...over });
  it("reads a fetched page", async () => {
    const r = await readFromLink("https://example.com/a", ok({ text: "<title>Hello</title><body><p>World</p></body>" }));
    expect(r).toMatchObject({ status: "ok", title: "Hello", text: "World" });
  });
  it("passes plain text through and keeps the truncated mark", async () => {
    expect(await readFromLink("https://example.com/a.txt", ok({ contentType: "text/plain", text: "just words", truncated: true }))).toMatchObject({ status: "ok", text: "just words", truncated: true });
  });
  it("explains a refusal or an error in plain words", async () => {
    expect(await readFromLink("https://example.com/", async () => ({ ok: false, reason: "status_404" }))).toMatchObject({ status: "failed", note: "The page wasn't found (404)." });
    expect(await readFromLink("https://example.com/", async () => ({ ok: false, reason: "status_403" }))).toMatchObject({ status: "failed", note: expect.stringContaining("sign-in") });
    expect(await readFromLink("https://example.com/", async () => { throw new Error("x"); })).toMatchObject({ status: "failed", note: "Couldn't reach the page." });
    expect(whyNot("status_503")).toBe("The page answered with an error (503).");
  });
  it("says 'none' for a kind it can't read", async () => {
    expect(await readFromLink("https://example.com/x.png", ok({ contentType: "image/png" }))).toMatchObject({ status: "none", note: expect.stringContaining("image/png") });
  });
  it("has a sensible answer with no fetcher or a bad address", async () => {
    expect(await readFromLink("https://example.com/")).toMatchObject({ status: "failed" });
    expect(await readFromLink("nope", ok({}))).toMatchObject({ status: "failed" });
  });
});

describe("a Google Drive link", () => {
  const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";
  const link = `https://docs.google.com/document/d/${ID}/edit`;
  const drive = (over: object): DriveDoc => async () => ({ ok: true, name: "Trip plan", contentType: "text/plain", ...over });
  it("asks Drive for the file by its id, and never touches the web fetcher", async () => {
    let asked = "", fetched = false;
    const r = await readFromLink(link, async () => { fetched = true; return { ok: true }; }, async (id) => { asked = id; return { ok: true, name: "Trip plan", contentType: "text/plain", text: "Leave Friday.\n\nBook the hotel." }; });
    expect(asked).toBe(ID);
    expect(fetched).toBe(false);
    expect(r).toMatchObject({ status: "ok", title: "Trip plan", text: "Leave Friday.\n\nBook the hotel." });
  });
  it("uses the file's name as the title, even over the page's own heading", async () => {
    const r = await readFromLink(link, undefined, drive({ contentType: "text/html", text: "<title>Other</title><body><p>Words here</p></body>" }));
    expect(r).toMatchObject({ status: "ok", title: "Trip plan", text: "Words here" });
  });
  it("reads a PDF or Word file kept in Drive", async () => {
    const pdf = btoa(String.fromCharCode(...tinyPdf("Drive PDF text")));
    expect(await readFromLink(link, undefined, drive({ name: "Report", contentType: "application/pdf", base64: pdf }))).toMatchObject({ status: "ok", title: "Report", text: "Drive PDF text" });
    const docx = btoa(String.fromCharCode(...zip({ "word/document.xml": `<w:document><w:body><w:p><w:r><w:t>Hello Drive</w:t></w:r></w:p></w:body></w:document>` })));
    expect(await readFromLink(link, undefined, drive({ name: "Letter", contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", base64: docx }))).toMatchObject({ status: "ok", title: "Letter", text: "Hello Drive" });
  });
  it("keeps the name of something with no text, and says why", async () => {
    expect(await readFromLink(link, undefined, drive({ name: "Project files", contentType: "application/vnd.google-apps.folder" }))).toMatchObject({ status: "none", title: "Project files", note: "A folder has no text to save." });
    expect(await readFromLink(link, undefined, drive({ contentType: "application/vnd.google-apps.form" }))).toMatchObject({ status: "none", note: expect.stringContaining("Google Form") });
    expect(await readFromLink(link, undefined, drive({ contentType: "image/png" }))).toMatchObject({ status: "none", note: expect.stringContaining("image/png") });
  });
  it("marks a long file as cut off", async () => {
    expect(await readFromLink(link, undefined, drive({ text: "long", truncated: true }))).toMatchObject({ status: "ok", truncated: true });
  });
  it("explains each way Drive can say no", async () => {
    const no = (reason: string): DriveDoc => async () => ({ ok: false, reason });
    expect(await readFromLink(link, undefined, no("scope_missing"))).toMatchObject({ status: "failed", note: expect.stringContaining("Disconnect, then Connect") });
    expect(await readFromLink(link, undefined, no("not_connected"))).toMatchObject({ status: "failed", note: expect.stringContaining("isn't connected") });
    expect(await readFromLink(link, undefined, no("not_found"))).toMatchObject({ status: "failed", note: expect.stringContaining("couldn't find") });
    expect(await readFromLink(link, undefined, no("no_access"))).toMatchObject({ status: "failed", note: expect.stringContaining("can't open") });
    expect(await readFromLink(link, undefined, async () => { throw new Error("x"); })).toMatchObject({ status: "failed", note: "Couldn't reach the page." });
  });
  it("has an answer with no Drive reader, and names a folder", async () => {
    expect(await readFromLink(link)).toMatchObject({ status: "failed", note: "Reading Drive files isn't available here." });
    expect(await readFromLink(`https://drive.google.com/drive/folders/${ID}`, undefined, drive({ name: "Project files", contentType: "application/vnd.google-apps.folder" }))).toMatchObject({ status: "none", title: "Project files" });
  });
});

describe("file names as titles", () => {
  it("drops the extension and turns underscores and dashes into spaces only when there are no spaces", () => {
    expect(stemTitle("Q3_budget-final.pdf")).toBe("Q3 budget final");
    expect(stemTitle("Meeting notes - May.docx")).toBe("Meeting notes - May");
    expect(stemTitle("README")).toBe("README");
  });
});

/* a one-page PDF with a line of text, built by hand (valid cross-reference table) */
function tinyPdf(text: string): Uint8Array {
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const stream = `BT /F1 18 Tf 20 100 Td (${text}) Tj ET`;
  objs[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let out = "%PDF-1.4\n";
  const offs: number[] = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new TextEncoder().encode(out);
}
describe("a PDF", () => {
  it("is read from a file, with the file name as its title", async () => {
    expect(await textFromFile(file("Tiny_file.pdf", tinyPdf("Hello from a PDF"), "application/pdf"))).toMatchObject({ status: "ok", text: "Hello from a PDF", title: "Tiny file" });
  });
  it("is read from a fetched page's bytes", async () => {
    const b64 = btoa(String.fromCharCode(...tinyPdf("Fetched PDF text")));
    expect(await readFromLink("https://example.com/a.pdf", async () => ({ ok: true, contentType: "application/pdf", base64: b64 }))).toMatchObject({ status: "ok", text: "Fetched PDF text" });
  });
});
