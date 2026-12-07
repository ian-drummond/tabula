import { describe, it, expect } from "vitest";
import {
  normDue, dueKindOf, duePeriod, effDay, dueFrom, isOverdue, dueCovers, periodLabel, dueLabel, dueGroupKey, groupKeyLabel, dueGroupOrder,
  parsePeriod, parseDuration, parseDurationInput, fmtMinutes, timeRange, freeMinutes, capacity, capacityLine, periodFrom, spanDaysIn,
} from "./dates";

const T = "2026-12-02"; // a Wednesday

describe("due periods", () => {
  it("stores the Sunday the week starts and the 1st of the month", () => {
    expect(normDue("week", "2026-12-02")).toBe("2026-11-29");
    expect(normDue("week", "2026-12-05")).toBe("2026-11-29"); // Saturday ends the week that started Sunday
    expect(normDue("week", "2026-12-06")).toBe("2026-12-06");
    expect(normDue("month", "2026-12-19")).toBe("2026-12-01");
    expect(normDue("month", "2027-02")).toBe("2027-02-01");
    expect(normDue("day", "2026-12-19")).toBe("2026-12-19");
    expect(periodFrom("week", T, 1)).toBe("2026-12-06");
    expect(periodFrom("month", T, 1)).toBe("2027-01-01");
  });

  it("reads the old monthly flag as a month, and anything else as a day", () => {
    expect(dueKindOf({ kind: "task", due: "2026-12-01", monthly: true })).toBe("month");
    expect(dueKindOf({ kind: "task", due: "2026-11-30", dueKind: "week" })).toBe("week");
    expect(dueKindOf({ kind: "task", due: "2026-12-03" })).toBe("day");
    expect(dueKindOf({ kind: "event", date: "2026-12-03", dueKind: "week" })).toBe("day");
    expect(dueKindOf({ kind: "task", dueKind: "week" })).toBe("day"); // no due date, no period
  });

  it("a week runs Sunday to Saturday; a month to its last day", () => {
    expect(duePeriod({ kind: "task", due: "2026-11-29", dueKind: "week" })).toEqual({ kind: "week", start: "2026-11-29", end: "2026-12-05" });
    expect(duePeriod({ kind: "task", due: "2027-02-01", dueKind: "month" })).toEqual({ kind: "month", start: "2027-02-01", end: "2027-02-28" });
    expect(duePeriod({ kind: "task", due: "2026-12-09", dueKind: "week" })!.start).toBe("2026-12-06"); // a mid-week due still means that week
    expect(effDay({ kind: "task", due: "2026-12-01", monthly: true, date: "2026-11-20" })).toBe("2026-12-31");
    expect(effDay({ kind: "task", due: "2026-12-04", date: "2026-11-20" })).toBe("2026-12-04");
    expect(effDay({ kind: "task", date: "2026-11-20" })).toBe("2026-11-20");
    expect(effDay({ kind: "note", date: "2026-11-20", due: "2026-12-04" })).toBe("2026-11-20");
    expect(dueFrom({ kind: "task", due: "2026-11-29", dueKind: "week" })).toBe("2026-11-29");
  });

  it("is overdue only after the period ends", () => {
    const wk = { kind: "task", due: "2026-11-22", dueKind: "week" }; // Nov 22 – 28
    expect(isOverdue(wk, "2026-11-28")).toBe(false);
    expect(isOverdue(wk, "2026-11-29")).toBe(true);
    const mo = { kind: "task", due: "2026-11-01", monthly: true };
    expect(isOverdue(mo, "2026-11-02")).toBe(false); // the old monthly task was overdue on the 2nd; no longer
    expect(isOverdue(mo, "2026-11-30")).toBe(false);
    expect(isOverdue(mo, "2026-12-01")).toBe(true);
    expect(isOverdue({ kind: "task", due: "2026-12-01" }, T)).toBe(true);
  });

  it("covers every day of its period, so it shows on Today all week", () => {
    const wk = { kind: "task", due: "2026-11-29", dueKind: "week" };
    expect(["2026-11-28", "2026-11-29", "2026-12-02", "2026-12-05", "2026-12-06"].map((d) => dueCovers(wk, d))).toEqual([false, true, true, true, false]);
    expect(dueCovers({ kind: "task", due: "2026-12-02" }, T)).toBe(true);
    expect(dueCovers({ kind: "task", due: "2026-12-03" }, T)).toBe(false);
  });

  it("labels read naturally", () => {
    expect(periodLabel("week", "2026-11-29", T)).toBe("This week");
    expect(periodLabel("week", "2026-12-06", T)).toBe("Next week");
    expect(periodLabel("week", "2026-11-22", T)).toBe("Last week");
    expect(periodLabel("week", "2026-12-13", T)).toBe("Week of Dec 13");
    expect(periodLabel("week", "2027-01-03", T)).toBe("Week of Jan 3, 2027");
    expect(periodLabel("month", "2026-12-01", T)).toBe("This month");
    expect(periodLabel("month", "2026-12-01", "2026-11-15")).toBe("December");
    expect(periodLabel("month", "2027-01-01", T)).toBe("January 2027");
    expect(dueLabel({ kind: "task", due: "2026-12-06", dueKind: "week" }, T)).toBe("Next week");
    expect(dueLabel({ kind: "task", due: "2026-12-07" }, T)).toBe("");
  });

  it("groups a period on its own, just after its first day", () => {
    expect(dueGroupKey({ kind: "task", due: "2026-11-29", dueKind: "week" })).toBe("2026-11-29w");
    expect(dueGroupKey({ kind: "task", due: "2026-12-01", monthly: true })).toBe("2026-12-01m");
    expect(dueGroupKey({ kind: "task", due: "2026-12-04" })).toBe("2026-12-04");
    expect(groupKeyLabel("2026-11-29w", T)).toBe("This week");
    expect(groupKeyLabel("2026-12-04", T)).toBeNull();
    expect(["2026-12-01", "2026-11-30w", "2026-12-01m", "2026-11-30"].sort()).toEqual(["2026-11-30", "2026-11-30w", "2026-12-01", "2026-12-01m"]);
  });
  it("sorts a week or month group after the last day it covers, no date last", () => {
    const by = (a: string, b: string) => { const x = dueGroupOrder(a), y = dueGroupOrder(b); return x < y ? -1 : x > y ? 1 : 0; };
    expect(["—", "2026-12-01m", "2026-11-29w", "2026-12-05", "2026-11-29", "2026-12-06", "2026-12-31"].sort(by))
      .toEqual(["2026-11-29", "2026-12-05", "2026-11-29w", "2026-12-06", "2026-12-31", "2026-12-01m", "—"]);
  });
});

