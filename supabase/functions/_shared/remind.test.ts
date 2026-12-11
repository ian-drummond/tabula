import { describe, expect, it } from "vitest";
import { badgeCount, checkAct, clockMin, dueEnd, dueStart, dueReminders, googleCheckKey, googleEndedPush, localIsoIn, localParts, morningBody, morningDue, signAct, LATE_LIMIT_MS } from "./remind";
import { dueFrom, effDay } from "../../../src/dates";

const T = (o: Record<string, unknown>) => ({ id: "t1", kind: "task", text: "Buy milk", ...o });

describe("dueEnd", () => {
  it("matches the app's effDay for days, weeks and months", () => {
    for (const t of [T({ due: "2026-12-09" }), T({ due: "2026-12-06", dueKind: "week" }), T({ due: "2026-12-01", dueKind: "month" }), T({ due: "2026-02-01", monthly: true })])
      expect(dueEnd(t)).toBe(effDay(t as never));
  });
  it("is empty without a due", () => expect(dueEnd(T({}))).toBe(""));
});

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

describe("morning", () => {
  it("reads times", () => {
    expect(clockMin("07:30")).toBe(450);
    expect(clockMin("7:05")).toBe(425);
    expect(clockMin("")).toBeNull();
    expect(clockMin("25:00")).toBeNull();
    expect(clockMin(null)).toBeNull();
  });
  it("is due at or after the time in the owner's zone, once a day, not hours late", () => {
    const at = (h: number, m = 0) => Date.UTC(2026, 11, 6, h, m); // New York is UTC-5 in December
    expect(localParts(at(12, 30), "America/New_York")).toEqual({ day: "2026-12-06", min: 450 });
    expect(morningDue("07:30", "America/New_York", at(12, 29), new Set())).toBeNull();
    expect(morningDue("07:30", "America/New_York", at(12, 30), new Set())).toBe("m:2026-12-06");
    expect(morningDue("07:30", "America/New_York", at(12, 31), new Set(["m:2026-12-06"]))).toBeNull();
    expect(morningDue("07:30", "America/New_York", at(16, 0), new Set())).toBeNull(); // 11 AM there: too late
    expect(morningDue(null, "America/New_York", at(12, 30), new Set())).toBeNull();
    expect(morningDue("07:30", "Not/AZone", at(7, 30), new Set())).toBe("m:2026-12-06"); // falls back to UTC
  });
  it("says what the day holds in one line", () => {
    expect(morningBody({ events: 3, due: 5, inbox: 2 })).toBe("3 events · 5 tasks due · 2 in Inbox. Tap to start the day.");
    expect(morningBody({ events: 1, due: 1, inbox: 0 })).toBe("1 event · 1 task due. Tap to start the day.");
    expect(morningBody({ events: 0, due: 0, inbox: 0 })).toBe("Nothing due yet. Tap to start the day.");
  });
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

describe("Close the Day", () => {
  it("is its own daily key, with what is still open today and tomorrow's events", async () => {
    const { eveningDue, eveningBody, openToday } = await import("./remind");
    expect(eveningDue("20:00", "UTC", Date.UTC(2026, 11, 6, 20, 1), new Set(["m:2026-12-06"]))).toBe("e:2026-12-06");
    expect(openToday([T({ due: "2026-12-06" }), T({ due: "2026-12-05" }), T({ due: "2026-12-06", status: "done" })], "2026-12-06")).toBe(1);
    expect(eveningBody({ open: 3, tomorrow: 2 })).toBe("3 tasks still open · 2 events tomorrow. Tap to close the day.");
    expect(eveningBody({ open: 0, tomorrow: 0 })).toBe("Everything due today is done. Tap to close the day.");
  });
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
