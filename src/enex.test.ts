import { describe, expect, it } from "vitest";
import { enexNotes, enmlText, enexPlan, decodeEntities } from "./enex";
import { b64Bytes } from "./voice";

const b64 = btoa("RIFFxxxx");
const XML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE en-export SYSTEM "http://xml.evernote.com/pub/evernote-export4.dtd">
<en-export><note><title>Call with Sam &amp; Jo</title><created>20231201T120000Z</created><updated>20231203T080000Z</updated>
<tag>Family</tag><tag>Calls</tag>
<content><![CDATA[<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE en-note SYSTEM "http://xml.evernote.com/pub/enml2.dtd">
<en-note><div>We talked about the <b>lease</b>.</div><div><br/></div><ul><li>Two years</li><li>Ask about parking</li></ul>
<div><en-todo checked="true"/>Call the landlord</div><div><en-todo/>Send the form</div><en-media hash="abc" type="audio/wav"/>
<div>See <a href="https://example.com/lease">the lease</a> &amp; notes&nbsp;here. <title>not the title</title></div></en-note>]]></content>
<resource><data encoding="base64">${b64.slice(0, 4)}
${b64.slice(4)}</data><mime>audio/wav</mime><resource-attributes><file-name>call.wav</file-name></resource-attributes></resource>
<resource><data encoding="base64">AAAA</data><mime>image/png</mime></resource>
<resource><data encoding="base64">${b64}</data><mime>audio/x-m4a</mime></resource>
<resource><data encoding="base64">AAAA</data><mime>application/pdf</mime><resource-attributes><file-name>Lease.pdf</file-name></resource-attributes></resource></note>
<note><title>Just text</title><content><![CDATA[<en-note>Plain line</en-note>]]></content><created>20231202T090000Z</created></note></en-export>`;

describe("Evernote export", () => {
  it("reads every note with its title, dates, tags and attachments", () => {
    const L = enexNotes(XML);
    expect(L).toHaveLength(2);
    const [a, b] = L;
    expect(a.title).toBe("Call with Sam & Jo");
    expect(new Date(a.created).getTime()).toBe(Date.UTC(2023, 11, 1, 12));
    expect(new Date(a.updated).getTime()).toBe(Date.UTC(2023, 11, 3, 8));
    expect(a.tags).toEqual(["Family", "Calls"]);
    expect(a.res.map((r) => [r.mime, r.name])).toEqual([
      ["audio/wav", "call.wav"],
      ["image/png", "Call with Sam & Jo.png"],
      ["audio/x-m4a", "Call with Sam & Jo (2).m4a"],
      ["application/pdf", "Lease.pdf"],
    ]);
    expect(new TextDecoder().decode(b64Bytes(a.res[0].b64))).toBe("RIFFxxxx");
    expect(a.key).toMatch(/^en:2023-12-0[12]T\d\d:00:00:call with sam & jo$/);
    expect(b).toMatchObject({ title: "Just text", text: "Plain line", tags: [], res: [] });
  });
  it("turns a note's ENML into plain text with simple Markdown", () => {
    const t = enexNotes(XML)[0].text;
    expect(t).toBe(
      "We talked about the lease.\n\n- Two years\n- Ask about parking\n\n☑ Call the landlord\n☐ Send the form\nSee the lease (https://example.com/lease) & notes here. not the title",
    );
    expect(enmlText("<en-note><h1>Plan</h1><div>a<br/>b</div></en-note>")).toBe("## Plan\na\nb");
    expect(decodeEntities("&#39;hi&#x21;&unknown;")).toBe("'hi!&unknown;");
  });
  it("counts what is new and skips what was imported before", () => {
    const L = enexNotes(XML);
    const p = enexPlan(L, new Set([L[1].key]));
    expect(p).toMatchObject({ skipped: 1, audio: 2, images: 1, files: 1 });
    expect(p.fresh.map((n) => n.title)).toEqual(["Call with Sam & Jo"]);
  });
});