describe("quick add: periods", () => {
  const p = (s: string) => { const r = parsePeriod(s, T); return r && [r.kind, r.due, r.clean]; };
  it("reads this week, end of week and eow as this week", () => {
    expect(p("Finish the report this week")).toEqual(["week", "2026-11-29", "Finish the report"]);
    expect(p("Finish the report by end of week")).toEqual(["week", "2026-11-29", "Finish the report"]);
    expect(p("Finish the report by the end of the week")).toEqual(["week", "2026-11-29", "Finish the report"]);
    expect(p("Send invoices eow")).toEqual(["week", "2026-11-29", "Send invoices"]);
    expect(p("EOW: send invoices")).toEqual(["week", "2026-11-29", "send invoices"]);
  });
  it("reads next week, this month, eom and next month", () => {
    expect(p("Call the bank next week")).toEqual(["week", "2026-12-06", "Call the bank"]);
    expect(p("Renew passport this month")).toEqual(["month", "2026-12-01", "Renew passport"]);
    expect(p("Renew passport by eom")).toEqual(["month", "2026-12-01", "Renew passport"]);
    expect(p("Renew passport by the end of the month")).toEqual(["month", "2026-12-01", "Renew passport"]);
    expect(p("Plan the retreat next month")).toEqual(["month", "2027-01-01", "Plan the retreat"]);
  });
  it("leaves weekends and other words alone", () => {
    expect(p("Hike this weekend")).toBeNull();
    expect(p("Call Sam next Wednesday")).toBeNull();
    expect(p("Read the weekly memo")).toBeNull();
  });
});

