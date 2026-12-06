import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { parseWhen } from "./when";

// Sunday, December 6, 2026
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 6, 12));
});
afterEach(() => vi.useRealTimers());

describe("parseWhen: days", () => {
  it("reads relative days and weekdays", () => {
    expect(parseWhen("call Dan tomorrow").date).toBe("2026-12-07");
    expect(parseWhen("the day after tomorrow").date).toBe("2026-12-08");
    expect(parseWhen("lunch Friday").date).toBe("2026-12-11");
    expect(parseWhen("Sunday").date).toBe("2026-12-06");
    expect(parseWhen("next Sunday").date).toBe("2026-12-13");
    expect(parseWhen("in 2 weeks").date).toBe("2026-12-20");
  });
  it("reads month days, rolling a past one into next year", () => {
    expect(parseWhen("party Dec 25").date).toBe("2026-12-25");
    expect(parseWhen("dentist March 3rd").date).toBe("2027-03-03");
    expect(parseWhen("on 12/1").date).toBe("2027-12-01");
    expect(parseWhen("1/2/27").date).toBe("2027-01-02");
    expect(parseWhen("Jan 40").date).toBeNull();
  });
});

describe("parseWhen: times", () => {
  it("reads single times and guesses am or pm", () => {
    expect(parseWhen("coffee at 9").time).toBe("9:00 AM");
    expect(parseWhen("call at 3").time).toBe("3:00 PM");
    expect(parseWhen("dinner tonight at 7").time).toBe("7:00 PM");
    expect(parseWhen("meet 10:30pm").time).toBe("10:30 PM");
    expect(parseWhen("lunch at noon").time).toBe("12:00 PM");
    expect(parseWhen("standup 14:15").time).toBe("2:15 PM");
  });
  it("reads ranges, carrying am or pm across", () => {
    expect(parseWhen("call 2-3pm").time).toBe("2:00 PM – 3:00 PM");
    expect(parseWhen("from 11 to 1").time).toBe("11:00 AM – 1:00 PM");
    expect(parseWhen("class 11-12:30pm").time).toBe("11:00 AM – 12:30 PM");
  });
  it("ignores counts and bare ranges", () => {
    expect(parseWhen("read chapters 2-3").time).toBe("");
    expect(parseWhen("score 2-3").time).toBe("");
    expect(parseWhen("score 2-3", true).time).toBe("2:00 PM – 3:00 PM");
  });
});

describe("parseWhen: what's left", () => {
  it("takes the day and time out of the words", () => {
    expect(parseWhen("Lunch with Jen Friday at noon")).toEqual({ date: "2026-12-11", time: "12:00 PM", clean: "Lunch with Jen" });
    expect(parseWhen("Dinner tomorrow evening, with Bob").clean).toBe("Dinner with Bob");
  });
  it("keeps the words when nothing is left", () => {
    expect(parseWhen("tomorrow")).toEqual({ date: "2026-12-07", time: "", clean: "tomorrow" });
    expect(parseWhen(null)).toEqual({ date: null, time: "", clean: "" });
  });
});
