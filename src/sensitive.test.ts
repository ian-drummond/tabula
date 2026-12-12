import { describe, it, expect } from "vitest";
import { findSensitive, learnFrom, rationale, declined, sentences, partsOf, redactPlan, titleSafe, vagueTitle, markSpans, wrapMarked, blackOut, R_OPEN, R_CLOSE } from "./sensitive";

const NOTE =
  "Breakfast at the Anchor this morning. When I walked in, James was telling the table that he was just laid off this week. Sad to hear.";

describe("findSensitive", () => {
  it("names the topic, the words and the sentence around them", () => {
    const f = findSensitive(NOTE)!;
    expect(f.topic).toBe("conflict");
    expect(f.phrase).toBe("laid off");
    expect(f.snippet).toContain("James was telling the table that he was just laid off this week.");
    expect(f.snippet).not.toContain("Sad to hear");
    expect(rationale(f)).toBe("mentions “laid off” (conflict or job loss)");
  });

  it("treats the title line as its own sentence", () => {
    expect(findSensitive("Budget night\nWent through the mortgage papers.")!.snippet).toBe("Went through the mortgage papers.");
    expect(findSensitive("Mortgage call")!.snippet).toBe("Mortgage call");
  });

  it("finds nothing in plain text", () => {
    expect(findSensitive("Walked Penny down the Ladies Walk.")).toBeNull();
    expect(findSensitive("")).toBeNull();
  });

  it("stops suggesting words the owner said no to, but still finds others", () => {
    const l = learnFrom(null, { phrase: "laid off", topic: "conflict" }, false, "about a friend, not me", 1);
    expect(l.decisions[0].reason).toBe("about a friend, not me");
    expect(findSensitive(NOTE, l)).toBeNull();
    const f = findSensitive(NOTE + " Then my therapist called.", l)!;
    expect(f.phrase).toBe("therapist");
  });

  it("a later yes outweighs an earlier no", () => {
    let l = learnFrom(null, { phrase: "Laid Off", topic: "conflict" }, false, "", 1);
    expect(declined(l).has("laid off")).toBe(true);
    l = learnFrom(l, { phrase: "laid off", topic: "conflict" }, true, "", 2);
    l = learnFrom(l, { phrase: "laid off", topic: "conflict" }, true, "", 3);
    expect(findSensitive(NOTE, l)!.phrase).toBe("laid off");
  });

  it("prefers a confirmed phrase and lists the rest in the rationale", () => {
    const l = learnFrom(null, { phrase: "mortgage", topic: "money" }, true, "", 1);
    const f = findSensitive("We had an argument about the mortgage and the loan.", l)!;
    expect(f.phrase).toBe("mortgage");
    expect(rationale(f)).toContain("“argument”");
  });

  it("trims a long sentence to a window around the words", () => {
    const long = "word ".repeat(60) + "surgery " + "word ".repeat(60);
    const f = findSensitive(long)!;
    expect(f.snippet.startsWith("…")).toBe(true);
    expect(f.snippet.endsWith("…")).toBe(true);
    expect(f.snippet.length).toBeLessThan(160);
  });
});

const BREAKFAST = `It was a good crew this morning: Mark and Mark, James, Matthew and Ulli.

James is still doing the difficult work of navigating unemployment and insurance stuff.

Matthew updated me about his outpatient virtual counseling for depression and anxiety. I noticed he was calmer. He's got an interview this week.

- Gave Ulli the card.
- Talked about my therapist again.`;

