import { describe, expect, it } from "vitest";
import { captureAddress, forwardedQuery, forwardedText, launchIntent, notForwarded, sharedText } from "./inbound";

describe("captureAddress", () => {
  it("adds the capture tag", () => expect(captureAddress("Owner@Example.com")).toBe("owner+capture@example.com"));
  it("replaces an existing plus tag", () => expect(captureAddress("owner+news@example.com")).toBe("owner+capture@example.com"));
  it("is empty for no address", () => {
    expect(captureAddress(null)).toBe("");
    expect(captureAddress("not an address")).toBe("");
  });
});

describe("queries", () => {
  it("finds forwarded mail, and the regular pull leaves it out", () => {
    expect(forwardedQuery("a+capture@example.com")).toBe("deliveredto:a+capture@example.com newer_than:30d");
    expect(notForwarded("a+capture@example.com")).toBe(" -deliveredto:a+capture@example.com");
    expect(notForwarded("")).toBe("");
  });
});

describe("forwardedText", () => {
  it("keeps the subject, the owner's note, and the forwarded sender and date", () => {
    const body = "Can you remind me about this Friday?\r\n\r\n---------- Forwarded message ---------\nFrom: Priya Shah <priya@example.com>\nDate: Fri, Dec 4, 2026 at 9:00 AM\nSubject: Paintings\nTo: Owner <o@example.com>\n\nPlease return the originals by next week.";
    expect(forwardedText({ subject: "Fwd: Paintings", body })).toBe(
      "Paintings\n\nCan you remind me about this Friday?\n\nForwarded email\nFrom: Priya Shah <priya@example.com>\nDate: Fri, Dec 4, 2026 at 9:00 AM\n\nPlease return the originals by next week.");
  });
  it("reads Apple Mail's forward line too", () => {
    expect(forwardedText({ subject: "Fw: FW: Trip", body: "Begin forwarded message:\n\nFrom: Sam\nSubject: Trip\n\nLeave at 8." })).toBe("Trip\n\nForwarded email\nFrom: Sam\n\nLeave at 8.");
  });
  it("is the subject and body for mail sent straight to the address", () => {
    expect(forwardedText({ subject: "Call the plumber", body: "" , snippet: "about the leak" })).toBe("Call the plumber\n\nabout the leak");
  });
  it("caps very long mail", () => {
    expect(forwardedText({ subject: "x", body: "y".repeat(50) }, 10)).toBe("x\n\nyyyyyyy…");
  });
});

describe("sharedText and launchIntent", () => {
  it("joins a shared title, text and link without repeats", () => {
    expect(sharedText({ title: "Budget plan", text: "Budget plan https://example.com/b", url: "https://example.com/b" })).toBe("Budget plan https://example.com/b");
    expect(sharedText({ title: "Budget plan", url: "https://example.com/b" })).toBe("Budget plan\nhttps://example.com/b");
  });
  it("opens an empty capture from /?capture and removes the parameters", () => {
    expect(launchIntent("https://app.example/?capture")).toEqual({ text: "", clean: "/" });
    expect(launchIntent("https://app.example/?capture=Buy%20milk#today")).toEqual({ text: "Buy milk", clean: "/#today" });
  });
  it("reads the share target's fields and keeps other parameters", () => {
    expect(launchIntent("https://app.example/?demo&title=Article&url=https%3A%2F%2Fexample.com%2Fa")).toEqual({ text: "Article\nhttps://example.com/a", clean: "/?demo" });
  });
  it("is null for an ordinary launch", () => expect(launchIntent("https://app.example/?demo")).toBeNull());
});
