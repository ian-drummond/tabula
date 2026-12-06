import { describe, it, expect } from "vitest";
import { keyDatesOf, upcoming, nextOn, dayIn, mergeOD, yearsText, whenText, fmtKey, isKeyOD, monthDay, type KDPerson, type KDTie } from "./keyDates";

const T = "2026-12-06";

describe("dates", () => {
  it("knows which stored dates can come round on a day", () => {
    expect(monthDay("1985-03-22")).toBe("03-22");
    expect(monthDay("--03-22")).toBe("03-22");
    expect(monthDay("1985-03")).toBe("");
    expect(monthDay("1985")).toBe("");
    expect(isKeyOD("--03-22")).toBe(true);
    expect(isKeyOD("--03")).toBe(false);
    expect(isKeyOD("2014-03")).toBe(true);
  });
  it("finds the next time a date comes round, wrapping into next year", () => {
    expect(nextOn("1985-12-10", T)).toBe("2026-12-10");
    expect(nextOn("1985-12-06", T)).toBe("2026-12-06");
    expect(nextOn("--01-02", T)).toBe("2027-01-02");
    expect(nextOn("1985", T)).toBe("");
  });
  it("keeps Feb 29 on Feb 28 outside leap years", () => {
    expect(dayIn("02-29", 2027)).toBe("2027-02-28");
    expect(dayIn("02-29", 2028)).toBe("2028-02-29");
  });
  it("fills in a year or a day from a new reading", () => {
    expect(mergeOD("1985", "--03-22")).toBe("1985-03-22");
    expect(mergeOD("1985-03", "--03-22")).toBe("1985-03-22");
    expect(mergeOD("--03-22", "1985")).toBe("1985-03-22");
    expect(mergeOD("", "--03-22")).toBe("--03-22");
    expect(mergeOD("1985-03-22", "1986")).toBe("1986");
  });
  it("writes dates with the year left off when unknown", () => {
    expect(fmtKey("--03-22")).toBe("Mar 22");
    expect(fmtKey("1985-03-22")).toBe("Mar 22, 1985");
    expect(fmtKey("2014-03")).toBe("Mar 2014");
    expect(fmtKey("1946")).toBe("1946");
  });
});

describe("key dates of a person", () => {
  const people: KDPerson[] = [
    { id: "kate", born: "1981-08-03", dates: [{ id: "k1", label: "Adoption day", date: "2010-12-20" }, { id: "k2", label: "", date: "bad" }] },
    { id: "dan", born: "--12-08" },
    { id: "ruth", born: "1946", died: "2019-11-30" },
    { id: "walt", born: "1944" },
  ];
  const ties: KDTie[] = [
    { id: "t1", a: "kate", b: "dan", type: "spouse", start: "2008-12-13" },
    { id: "t2", a: "ruth", b: "walt", type: "spouse", start: "1968-06-01" },
    { id: "t3", a: "kate", b: "x", type: "spouse", start: "2001-12-07", end: "2005", endWhy: "divorced" },
    { id: "t4", a: "kate", b: "dan", type: "friend", start: "1999-12-07" },
  ];
  it("lists birthday, anniversary, death and their own dates", () => {
    const k = keyDatesOf(people[0], ties, people);
    expect(k.map((x) => x.label)).toEqual(["Birthday", "Wedding anniversary", "Adoption day"]);
    expect(k[1].who).toEqual(["kate", "dan"]);
    expect(keyDatesOf(people[2], ties, people).map((x) => x.kind)).toEqual(["birthday", "death"]);
  });
  it("drops an anniversary once the marriage ended or one of them died", () => {
    expect(keyDatesOf(people[3], ties, people).map((x) => x.kind)).toEqual(["birthday"]);
  });
  it("shows what comes up in the window, soonest first, a couple once", () => {
    const u = upcoming(people, ties, T, 15);
    expect(u.map((x) => [x.label, x.on, x.inDays, x.years])).toEqual([
      ["Birthday", "2026-12-08", 2, null],
      ["Wedding anniversary", "2026-12-13", 7, 18],
      ["Adoption day", "2026-12-20", 14, 16],
    ]);
    expect(upcoming(people, ties, T, 1)).toEqual([]);
  });
  it("shows a death's anniversary but not the birthday of someone who died", () => {
    const u = upcoming(people, ties, "2026-11-25", 10);
    expect(u.map((x) => x.kind)).toEqual(["death"]);
    expect(yearsText(u[0])).toBe("7 years ago");
  });
  it("shows a month-only date while its month is on", () => {
    const u = upcoming([{ id: "theo", born: "2017-12" }], [], T, 1);
    expect(u).toHaveLength(1);
    expect(u[0].on).toBe("");
    expect(whenText(u[0])).toBe("This month");
    expect(yearsText(u[0])).toBe("turns 9");
  });
  it("leaves out people set aside", () => {
    expect(upcoming([{ id: "a", born: "--12-07", ignored: true }, { id: "b", born: "--12-07", kind: "group" }], [], T, 3)).toEqual([]);
  });
});

describe("words", () => {
  it("says when and how many years", () => {
    expect(whenText({ on: T, inDays: 0 })).toBe("Today");
    expect(whenText({ on: "2026-12-07", inDays: 1 })).toBe("Tomorrow");
    expect(whenText({ on: "2026-12-12", inDays: 6 })).toBe("Sat, Dec 12");
    expect(yearsText({ kind: "birthday", years: 12 })).toBe("turns 12");
    expect(yearsText({ kind: "anniversary", years: 1 })).toBe("1 year");
    expect(yearsText({ kind: "other", years: null })).toBe("");
  });
});
