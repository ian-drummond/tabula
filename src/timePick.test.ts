import { describe, it, expect } from "vitest";
import { readPick, writePick, showPick, hourPick, minutePick, lengthPick, hourState, lengthText } from "./timePick";

const P = (s: string) => readPick(s);

describe("timePick", () => {
  it("reads what the box says", () => {
    expect(P("2-3:30pm")).toEqual({ start: 840, end: 930, allDay: false });
    expect(P("9am")).toEqual({ start: 540, end: null, allDay: false });
    expect(P("all day").allDay).toBe(true);
    expect(P("after lunch").start).toBeNull();
    expect(P("11pm-1am")).toEqual({ start: 1380, end: 1500, allDay: false });
    expect(writePick(P("noon-1:30"))).toBe("12:00 PM – 1:30 PM");
  });
  it("writes the app's own form", () => {
    expect(writePick(P("2-3:30pm"))).toBe("2:00 PM – 3:30 PM");
    expect(writePick(P("all day"))).toBe("all day");
    expect(writePick({ start: null, end: null, allDay: false })).toBe("");
    expect(writePick(P("11pm-1am"))).toBe("11:00 PM – 1:00 AM");
  });
  it("shows a short line", () => {
    expect(showPick(P("2-3:30pm"))).toBe("2:00 – 3:30 PM");
    expect(showPick(P("11am-1pm"))).toBe("11:00 AM – 1:00 PM");
    expect(showPick(P(""))).toBe("No time");
    expect(lengthText(P("2-3:30pm"))).toBe("1h30");
  });
  it("a tap on an hour sets the start and keeps the length", () => {
    expect(hourPick(P(""), 15, 15)).toEqual({ start: 900, end: null, allDay: false });
    expect(writePick(hourPick(P("2-3:30pm"), 9, 9))).toBe("9:00 AM – 10:30 AM");
  });
  it("a slide covers every hour it crossed, either way", () => {
    expect(writePick(hourPick(P(""), 14, 16))).toBe("2:00 PM – 5:00 PM");
    expect(writePick(hourPick(P(""), 16, 14))).toBe("2:00 PM – 5:00 PM");
  });
  it("minutes move the start and keep the length", () => {
    expect(writePick(minutePick(P("2-3pm"), 30))).toBe("2:30 PM – 3:30 PM");
    expect(minutePick(P(""), 30).start).toBeNull();
  });
  it("a length sets the end; the same length again takes it off", () => {
    expect(writePick(lengthPick(P("2pm"), 90))).toBe("2:00 PM – 3:30 PM");
    expect(writePick(lengthPick(P("2-3:30pm"), 90))).toBe("2:00 PM");
  });
  it("lights the start hour and the hours inside the range", () => {
    const p = P("2-5pm");
    expect([13, 14, 15, 16, 17].map(h => hourState(p, h))).toEqual(["", "on", "in", "in", ""]);
  });
});
