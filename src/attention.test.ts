import { describe, expect, it } from "vitest";
import { attentionTiles, bgSweepDue, sweepDue, newerSweep, needsFollowUp, priorityCap, priorityMeter, priorityToast, splitPersonTasks } from "./attention";

const DAY = 864e5;
const now = Date.parse("2026-12-02T12:00:00Z");
const w = (o = {}) => ({ kind: "task", status: "open", list: "waiting", due: "2026-12-09", updated: now - DAY, ...o });

describe("needsFollowUp", () => {
  it("is true when the check-back day has come", () => {
    expect(needsFollowUp(w({ due: "2026-12-02" }), "2026-12-02", now)).toBe(true);
    expect(needsFollowUp(w({ due: "2026-11-30" }), "2026-12-02", now)).toBe(true);
  });
  it("is true when untouched for 7 days", () => {
    expect(needsFollowUp(w({ updated: now - 7 * DAY }), "2026-12-02", now)).toBe(true);
  });
  it("is false when recent and not yet due", () => {
    expect(needsFollowUp(w(), "2026-12-02", now)).toBe(false);
  });
  it("ignores other lists, done items and unknown touch times", () => {
    expect(needsFollowUp(w({ list: "next", due: "2026-11-01" }), "2026-12-02", now)).toBe(false);
    expect(needsFollowUp(w({ status: "done", due: "2026-11-01" }), "2026-12-02", now)).toBe(false);
    expect(needsFollowUp(w({ updated: undefined }), "2026-12-02", now)).toBe(false);
  });
});

describe("priority cap", () => {
  it("uses the setting when valid, else 3", () => {
    expect(priorityCap(5)).toBe(5);
    expect(priorityCap("2")).toBe(2);
    expect(priorityCap(undefined)).toBe(3);
    expect(priorityCap(0)).toBe(3);
    expect(priorityCap(99)).toBe(3);
  });
  it("toasts only over the cap", () => {
    expect(priorityToast(3, 3)).toBeNull();
    expect(priorityToast(4, 3)).toBe("That's 4 priorities for today; the limit is 3");
  });
  it("words the meter", () => {
    expect(priorityMeter(2, 3)).toBe("2 of 3 priorities");
    expect(priorityMeter(0, 1)).toBe("0 of 1 priority");
  });
});

describe("splitPersonTasks", () => {
  it("separates waiting-on-them from your own list", () => {
    const items = [
      { id: "a", kind: "task", people: ["p1"] },
      w({ people: ["p1"] }),
      w({ people: ["p2"] }),
      { kind: "task", status: "done", people: ["p1"] },
      { kind: "note", people: ["p1"] },
    ];
    const r = splitPersonTasks(items, "p1");
    expect(r.onYourList).toHaveLength(1);
    expect(r.waitingOnThem).toHaveLength(1);
  });
});

describe("attentionTiles", () => {
  const base = { overdue: 0, inbox: 0, inboxNew: 0, followUps: 0, prioToday: 2, cap: 3, lastSweepAt: now - 1000, nowMs: now };
  it("shows nothing when all is calm", () => expect(attentionTiles(base)).toEqual([]));
  it("shows each tile only when it has something", () => {
    const ids = attentionTiles({ ...base, overdue: 2, inbox: 5, inboxNew: 2, followUps: 1, prioToday: 4, lastSweepAt: now - 2 * DAY }).map((t) => t.id);
    expect(ids).toEqual(["overdue", "inbox", "followup", "priorities"]);
  });
  it("reports new-since-looked on the inbox tile and urgent tone on overdue", () => {
    const t = attentionTiles({ ...base, overdue: 1, inbox: 4, inboxNew: 3 });
    expect(t[0].tone).toBe("urgent");
    expect(t[1].detail).toBe("3 new since you looked");
  });
  it("never shows a sweep tile, even when the sweep is overdue", () => {
    expect(attentionTiles({ ...base, lastSweepAt: undefined })).toEqual([]);
    expect(attentionTiles({ ...base, lastSweepAt: now - 3 * DAY })).toEqual([]);
  });
});

describe("sweepDue", () => {
  it("is due after a day or when never run", () => {
    expect(sweepDue(undefined, now)).toBe(true);
    expect(sweepDue(now - 2 * DAY, now)).toBe(true);
    expect(sweepDue(now - DAY / 2, now)).toBe(false);
  });
});

describe("newerSweep", () => {
  const t = Date.parse("2026-12-06T22:40:00Z");
  it("keeps a newer sweep this device ran over an older record read later", () => {
    const mine = { at: t, n: 0 };
    expect(newerSweep(mine, { at: t - 9 * 36e5, n: 12 })).toBe(mine);
  });
  it("takes a newer record from another device", () => {
    expect(newerSweep({ at: t - 9 * 36e5, n: 12 }, { at: t, n: 0 })).toEqual({ at: t, n: 0 });
  });
  it("takes the first record when nothing was known", () => {
    expect(newerSweep(null, { at: t, n: 3 })).toEqual({ at: t, n: 3 });
    expect(newerSweep(undefined, { at: t })).toEqual({ at: t, n: null });
  });
  it("ignores an empty or broken record", () => {
    const mine = { at: t, n: 1 };
    expect(newerSweep(mine, null)).toBe(mine);
    expect(newerSweep(mine, {})).toBe(mine);
    expect(newerSweep(null, { at: "yesterday" })).toBe(null);
  });
});

describe("bgSweepDue", () => {
  const now = Date.UTC(2026, 11, 24, 13);
  it("runs when nothing ran in the last 45 minutes, or never", () => {
    expect(bgSweepDue(undefined, now)).toBe(true);
    expect(bgSweepDue(now - 3 * 24 * 36e5, now)).toBe(true);
    expect(bgSweepDue(now - 45 * 60e3, now)).toBe(true);
    expect(bgSweepDue(now - 10 * 60e3, now)).toBe(false);
  });
});
