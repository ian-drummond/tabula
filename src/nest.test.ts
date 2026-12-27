import { describe, expect, it } from "vitest";
import { byDay, canNest, chain, childrenOf, descendants, isUmbrella, lastDay, promptList, spanDays, titleSpan, trail, tripFor, allDayEnd, umbrellaFor, type NestItem } from "./nest";

const ev = (id: string, date: string, extra: Partial<NestItem> = {}): NestItem => ({ id, kind: "event", text: id, date, ...extra });
const trip = ev("fl", "2027-01-10", { end: "2027-01-14", sub: "trip", text: "Florida trip" });
const fly = ev("fly", "2027-01-10", { within: "fl", time: "7:00 AM", text: "Flight to Orlando" });
const park = ev("park", "2027-01-11", { within: "fl", time: "9:00 AM" });
const dinner = ev("din", "2027-01-11", { within: "fl", time: "6:30 PM" });
const wed = ev("wed", "2026-07-17", { end: "2026-07-19", text: "Jess's wedding" });
const wkd = ev("wkd", "2026-07-18", { end: "2026-07-19", within: "wed", text: "Wedding weekend" });
const reh = ev("reh", "2026-07-18", { within: "wkd", time: "6:00 PM", text: "Rehearsal dinner" });
const all = [trip, fly, park, dinner, wed, wkd, reh];
const byId = (id: string) => all.find((i) => i.id === id);

describe("spans and umbrellas", () => {
  it("reads the last day and the number of days", () => {
    expect(lastDay(trip)).toBe("2027-01-14");
    expect(spanDays(trip)).toBe(5);
    expect(spanDays(fly)).toBe(1);
    expect(lastDay(ev("x", "2027-01-10", { end: "2027-01-09" }))).toBe("2027-01-10");
  });
  it("counts multi-day events and Trips or Gatherings as umbrellas", () => {
    expect(isUmbrella(trip)).toBe(true);
    expect(isUmbrella(ev("t", "2027-01-01", { sub: "trip" }))).toBe(true);
    expect(isUmbrella(fly)).toBe(false);
    expect(isUmbrella({ id: "n", kind: "note", date: "2027-01-01", end: "2027-01-03" })).toBe(false);
  });
});

describe("nesting", () => {
  it("lists children by day and time", () => {
    expect(childrenOf("fl", all).map((i) => i.id)).toEqual(["fly", "park", "din"]);
    expect(byDay(childrenOf("fl", all)).map((g) => [g.day, g.items.length])).toEqual([["2027-01-10", 1], ["2027-01-11", 2]]);
  });
  it("goes several levels deep", () => {
    expect(descendants("wed", all).map((i) => i.id)).toEqual(["wkd", "reh"]);
    expect(chain(reh, byId).map((i) => i.id)).toEqual(["wkd", "wed"]);
    expect(trail(reh, byId).map((i) => i.text)).toEqual(["Jess's wedding", "Wedding weekend"]);
  });
  it("never makes a loop", () => {
    expect(canNest(wed, reh, all)).toBe(false);
    expect(canNest(wed, wed, all)).toBe(false);
    expect(canNest(reh, trip, all)).toBe(true);
    expect(canNest({ id: "t", kind: "task" }, trip, all)).toBe(false);
    const a = ev("a", "2027-01-01", { within: "b" }), b = ev("b", "2027-01-01", { within: "a" });
    expect(chain(a, (id) => [a, b].find((i) => i.id === id)).map((i) => i.id)).toEqual(["b"]);
  });
  it("leaves out deleted children", () => {
    expect(childrenOf("fl", [...all, ev("gone", "2027-01-12", { within: "fl", deleted_at: "x" })]).length).toBe(3);
  });
});