describe("redaction", () => {
  it("splits a body into sentences, past list marks", () => {
    const t = "First one. Second!\n- third item\n## Head";
    expect(sentences(t).map((s) => t.slice(s.start, s.end))).toEqual(["First one.", "Second!", "third item", "Head"]);
  });

  it("hides only the sentences with sensitive words", () => {
    const p = redactPlan({ sensitive: true, detail: BREAKFAST });
    expect(p.whole).toBe(false);
    const hidden = p.spans.map((s) => BREAKFAST.slice(s.start, s.end));
    expect(hidden).toEqual([
      "James is still doing the difficult work of navigating unemployment and insurance stuff.",
      "Matthew updated me about his outpatient virtual counseling for depression and anxiety.",
      "Talked about my therapist again.",
    ]);
    expect(partsOf(BREAKFAST)).toEqual(hidden);
  });

  it("follows the owner's picked passages, and hides all of it when nothing can be told apart", () => {
    const picked = redactPlan({ sensitive: true, detail: BREAKFAST, sensParts: ["I noticed he was calmer."] });
    expect(picked.spans.map((s) => BREAKFAST.slice(s.start, s.end))).toEqual(["I noticed he was calmer."]);
    expect(redactPlan({ sensitive: true, detail: "We met at the cafe. Nice chat." }).whole).toBe(true);
    expect(redactPlan({ sensitive: true, sensWhole: true, detail: BREAKFAST }).whole).toBe(true);
    expect(redactPlan({ sensitive: false, detail: BREAKFAST })).toEqual({ whole: false, spans: [] });
    expect(redactPlan({ sensitive: true, detail: "" }).whole).toBe(false);
  });

  it("a declined word no longer hides its sentence", () => {
    const l = learnFrom(null, { phrase: "therapist", topic: "health" }, false, "", 1);
    const p = redactPlan({ sensitive: true, detail: BREAKFAST }, l);
    expect(p.spans.map((s) => BREAKFAST.slice(s.start, s.end))).not.toContain("Talked about my therapist again.");
  });

  it("keeps a plain title and gives a vague one when the title holds sensitive words", () => {
    expect(titleSafe({ sensitive: true, text: "Ian: Breakfast" })).toBe(true);
    expect(titleSafe({ sensitive: true, text: "Matthew's depression update" })).toBe(false);
    expect(titleSafe({ sensitive: true, text: "Calmer now", sensParts: ["Calmer now"] })).toBe(false);
    expect(vagueTitle("Note", ["Matthew"])).toBe("Note about Matthew");
    expect(vagueTitle("Note", ["Matthew", "James", "Ulli"])).toBe("Note about Matthew, James and Ulli");
    expect(vagueTitle("Event", [], "Personal")).toBe("Personal event");
    expect(vagueTitle("Note", [], "", "Dec 12")).toBe("Note, Dec 12");
  });

  it("marks spans so lists still read, and wraps them without crossing tags", () => {
    const t = "Fine.\n- my therapist said so";
    const m = markSpans(t, redactPlan({ sensitive: true, detail: t }).spans);
    expect(m).toBe(`Fine.\n- ${R_OPEN}my therapist said so${R_CLOSE}`);
    const html = `<p>Ok ${R_OPEN}a <b>bold</b> bit${R_CLOSE} end</p><a title="${R_OPEN}x">y</a>`;
    const w = wrapMarked(html, (n) => `<span data-r="${n}">`);
    expect(w).toBe(`<p>Ok <span data-r="0">a </span><b><span data-r="0">bold</span></b><span data-r="0"> bit</span> end</p><a title="x">y</a>`);
    expect(wrapMarked(html, (n) => `<span data-r="${n}">`, "</span>", (n) => `[${n}]`)).toBe(
      `<p>Ok [0]<span data-r="0">a </span><b><span data-r="0">bold</span></b><span data-r="0"> bit</span> end</p><a title="x">y</a>`,
    );
    const two = markSpans("a\nb", [{ start: 0, end: 3 }]);
    expect(two).toBe(`${R_OPEN}a${R_CLOSE}\n${R_OPEN}b${R_CLOSE}`);
  });

  it("blacks out spans in previews", () => {
    expect(blackOut("Hi. Secret words here. Bye.", [{ start: 4, end: 22 }])).toBe("Hi. ▇▇▇▇▇▇ ▇▇▇▇▇ ▇▇▇▇▇ Bye.");
  });
});