describe("durations", () => {
  const d = (s: string) => { const r = parseDuration(s); return r && [r.minutes, r.clean]; };
  it("reads the common ways of writing a length", () => {
    expect(d("Draft the memo 30m")).toEqual([30, "Draft the memo"]);
    expect(d("Draft the memo 1h")).toEqual([60, "Draft the memo"]);
    expect(d("Draft the memo 1h30")).toEqual([90, "Draft the memo"]);
    expect(d("Draft the memo 1h 30m")).toEqual([90, "Draft the memo"]);
    expect(d("Draft the memo 1 hour 15 minutes")).toEqual([75, "Draft the memo"]);
    expect(d("Draft the memo, half an hour")).toEqual([30, "Draft the memo"]);
    expect(d("Draft the memo 90 min")).toEqual([90, "Draft the memo"]);
    expect(d("Draft the memo for 45 mins")).toEqual([45, "Draft the memo"]);
    expect(d("Draft the memo 1.5h")).toEqual([90, "Draft the memo"]);
    expect(d("Clean the garage, an hour and a half")).toEqual([90, "Clean the garage"]);
    expect(d("Walk an hour")).toEqual([60, "Walk"]);
  });
  it("leaves times and other numbers alone", () => {
    expect(d("Call Sam in 30 minutes")).toBeNull();
    expect(d("Meet at 10:30")).toBeNull();
    expect(d("Read chapter 4")).toBeNull();
    expect(d("Take 10mg")).toBeNull();
    expect(d("Bake for 2 hours and 3 kids")).toEqual([120, "Bake and 3 kids"]);
  });
  it("writes minutes the short way", () => {
    expect([15, 30, 60, 90, 125, 240].map(fmtMinutes)).toEqual(["15m", "30m", "1h", "1h30", "2h05", "4h"]);
    expect(parseDurationInput("45")).toBe(45);
    expect(parseDurationInput("1h30")).toBe(90);
    expect(parseDurationInput("soon")).toBeNull();
    expect(parseDurationInput("")).toBeNull();
  });
});

describe("capacity", () => {
  it("reads event times as the app writes them", () => {
    expect(timeRange("10:00 AM – 11:30 AM")).toEqual([600, 690]);
    expect(timeRange("2:00 PM")).toEqual([840, 900]);
    expect(timeRange("11 – 1")).toEqual([660, 780]);
    expect(timeRange("11:00 AM – 1:00 PM")).toEqual([660, 780]);
    expect(timeRange("14:00-15:00")).toEqual([840, 900]);
    expect(timeRange("all day")).toBeNull();
    expect(timeRange("")).toBeNull();
  });
  it("counts the free time between events inside working hours, overlaps once", () => {
    expect(freeMinutes([], 540, 1020)).toBe(480);
    expect(freeMinutes([[600, 660], [630, 720], [960, 1080]], 540, 1020)).toBe(480 - 120 - 60);
    expect(freeMinutes([[420, 480]], 540, 1020)).toBe(480); // before work: no effect
  });
  it("puts it in one line, only when tasks have durations", () => {
    const c = capacity(["9:00 AM – 12:00 PM", "1:00 PM – 4:00 PM", null, "all day"], [60, 90, undefined, 60], { start: "09:00", end: "17:00" });
    expect(c).toMatchObject({ free: 120, planned: 210, over: true, line: "2h free between events · 3h30 of tasks planned" });
    expect(capacity(["10:00 AM"], [], {}).line).toBe("");
    expect(capacity([], [30], { start: "09:00", end: "17:00" }).line).toBe("8h free in working hours · 30m of tasks planned");
    expect(capacityLine(0, 45, true)).toBe("No free time between events · 45m of tasks planned");
    expect(capacity([], [30], { start: "18:00", end: "08:00" }).free).toBe(480); // a backwards setting falls back to 9 to 5
  });
});

describe("start-to-due spans (Month and Year calendars)", () => {
  it("lists each day from the start date to the due day inside the range", () => {
    const t = { kind: "task", start: "2026-11-29", due: "2026-12-02" };
    expect(spanDaysIn(t, "2026-12-01", "2026-12-31")).toEqual(["2026-12-01", "2026-12-02"]);
    expect(spanDaysIn(t, "2026-11-01", "2026-11-30")).toEqual(["2026-11-29", "2026-11-30"]);
    expect(spanDaysIn(t, "2027-01-01", "2027-01-31")).toEqual([]);
  });
  it("is empty without a start date, or when the start isn't before the due day", () => {
    expect(spanDaysIn({ kind: "task", due: "2026-12-02" }, "2026-12-01", "2026-12-31")).toEqual([]);
    expect(spanDaysIn({ kind: "task", start: "2026-12-02", due: "2026-12-02" }, "2026-12-01", "2026-12-31")).toEqual([]);
    expect(spanDaysIn({ kind: "event", start: "2026-12-01", date: "2026-12-03" }, "2026-12-01", "2026-12-31")).toEqual([]);
  });
  it("runs to the end of a week or month period", () => {
    const t = { kind: "task", start: "2026-12-03", due: "2026-11-29", dueKind: "week" };
    expect(spanDaysIn(t, "2026-12-01", "2026-12-31")).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
  });
});
