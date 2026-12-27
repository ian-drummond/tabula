import { describe, expect, it } from "vitest";
import { dateHint, ownSpan, typedRange, withoutDates, type DatedEvent, type LinkedText } from "./eventDates";

const ev = (o: Partial<DatedEvent>): DatedEvent => ({ id: "e", kind: "event", text: "", ...o }) as DatedEvent;
const link = (title: string, text = "", day = ""): LinkedText => ({ id: "l", title, text, day });
const days = (e: DatedEvent, l?: LinkedText[]) => {
  const h = dateHint(e, l);
  return h && [h.from, h.date, h.end];
};

describe("dates in the title", () => {
  it("gives the last day of a range", () => {
    expect(dateHint(ev({ text: "Dec 25-30: Florida", date: "2026-12-25" }))).toEqual({ date: "2026-12-25", end: "2026-12-30", from: "title", quote: "Dec 25-30", title: "Florida" });
    expect(days(ev({ text: "Ski week 12/28 – 1/2", date: "2026-12-28" }))).toEqual(["title", "2026-12-28", "2027-01-02"]);
    expect(days(ev({ text: "Staying with the Lees (Fri-Sun)", date: "2026-10-23" }))).toEqual(["title", "2026-10-23", "2026-10-25"]);
  });
  it("corrects the first day and a wrong last day", () => {
    expect(days(ev({ text: "Maine Aug 3 to Aug 9", date: "2026-08-02" }))).toEqual(["title", "2026-08-03", "2026-08-09"]);
    expect(days(ev({ text: "Maine Aug 3-9", date: "2026-08-03", end: "2026-08-07" }))).toEqual(["title", "2026-08-03", "2026-08-09"]);
  });
  it("corrects a single day", () => {
    expect(days(ev({ text: "Dentist on Dec 12", date: "2026-12-10" }))).toEqual(["title", "2026-12-12", ""]);
    expect(days(ev({ text: "Dec 12: Lunch", date: "2026-12-12" }))).toBeNull();
  });
  it("stays quiet when the dates agree, or aren't dates", () => {
    expect(days(ev({ text: "Dec 25-30: Florida", date: "2026-12-25", end: "2026-12-30" }))).toBeNull();
    expect(days(ev({ text: "Dec 25 3-5 PM party", date: "2026-12-25" }))).toBeNull();
    expect(days(ev({ text: "Read chapters 3-5", date: "2026-12-25" }))).toBeNull();
    expect(days(ev({ text: "Review of Oct 1-15", date: "2026-10-16", datePrec: "month" }))).toBeNull();
  });
});

describe("dates in the details", () => {
  it("reads a range from the event's day, a labelled day and a move", () => {
    expect(days(ev({ text: "Conference in Ohio", detail: "Runs June 4 to June 7 at the hall.", date: "2026-06-04" }))).toEqual(["details", "2026-06-04", "2026-06-07"]);
    expect(days(ev({ text: "Recital", detail: "Date: May 9\nWhere: Town hall", date: "2026-05-08" }))).toEqual(["details", "2026-05-09", ""]);
    expect(days(ev({ text: "Recital", detail: "It was moved to May 16.", date: "2026-05-08" }))).toEqual(["details", "2026-05-16", ""]);
  });
  it("leaves out days that are about something else", () => {
    expect(days(ev({ text: "Dinner with Sam", time: "6:00 PM", detail: "Sam visits Dec 12-15.", date: "2026-12-12" }))).toBeNull();
    expect(days(ev({ text: "Flight to Denver", detail: "Dec 12 - Dec 15, return Dec 15", date: "2026-12-12" }))).toBeNull();
    expect(days(ev({ text: "Budget meeting", detail: "Context from Nov 9: the numbers slipped.", date: "2026-11-16" }))).toBeNull();
  });
});

describe("dates in linked items", () => {
  const trip = ev({ text: "Denver trip", date: "2026-12-12" });
  it("lengthens a trip to the way home", () => {
    expect(days(trip, [link("Check in for the flight", "Return UA 12 on Wed Dec 16")])).toEqual(["linked", "2026-12-12", "2026-12-16"]);
    expect(days(trip, [link("Flight home", "", "2026-12-16")])).toEqual(["linked", "2026-12-12", "2026-12-16"]);
    expect(days(trip, [link("Hotel", "Booked Dec 12-15")])).toEqual(["linked", "2026-12-12", "2026-12-15"]);
  });
  it("never shortens it, and only reads them for a trip", () => {
    expect(days({ ...trip, end: "2026-12-18" }, [link("Hotel", "Booked Dec 12-15")])).toBeNull();
    expect(days(ev({ text: "Lunch with Ana", date: "2026-12-12" }), [link("Hotel", "Booked Dec 12-15")])).toBeNull();
  });
});

describe("new events", () => {
  it("takes the last day from its own words", () => {
    expect(ownSpan(ev({ text: "Dec 25-30: Florida", date: "2026-12-25" }))).toBe("2026-12-30");
    expect(ownSpan(ev({ text: "Dec 25-30: Florida", date: "2026-12-26" }))).toBe("");
    expect(ownSpan(ev({ text: "Lunch", date: "2026-12-26" }))).toBe("");
  });
  it("reads a typed line", () => {
    expect(typedRange("Florida from Dec 25-30 with Jo", "2026-12-01")).toEqual({ date: "2026-12-25", end: "2026-12-30", clean: "Florida with Jo" });
    expect(typedRange("Party Dec 25 3-5 PM", "2026-12-01")).toBeNull();
    expect(withoutDates("Dec 25-30", "Dec 25-30")).toBe("Dec 25-30");
  });
});
