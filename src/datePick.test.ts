import { describe, it, expect } from "vitest";
import { scrubDay, nearWord, wheelLabel, wheelDays, STEP } from "./datePick";

describe("datePick", () => {
  it("scrubs a day per step, up is later", () => {
    expect(scrubDay("2026-12-09", 0)).toBe("2026-12-09");
    expect(scrubDay("2026-12-09", -STEP + 1)).toBe("2026-12-09");
    expect(scrubDay("2026-12-09", -STEP)).toBe("2026-12-10");
    expect(scrubDay("2026-12-09", STEP * 3)).toBe("2026-12-06");
    expect(scrubDay("2026-12-31", -STEP * 2)).toBe("2027-01-02");
  });
  it("says how near a day is", () => {
    const t = "2026-12-10";
    expect(nearWord("2026-12-10", t)).toBe("Today");
    expect(nearWord("2026-12-09", t)).toBe("Yesterday");
    expect(nearWord("2026-12-11", t)).toBe("Tomorrow");
    expect(nearWord("2026-12-13", t)).toBe("in 3 days");
    expect(nearWord("2026-12-05", t)).toBe("5 days ago");
    expect(nearWord("2027-02-01", t)).toBe("");
    expect(nearWord("soon", t)).toBe("");
  });
  it("labels wheel rows", () => {
    const t = "2026-12-10";
    expect(wheelLabel("2026-12-10", t)).toBe("Today");
    expect(wheelLabel("2026-12-09", t)).toBe("Wed Dec 9");
    expect(wheelLabel("2027-01-04", t)).toBe("Mon Jan 4 2027");
  });
  it("centres the wheel on the day", () => {
    const d = wheelDays("2026-12-10", 3);
    expect(d).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
  });
});