describe("umbrellaFor", () => {
  it("finds the trip whose days hold an event", () => {
    expect(umbrellaFor(ev("beach", "2027-01-12"), all)?.id).toBe("fl");
    expect(umbrellaFor(ev("home", "2027-01-20"), all)).toBeNull();
  });
  it("picks the narrowest umbrella", () => {
    expect(umbrellaFor(ev("brunch", "2026-07-19"), all)?.id).toBe("wkd");
    expect(umbrellaFor(ev("arrive", "2026-07-17"), all)?.id).toBe("wed");
  });
  it("never offers the event itself, one inside it, or a smaller one", () => {
    expect(umbrellaFor(wed, all)).toBeNull();
    expect(umbrellaFor(wkd, all)?.id).toBe("wed");
    expect(umbrellaFor(ev("long", "2027-01-09", { end: "2027-01-15" }), all)).toBeNull();
  });
  it("lets a one-day Trip hold a one-day event", () => {
    const d = ev("day", "2027-02-01", { sub: "trip" });
    expect(umbrellaFor(ev("lunch", "2027-02-01"), [d])?.id).toBe("day");
    expect(umbrellaFor(ev("lunch", "2027-02-01", { sub: "trip" }), [d])).toBeNull();
  });
});

describe("promptList", () => {
  it("lists umbrellas from a month back to a year ahead", () => {
    const s = promptList(all, "2026-12-17", (e) => String(e.text));
    expect(s).toBe("fl|2027-01-10|2027-01-14|Florida trip");
  });
});

describe("days given only in the title", () => {
  const fl = ev("ev1", "2026-12-25", { text: "Dec 25-30: Florida", etype: "trip", sub: "event" });
  it("reads them when they start on the event's day", () => {
    expect(titleSpan(fl)).toEqual({ end: "2026-12-30", title: "Florida" });
    expect(titleSpan({ text: "Ski week 12/28 – 1/2", date: "2026-12-28" })).toEqual({ end: "2027-01-02", title: "Ski week" });
    expect(titleSpan({ text: "Maine (August 3 to August 9, 2026)", date: "2026-08-03" })).toEqual({ end: "2026-08-09", title: "Maine" });
    expect(lastDay(fl)).toBe("2026-12-30");
    expect(isUmbrella(fl)).toBe(true);
    expect(umbrellaFor(ev("b", "2026-12-27"), [fl])?.id).toBe("ev1");
  });
  it("leaves everything else alone", () => {
    expect(titleSpan({ text: "Dec 25-30: Florida", date: "2026-12-26" })).toBeNull();
    expect(titleSpan({ text: "Dec 25 5-7 PM dinner", date: "2026-12-25" })).toBeNull();
    expect(titleSpan({ text: "Feb 25-31", date: "2026-02-25" })).toBeNull();
    expect(titleSpan({ text: "Lunch 12-1", date: "2026-12-01" })).toBeNull();
    expect(lastDay(ev("x", "2026-12-25", { text: "Dec 25-30: Florida", end: "2026-12-28" }))).toBe("2026-12-28");
  });
  it("reads a calendar's all-day end", () => {
    expect(allDayEnd("2026-12-25", "2026-12-31")).toBe("2026-12-30");
    expect(allDayEnd("2026-12-25", "2026-12-26")).toBe("");
    expect(allDayEnd(undefined, "2026-12-26")).toBe("");
  });
});

describe("tripFor", () => {
  const fl = ev("ev1", "2026-12-25", { text: "Dec 25-30: Florida", etype: "trip", sub: "event" });
  const flight = ev("f", "2026-12-25", { text: "Flight BOS to Orlando (DL1580)", sub: "trip" });
  const L = [fl, flight, wed];
  const id = (t: string, d: string, pl?: (e: NestItem) => string[]) => tripFor(t, d, L, pl)?.id;
  it("finds the trip a note written during it is about", () => {
    expect(id("Sunrise at the beach in Vero Beach, Florida with Tim", "2026-12-27")).toBe("ev1");
    expect(id("We may not have needed to rent a car", "2026-12-27")).toBe("ev1");
    expect(id("Walked around Vero Beach", "2026-12-27", (e) => (e.id === "ev1" ? ["Vero Beach"] : []))).toBe("ev1");
    expect(id("Packed for Florida", "2026-12-24")).toBe("ev1");
  });
  it("needs more than the day, and a named trip when it is weeks away", () => {
    expect(id("Finished the quarterly report", "2026-12-27")).toBeUndefined();
    expect(id("Book a hotel", "2026-12-10")).toBeUndefined();
    expect(id("An article about Florida", "2026-12-10")).toBeUndefined();
    expect(id("Buy sunscreen for the Florida trip", "2026-12-10")).toBe("ev1");
    expect(id("the Florida trip", "2027-06-10")).toBeUndefined();
  });
});
