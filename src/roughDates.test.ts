import { describe, it, expect, vi, afterEach } from "vitest";
import { fuzzyNorm, isFuzzy, dateLabel, parseFuzzy, fuzzyFromOutput, seasonOfMonth } from "./roughDates";

afterEach(() => vi.useRealTimers());
const now = () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 6, 12));
};

describe("fuzzyNorm", () => {
  it("puts a span's stand-in day in its middle", () => {
    expect(fuzzyNorm("year", "1998-03-02")).toBe("1998-07-01");
    expect(fuzzyNorm("month", "1998-03")).toBe("1998-03-15");
    expect(fuzzyNorm("month", "1998")).toBe("1998-06-15");
    expect(fuzzyNorm("season", "1998-12-20")).toBe("1998-01-15");
    expect(fuzzyNorm("week", "2026-12-06")).toBe("2026-12-02"); // the Wednesday of that Monday-to-Sunday week
    expect(fuzzyNorm("day", "2026-12-06")).toBe("2026-12-06");
    expect(fuzzyNorm("year", "soon")).toBe("soon");
  });
  it("seasons by month", () => {
    expect([1, 3, 6, 9, 12].map(seasonOfMonth)).toEqual(["winter", "spring", "summer", "fall", "winter"]);
  });
});

describe("dateLabel", () => {
  it("names the span", () => {
    now();
    expect(dateLabel({ date: "1998-07-15", datePrec: "season" })).toBe("Summer 1998");
    expect(dateLabel({ date: "2004-07-01", datePrec: "year", dateApprox: true })).toBe("c. 2004");
    expect(dateLabel({ date: "2001-03-15", datePrec: "month" })).toBe("Mar 2001");
    expect(dateLabel({ date: "2026-12-02", datePrec: "week" })).toBe("Week of Mon, Nov 30");
    expect(dateLabel({ date: "2026-12-06" })).toBe("Sun, Dec 6");
    expect(dateLabel(null)).toBe("");
    expect(isFuzzy({ datePrec: "day" })).toBe(false);
  });
});

describe("parseFuzzy", () => {
  it("reads rough dates in text", () => {
    now();
    expect(parseFuzzy("camping in the summer of 1998")).toEqual({ prec: "season", date: "1998-07-15", label: "Summer 1998" });
    expect(parseFuzzy("moved in March 2001")).toEqual({ prec: "month", date: "2001-03-15", label: "Mar 2001" });
    expect(parseFuzzy("around 2004 we met")).toEqual({ prec: "year", date: "2004-07-01", label: "c. 2004", approx: true });
    expect(parseFuzzy("back in 1990")).toEqual({ prec: "year", date: "1990-07-01", label: "1990" });
    expect(parseFuzzy("the week of Dec 3")).toEqual({ prec: "week", date: "2026-12-02", label: "Week of Mon, Nov 30" });
    expect(parseFuzzy("lunch tomorrow")).toBeNull();
  });
});

describe("fuzzyFromOutput", () => {
  it("takes the AI's year, month or flagged span", () => {
    expect(fuzzyFromOutput({ date: "1998", dateText: "1998" })).toEqual({ prec: "year", date: "1998-07-01", label: "1998", approx: false });
    expect(fuzzyFromOutput({ date: "1998-06", dateApprox: true })).toEqual({ prec: "month", date: "1998-06-15", label: "", approx: true });
    expect(fuzzyFromOutput({ date: "1998-06-20", datePrec: "season" })).toEqual({ prec: "season", date: "1998-07-15", label: "", approx: false });
    expect(fuzzyFromOutput({ date: "1998-06-20" })).toBeNull();
    expect(fuzzyFromOutput(null)).toBeNull();
  });
});
