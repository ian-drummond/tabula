import { describe, expect, it } from "vitest";
import * as V from "./voice";
import {
  attach, audioOf, chunks, cleanPrompt, cuts, extOf, fileName, fmtDur, insertAt, joinWords, mayWork, needWords, parseClean, retryable,
  speechWords, stage, swapClean, titleFromName, totalSecs, wav, whyWords, CLAIM_MS, type VoiceRec,
} from "./voice";

describe("durations", () => {
  it("reads like a clock", () => {
    expect(fmtDur(0)).toBe("0:00");
    expect(fmtDur(42)).toBe("0:42");
    expect(fmtDur(725)).toBe("12:05");
    expect(fmtDur(3723)).toBe("1:02:03");
    expect(fmtDur(undefined)).toBe("0:00");
  });
  it("adds up the pieces", () => {
    expect(totalSecs({ id: "a", pieces: [{ aid: "1", secs: 240 }, { aid: "2", secs: 31.5 }] })).toBe(271.5);
  });
});

describe("what a recording is attached to", () => {
  const list: VoiceRec[] = [
    { id: "b", created: 2, on: ["item:i1"] },
    { id: "a", created: 1, on: ["item:i1", "cap:k1"] },
    { id: "c", created: 3, on: ["person:p1"] },
  ];
  it("lists a record's recordings, oldest first", () => {
    expect(audioOf(list, "item:i1").map((r) => r.id)).toEqual(["a", "b"]);
    expect(audioOf(list, "item:zz")).toEqual([]);
    expect(audioOf(null, "item:i1")).toEqual([]);
  });
  it("attaches once", () => {
    const r: VoiceRec = { id: "x", on: ["cap:k1"] };
    expect(attach(r, "item:i9")).toBe(true);
    expect(attach(r, "item:i9")).toBe(false);
    expect(r.on).toEqual(["cap:k1", "item:i9"]);
  });
});

describe("the transcript", () => {
  it("waits for every piece", () => {
    const r: VoiceRec = { id: "r", pieces: [{ aid: "1", text: "Hello there," }, { aid: "2" }] };
    expect(joinWords(r)).toBeNull();
    expect(needWords(r).map((p) => p.aid)).toEqual(["2"]);
    r.pieces![1].text = " and   welcome. ";
    expect(joinWords(r)).toBe("Hello there, and welcome.");
    expect(needWords(r)).toEqual([]);
  });
  it("keeps an empty piece (silence) without a double space", () => {
    expect(joinWords({ id: "r", pieces: [{ aid: "1", text: "One." }, { aid: "2", text: "" }, { aid: "3", text: "Two." }] })).toBe("One. Two.");
  });
  it("has none without pieces", () => {
    expect(joinWords({ id: "r", pieces: [] })).toBeNull();
  });
});

describe("stages", () => {
  it("names each", () => {
    expect(stage({ id: "r", status: "rec" }).key).toBe("rec");
    expect(stage({ id: "r", status: "tr" }).key).toBe("tr");
    expect(stage({ id: "r", status: "new" }).key).toBe("tr");
    expect(stage({ id: "r", status: "tr", transcript: "x" }).key).toBe("clean");
    expect(stage({ id: "r", status: "done", transcript: "x", clean: "x" }).word).toBe("Ready");
    expect(stage({ id: "r", status: "err" }).key).toBe("err");
  });
});

describe("two devices", () => {
  it("leaves a recording to the device working on it, until its claim goes stale", () => {
    const r: VoiceRec = { id: "r", workBy: "phone", workAt: 1000 };
    expect(mayWork(r, "phone", 2000)).toBe(true);
    expect(mayWork(r, "mac", 2000)).toBe(false);
    expect(mayWork(r, "mac", 1000 + CLAIM_MS + 1)).toBe(true);
    expect(mayWork({ id: "s" }, "mac", 5)).toBe(true);
  });
});

