import { describe, it, expect } from "vitest";
import { needsTitle, localTitle, splitTitle, TITLE_MAX } from "./titles";

const LONG =
  "Call the insurance company about the claim for the car, ask whether the rental is covered and send them the photos from Tuesday";

describe("short descriptive titles", () => {
  it("a short title is left alone", () => {
    expect(needsTitle("Call the plumber")).toBe(false);
    expect(splitTitle("Call the plumber", "")).toEqual({ text: "Call the plumber", detail: "", changed: false });
  });

  it("a title that is the whole task moves into the body, with a short title", () => {
    expect(needsTitle(LONG)).toBe(true);
    const r = splitTitle(LONG, "");
    expect(r.changed).toBe(true);
    expect(r.text).toBe("Call the insurance company about the claim for the car");
    expect(r.detail).toBe(LONG);
  });

  it("several sentences count as a passage, even when short-ish", () => {
    expect(needsTitle("Lunch was good. Sam said the move is in May.")).toBe(true);
    expect(localTitle("Lunch was good. Sam said the move is in May.")).toBe("Lunch was good");
  });

  it("the AI's title wins when it is short; nothing in the body is lost", () => {
    const r = splitTitle(LONG, "Policy 1234", "Insurance claim for the car");
    expect(r.text).toBe("Insurance claim for the car");
    expect(r.detail).toBe(LONG + "\n\nPolicy 1234");
  });

  it("the text is not repeated when the body already holds it", () => {
    const r = splitTitle(LONG, "From Tuesday's call: " + LONG + " Thanks.");
    expect(r.detail).toBe("From Tuesday's call: " + LONG + " Thanks.");
  });

  it("a fallback title is cut at a word and stays under the limit", () => {
    const t = localTitle("word ".repeat(40));
    expect(t.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(t.endsWith("…")).toBe(true);
    expect(t).not.toMatch(/\s…$/);
  });

  it("an abbreviation does not end the first sentence", () => {
    const t = localTitle("Email Dr. Patel's office to move the appointment because I have the board meeting that morning");
    expect(t).toBe("Email Dr. Patel's office to move the appointment…");
  });

  it("a multi-line note gets its first line as the title", () => {
    expect(localTitle("# Weekend\nWe went to the lake and then had dinner with the Smiths.")).toBe("Weekend");
  });
});
