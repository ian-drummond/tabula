import { describe, expect, it } from "vitest";
import { keyWords, sameCalEvent, sharedWords, startMinutes } from "./calMatch";

describe("startMinutes", () => {
  it("reads the first time of a time or range", () => {
    expect(startMinutes("8:00 PM")).toBe(20 * 60);
    expect(startMinutes("8 pm – 10 pm")).toBe(20 * 60);
    expect(startMinutes("8 – 10 pm")).toBe(20 * 60);
    expect(startMinutes("20:00")).toBe(20 * 60);
    expect(startMinutes("12:30 AM")).toBe(30);
    expect(startMinutes("noon")).toBe(720);
    expect(startMinutes("all day")).toBe(-1);
    expect(startMinutes("")).toBeNull();
    expect(startMinutes(null)).toBeNull();
  });
});

describe("keyWords", () => {
  it("keeps AC/DC as one word and drops the owner tag and common words", () => {
    expect(keyWords("Ian: AC/DC Tribute Photography")).toEqual(["acdc", "tribute", "photography"]);
    expect(keyWords("Photograph AC/DC show at the Larcom")).toEqual(["photograph", "acdc", "larcom"]);
    expect(keyWords("Meeting with the team")).toEqual([]);
  });
  it("counts word families once", () => {
    expect(sharedWords("Ian: AC/DC Tribute Photography", "Photograph AC/DC show at the Larcom")).toBe(2);
  });
});

describe("sameCalEvent", () => {
  it("knows a retitled event at the same time (the AC/DC show)", () => {
    expect(
      sameCalEvent({ text: "Photograph AC/DC show at the Larcom", time: "8:00 PM" }, { title: "Ian: AC/DC Tribute Photography", time: "8:00 PM" }),
    ).toBe(true);
  });
  it("knows an event by its calendar link whatever its title or time became", () => {
    const link = "https://www.google.com/calendar/event?eid=abc";
    expect(sameCalEvent({ text: "Something else entirely", time: "9 AM", link }, { title: "Dentist", time: "2:00 PM", link })).toBe(true);
  });
  it("keeps different events at the same time apart", () => {
    expect(sameCalEvent({ text: "Meeting with Bob", time: "10:00 AM" }, { title: "Meeting with Sue", time: "10:00 AM" })).toBe(false);
    expect(sameCalEvent({ text: "Dentist", time: "10:00 AM" }, { title: "Haircut", time: "10:00 AM" })).toBe(false);
  });
  it("needs the same start time", () => {
    expect(sameCalEvent({ text: "AC/DC show", time: "7:00 PM" }, { title: "AC/DC show photos", time: "8:00 PM" })).toBe(false);
    expect(sameCalEvent({ text: "AC/DC show" }, { title: "AC/DC show photos", time: "8:00 PM" })).toBe(false);
  });
  it("asks more of an all-day event", () => {
    expect(sameCalEvent({ text: "Larcom fundraiser", time: "all day" }, { title: "Fundraiser setup", time: "all day" })).toBe(false);
    expect(sameCalEvent({ text: "Larcom fundraiser", time: "all day" }, { title: "Beverly Larcom fundraiser", time: "all day" })).toBe(true);
  });
});
