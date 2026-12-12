import { describe, it, expect } from "vitest";
import { prompt, parse, choose, wordDiff, changeCount, foldDiff } from "./lightEdit";

describe("prompt", () => {
  it("asks for markers and questions in a long text, and passes people and glossary", () => {
    const p = prompt({ text: "a card for Mark and and Ulli", multi: true, people: ["Mark Lee", "Ulli Berg"], owner: "Ian", gloss: "The owner's glossary: Keifer (place)." });
    expect(p).toContain("⟦1⟧");
    expect(p).toContain("Known people: Mark Lee; Ulli Berg.");
    expect(p).toContain("Keifer (place)");
    expect(p).toContain("verbal pauses");
    expect(p).toContain("a card for Mark and and Ulli");
  });
  it("never asks questions for a one-line box", () => {
    const p = prompt({ text: "call mom", multi: false });
    expect(p).toContain('"questions" is []');
    expect(p).not.toContain("paragraphs");
  });
});

describe("parse", () => {
  it("fills each marker with the best guess and records where it sits", () => {
    const e = parse({
      text: "A nice card from Jen for ⟦1⟧ for coming to her party.",
      questions: [{ n: 1, ask: "A name seems to be missing. Who?", original: "Mark and and Ulli", options: ["Mark and Ulli", "Mark, Sue and Ulli"] }],
    })!;
    expect(e.text).toBe("A nice card from Jen for Mark and Ulli for coming to her party.");
    expect(e.slots).toHaveLength(1);
    expect(e.text.slice(e.slots[0].start, e.slots[0].end)).toBe("Mark and Ulli");
    expect(e.slots[0].original).toBe("Mark and and Ulli");
  });
  it("drops a marker that has no question, and a question with no marker", () => {
    const e = parse({ text: "One ⟦2⟧ two.", questions: [{ n: 1, ask: "x?", options: ["y"] }] })!;
    expect(e.text).toBe("One two.");
    expect(e.slots).toEqual([]);
  });
  it("keeps indentation and plain text with no questions", () => {
    const e = parse({ text: "- a\n  - b", questions: [] })!;
    expect(e.text).toBe("- a\n  - b");
  });
  it("is null with no text, and ignores junk questions", () => {
    expect(parse(null)).toBeNull();
    expect(parse({ text: "  " })).toBeNull();
    const e = parse({ text: "Hi ⟦1⟧.", questions: [{ n: 1, ask: "", options: ["x"] }, "junk"] })!;
    expect(e.text).toBe("Hi .");
  });
  it("uses a repeated marker once", () => {
    const e = parse({ text: "⟦1⟧ and ⟦1⟧", questions: [{ n: 1, ask: "Who?", options: ["Ann", "Bo"] }] })!;
    expect(e.text).toBe("Ann and ");
    expect(e.slots).toHaveLength(1);
  });
});

describe("choose", () => {
  const e = parse({
    text: "To ⟦1⟧ and ⟦2⟧.",
    questions: [
      { n: 1, ask: "Who?", original: "Mark and and Ulli", options: ["Mark and Ulli", "Mark, Sue and Ulli"] },
      { n: 2, ask: "Where?", original: "keefer", options: ["Keifer", "Keefer"] },
    ],
  })!;
  it("swaps a spot's words and moves the later spots", () => {
    const r = choose(e, e.text, 1, "Mark, Sue and Ulli")!;
    expect(r.text).toBe("To Mark, Sue and Ulli and Keifer.");
    const s2 = r.slots[1];
    expect(r.text.slice(s2.start, s2.end)).toBe("Keifer");
    const r2 = choose(r, r.text, 2, "Keefer")!;
    expect(r2.text).toBe("To Mark, Sue and Ulli and Keefer.");
  });
  it("finds the spot again after the owner typed above it", () => {
    const typed = "Hello. " + e.text;
    const r = choose(e, typed, 2, "Keefer")!;
    expect(r.text).toBe("Hello. To Mark and Ulli and Keefer.");
  });
  it("is null when the words are gone", () => {
    expect(choose(e, "Something else entirely.", 2, "Keefer")).toBeNull();
  });
});

describe("wordDiff", () => {
  it("marks removed and added words", () => {
    const d = wordDiff("um so I went to the the store", "I went to the store.");
    expect(d.filter(x => x.t === "-").map(x => x.s.trim()).join(" ")).toContain("um");
    expect(d.map(x => (x.t === "-" ? "" : x.s)).join("")).toBe("I went to the store.");
    expect(d.map(x => (x.t === "+" ? "" : x.s)).join("")).toBe("um so I went to the the store");
    expect(changeCount(d)).toBeGreaterThan(0);
  });
  it("falls back to one swap for very long texts", () => {
    const d = wordDiff("a b c", "x y z", 1);
    expect(d.map(x => x.t)).toEqual(["-", "+"]);
  });
  it("folds long unchanged runs", () => {
    const long = Array.from({ length: 40 }, (_, i) => "w" + i).join(" ");
    const f = foldDiff(wordDiff(long + " end", long + " finish"));
    expect(f.some(x => x.t === "…")).toBe(true);
  });
});
