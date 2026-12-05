import { describe, expect, it } from "vitest";
import { axisOf, commits, stepHash, velocity } from "./gestures";

const T = "2026-12-05";

describe("stepHash", () => {
  it("steps a day, or a week in the week views", () => {
    expect(stepHash({ view: "daily", date: T, range: "day" }, 1, T)).toBe("#day:2026-12-06");
    expect(stepHash({ view: "daily", date: T, range: "day" }, -1, T)).toBe("#day:2026-12-04");
    expect(stepHash({ view: "daily", date: T, range: "week" }, 1, T)).toBe("#day:2026-12-12");
    expect(stepHash({ view: "daily", date: "2026-12-31", range: "day" }, 1, T)).toBe("#day:2027-01-01");
  });
  it("steps a month across the year's edge", () => {
    expect(stepHash({ view: "month", arg: "2026-12" }, 1, T)).toBe("#month:2027-01");
    expect(stepHash({ view: "month", arg: "2026-01" }, -1, T)).toBe("#month:2025-12");
    expect(stepHash({ view: "month", arg: "" }, -1, T)).toBe("#month:2026-11");
  });
  it("steps a year", () => {
    expect(stepHash({ view: "year", arg: "2026" }, 1, T)).toBe("#year:2027");
    expect(stepHash({ view: "year", arg: "" }, -1, T)).toBe("#year:2025");
  });
  it("has nothing to step on other pages", () => {
    expect(stepHash({ view: "list", arg: "tasks" }, 1, T)).toBeNull();
  });
});

describe("axisOf", () => {
  it("waits out the slop, then picks the stronger direction", () => {
    expect(axisOf(4, 3)).toBeNull();
    expect(axisOf(30, 5)).toBe("x");
    expect(axisOf(-30, 5)).toBe("x");
    expect(axisOf(12, 11)).toBe("y");
    expect(axisOf(2, 40)).toBe("y");
  });
});

describe("commits", () => {
  it("needs a third of the way (capped) or a flick", () => {
    expect(commits(100, 0, 600)).toBe(false);
    expect(commits(130, 0, 600)).toBe(true); // capped at 120
    expect(commits(40, 0.8, 600)).toBe(true);
    expect(commits(10, 2, 600)).toBe(false); // too short to be a flick
    expect(commits(-200, 1, 600)).toBe(false);
  });
});

describe("velocity", () => {
  it("measures the last 100 ms", () => {
    expect(velocity([{ d: 0, t: 0 }])).toBe(0);
    expect(velocity([{ d: 0, t: 0 }, { d: 10, t: 400 }, { d: 60, t: 450 }, { d: 110, t: 500 }])).toBeCloseTo(1);
  });
});
