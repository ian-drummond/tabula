import { describe, it, expect } from "vitest";
import { findSensitive, learnFrom, rationale, declined } from "./sensitive";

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
