import { describe, expect, it } from "vitest";
import { buildDigest, groupPrompt, normTitle, parseGroups, rangeLabel, titleCounts, type DgRow } from "./digest";
import type { TLItem } from "./timeline";

const T = "2026-12-05"; // a Saturday
const ev = (id: string, date: string, text = id, extra: Partial<TLItem> = {}): TLItem => ({ id, kind: "event", date, text, ...extra });
const note = (id: string, date: string, text = id, extra: Partial<TLItem> = {}): TLItem => ({ id, kind: "note", date, text, ...extra });
const task = (id: string, date: string, status = "", text = id): TLItem => ({ id, kind: "task", date, text, status });
const label = (r: DgRow): string =>
  r.type === "year" || r.type === "month" ? r.type + ":" + r.label
  : r.type === "today" ? "today"
  : r.type === "summary" ? "summary"
  : r.type === "fold" ? `fold:${r.what}:${r.title}:${r.n}${r.open ? ":open" : ""}`
  : r.type === "item" ? r.item.id + (r.hl ? "*" : "") + (r.sub ? "~" : "")
  : r.type === "chapter" ? "chapter:" + r.label : r.text;
const rows = (items: TLItem[], o = {}) => buildDigest(items, { today: T, ...o }).rows.map(label);

describe("normTitle", () => {
  it("drops what varies between repeats", () => {
    expect(normTitle("Soccer practice (field 3)")).toBe("soccer practice");
    expect(normTitle("Soccer practice 4:30pm")).toBe("soccer practice");
    expect(normTitle("Soccer Practice #12")).toBe("soccer practice");
    expect(normTitle("Coffee with @[Sam](person:p1)")).toBe("coffee with sam");
  });
});

