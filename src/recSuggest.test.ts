import { describe, expect, it } from "vitest";
import { ownRules, photosDuring, pick, sweepWords, toMin, type Sug } from "./recSuggest";

const T = "2026-12-07";

describe("toMin", () => {
  it("reads 12- and 24-hour times", () => {
    expect(toMin("9:30 AM")).toBe(570);
    expect(toMin("12:00 PM")).toBe(720);
    expect(toMin("12:15 am")).toBe(15);
    expect(toMin("9 PM")).toBe(1260);
    expect(toMin("13:05")).toBe(785);
    expect(toMin("")).toBeNull();
    expect(toMin("25:00")).toBeNull();
    expect(toMin("soon")).toBeNull();
  });
});

describe("photosDuring", () => {
  const ph = [
    { id: "a", taken: "2026-12-06T11:40" },
    { id: "b", taken: "2026-12-06T14:20" },
    { id: "c", taken: "2026-12-06T18:00" },
    { id: "d", taken: "2026-12-05T12:30" },
    { id: "e" },
  ];
  it("keeps photos from 30 minutes before to an hour after", () => {
    expect(photosDuring({ date: "2026-12-06", time: "12:00 PM", endTime: "2:00 PM" }, ph)).toEqual(["a", "b"]);
  });
  it("assumes three hours without an end", () => {
    expect(photosDuring({ date: "2026-12-06", time: "12:00 PM" }, ph)).toEqual(["a", "b"]);
  });
  it("without a time, takes the whole day only when it is the day's one event", () => {
    expect(photosDuring({ date: "2026-12-06" }, ph, 0)).toEqual(["a", "b", "c"]);
    expect(photosDuring({ date: "2026-12-06" }, ph, 2)).toEqual([]);
  });
  it("ignores a bad date", () => {
    expect(photosDuring({ date: "" }, ph)).toEqual([]);
  });
});

describe("ownRules", () => {
  const keys = (s: Sug[]) => s.map((x) => x.key.split("|")[1]);
  it("offers to park a task moved three times", () => {
    const s = ownRules({ it: { id: "t1", kind: "task", text: "Call the plumber", moved: 7, dueDay: "2026-12-05" }, today: T });
    expect(keys(s)).toEqual(["loose"]);
    expect(s[0].title).toBe("Moved 7 times. Park it?");
    expect(s[0].acts.map((a) => a.id)).toEqual(["some", "nextweek", "drop"]);
    expect(s[0].no).toBe("later");
  });
  it("offers Do Today on a task that is only overdue", () => {
    const s = ownRules({ it: { id: "t1", kind: "task", text: "x", moved: 1, dueDay: "2026-12-05" }, today: T });
    expect(s[0].acts[0]).toEqual({ id: "today", label: "Do Today", primary: true });
  });
  it("leaves done, waiting, someday and on-time tasks alone", () => {
    expect(ownRules({ it: { id: "t", kind: "task", text: "x", status: "done", moved: 5 }, today: T })).toEqual([]);
    expect(ownRules({ it: { id: "t", kind: "task", text: "x", list: "waiting", moved: 5 }, today: T })).toEqual([]);
    expect(ownRules({ it: { id: "t", kind: "task", text: "x", list: "someday", moved: 5 }, today: T })).toEqual([]);
    expect(ownRules({ it: { id: "t", kind: "task", text: "x", moved: 2, dueDay: T }, today: T })).toEqual([]);
  });
  it("suggests people named but not linked", () => {
    const s = ownRules({
      it: { id: "n1", kind: "note", text: "Lunch", people: ["p1"] },
      today: T,
      named: [{ id: "p1", name: "Jen" }, { id: "p2", name: "Maria Lopez" }, { id: "p3", name: "Beth Kerr" }],
    });
    expect(s[0].title).toBe("Add Maria Lopez and Beth Kerr?");
    expect(s[0].acts[0].label).toBe("Add Both");
    expect(s[0].ids).toEqual(["p2", "p3"]);
    expect(s[0].key).toBe("rs|ppl|n1|p2,p3");
    expect(s[0].no).toBe("never");
  });
  it("on a past event: photos during it, and a line about how it went", () => {
    const s = ownRules({
      it: { id: "e1", kind: "event", text: "Plant ladies", date: "2026-12-06", time: "12:00 PM" },
      today: T,
      photos: [{ id: "a", taken: "2026-12-06T12:10" }, { id: "b", taken: "2026-12-06T13:30" }],
    });
    expect(keys(s)).toEqual(["ph", "how"]);
    expect(s[0].title).toBe("Attach 2 photos taken during it");
    expect(s[0].noLabel).toBe("Not These");
    expect(s[1].input).toBeTruthy();
  });
  it("doesn't ask how an event went when it has notes, is today, or is long past", () => {
    const ev = { id: "e1", kind: "event", text: "x", date: "2026-12-06" };
    expect(ownRules({ it: { ...ev, detail: "Fun" }, today: T })).toEqual([]);
    expect(ownRules({ it: { ...ev, date: T }, today: T })).toEqual([]);
    expect(ownRules({ it: { ...ev, date: "2026-11-01" }, today: T })).toEqual([]);
    expect(ownRules({ it: { ...ev, summary: "Met" }, today: T })).toEqual([]);
  });
});

