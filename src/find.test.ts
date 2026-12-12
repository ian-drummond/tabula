import { describe, expect, it } from "vitest";
import { buildIndex, cleanAi, looksLikeQuestion, markRanges, parseQuery, search, searchAi, snippetOf, specChips, within, type FEntry } from "./find";

const T = "2026-12-12"; // a Saturday
const E: FEntry[] = [
  { id: "n1", type: "note", title: "Hackett Publishing reprint ideas", body: "Talked about the Latin reader reprint.", people: ["Ryan Lee"], tags: ["Work"], orgs: ["Hackett Publishing"], date: "2026-12-11", go: "#obj:n1" },
  { id: "n2", type: "note", title: "Garden plans", body: "Raised beds. Ask Ryan about lumber.", date: "2026-11-02", go: "#obj:n2" },
  { id: "t1", type: "task", title: "Send Ryan the contract", people: ["Ryan Lee"], orgs: ["Hackett Publishing"], date: "2026-12-10", go: "#obj:t1" },
  { id: "t2", type: "task", title: "Renew passport", date: "2026-12-01", done: true, go: "#obj:t2" },
  { id: "e1", type: "event", title: "Call with Hackett editor", date: "2026-12-08", go: "#event:e1" },
  { id: "e2", type: "event", title: "Dentist", date: "2026-12-15", go: "#event:e2" },
  { id: "n3", type: "note", title: "Meeting notes: budget", body: "", date: "2026-12-09", go: "#obj:n3" },
  { id: "p1", type: "person", title: "Ryan Lee", orgs: ["Hackett Publishing"], go: "#person:p1" },
  { id: "o1", type: "org", title: "Hackett Publishing", go: "#org:o1" },
  { id: "g1", type: "tag", title: "Gordon College", go: "#tag:g1" },
  { id: "pg", type: "page", title: "Settings: Glossary", go: "glossset" },
];
const ix = buildIndex(E);
const ids = (q: string, scope?: FEntry["type"][]) => search(ix, q, { today: T, scope }).map((r) => r.e.id);

describe("instant search", () => {
  it("finds by a title word as you type", () => {
    expect(ids("hack")).toEqual(expect.arrayContaining(["n1", "e1", "o1"]));
    expect(ids("hack")).not.toContain("n2");
  });
  it("finds what a person is linked to, and says so", () => {
    const r = search(ix, "ryan", { today: T });
    expect(r[0].e.id).toBe("p1");
    expect(r.map((x) => x.e.id)).toEqual(expect.arrayContaining(["n1", "t1", "n2"]));
    expect(r.find((x) => x.e.id === "n1")!.why).toContain("with Ryan Lee");
  });
  it("puts linked and titled things before a word deep in the text", () => {
    const r = ids("ryan");
    expect(r.indexOf("n1")).toBeLessThan(r.indexOf("n2"));
  });
  it("forgives a typo in a name", () => {
    expect(ids("hacket")).toEqual(expect.arrayContaining(["n1", "o1"]));
    expect(within("hacket", "hackett", 1)).toBe(true);
    expect(within("ryan", "dean", 1)).toBe(false);
  });
  it("reads a sentence: filler only ranks, kind words prefer the kind", () => {
    const r = ids("find me all my notes about hackett");
    expect(r[0]).toBe("n1");
    expect(r).not.toContain("e1");
    expect(r).not.toContain("t1");
  });
  it("finds through a person's organization", () => {
    expect(ids("anything about my hackett work")).toEqual(expect.arrayContaining(["n1", "t1", "e1", "p1", "o1"]));
  });
  it("lets a kind word match a title of another kind", () => {
    expect(ids("meeting budget")).toContain("n3");
  });
  it("keeps a span", () => {
    expect(ids("last week")).toEqual(["t2"]);
    expect(ids("hackett this week")).toEqual(expect.arrayContaining(["n1", "t1", "e1"]));
    expect(ids("hackett yesterday")).toEqual(["n1"]);
    expect(ids("november")).toEqual(["n2"]);
  });
  it("knows open and done tasks", () => {
    expect(ids("done tasks")).toEqual(["t2"]);
    expect(ids("open tasks")).toEqual(["t1"]);
  });
  it("honours the scope and the @ # > prefixes", () => {
    expect(ids("ryan", ["task"])).toEqual(["t1"]);
    expect(ids("@ry")).toEqual(["p1"]);
    expect(ids("#gor")).toEqual(["g1"]);
    expect(ids(">gloss")).toEqual(["pg"]);
  });
  it("needs every word", () => {
    expect(ids("hackett dentist")).toEqual([]);
  });
  it("quotes find a phrase", () => {
    expect(ids('"latin reader"')).toEqual(["n1"]);
  });
  it("searches filler on its own", () => {
    expect(parseQuery("work", T).terms).toEqual(["work"]);
    expect(ids("work")).toContain("n1");
  });
});

