import { describe, expect, it } from "vitest";
import { badgeCount, checkAct, dueStart, dueReminders, googleCheckKey, googleEndedPush, localIsoIn, localParts, signAct, LATE_LIMIT_MS } from "./remind";
import { dueFrom } from "../../../src/dates";

const T = (o: Record<string, unknown>) => ({ id: "t1", kind: "task", text: "Buy milk", ...o });

describe("dueStart", () => {
  it("matches the app's dueFrom for days, weeks and months", () => {
    for (const t of [T({ due: "2026-12-09" }), T({ due: "2026-12-06", dueKind: "week" }), T({ due: "2026-12-09", dueKind: "week" }), T({ due: "2026-12-01", dueKind: "month" }), T({ due: "2026-02-14", monthly: true })])
      expect(dueStart(t)).toBe(dueFrom(t as never));
  });
});

describe("badgeCount", () => {
  it("counts open tasks overdue or due today, not done, someday or archived ones", () => {
    const ts = [T({ due: "2026-12-05" }), T({ due: "2026-12-06" }), T({ due: "2026-12-07" }), T({ due: "2026-12-01", status: "done" }),
      T({ due: "2026-12-01", list: "someday" }), T({ due: "2026-12-01", archivedAt: 1 }), T({ due: "2026-12-06", dueKind: "week" }), T({})];
    expect(badgeCount(ts, "2026-12-05")).toBe(1);
    expect(badgeCount(ts, "2026-12-06")).toBe(3); // the week task counts from its first day, as the app's Due today list shows it
    expect(badgeCount(ts, "2026-12-09")).toBe(4);
  });
});

describe("dueReminders", () => {
  const now = Date.UTC(2026, 11, 6, 15, 0);
  it("sends a reminder that has come, once", () => {
    const ts = [T({ remindAt: now - 60e3 }), T({ id: "t2", remindAt: now + 60e3 }), T({ id: "t3", remindAt: now - 60e3, status: "done" })];
    const out = dueReminders(ts, now, new Set());
    expect(out.map((p) => p.id)).toEqual(["t1"]);
    expect(out[0]).toMatchObject({ key: `r:t1:${now - 60e3}`, title: "Buy milk", url: "/#item:t1", tag: "task-t1" });
    expect(dueReminders(ts, now, new Set([out[0].key]))).toEqual([]);
  });
  it("skips one missed by more than 12 hours, and hides a sensitive title", () => {
    expect(dueReminders([T({ remindAt: now - LATE_LIMIT_MS - 1 })], now, new Set())).toEqual([]);
    expect(dueReminders([T({ remindAt: now, sensitive: true })], now, new Set())[0].title).toBe("A private task");
  });
  it("a snooze is a new moment, so a new key", () => {
    const a = dueReminders([T({ remindAt: now - 1 })], now, new Set())[0].key;
    const b = dueReminders([T({ remindAt: now - 2 })], now, new Set([a]));
    expect(b).toHaveLength(1);
  });
});

it("reads the owner's local day and time, falling back to UTC for a bad zone", () => {
  const at = Date.UTC(2026, 11, 6, 12, 30); // New York is UTC-5 in December
  expect(localParts(at, "America/New_York")).toEqual({ day: "2026-12-06", min: 450 });
  expect(localParts(at, "Not/AZone")).toEqual({ day: "2026-12-06", min: 750 });
});

describe("signed buttons", () => {
  it("accepts its own token and refuses a changed, foreign or expired one", async () => {
    const t = await signAct("s3cret", "owner-1", "t1", 2000);
    expect(await checkAct("s3cret", t, 1000)).toBe(true);
    expect(await checkAct("s3cret", { ...t, id: "t2" }, 1000)).toBe(false);
    expect(await checkAct("other", t, 1000)).toBe(false);
    expect(await checkAct("s3cret", t, 3000)).toBe(false);
    expect(await checkAct("s3cret", null, 1000)).toBe(false);
  });
});

it("writes doneAt the way the app does, in the owner's zone", () => {
  expect(localIsoIn(Date.UTC(2026, 11, 6, 12, 30, 5), "America/New_York")).toBe("2026-12-06T07:30:05");
});

describe("googleCheckKey", () => {
  const at = (iso: string) => Date.parse(iso);
  const NY = "America/New_York";
  it("checks every 3 hours by day in the owner's time zone, never at night", () => {
    expect(googleCheckKey(at("2026-12-11T11:30:00Z"), NY)).toBeNull(); // 6:30 AM
    expect(googleCheckKey(at("2026-12-11T12:00:00Z"), NY)).toBe("gchk:2026-12-11:0"); // 7 AM
    expect(googleCheckKey(at("2026-12-11T14:59:00Z"), NY)).toBe("gchk:2026-12-11:0"); // 9:59 AM
    expect(googleCheckKey(at("2026-12-11T15:00:00Z"), NY)).toBe("gchk:2026-12-11:1"); // 10 AM
    expect(googleCheckKey(at("2026-12-12T02:59:00Z"), NY)).toBe("gchk:2026-12-11:4"); // 9:59 PM
    expect(googleCheckKey(at("2026-12-12T03:00:00Z"), NY)).toBeNull(); // 10 PM
  });
  it("is told once a day and opens Google settings", () => {
    const p = googleEndedPush("2026-12-11");
    expect(p.key).toBe("google-ended:2026-12-11");
    expect(p.url).toContain("#data");
  });
});
