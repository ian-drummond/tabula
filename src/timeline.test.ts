import { describe, expect, it } from "vitest";
import { buildTimeline, findMentions, mentionsCached, orgMilestones, type TLItem, type TLRow } from "./timeline";

const T = "2026-12-05";
const ev = (id: string, date: string, extra: Partial<TLItem> = {}): TLItem => ({ id, kind: "event", date, text: id, ...extra });
const note = (id: string, date: string, extra: Partial<TLItem> = {}): TLItem => ({ id, kind: "note", date, text: id, ...extra });
const task = (id: string, date: string, status = ""): TLItem => ({ id, kind: "task", date, text: id, status });
const label = (r: TLRow) =>
  r.type === "year" || r.type === "month" ? r.type + ":" + r.label : r.type === "today" ? "today" : r.type === "item" ? r.item.id : r.text;

describe("buildTimeline", () => {
  it("puts coming up first, soonest first, then a Today line, then the past newest first under year and month", () => {
    const r = buildTimeline(
      [note("n1", "2025-03-02"), ev("e-future", "2027-01-10"), ev("e-soon", "2026-12-20"), ev("e-past", "2026-11-01"), task("t-open", "2026-11-20")],
      { today: T },
    );
    expect(r.rows.map(label)).toEqual([
      "month:Coming up",
      "t-open",
      "e-soon",
      "e-future",
      "today",
      "year:2026",
      "month:Nov",
      "e-past",
      "year:2025",
      "month:Mar",
      "n1",
    ]);
    expect([r.upcoming, r.past, r.more]).toEqual([3, 2, 0]);
  });

  it("gives each month heading the days it covers, so the page can put that month's photos under it", () => {
    const r = buildTimeline([note("n1", "2025-03-02")], { today: T });
    expect(r.rows.find((x) => x.type === "month")).toEqual({ type: "month", label: "Mar", from: "2025-03-01", to: "2025-03-31" });
  });

  it("reads oldest first when asked, and keeps undated entries last", () => {
    const r = buildTimeline([note("a", "2020-01-05"), note("b", "2024-06-01"), note("x", "")], { today: T, order: "oldest" });
    expect(r.rows.map(label)).toEqual(["year:2020", "month:Jan", "a", "year:2024", "month:Jun", "b", "year:No date", "x"]);
  });

  it("puts done tasks and today's past notes in the past, and events today in coming up", () => {
    const r = buildTimeline([task("done", "2026-12-01", "done"), ev("today", T), note("nt", T)], { today: T });
    expect(r.rows.map(label)).toEqual(["month:Coming up", "today", "today", "year:2026", "month:Dec", "nt", "done"]);
  });

  it("gives a year-only entry no month heading", () => {
    const r = buildTimeline([note("fuzzy", "2011-07-01", { datePrec: "year" }), note("m", "2011-03-01")], { today: T });
    expect(r.rows.map(label)).toEqual(["year:2011", "fuzzy", "month:Mar", "m"]);
  });

  it("pages the past and counts the rest", () => {
    const items = Array.from({ length: 10 }, (_, n) => note("n" + n, "2020-01-" + String(n + 10)));
    const r = buildTimeline(items, { today: T, limit: 4 });
    expect(r.rows.filter((x) => x.type === "item").length).toBe(4);
    expect(r.more).toBe(6);
    expect(r.rows.map(label)).toContain("n9");
  });

  it("marks mentions and never shows an item twice", () => {
    const linked = note("both", "2026-01-02");
    const r = buildTimeline([linked], { today: T, mentions: [linked, note("m", "2026-01-01")] });
    const items = r.rows.filter((x): x is Extract<TLRow, { type: "item" }> => x.type === "item");
    expect(items.map((x) => [x.item.id, !!x.mention])).toEqual([
      ["both", false],
      ["m", true],
    ]);
  });

  it("uses the app's own day and open rules when given", () => {
    const r = buildTimeline([task("t", "2026-01-01")], { today: T, dayOf: () => "2026-02-02", isOpen: () => false });
    expect(r.rows.map(label)).toEqual(["year:2026", "month:Feb", "t"]);
  });
});

describe("orgMilestones", () => {
  it("turns organization history into Started and Left entries, with years and days", () => {
    const ms = orgMilestones([
      { name: "Gordon College", role: "Teacher", start: "2015", end: "2019-06-30" },
      { name: "Acme", start: "", end: "" },
      { name: "", start: "2001" },
    ]);
    expect(ms.map((m) => (m.type === "milestone" ? [m.day, m.prec, m.text] : []))).toEqual([
      ["2015-01-01", "year", "Started at Gordon College · Teacher"],
      ["2019-06-30", "day", "Left Gordon College"],
    ]);
  });

  it("sits on the rail with the items", () => {
    const r = buildTimeline([note("n", "2016-02-01")], { today: T, milestones: orgMilestones([{ name: "Acme", start: "2015" }]) });
    expect(r.rows.map(label)).toEqual(["year:2016", "month:Feb", "n", "year:2015", "Started at Acme"]);
  });
});

describe("findMentions", () => {
  const items = [
    note("a", "2026-01-01", { text: "Coffee with Mara about the grant" }),
    note("b", "2026-01-02", { text: "Marathon training" }),
    note("c", "2026-01-03", { text: "x", detail: "talked to mara k. later" }),
    note("d", "2026-01-04", { text: "Mara again", people: ["p1"] }),
    note("e", "2026-01-05", { text: "Al said hi" }),
  ];
  it("matches whole words in the title or body, case-insensitive, and skips linked items and short terms", () => {
    expect(findMentions(items, "p1", ["Mara", "Al", "Mara Kim"]).map((i) => i.id)).toEqual(["a", "c"]);
  });
  it("returns nothing without usable terms", () => {
    expect(findMentions(items, "p1", ["", "Al"])).toEqual([]);
  });
  it("caches by key", () => {
    let n = 0;
    const make = () => (n++, []);
    mentionsCached("k1", make);
    mentionsCached("k1", make);
    expect(n).toBe(1);
  });
});