describe("buildDigest", () => {
  it("folds a run of the same thing in a month into one line and keeps single things", () => {
    const r = rows([ev("a", "2026-09-01", "Soccer practice"), ev("b", "2026-09-08", "Soccer practice (field 3)"), ev("c", "2026-09-15", "Soccer practice"), ev("d", "2026-09-20", "Dentist")]);
    expect(r).toEqual(["summary", "year:2026", "month:Sep", "d", "fold:run:Soccer practice:3"]);
  });

  it("opens a fold in place when asked", () => {
    const items = [ev("a", "2026-09-01", "Swim"), ev("b", "2026-09-08", "Swim"), ev("c", "2026-09-15", "Swim")];
    const id = buildDigest(items, { today: T }).rows.find((x) => x.type === "fold")!;
    expect(rows(items, { open: new Set([(id as { id: string }).id]) })).toEqual(["summary", "year:2026", "month:Sep", "fold:run:Swim:3:open", "c~", "b~", "a~"]);
  });

  it("never folds a highlight, even inside a run", () => {
    const r = rows([ev("a", "2026-09-01", "Game"), ev("b", "2026-09-08", "Game"), ev("c", "2026-09-15", "Game"), ev("final", "2026-09-22", "Game", { main: true })], { isHighlight: (i: TLItem) => !!i.main });
    expect(r).toEqual(["summary", "year:2026", "month:Sep", "final*", "fold:run:Game:3"]);
  });

  it("folds finished tasks and mentions, but shows open tasks under Coming up", () => {
    const r = buildDigest([task("d1", "2026-10-02", "done"), task("d2", "2026-10-09", "done"), task("open", "2026-10-03")], {
      today: T,
      mentions: [note("m1", "2026-10-05"), note("m2", "2026-10-06")],
    }).rows.map(label);
    expect(r).toEqual(["summary", "month:Coming up", "open", "today", "year:2026", "month:Oct", "fold:done::2", "fold:mention::2"]);
  });

  it("gathers a month's finished tasks into one line, even across this week and last week, and names what is inside", () => {
    const r = buildDigest(
      [task("a", "2026-11-25", "done", "Call the plumber"), task("b", "2026-11-30", "done", "Buy gifts"), task("c", "2026-11-12", "done", "Book flights"), note("n", "2026-12-02"), note("o", "2026-11-26")],
      { today: T },
    ).rows;
    expect(r.map(label)).toEqual(["summary", "year:2026", "month:This week", "n", "fold:done::3", "month:Last week", "o"]);
    const f = r.find((x) => x.type === "fold") as { titles: string[]; inside: DgRow[] };
    expect(f.titles).toEqual(["Buy gifts", "Call the plumber", "Book flights"]);
    expect(f.inside.map(label)).toEqual(["b~", "a~", "c~"]);
  });

  it("puts a Someday task dated later under Coming up, not under a week heading", () => {
    expect(rows([task("s", "2026-12-31", "someday"), note("n", "2026-12-01")])).toEqual(["summary", "month:Coming up", "s", "today", "year:2026", "month:This week", "n"]);
  });

  it("shows this week and last week by week, with every single thing in them, and folds a thing done twice", () => {
    const many = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-11-29"].map((d, i) => note("n" + i, d, "Note " + "abcdef"[i]));
    const r = rows([...many, note("lw", "2026-11-24", "Last week"), note("old", "2026-11-10", "Earlier")]);
    expect(r).toEqual(["summary", "year:2026", "month:This week", "n4", "n3", "n2", "n1", "n0", "n5", "month:Last week", "lw", "month:Nov", "old"]);
    expect(rows([ev("a", "2026-12-01", "Practice"), ev("b", "2026-12-03", "Practice")])).toEqual(["summary", "year:2026", "month:This week", "fold:run:Practice:2"]);
  });

  it("gives week and month headings the days they cover, for the photos shown under them", () => {
    const r = buildDigest([note("tw", "2026-12-02"), note("lw", "2026-11-24"), note("old", "2026-11-10")], { today: T }).rows;
    const spans = r.filter((x) => x.type === "month").map((x) => [x.label, (x as { from?: string }).from, (x as { to?: string }).to]);
    expect(spans).toEqual([["This week", "2026-11-29", "2026-12-05"], ["Last week", "2026-11-22", "2026-11-28"], ["Nov", "2026-11-01", "2026-11-31"]]);
  });

  it("keeps four single things in an older month and counts the rest", () => {
    const es = [1, 2, 3, 4, 5, 6, 7].map((n) => note("n" + n, "2026-03-0" + n, "Thing " + "abcdefg"[n - 1]));
    expect(rows(es)).toEqual(["summary", "year:2026", "month:Mar", "n7", "n6", "n5", "n4", "fold:more::3"]);
  });

  it("folds an earlier busy year to its highlights and one line, and opens it by month", () => {
    const year = Array.from({ length: 14 }, (_, i) => ev("p" + i, "2024-0" + (1 + (i % 9)) + "-10", "Practice"));
    const items = [...year, ev("grad", "2024-06-01", "Graduation", { main: true })];
    const o = { isHighlight: (i: TLItem) => !!i.main };
    const closed = buildDigest(items, { today: T, ...o }).rows;
    expect(closed.map(label)).toEqual(["summary", "year:2024", "grad*", "fold:year::14"]);
    expect((closed[3] as { mostly: string[] }).mostly).toEqual(["Practice"]);
    const open = rows(items, { ...o, open: new Set(["y|2024"]) });
    expect(open.slice(0, 3)).toEqual(["summary", "year:2024", "fold:year::14:open"]);
    expect(open).toContain("month:Jun");
  });

  it("gives a thing that recurs thinly through the year one line above the months", () => {
    const r = rows([ev("a", "2026-01-12", "Ortho appt"), ev("b", "2026-03-12", "Ortho appt"), ev("c", "2026-05-12", "Ortho appt"), note("n", "2026-03-20", "A note")]);
    expect(r).toEqual(["summary", "year:2026", "month:Through the year", "fold:run:Ortho appt:3", "month:Mar", "n"]);
  });

  it("leaves a quiet earlier year alone", () => {
    expect(rows([note("a", "2021-05-01"), note("b", "2021-08-01")])).toEqual(["summary", "year:2021", "month:Aug", "b", "month:May", "a"]);
  });

  it("in Highlights, folds every year to its highlights and one line for the rest", () => {
    const r = rows([ev("x", "2026-10-01", "Recital", { main: true }), note("a", "2026-10-02"), note("b", "2026-10-03")], { detail: "highlights", isHighlight: (i: TLItem) => !!i.main });
    expect(r).toEqual(["summary", "year:2026", "x*", "fold:year::2"]);
  });

  it("takes what happened during a trip into one line", () => {
    const r = rows([ev("trip", "2026-07-03", "Trip to Maine", { end: "2026-07-09" }), ev("e1", "2026-07-04", "Lobster dinner"), note("n1", "2026-07-05", "Beach day"), note("after", "2026-07-20", "Back home")]);
    expect(r).toEqual(["summary", "year:2026", "month:Jul", "after", "fold:bundle:Trip to Maine:3"]);
  });

  it("folds a run of events still to come, and names one thread the owner grouped", () => {
    const up = [ev("u1", "2026-12-08", "Practice"), ev("u2", "2026-12-10", "Practice"), ev("u3", "2026-12-15", "Practice"), ev("rec", "2026-12-11", "Recital")];
    const r = buildDigest(up, { today: T });
    expect(r.rows.map(label)).toEqual(["summary", "month:Coming up", "fold:run:Practice:3", "rec"]);
    const g = rows([ev("a", "2026-05-01", "Ortho appt"), ev("b", "2026-05-08", "Braces check"), ev("c", "2026-05-15", "Dr. Patel")], { groups: { "ortho appt": "Orthodontist", "braces check": "Orthodontist", "dr patel": "Orthodontist" } });
    expect(g).toEqual(["summary", "year:2026", "month:May", "fold:run:Orthodontist:3"]);
  });

  it("counts the summary: since, next, open tasks and where most of it sits", () => {
    const r = buildDigest([note("a", "2019-05-01", "a", { sphere: "Family" }), ev("next", "2026-12-11", "Recital", { sphere: "Family" }), task("t", "2026-12-01", "", "t")], { today: T, areaOf: (i) => String(i.sphere || "Home") });
    const s = r.rows[0] as { since: string; next: { item: TLItem }; open: number; mostly: string[]; total: number };
    expect([s.since, s.next.item.id, s.open, s.mostly, s.total]).toEqual(["2019", "next", 1, ["Family", "Home"], 3]);
  });
});

