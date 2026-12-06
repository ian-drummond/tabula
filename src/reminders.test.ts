import { describe, expect, it } from "vitest";
import { badgeFor, fromLocalInput, pending, pickAt, quickPicks, remindLabel, remindShort, toLocalInput } from "./reminders";

const at = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime();

describe("reminder times", () => {
  it("round-trips a datetime-local value", () => {
    const t = at(2026, 12, 9, 15, 5);
    expect(toLocalInput(t)).toBe("2026-12-09T15:05");
    expect(fromLocalInput("2026-12-09T15:05")).toBe(t);
    expect(fromLocalInput("2026-12-09 15:05")).toBe(t);
    expect(fromLocalInput("tomorrow")).toBeNull();
    expect(fromLocalInput(undefined)).toBeNull();
  });
  it("reads naturally", () => {
    const now = at(2026, 12, 6, 10);
    expect(remindLabel(at(2026, 12, 6, 15), now)).toBe("Today at 3:00 PM");
    expect(remindLabel(at(2026, 12, 7, 9), now)).toBe("Tomorrow at 9:00 AM");
    expect(remindLabel(at(2026, 12, 9, 9, 30), now)).toBe("Wed, Dec 9 at 9:30 AM");
    expect(remindLabel(at(2027, 1, 4, 0, 5), now)).toBe("Mon, Jan 4, 2027 at 12:05 AM");
    expect(remindShort(at(2026, 12, 6, 15), now)).toBe("3:00 PM");
    expect(remindShort(at(2026, 12, 7, 15), now)).toBe("Tomorrow");
    expect(remindShort(at(2026, 12, 9, 15), now)).toBe("Wed, Dec 9");
  });
  it("only a reminder still to come is pending", () => {
    expect(pending(at(2026, 12, 6, 11), at(2026, 12, 6, 10))).toBe(true);
    expect(pending(at(2026, 12, 6, 9), at(2026, 12, 6, 10))).toBe(false);
    expect(pending(null)).toBe(false);
  });
});

describe("quick picks", () => {
  it("offers an hour from now (rounded to 5 minutes), this evening, tomorrow morning and the due day", () => {
    const now = at(2026, 12, 6, 10, 2), p = quickPicks(now, "2026-12-10");
    expect(p.map((x) => x.v)).toEqual(["hour", "evening", "tomorrow", "due"]);
    expect(toLocalInput(p[0].at)).toBe("2026-12-06T11:05");
    expect(toLocalInput(p[1].at)).toBe("2026-12-06T18:00");
    expect(toLocalInput(p[2].at)).toBe("2026-12-07T09:00");
    expect(toLocalInput(p[3].at)).toBe("2026-12-10T09:00");
    expect(pickAt("tomorrow", now)).toBe(at(2026, 12, 7, 9));
  });
  it("drops this evening late in the day, and a due day that isn't after tomorrow", () => {
    expect(quickPicks(at(2026, 12, 6, 17, 30), "2026-12-07").map((x) => x.v)).toEqual(["hour", "tomorrow"]);
  });
});

it("counts the badge", () => expect(badgeFor(["2026-12-05", "2026-12-06", "2026-12-07", null, ""], "2026-12-06")).toBe(2));