describe("reading the words", () => {
  it("pulls out spans, kinds and states", () => {
    const q = parseQuery("open tasks for Ryan last month", T);
    expect(q.terms).toEqual(["ryan"]);
    expect(q.types).toEqual(["task"]);
    expect(q.state).toBe("open");
    expect(q.range).toMatchObject({ from: "2026-11-01", to: "2026-11-30" });
  });
  it("weeks start on Sunday", () => {
    expect(parseQuery("this week", T).range).toMatchObject({ from: "2026-12-06", to: "2026-12-12" });
  });
  it("a month later in the year means last year", () => {
    expect(parseQuery("december", "2026-03-01").range).toMatchObject({ from: "2025-12-01", to: "2025-12-31" });
  });
  it("tells a question from a few words", () => {
    expect(looksLikeQuestion("find me anything about my Hackett work")).toBe(true);
    expect(looksLikeQuestion("what did Ryan say?")).toBe(true);
    expect(looksLikeQuestion("hackett")).toBe(false);
    expect(looksLikeQuestion("ryan contract")).toBe(false);
  });
});

describe("marks and snippets", () => {
  it("marks word starts only", () => {
    expect(markRanges("Hackett and the shack", ["hack"])).toEqual([[0, 4]]);
  });
  it("cuts the text around the word", () => {
    expect(snippetOf("Raised beds. Ask Ryan about lumber.", ["ryan"])).toContain("Ryan about lumber");
  });
});

describe("AI search", () => {
  const known = { people: ["Ryan Lee", "Nora Hale"], tags: ["Work", "Gordon College"], orgs: ["Hackett Publishing"] };
  it("keeps only names the owner has and real kinds", () => {
    const s = cleanAi({ words: ["Reprint", "find"], people: ["ryan lee", "Bob"], orgs: ["Hackett Publishing"], kinds: ["note", "spaceship"], from: "2026-12-01", to: "nope", explain: "Notes about Hackett" }, known)!;
    expect(s.people).toEqual(["Ryan Lee"]);
    expect(s.words).toEqual(["reprint"]);
    expect(s.kinds).toEqual(["note"]);
    expect(s.range).toMatchObject({ from: "2026-12-01" });
    expect(specChips(s)).toContain("Hackett Publishing");
  });
  it("returns nothing for junk", () => {
    expect(cleanAi("nope", known)).toBeNull();
    expect(cleanAi({ people: ["Bob"] }, known)).toBeNull();
  });
  it("finds anything that fits the reading", () => {
    const s = cleanAi({ words: ["hackett", "publisher"], orgs: ["Hackett Publishing"], people: ["Ryan Lee"] }, known)!;
    const r = searchAi(ix, s, { today: T }).map((x) => x.e.id);
    expect(r).toEqual(expect.arrayContaining(["n1", "t1", "e1", "o1", "p1"]));
    expect(r).not.toContain("e2");
    const notes = cleanAi({ words: ["hackett"], kinds: ["note"] }, known)!;
    expect(searchAi(ix, notes, { today: T }).map((x) => x.e.id)).toEqual(["n1"]);
  });
});
