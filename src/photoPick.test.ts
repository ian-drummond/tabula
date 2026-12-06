import { describe, expect, it } from "vitest";
import { dayRange, eventFor, groupPhotos, minutesOf, pickBest, type Ev, type Photo } from "./photoPick";

const ph = (id: string, taken: string | undefined, bytes = 100, png = false): Photo => ({ id, taken, at: "2026-12-05T10:00", bytes, png });
const evs: Ev[] = [
  { id: "soccer", date: "2026-11-14", time: "10:00 AM", minutes: 90 },
  { id: "dinner", date: "2026-11-14", time: "6:30 PM" },
  { id: "allday", date: "2026-11-15" },
];

describe("minutesOf", () => {
  it("reads 12- and 24-hour times", () => {
    expect(minutesOf("9:30 AM")).toBe(570);
    expect(minutesOf("12:15 PM")).toBe(735);
    expect(minutesOf("12:15 AM")).toBe(15);
    expect(minutesOf("18:05")).toBe(1085);
    expect(minutesOf("all day")).toBeNull();
  });
});

describe("eventFor", () => {
  it("matches a photo taken during an event, with half an hour either side", () => {
    expect(eventFor(ph("a", "2026-11-14T09:45:00"), evs)?.id).toBe("soccer");
    expect(eventFor(ph("b", "2026-11-14T11:55:00"), evs)?.id).toBe("soccer");
    expect(eventFor(ph("c", "2026-11-14T19:00:00"), evs)?.id).toBe("dinner");
    expect(eventFor(ph("d", "2026-11-14T14:00:00"), evs)).toBeUndefined();
    expect(eventFor(ph("e", "2026-11-15T14:00:00"), evs)).toBeUndefined(); // no time, never matched
  });
});

describe("pickBest", () => {
  it("prefers detail, never a screenshot first, and spreads two picks apart", () => {
    const ps = [ph("a", "2026-11-14T10:00:00", 300), ph("b", "2026-11-14T10:05:00", 280), ph("c", "2026-11-14T15:00:00", 200), ph("s", "2026-11-14T16:00:00", 900, true)];
    expect(pickBest(ps, 1)).toEqual(["a"]);
    expect(pickBest(ps, 2)).toEqual(["a", "c"]);
    expect(pickBest(ps, 9)).toEqual(["a", "b", "c", "s"]);
  });
});

describe("groupPhotos", () => {
  const ps = [ph("a", "2026-11-14T10:10:00", 300), ph("b", "2026-11-14T10:20:00", 500), ph("c", "2026-11-14T19:00:00", 400),
    ph("d", "2026-11-16T08:00:00", 100), ph("s", undefined, 900, true)];
  it("one a day: newest day first; the day goes to the event most photos were taken during", () => {
    expect(groupPhotos(ps, evs, "day")).toEqual([
      { key: "d:2026-12-05", day: "2026-12-05", ids: ["s"], picks: ["s"] },
      { key: "d:2026-11-16", day: "2026-11-16", ids: ["d"], picks: ["d"] },
      { key: "d:2026-11-14", day: "2026-11-14", eventId: "soccer", ids: ["a", "b", "c"], picks: ["b"] },
    ]);
  });
  it("one per event, the rest by day; skipping screenshots and days without events", () => {
    const g = groupPhotos(ps, evs, "event", { skipScreens: true, eventDaysOnly: true });
    expect(g.map((x) => [x.key, x.eventId, x.picks])).toEqual([["e:dinner", "dinner", ["c"]], ["e:soccer", "soccer", ["b"]]]);
  });
  it("two a day and all", () => {
    expect(groupPhotos(ps, evs, "two").find((x) => x.day === "2026-11-14")?.picks).toEqual(["b", "c"]);
    expect(groupPhotos(ps, evs, "all").find((x) => x.day === "2026-11-14")?.picks).toEqual(["a", "b", "c"]);
  });
  it("gives the range of days", () => expect(dayRange(ps)).toEqual(["2026-11-14", "2026-12-05"]));
});
