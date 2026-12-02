import { describe, it, expect } from "vitest";
import { parseSearch, matchPages, pageHash, PAGES, rankByName } from "./search";
import { buildCsv, buildMarkdown, csvCell, exportFilename, type ExportRow } from "./exportView";

describe("parseSearch", () => {
  it("reads the prefixes", () => {
    expect(parseSearch("@ann")).toEqual({ mode: "people", term: "ann" });
    expect(parseSearch("  # work ")).toEqual({ mode: "tags", term: "work" });
    expect(parseSearch(">set")).toEqual({ mode: "pages", term: "set" });
    expect(parseSearch("@")).toEqual({ mode: "people", term: "" });
  });
  it("leaves ordinary text alone", () => {
    expect(parseSearch("budget @home")).toEqual({ mode: "all", term: "budget @home" });
    expect(parseSearch("")).toEqual({ mode: "all", term: "" });
  });
});

describe("pages and ranking", () => {
  it("lists every page for an empty term", () => expect(matchPages("")).toHaveLength(PAGES.length));
  it("ranks starts before contains", () => {
    expect(matchPages("t").slice(0, 2).map((p) => p.label)).toEqual(["Today", "Tasks"]);
    expect(matchPages("zzz")).toEqual([]);
    expect(matchPages("calendar").map((p) => p.id)).toContain("events");
  });
  it("fills in today", () => expect(pageHash(PAGES[0], "2026-12-02")).toBe("#day:2026-12-02"));
  it("ranks by name", () => expect(rankByName(["bob", "abby", "ab"], "ab", (x) => x)).toEqual(["abby", "ab"]));
});

const row = (o: Partial<ExportRow> = {}): ExportRow => ({ title: "Call Ann", kind: "Task", day: "2026-12-02", due: "2026-12-04", list: "Next actions", status: "Open", sphere: "Work", tags: ["Projects/Alpha"], people: ["Ann Lee"], ...o });

describe("csv", () => {
  it("quotes and defuses", () => {
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvCell("plain")).toBe("plain");
  });
  it("builds header and rows", () => {
    const c = buildCsv([row(), row({ title: "Plan, review", tags: [], people: [] })]).split("\r\n");
    expect(c[0]).toBe("Title,Kind,Day,Due,List,Status,Sphere,Tags,People");
    expect(c[1]).toBe("Call Ann,Task,2026-12-02,2026-12-04,Next actions,Open,Work,Projects/Alpha,Ann Lee");
    expect(c[2]).toBe('"Plan, review",Task,2026-12-02,2026-12-04,Next actions,Open,Work,,');
  });
});

describe("markdown", () => {
  it("marks tasks and keeps notes plain", () => {
    const m = buildMarkdown("Next actions", [row(), row({ title: "Idea", kind: "Note", due: "", list: "", status: "", tags: [], people: [] }), row({ title: "Old", status: "Done" })]);
    expect(m).toContain("# Next actions\n\n3 items");
    expect(m).toContain("- [ ] Call Ann (due 2026-12-04, Next actions, Work) #Projects/Alpha @Ann-Lee");
    expect(m).toContain("- Idea (Note, 2026-12-02, Work)");
    expect(m).toContain("- [x] Old");
  });
  it("names files", () => expect(exportFilename("Tasks: Next actions!", "2026-12-02", "csv")).toBe("tasks-next-actions-2026-12-02.csv"));
});