describe("pick", () => {
  const s = (key: string, source: Sug["source"]): Sug => ({ key, source, title: key, why: "", acts: [], no: "later" });
  it("puts proposals first, then rules, then sweeps, and drops hidden and repeated keys", () => {
    const out = pick([s("w1", "sweep"), s("r1", "rule"), s("p1", "prop"), s("r1", "rule"), s("h", "prop")], (k) => k === "h");
    expect(out.map((x) => x.key)).toEqual(["p1", "r1", "w1"]);
  });
});

describe("sweepWords", () => {
  it("uses the sweep's line when its title is the record's own", () => {
    expect(sweepWords("“Call the plumber about the kitchen sink”", "Due Dec 5 · Slipped: Someday", "Call the plumber about the kitchen sink", "Tasks that fit now")).toEqual({
      title: "Due Dec 5 · Slipped: Someday",
      why: "Tasks that fit now",
    });
  });
  it("keeps a title that says something else", () => {
    expect(sweepWords("“Lunch” mentions “Craft fair”", "Note · Dec 5", "Lunch", "Mentions")).toEqual({ title: "“Lunch” mentions “Craft fair”", why: "Note · Dec 5" });
  });
});

describe("Part of suggestion", () => {
  const ev = { id: "e1", kind: "event", text: "Flight to Orlando", date: "2027-01-10" };
  it("offers the umbrella whose days hold the event", () => {
    const s = ownRules({ it: ev, today: "2026-12-17", umbrella: { id: "fl", name: "Florida trip" } });
    expect(s.map((x) => [x.key, x.title, x.ids])).toEqual([["rs|nest|e1|fl", "Part of Florida trip?", ["fl"]]]);
  });
  it("stays quiet once it is part of something, or with no umbrella", () => {
    expect(ownRules({ it: { ...ev, within: "x" }, today: "2026-12-17", umbrella: { id: "fl", name: "Florida trip" } })).toEqual([]);
    expect(ownRules({ it: ev, today: "2026-12-17", umbrella: null })).toEqual([]);
  });
});

describe("trips", () => {
  it("offers to set the days a title gives, and to link a note to its trip", () => {
    const e = { id: "e1", kind: "event", text: "Dec 25-30: Florida", date: "2026-12-25" };
    expect(ownRules({ it: e, today: "2026-12-20", span: { end: "2026-12-30", title: "Florida", label: "Dec 30" } }).map((s) => [s.key, s.title])).toEqual([["rs|span|e1|2026-12-30", "Runs through Dec 30?"]]);
    const n = { id: "n1", kind: "note", text: "Morning at the beach", date: "2026-12-27" };
    expect(ownRules({ it: n, today: "2026-12-27", trip: { id: "e1", name: "Florida" } }).map((s) => [s.key, s.ids])).toEqual([["rs|trip|n1|e1", ["e1"]]]);
  });
});
