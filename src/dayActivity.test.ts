import { describe, expect, it } from "vitest";
import { buildDays, levelOf, photoDay, thresholds } from "./dayActivity";

describe("photoDay", () => {
  it("uses the camera's own date first, keeping its local day", () => {
    expect(photoDay({ id: "a", taken: "2026-11-14T23:30:00-05:00", at: "2026-12-01T10:00" }, "2026-11-20")).toBe("2026-11-14");
  });
  it("falls back to the item it is attached to, then to when it was added", () => {
    expect(photoDay({ id: "a", at: "2026-12-01T10:00" }, "2026-11-20")).toBe("2026-11-20");
    expect(photoDay({ id: "a", at: "2026-12-01T10:00" })).toBe("2026-12-01");
    expect(photoDay({ id: "a", created: new Date(2026, 10, 3, 12).getTime() })).toBe("2026-11-03");
    expect(photoDay({ id: "a" })).toBe("");
  });
});

describe("levels", () => {
  it("splits the busy days into thirds", () => {
    const t = thresholds([0, 1, 2, 3, 0]);
    expect(t).toEqual([2, 3]);
    expect([0, 1, 2, 3, 9].map((n) => levelOf(n, t))).toEqual([0, 1, 2, 3, 3]);
  });
  it("shows days that are all alike as ordinary", () => {
    const t = thresholds([2, 2, 2]);
    expect(levelOf(2, t)).toBe(2);
  });
  it("has no levels when nothing happened", () => {
    expect(thresholds([0, 0])).toEqual([0, 0]);
    expect(levelOf(0, [0, 0])).toBe(0);
  });
});

describe("buildDays", () => {
  const items = [
    { id: "e1", kind: "event", date: "2026-11-14", text: "Soccer final", main: true },
    { id: "e2", kind: "event", date: "2026-11-14", text: "Lunch", mainGuess: true },
    { id: "n1", kind: "note", date: "2026-11-14" },
    { id: "n1", kind: "note", date: "2026-11-14" }, // shown twice in a list: counted once
    { id: "t1", kind: "task", date: "2026-11-02" },
    { id: "e3", kind: "event", date: "2026-11-20", mainGuess: true, mainNo: true },
    { id: "e4", kind: "event", date: "2026-12-01" }, // outside the range
  ];
  const imgs = [
    { id: "p2", taken: "2026-11-14T15:00:00" },
    { id: "p1", taken: "2026-11-14T09:00:00" },
    { id: "p3", parent: "t1", at: "2026-11-30T08:00" },
    { id: "prof", taken: "2026-11-14T08:00:00" },
  ];
  const days = buildDays(items, imgs, { from: "2026-11-01", to: "2026-11-30", parentDay: (id) => (id === "t1" ? "2026-11-02" : ""), skipImg: (m) => m.id === "prof" });

  it("has every day in the range and nothing outside it", () => {
    expect(days.size).toBe(30);
    expect([...days.keys()][0]).toBe("2026-11-01");
    expect([...days.keys()].pop()).toBe("2026-11-30");
  });
  it("collects a day's items and photos, oldest photo first, skipping profile photos", () => {
    const d = days.get("2026-11-14")!;
    expect(d.items.map((i) => i.id)).toEqual(["e1", "e2", "n1"]);
    expect(d.photos.map((m) => m.id)).toEqual(["p1", "p2"]);
    expect(d.n).toBe(5);
    expect(d.level).toBe(3);
  });
  it("puts a photo with no taken date on its item's day", () => {
    expect(days.get("2026-11-02")!.photos.map((m) => m.id)).toEqual(["p3"]);
  });
  it("picks the confirmed main event, and never a guess the owner turned down", () => {
    expect(days.get("2026-11-14")!.main!.id).toBe("e1");
    expect(days.get("2026-11-20")!.main).toBeUndefined();
  });
  it("covers a day with the main event's own photo first, else the first photo", () => {
    const own = { id: "own" };
    const d = buildDays(items, imgs, { from: "2026-11-14", to: "2026-11-14", coverOf: (it) => (it.id === "e1" ? own : null) });
    expect(d.get("2026-11-14")!.cover!.id).toBe("own");
    expect(days.get("2026-11-14")!.cover!.id).toBe("p1");
    expect(days.get("2026-11-03")!.cover).toBeUndefined();
  });
  it("crosses month and year ends", () => {
    expect(buildDays([], [], { from: "2026-12-30", to: "2027-01-02" }).size).toBe(4);
  });
});
