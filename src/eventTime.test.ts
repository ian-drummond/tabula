import { describe, it, expect } from "vitest";
import { normTime, normRange, cleanTitle, timeMin, fmtMin, evKey, sameEv, dupGroups, lookAlikes, TFIND } from "./eventTime";

describe("normTime", () => {
  it("reads the ways people write a time", () => {
    expect(normTime("9am")).toBe("9:00 AM");
    expect(normTime("9:30 p.m.")).toBe("9:30 PM");
    expect(normTime("7.30pm")).toBe("");
    expect(normTime("14:05")).toBe("2:05 PM");
    expect(normTime("0:15")).toBe("12:15 AM");
    expect(normTime("noon")).toBe("12:00 PM");
    expect(normTime("Midnight")).toBe("12:00 AM");
    expect(normTime("All-day")).toBe("all day");
    expect(normTime("13pm")).toBe("");
    expect(normTime("Dentist")).toBe("");
    expect(normTime(null)).toBe("");
  });
});

describe("normRange", () => {
  it("gives the start the end's am or pm", () => {
    expect(normRange("9-10am")).toBe("9:00 AM – 10:00 AM");
    expect(normRange("2pm – 3:30pm")).toBe("2:00 PM – 3:30 PM");
    expect(normRange("noon-1:30")).toBe("12:00 PM – 1:30 PM");
    expect(normRange("8pm-1:00")).toBe("8:00 PM – 1:00 AM");
    expect(normRange("9:00-10:30")).toBe("9:00 AM – 10:30 AM");
  });
  it("leaves text that isn't a time alone", () => {
    expect(normRange(" later ")).toBe("later");
  });
});

describe("cleanTitle", () => {
  it("splits a leading time off the title", () => {
    expect(cleanTitle({ text: "9am - 10am Dentist" })).toEqual({ t: "Dentist", time: "9:00 AM – 10:00 AM" });
  });
  it("prefers the item's own time", () => {
    expect(cleanTitle({ text: "Lunch", time: "noon" })).toEqual({ t: "Lunch", time: "12:00 PM" });
  });
});

describe("timeMin and fmtMin", () => {
  it("convert both ways", () => {
    expect(timeMin("9:05 pm")).toBe(21 * 60 + 5);
    expect(timeMin("all day")).toBe(-1);
    expect(timeMin("soon")).toBeNull();
    expect(fmtMin(21 * 60 + 5)).toBe("9:05 PM");
    expect(fmtMin(-30)).toBe("11:30 PM");
    expect(fmtMin(1440)).toBe("12:00 AM");
  });
  it("TFIND finds a time inside text", () => {
    expect("Meet at 3pm by the gate".match(TFIND)?.[1]).toBe("3pm");
  });
});

describe("evKey and sameEv", () => {
  it("ignores time, owner prefix, place and punctuation", () => {
    expect(evKey("9am Ian: Lunch with Mom @ Cafe")).toBe("lunch w mom");
  });
  it("matches near-identical titles and not different ones", () => {
    expect(sameEv("Lunch with Mom", "Lunch w/ Mom")).toBe(true);
    expect(sameEv("Choir rehearsal", "Choir rehearsal at church")).toBe(true);
    expect(sameEv("Call Dan", "Call Priya")).toBe(false);
    expect(sameEv("", "Call Dan")).toBe(false);
  });
});

describe("dupGroups", () => {
  it("groups same-day, same-kind matches and keeps the richer one first", () => {
    const list = [
      { id: "a", kind: "event", date: "2026-01-01", text: "Lunch with Mom" },
      { id: "b", kind: "event", date: "2026-01-01", text: "Lunch w/ Mom", detail: "at the cafe" },
      { id: "c", kind: "task", date: "2026-01-01", text: "Lunch with Mom" },
      { id: "d", kind: "event", date: "2026-01-02", text: "Lunch with Mom" },
      { id: "e", kind: "note", date: "2026-01-01", text: "Lunch with Mom" },
    ];
    expect(dupGroups(list).map((g) => g.map((i) => i.id))).toEqual([["b", "a"]]);
  });
});

describe("lookAlikes", () => {
  const ids = (g: { id: string }[][]) => g.map((x) => x.map((i) => i.id));
  const ev = (id: string, text: string, date: string, more = {}) => ({ id, kind: "event", text, date, ...more });
  it("finds one evening written down three ways, and leaves the day before out", () => {
    expect(ids(lookAlikes([
      ev("a", "Yorktown '96 reunion", "2026-11-14"),
      ev("b", "YHS 30th reunion", "2026-11-14", { time: "5:00 PM" }),
      ev("c", "Reunion", "2026-11-14"),
      ev("d", "Context: Yorktown '96 reunion tour", "2026-11-13"),
    ]))).toEqual([["a", "b", "c"]]);
  });
  it("does not join events that only share an everyday word", () => {
    expect(lookAlikes([ev("a", "Lunch with Dan", "2026-11-14"), ev("b", "Lunch with Priya", "2026-11-14")])).toEqual([]);
  });
  it("keeps events more than an hour apart, or nested in one another, separate", () => {
    expect(lookAlikes([ev("a", "Choir rehearsal", "2026-11-14", { time: "9:00 AM" }), ev("b", "Choir concert", "2026-11-14", { time: "7:00 PM" })])).toEqual([]);
    expect(lookAlikes([ev("a", "Reunion", "2026-11-14"), ev("b", "Reunion toast", "2026-11-14", { within: "a" })])).toEqual([]);
    expect(lookAlikes([ev("a", "Wedding toast", "2026-11-14", { within: "w" }), ev("b", "Wedding dance", "2026-11-14", { within: "w" })])).toEqual([]);
  });
});