describe("rangeLabel", () => {
  it("names a week", () => {
    expect(rangeLabel("2026-11-08", "2026-11-14")).toBe("Nov 8 to 14");
    expect(rangeLabel("2026-11-29", "2026-12-05")).toBe("Nov 29 to Dec 5");
  });
});

describe("groupings", () => {
  const items = [ev("a", "2026-01-12", "Ortho appt"), ev("b", "2026-03-12", "Braces check"), ev("c", "2026-05-12", "Braces check (bring retainer)"), ev("d", "2026-05-14", "Soccer practice"), note("n", "2026-05-15", "Ortho appt")];
  const tc = titleCounts(items);

  it("counts the distinct titles of events and tasks", () => {
    expect(tc).toEqual([{ norm: "braces check", title: "Braces check", n: 2 }, { norm: "ortho appt", title: "Ortho appt", n: 1 }, { norm: "soccer practice", title: "Soccer practice", n: 1 }]);
  });

  it("asks about titles not grouped yet, as a numbered list", () => {
    const p = groupPrompt(tc, { "soccer practice": "Soccer" });
    expect(p.endsWith("TITLES:\n1. Braces check ×2\n2. Ortho appt ×1")).toBe(true);
  });

  it("keeps only groups of two or more known titles, each title once", () => {
    const g = parseGroups({ groups: [{ name: "Orthodontist", titles: [1, 2, 9] }, { name: "Alone", titles: [3] }, { name: "Again", titles: [1, 3] }, { titles: [1, 2] }] }, tc, {});
    expect(g).toEqual([{ name: "Orthodontist", titles: ["braces check", "ortho appt"], shown: ["Braces check", "Ortho appt"] }]);
    expect(parseGroups("no", tc, {})).toEqual([]);
  });
});

