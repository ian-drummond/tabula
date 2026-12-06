import { describe, it, expect, vi, afterEach } from "vitest";
import { ymd, pd, addDays, today, weekStart, weekNo, longDate, shortDate, rel, esc, slug, hue, initials, uid } from "./basics";

afterEach(() => vi.useRealTimers());

describe("day strings", () => {
  it("round-trip and step across months and years", () => {
    expect(ymd(pd("2026-03-09"))).toBe("2026-03-09");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("start weeks on Sunday", () => {
    expect(weekStart("2026-12-09")).toBe("2026-12-06");
    expect(weekStart("2026-12-06")).toBe("2026-12-06");
    expect(weekNo("2026-01-01")).toBe(1);
    expect(weekNo("2026-01-04")).toBe(2);
  });
  it("today follows the clock", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 6, 23, 59));
    expect(today()).toBe("2026-12-06");
  });
});

describe("dates for people", () => {
  it("leave out this year and show other years", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 6, 12));
    expect(shortDate("2026-11-09")).toBe("Mon, Nov 9");
    expect(longDate("2025-11-09")).toBe("Sunday, Nov 9, 2025");
    expect(shortDate("someday")).toBe("someday");
  });
  it("say Today, Tomorrow, Yesterday and weekdays this week", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 6, 12));
    expect(rel("2026-12-06")).toBe("Today");
    expect(rel("2026-12-07")).toBe("Tomorrow");
    expect(rel("2026-12-05")).toBe("Yesterday");
    expect(rel("2026-12-10")).toBe("Thu");
    expect(rel("2026-12-20")).toBe("Sun, Dec 20");
    expect(rel("")).toBe("");
  });
});

describe("text helpers", () => {
  it("escape HTML", () => {
    expect(esc(`<a href="x">Tom & 'Jerry'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;");
    expect(esc(null)).toBe("");
    expect(esc(0)).toBe("0");
  });
  it("slug, hue, initials, uid", () => {
    expect(slug("Lunch with Mom!")).toBe("lunch-with-mom");
    expect(slug("!!!")).toBe("x");
    expect(hue("Priya")).toBe(hue("Priya"));
    expect(hue("Priya")).toBeGreaterThanOrEqual(0);
    expect(hue("Priya")).toBeLessThan(360);
    expect(initials("priya  van shah")).toBe("PS");
    expect(initials("Dan")).toBe("D");
    expect(uid("t")).toMatch(/^t[a-z0-9]{8,}$/);
  });
});