describe("the clean-up", () => {
  it("asks for structure and marks doubts instead of asking", () => {
    const p = cleanPrompt({ text: "um so I met Ulli", owner: "Ian", people: ["Ulli Meyer"], gloss: "Glossary: Veracross" });
    expect(p).toContain("[?]");
    expect(p).toContain("Never ask");
    expect(p).toContain("## ");
    expect(p).toContain("Known people: Ulli Meyer.");
    expect(p).toContain("Glossary: Veracross");
    expect(p).toContain("<<<\num so I met Ulli\n>>>");
    expect(p).not.toContain('"title"');
    expect(cleanPrompt({ text: "x", title: true })).toContain('"title"');
  });
  it("reads the reply", () => {
    expect(parseClean({ text: "<<<\nHello.\r\n\r\nThere.\n>>>", title: "  Note   about hello " })).toEqual({ text: "Hello.\n\nThere.", title: "Note about hello" });
    expect(parseClean({ text: "  " })).toBeNull();
    expect(parseClean(null)).toBeNull();
    expect(parseClean({ text: "x" })).toEqual({ text: "x", title: "" });
  });
});

describe("putting the words in the box", () => {
  it("adds a paragraph at the end", () => {
    expect(insertAt("First line.", "Spoken.")).toBe("First line.\n\nSpoken.");
    expect(insertAt("", "Spoken.")).toBe("Spoken.");
    expect(insertAt("First.\n", "Spoken.")).toBe("First.\n\nSpoken.");
  });
  it("goes where the cursor was", () => {
    const cur = "Para one.\n\nPara two.";
    expect(insertAt(cur, "Spoken.", 11)).toBe("Para one.\n\nSpoken.\n\nPara two.");
    expect(insertAt(cur, "Spoken.", 0)).toBe("Spoken.\n\nPara one.\n\nPara two.");
    expect(insertAt(cur, "Spoken.", 999)).toBe(cur + "\n\nSpoken.");
  });
  it("does nothing with nothing to add", () => {
    expect(insertAt("x", "  ")).toBe("x");
  });
});

describe("regenerating", () => {
  it("swaps the old clean-up where it still stands", () => {
    expect(swapClean("Before.\n\nOld words.\n\nAfter.", "Old words.", "New words.")).toBe("Before.\n\nNew words.\n\nAfter.");
  });
  it("leaves the text alone once the owner changed it, or when it is there twice", () => {
    expect(swapClean("Before.\n\nOld words, edited.", "Old words.", "New")).toBeNull();
    expect(swapClean("A. A.", "A.", "B.")).toBeNull();
    expect(swapClean("A.", "", "B.")).toBeNull();
  });
});

describe("words for the owner", () => {
  it("explains failures and knows which are worth retrying", () => {
    expect(whyWords("no_key")).toContain("OPENAI_API_KEY");
    expect(whyWords("whatever")).toContain("try again");
    expect(retryable("busy")).toBe(true);
    expect(retryable("no_key")).toBe(false);
    expect(retryable(undefined)).toBe(true);
  });
  it("gives the speech service a short list of his words", () => {
    expect(speechWords(["Veracross", "x"], ["Ulli Meyer", "Veracross"])).toEqual(["Veracross", "Ulli Meyer"]);
  });
  it("titles a memo only when its name says something", () => {
    expect(titleFromName("New Recording 12.m4a")).toBe("");
    expect(titleFromName("Recording.m4a")).toBe("");
    expect(titleFromName("Cabot Street.m4a")).toBe("Cabot Street");
  });
  it("names downloads", () => {
    const r: VoiceRec = { id: "r", title: "Walk: thoughts/plans", at: "2026-12-13T10:00", pieces: [{ aid: "1" }, { aid: "2" }] };
    expect(fileName(r, 1, "m4a")).toBe("Walk thoughts plans 2026-12-13 part 2.m4a");
    expect(fileName({ id: "s" }, 0, "webm")).toBe("Voice note.webm");
    expect(extOf("audio/webm;codecs=opus")).toBe("webm");
    expect(extOf("audio/mp4")).toBe("m4a");
  });
});