describe("Story", () => {
  const story = (items: TLItem[], o = {}) => buildDigest(items, { today: T, story: true, ...o }).rows;
  const chap = (r: DgRow[]) => r.filter((x) => x.type === "chapter") as Extract<DgRow, { type: "chapter" }>[];

  it("makes each month a chapter, with no week headings, and opens this month and last by default", () => {
    const r = story([note("a", "2026-12-02"), note("b", "2026-11-25"), note("c", "2026-10-03")]);
    expect(r.map(label)).toEqual(["summary", "year:2026", "chapter:December", "chapter:November", "chapter:October"]);
    const cs = chap(r);
    expect(cs.map((c) => [c.label, c.open])).toEqual([["December", true], ["November", true], ["October", false]]);
    expect(cs[2].inside.map(label)).toEqual(["c"]);
  });

  it("flips a chapter open or closed when asked", () => {
    const r = story([note("a", "2026-12-02"), note("c", "2026-10-03")], { open: new Set(["ch|2026-10", "ch|2026-12"]) });
    expect(chap(r).map((c) => c.open)).toEqual([false, true]);
  });

  it("gathers an event and what is linked to it into one story named for the event", () => {
    const party = ev("p", "2026-11-29", "Jen's 50th party", { main: true });
    const r = story(
      [party, note("n1", "2026-11-30", "Thanksgiving weekend", { events: ["p"] }), { ...task("t1", "2026-11-23", "done", "Gifts for Jen"), related: ["p"] }, note("x", "2026-11-10", "Unrelated")],
      { isHighlight: (i: TLItem) => !!i.main },
    );
    const nov = chap(r)[0];
    expect(nov.inside.map(label)).toEqual(["fold:story:Jen's 50th party:3", "x"]);
    expect(nov.top).toBe("Jen's 50th party");
    expect(nov.parts).toEqual({ event: 1, note: 2 });
    expect(nov.done).toBe(1);
    const f = nov.inside[0] as { inside: DgRow[] };
    expect(f.inside.map(label)).toEqual(["n1~", "p*~", "t1~"].map((s) => s.replace("*", "")));
  });

  it("leaves out of a story what only mentions the event (Mentioned)", () => {
    const party = ev("p", "2026-11-29", "Jen's 50th party", { main: true });
    const items = [party, note("n1", "2026-11-30", "Thanksgiving weekend", { events: ["p"] }), note("n2", "2026-11-28", "Staff meeting", { events: ["p"] }), note("n3", "2026-11-27", "Cake order", { events: ["p"] })];
    const weak = (a: TLItem, b: TLItem) => [a.id, b.id].includes("n2");
    const nov = chap(story(items, { isHighlight: (i: TLItem) => !!i.main, weak }))[0];
    expect(nov.inside.map(label)).toContain("fold:story:Jen's 50th party:3");
    expect(nov.inside.map(label)).toContain("n2");
  });

  it("names what one capture made after its event", () => {
    const c = { capture: "cap1" };
    const r = story([note("a", "2026-12-04", "Anchor Breakfast", c), note("b", "2026-12-04", "Family Furniture", c), ev("e", "2026-12-04", "Craft fair", c)]);
    expect(chap(r)[0].inside.map(label)).toEqual(["fold:story:Craft fair:3"]);
  });
});

describe("recaps", () => {
  it("lists the month's items in day order and cleans the answer", async () => {
    const { recapPrompt, parseRecap } = await import("./digest");
    const p = recapPrompt("Jen", "November 2026", [{ type: "item", item: ev("b", "2026-11-29", "Party"), day: "2026-11-29" }, { type: "item", item: task("a", "2026-11-03", "done", "Gifts"), day: "2026-11-03" }]);
    expect(p).toContain("Nov 3 · task (done) · Gifts\nNov 29 · event · Party");
    expect(parseRecap({ lead: " Jen's <b>50th</b> ", rest: "in Asbury Grove." })).toEqual({ lead: "Jen's b50th/b", rest: "in Asbury Grove." });
    expect(parseRecap({ rest: "x" })).toBeNull();
    expect(parseRecap(null)).toBeNull();
  });
});
