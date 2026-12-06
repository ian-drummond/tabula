import { describe, it, expect } from "vitest";
import { needsTitle, localTitle, splitTitle, listItems, TITLE_MAX } from "./titles";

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

describe("a capture that is a list of separate things", () => {
  it("splits the owner's AC/DC note into two items and drops the lead", () => {
    expect(listItems("Two tasks:\n- Send AC/DC photos to Lisa Crowell\n- Send AC/DC photos to the band")).toEqual({
      lead: "Two tasks",
      generic: true,
      items: ["Send AC/DC photos to Lisa Crowell", "Send AC/DC photos to the band"],
    });
  });

  it("reads bullets, numbers and check boxes, with or without a lead", () => {
    expect(listItems("- Call Bob\n- Email Sue")!.items).toEqual(["Call Bob", "Email Sue"]);
    expect(listItems("1. Call Bob\n2) Email Sue\n3. Buy milk")!.items).toEqual(["Call Bob", "Email Sue", "Buy milk"]);
    expect(listItems("• Call Bob\n• Email Sue")!.items).toEqual(["Call Bob", "Email Sue"]);
    expect(listItems("To do\n- [ ] Call Bob\n- [x] Email Sue")!.items).toEqual(["Call Bob", "Email Sue"]);
  });

  it("plain short lines under a lead ending in a colon are a list too", () => {
    expect(listItems("Errands:\nPick up dry cleaning\nBuy stamps")).toEqual({
      lead: "Errands",
      generic: true,
      items: ["Pick up dry cleaning", "Buy stamps"],
    });
  });

  it("a lead that says something is kept, not generic", () => {
    const r = listItems("For the AC/DC show:\n- Send photos to Lisa\n- Send photos to the band")!;
    expect(r.lead).toBe("For the AC/DC show");
    expect(r.generic).toBe(false);
  });

  it("is not a list: one line, one item, prose, prose after the list, or a long line", () => {
    expect(listItems("Call Bob")).toBeNull();
    expect(listItems("Tasks:\n- Call Bob")).toBeNull();
    expect(listItems("Had lunch with Bob today.\nHe said the lease is up in March.")).toBeNull();
    expect(listItems("Called Bob about the lease\n- ask Sue\n- ask Tom")).toBeNull();
    expect(listItems("- Call Bob\n- Email Sue\nThen we can decide on the lease.")).toBeNull();
    expect(listItems("- Call Bob\n- " + "x".repeat(200))).toBeNull();
  });
});