describe("splitting a long memo", () => {
  it("cuts into even pieces with a short last one", () => {
    expect(cuts(1500, 600)).toEqual([[0, 600], [600, 1200], [1200, 1500]]);
    expect(cuts(0)).toEqual([]);
  });
  it("writes a WAV file", () => {
    const w = wav(new Float32Array([0, 1, -1, 0.5]), 16000);
    expect(w.length).toBe(44 + 8);
    expect(String.fromCharCode(...w.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...w.slice(8, 12))).toBe("WAVE");
    const v = new DataView(w.buffer);
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getInt16(46, true)).toBe(0x7fff);
    expect(v.getInt16(48, true)).toBe(-0x8000);
  });
});

describe("cleaning up a long transcript in parts", () => {
  it("keeps a short one whole", () => {
    expect(chunks("One two. Three.", 10)).toEqual(["One two. Three."]);
    expect(chunks("  ")).toEqual([]);
  });
  it("cuts at a sentence end near the limit", () => {
    const t = "a b c d e f g h i. j k l m n o p q r s t";
    expect(chunks(t, 10)).toEqual(["a b c d e f g h i.", "j k l m n o p q r s", "t"]);
  });
  it("keeps every word", () => {
    const t = Array.from({ length: 4321 }, (_, i) => "w" + i + (i % 17 === 0 ? "." : "")).join(" ");
    expect(chunks(t, 1500).join(" ")).toBe(t);
  });
});

describe("importing audio", () => {
  it("keeps a file's own audio extension, else works it out from the type", () => {
    expect(V.extFrom("Memo.MP3", "")).toBe("mp3");
    expect(V.extFrom("Talk.flac", "audio/flac")).toBe("flac");
    expect(V.extFrom("file", "audio/x-m4a")).toBe("m4a");
    expect(V.extFrom("file", "audio/mpeg")).toBe("mp3");
    expect(V.extFrom("file", "audio/amr")).toBe("amr");
  });
  it("reads Evernote dates as local time", () => {
    const at = V.enexDate("20231201T120000Z");
    expect(at).toMatch(/^2023-12-0[12]T\d\d:00:00$/);
    expect(new Date(at).getTime()).toBe(Date.UTC(2023, 11, 1, 12));
    expect(V.enexDate("yesterday")).toBe("");
  });
  it("finds the audio attachments in an Evernote export, with their note's title", () => {
    const b64 = btoa("RIFFxxxx");
    const xml = `<?xml version="1.0"?><en-export>
<note><title>Call with Sam &amp; Jo</title><content><![CDATA[<en-note>hi</en-note>]]></content><created>20231201T120000Z</created>
<resource><data encoding="base64">${b64.slice(0, 4)}
${b64.slice(4)}</data><mime>audio/wav</mime><resource-attributes><file-name>call.wav</file-name></resource-attributes></resource>
<resource><data encoding="base64">AAAA</data><mime>image/png</mime></resource>
<resource><data encoding="base64">${b64}</data><mime>audio/x-m4a</mime></resource></note>
<note><title>Just text</title><created>20231202T090000Z</created></note></en-export>`;
    const L = V.enexAudio(xml);
    expect(L).toHaveLength(2);
    expect(L[0]).toMatchObject({ title: "Call with Sam & Jo", name: "call.wav", mime: "audio/wav", b64 });
    expect(L[1]).toMatchObject({ title: "Call with Sam & Jo (2)", name: "Call with Sam & Jo.m4a" });
    expect(new TextDecoder().decode(V.b64Bytes(L[0].b64))).toBe("RIFFxxxx");
  });
  it("spots a file imported before", () => {
    const list = [{ id: "a", name: "Memo.m4a", pieces: [{ aid: "x", bytes: 10 }] }];
    expect(V.isDuplicate(list, "Memo.m4a", 10)).toBe(true);
    expect(V.isDuplicate(list, "Memo.m4a", 11)).toBe(false);
    expect(V.isDuplicate(list, "", 10)).toBe(false);
  });
});

describe("titles from imported file names", () => {
  it("keeps a real name and drops what a device made up", () => {
    expect(V.titleFromName("Lunch with Priya.m4a")).toBe("Lunch with Priya");
    for (const n of ["New Recording 12.m4a", "Voice 041.mp3", "AUD-20231201-WA0003.opus", "20231201_101500.wav", "Untitled.flac", "PTT-20240101-WA0001.ogg"])
      expect(V.titleFromName(n)).toBe("");
  });
});
