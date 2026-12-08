import { describe, it, expect } from "vitest";
import { quickDays } from "./dates";

const pick = (t: string) => quickDays(t).map(q => q.label + " " + q.day);

describe("quickDays", () => {
  it("a Tuesday: weekday name, the weekend, next Sunday, two weeks, the 1st", () => {
    expect(pick("2026-12-08")).toEqual([
      "Today 2026-12-08", "Tomorrow 2026-12-09", "Thursday 2026-12-10", "This Weekend 2026-12-12",
      "Next Week 2026-12-13", "In 2 Weeks 2026-12-22", "Next Month 2027-01-01",
    ]);
  });
  it("Thursday: the day after tomorrow is Saturday, so no separate weekend", () => {
    expect(quickDays("2026-12-10").map(q => q.label)).toEqual(["Today", "Tomorrow", "Saturday", "Next Week", "In 2 Weeks", "Next Month"]);
  });
  it("Friday: tomorrow is Saturday; the day after is next Sunday, shown once", () => {
    expect(pick("2026-12-11")).toEqual(["Today 2026-12-11", "Tomorrow 2026-12-12", "Sunday 2026-12-13", "In 2 Weeks 2026-12-25", "Next Month 2027-01-01"]);
  });
  it("shows a short day", () => { expect(quickDays("2026-12-08")[1].short).toBe("Wed, Dec 9"); });
});
