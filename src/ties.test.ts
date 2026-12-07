import { describe, it, expect } from "vitest";
import { suggest, resolveChange, roleOf, fromRole, roleKey, spanText, placeOf, householdName, ageOf, lifeText, roleFromPhrase, changeText, meTies, changeFrom, parseOD, familyTiers, householdCandidates, type Tie, type Household, type PersonLite } from "./ties";

const od = (v: string) => v;
const T = "2026-12-06";
const P = (id: string, name: string, extra: Partial<PersonLite> = {}): PersonLite => ({ id, name, ...extra });

describe("roles", () => {
  it("names the other person from the viewer's side", () => {
    const t: Tie = { id: "t", a: "dan", b: "nora", type: "parent" };
    expect(roleOf(t, "dan")).toBe("Child");
    expect(roleOf(t, "nora")).toBe("Parent");
    expect(roleOf({ a: "dan", b: "kate", type: "spouse", end: "2019", endWhy: "divorced" }, "dan", T)).toBe("Former spouse");
    expect(roleOf({ a: "dan", b: "kate", type: "spouse" }, "kate", T)).toBe("Spouse");
    expect(roleOf({ a: "x", b: "y", type: "other", label: "Godparent" }, "x")).toBe("Godparent");
  });
  it("turns a role picked on a page into a stored tie, and back", () => {
    expect(fromRole("dan", "nora", "Child")).toEqual({ a: "dan", b: "nora", type: "parent" });
    expect(fromRole("nora", "dan", "Parent")).toEqual({ a: "dan", b: "nora", type: "parent" });
    expect(roleKey({ a: "dan", type: "parent" }, "dan")).toBe("Child");
    expect(roleKey({ a: "dan", type: "parent" }, "nora")).toBe("Parent");
    expect(fromRole("a", "b", "Nonsense")).toBeNull();
  });
  it("says the dates as one phrase", () => {
    expect(spanText({ type: "spouse", start: "2005-06" }, od)).toBe("married 2005-06");
    expect(spanText({ type: "spouse", start: "2005", end: "2019", endWhy: "divorced" }, od)).toBe("2005 – 2019 · divorced");
    expect(spanText({ type: "friend", start: "2010" }, od)).toBe("since 2010");
    expect(spanText({ type: "friend" }, od)).toBe("");
  });
  it("reads the owner's family words as ties with me", () => {
    const m = meTies([P("k", "Kate Hale", { rels: ["Spouse"] }), P("n", "Nora Hale", { rels: ["Child"] }), P("g", "Gus", { rel: "Parent" })]);
    expect(m.map((t) => [t.a, t.b, t.type])).toEqual([["me", "k", "spouse"], ["me", "n", "parent"], ["g", "me", "parent"]]);
  });
});

describe("households", () => {
  const hh: Household[] = [{ id: "h1", place: "Beverly", members: ["dan", "kate"] }];
  it("a member lives where the household does", () => {
    expect(placeOf(P("kate", "Kate Hale", { place: "Salem" }), hh)).toBe("Beverly");
    expect(placeOf(P("sam", "Sam Rivera", { place: "Salem" }), hh)).toBe("Salem");
  });
  it("is named for the family", () => {
    const ppl = [P("dan", "Dan Hale"), P("kate", "Kate Hale"), P("jo", "Jo Marsh")];
    expect(householdName(hh[0], ppl)).toBe("The Hales");
    expect(householdName({ id: "h", members: ["dan", "jo"] }, ppl)).toBe("Dan and Jo");
    expect(householdName({ id: "h", members: ["x", "y"], name: "Gran's house" }, ppl)).toBe("Gran's house");
    expect(householdName({ id: "h", members: ["a", "b"] }, [P("a", "Ann Ross"), P("b", "Bo Ross")])).toBe("The Rosses");
  });
});

describe("ages", () => {
  it("counts birthdays", () => {
    expect(ageOf("2014-03-22", T)).toBe(12);
    expect(ageOf("2014-12-25", T)).toBe(11);
    expect(ageOf("2014", T)).toBe(12);
    expect(ageOf("", T)).toBeNull();
    expect(lifeText({ born: "2014-03" }, T, od)).toBe("Born 2014-03 · 12");
    expect(lifeText({ born: "1931", died: "2019" }, T, od)).toBe("1931 – 2019 · died at 88");
    expect(lifeText({ died: "2019" }, T, od)).toBe("Died 2019");
  });
});

describe("suggest", () => {
  const base = () => ({
    people: [P("dan", "Dan Hale", { place: "Beverly" }), P("kate", "Kate Hale"), P("nora", "Nora Hale"), P("theo", "Theo Hale"), P("sam", "Sam Rivera")],
    ties: [{ id: "t1", a: "dan", b: "kate", type: "spouse" }, { id: "t2", a: "dan", b: "nora", type: "parent" }, { id: "t3", a: "dan", b: "theo", type: "parent" }] as Tie[],
    households: [] as Household[],
    today: T,
  });
  it("a spouse's children are probably theirs too", () => {
    const s = suggest(base());
    const k = s.filter((x) => x.kind === "tie" && x.type === "parent" && x.a === "kate").map((x) => x.b).sort();
    expect(k).toEqual(["nora", "theo"]);
    expect(s.find((x) => x.a === "kate" && x.b === "nora")!.why).toContain("Dan");
  });
  it("asks once per pair: a guess from the family wins over a shared last name", () => {
    const s = suggest(base()).filter((x) => x.kind === "tie" && [x.a, x.b].sort().join() === "kate,nora");
    expect(s.length).toBe(1);
    expect(s[0].type).toBe("parent");
  });
  it("children of one parent are probably siblings", () => {
    const s = suggest(base()).find((x) => x.type === "sibling")!;
    expect([s.a, s.b].sort()).toEqual(["nora", "theo"]);
  });
  it("a spouse lives in the same town", () => {
    const s = suggest(base()).find((x) => x.kind === "home" && x.a === "kate")!;
    expect(s.place).toBe("Beverly");
    expect(s.household).toBeUndefined();
  });
  it("offers nothing already known or dismissed", () => {
    const b = base();
    b.ties.push({ id: "t4", a: "kate", b: "nora", type: "parent" }, { id: "t5", a: "kate", b: "theo", type: "parent" }, { id: "t6", a: "nora", b: "theo", type: "sibling" });
    b.households.push({ id: "h", place: "Beverly", members: ["dan", "kate"] });
    const s = suggest(b);
    expect(s.filter((x) => x.kind === "tie" && x.type !== null)).toEqual([]);
    const home = s.filter((x) => x.kind === "home");
    expect(home.map((x) => x.a).sort()).toEqual(["nora", "theo"]);
    const s2 = suggest({ ...b, dismissed: home.map((x) => x.key) });
    expect(s2.filter((x) => x.kind === "home")).toEqual([]);
  });
  it("uses my own family words: my spouse is probably my child's parent", () => {
    const s = suggest({ people: [P("k", "Kate Hale", { rels: ["Spouse"] }), P("n", "Nora Hale", { rels: ["Child"] }), P("t", "Theo Hale", { rels: ["Child"] })], ties: [], households: [], today: T });
    expect(s.some((x) => x.kind === "tie" && x.type === "parent" && x.a === "k" && x.b === "n")).toBe(true);
    expect(s.some((x) => x.kind === "tie" && x.type === "sibling" && x.why === "both are your children")).toBe(true);
  });
  it("same last name: family, with a guess when the rest says so", () => {
    const s = suggest({ people: [P("a", "Raj Shah", { place: "Wenham" }), P("b", "Priya Shah", { place: "wenham" }), P("c", "Ellen Moss"), P("d", "Tom Moss")], ties: [], households: [], today: T });
    const shah = s.find((x) => x.key.includes("a+b"))!;
    expect(shah.type).toBe("spouse");
    expect(shah.why).toBe("same last name, same home");
    const moss = s.find((x) => x.key.includes("c+d"))!;
    expect(moss.type).toBeNull();
    expect(moss.sure).toBeGreaterThan(shah.sure - 0.5);
  });
  it("an age gap of a generation guesses parent and child", () => {
    const s = suggest({ people: [P("a", "Ann Ross", { born: "1960" }), P("b", "Bo Ross", { born: "1990" })], ties: [], households: [], today: T })[0];
    expect([s.a, s.b, s.type]).toEqual(["a", "b", "parent"]);
  });
  it("a divorce with both still in one household asks who moved out", () => {
    const s = suggest({ people: [P("d", "Dan Hale"), P("k", "Kate Hale")], ties: [{ id: "t", a: "d", b: "k", type: "spouse", end: "2026-03", endWhy: "divorced" }], households: [{ id: "h", place: "Beverly", members: ["d", "k"] }], today: T });
    expect(s.find((x) => x.kind === "moveOut")!.tieId).toBe("t");
    expect(s.some((x) => x.kind === "tie")).toBe(false);
  });
  it("a death ends the marriage as widowed", () => {
    const s = suggest({ people: [P("d", "Dan Hale", { died: "2024-05-02" }), P("k", "Kate Hale")], ties: [{ id: "t", a: "d", b: "k", type: "spouse" }], households: [], today: T });
    const e = s.find((x) => x.kind === "end")!;
    expect([e.tieId, e.end, e.endWhy]).toEqual(["t", "2024-05-02", "widowed"]);
  });
  it("grown children are not moved into a parent's household", () => {
    const s = suggest({ people: [P("d", "Dan Hale"), P("n", "Nora Hale", { born: "1990" })], ties: [{ id: "t", a: "d", b: "n", type: "parent" }], households: [{ id: "h", place: "Beverly", members: ["d"] }], today: T });
    expect(s.filter((x) => x.kind === "home")).toEqual([]);
  });
});

describe("resolveChange", () => {
  const ties: Tie[] = [{ id: "t1", a: "dan", b: "kate", type: "spouse", start: "2005" }];
  it("a divorce ends the marriage that is stored", () => {
    expect(resolveChange({ a: "kate", b: "dan", type: "spouse", change: "ended", end: "2026-03", why: "divorced" }, ties, T)).toEqual({ op: "end", id: "t1", end: "2026-03", endWhy: "divorced" });
    expect(resolveChange({ a: "kate", b: "dan", type: "spouse", why: "divorce" }, ties, T)).toEqual({ op: "end", id: "t1", end: "2026", endWhy: "divorced" });
  });
  it("a divorce of a marriage not stored adds it, ended", () => {
    const r = resolveChange({ a: "x", b: "y", type: "spouse", change: "ended", start: "1990", end: "2001", why: "divorced" }, ties, T);
    expect(r).toEqual({ op: "add", tie: { a: "x", b: "y", type: "spouse", start: "1990", end: "2001", endWhy: "divorced" } });
  });
  it("a new tie, new dates for a known one, or nothing new", () => {
    expect(resolveChange({ a: "dan", b: "nora", type: "parent", change: "new" }, ties, T).op).toBe("add");
    expect(resolveChange({ a: "kate", b: "dan", type: "spouse", start: "2005" }, ties, T)).toEqual({ op: "none", reason: "already known" });
    expect(resolveChange({ a: "kate", b: "dan", type: "spouse", start: "2005" }, [{ id: "t2", a: "dan", b: "kate", type: "spouse" }], T)).toEqual({ op: "dates", id: "t2", start: "2005" });
    expect(resolveChange({ a: "kate", b: "dan", type: "cousin-ish" }, ties, T).op).toBe("none");
    expect(resolveChange({ a: "kate", b: "kate", type: "spouse" }, ties, T).op).toBe("none");
  });
  it("says it in one sentence", () => {
    const nm = (id: string) => ({ dan: "Dan", kate: "Kate", nora: "Nora" })[id] || id;
    expect(changeText(resolveChange({ a: "kate", b: "dan", type: "spouse", end: "2026-03", why: "divorced" }, ties, T), nm, ties, od)).toBe("Dan and Kate divorced (2026-03)");
    expect(changeText({ op: "add", tie: { a: "dan", b: "nora", type: "parent" } }, nm, ties, od)).toBe("Dan is Nora's parent");
    expect(changeText({ op: "add", tie: { a: "dan", b: "kate", type: "spouse", start: "2005" } }, nm, ties, od)).toBe("Dan and Kate: spouses (married 2005)");
  });
});

describe("roleFromPhrase", () => {
  it("reads who a new person is to someone named", () => {
    expect(roleFromPhrase("Maria's husband")).toEqual({ owner: "Maria", role: "Spouse" });
    expect(roleFromPhrase("Dan Hale’s daughter, who is ten")).toEqual({ owner: "Dan Hale", role: "Child" });
    expect(roleFromPhrase("Kate's ex-husband")).toEqual({ owner: "Kate", role: "Former spouse" });
    expect(roleFromPhrase("Tom's mom")).toEqual({ owner: "Tom", role: "Parent" });
    expect(roleFromPhrase("a neighbour")).toBeNull();
  });
});

describe("changeFrom", () => {
  it("reads a relation word from the person's side", () => {
    expect(changeFrom("dan", "kate", "ex-wife", "divorced", "2005", "2026-03")).toEqual({ a: "dan", b: "kate", type: "spouse", change: "ended", why: "divorced", start: "2005", end: "2026-03" });
    expect(changeFrom("dan", "nora", "daughter")).toEqual({ a: "dan", b: "nora", type: "parent", change: "new", why: "", start: "", end: "" });
    expect(changeFrom("nora", "dan", "father")!.a).toBe("dan");
    expect(changeFrom("a", "b", "cousin")!.type).toBe("relative");
    expect(changeFrom("a", "b", "dentist")).toBeNull();
  });
});

describe("parseOD", () => {
  it("reads the ways a date gets typed", () => {
    expect(parseOD("2005")).toBe("2005");
    expect(parseOD("6/2005")).toBe("2005-06");
    expect(parseOD("6/12/2005")).toBe("2005-06-12");
    expect(parseOD("June 2005")).toBe("2005-06");
    expect(parseOD("Jun 12, 2005")).toBe("2005-06-12");
    expect(parseOD("soon")).toBe("");
  });
});

describe("familyTiers", () => {
  const ppl = [
    { id: "k", name: "Kate Hale", rels: ["Spouse"] },
    { id: "n", name: "Nora Hale", rels: ["Child"] },
    { id: "r", name: "Ruth Ames" },
    { id: "w", name: "Walt Ames" },
    { id: "c", name: "Cara Lee", rels: ["Extended family"] },
    { id: "f", name: "Fred Friend", rels: ["Friend"] },
    { id: "x", name: "Ex Spouse" },
    { id: "s", name: "Sam Stranger" },
  ];
  const ties: Tie[] = [
    { id: "1", a: "r", b: "k", type: "parent" },
    { id: "2", a: "w", b: "k", type: "parent" },
    { id: "3", a: "me", b: "x", type: "spouse", end: "2010", endWhy: "divorced" },
    { id: "4", a: "f", b: "s", type: "sibling" },
  ];
  it("puts near ties with the owner in immediate, the rest of the family in extended", () => {
    const t = familyTiers(ppl, ties, "2026-12-06");
    expect(t.get("k")).toBe("immediate");
    expect(t.get("n")).toBe("immediate");
    expect(t.get("r")).toBe("extended");
    expect(t.get("w")).toBe("extended");
    expect(t.get("c")).toBe("extended");
    expect(t.has("f")).toBe(false);
    expect(t.has("x")).toBe(false);
    expect(t.has("s")).toBe(false);
  });
  it("lets the owner's own choice win", () => {
    const t = familyTiers([...ppl.slice(0, 2), { id: "r", name: "Ruth Ames", fam: "immediate" }, { id: "w", name: "Walt Ames", fam: "none" }, { id: "f", name: "Fred", fam: "extended" }], ties, "2026-12-06");
    expect(t.get("r")).toBe("immediate");
    expect(t.has("w")).toBe(false);
    expect(t.get("f")).toBe("extended");
  });
});

describe("households", () => {
  const today = "2026-12-07";
  const people = [
    { id: "self", name: "Ian Drummond", isSelf: true, place: "Salem" },
    { id: "k", name: "Kate Hale", rels: ["Spouse"] },
    { id: "n", name: "Nora Hale", rels: ["Child"], born: "2014-03-22" },
    { id: "a", name: "Alex Hale", rels: ["Child"], born: "1999" },
    { id: "x", name: "Ex Wife" },
    { id: "s", name: "Sam Stranger", address: "12 Elm" },
    { id: "d", name: "Dan Moss", address: "12 Elm" },
  ];
  const ties: Tie[] = [{ id: "e", a: "me", b: "x", type: "spouse", end: "2005", endWhy: "divorced" }];
  it("suggests the owner's household with a spouse and minor children, not grown ones", () => {
    const s = suggest({ people, ties, households: [], today }).find((x) => x.kind === "homeMe");
    expect(s?.members).toEqual(["k", "n"]);
    expect(s?.place).toBe("Salem");
  });
  it("suggests a missing spouse or child into the owner's household once it exists", () => {
    const hh: Household[] = [{ id: "h1", members: ["self", "k"], place: "Salem" }];
    const s = suggest({ people, ties, households: hh, today });
    expect(s.some((x) => x.kind === "homeMe")).toBe(false);
    expect(s.find((x) => x.kind === "home" && x.a === "n")?.household).toBe("h1");
  });
  it("lists household candidates: spouse and minor kids ticked, grown kids and exes not", () => {
    const c = householdCandidates("self", { people, ties, households: [], today });
    const on = (id: string) => c.find((x) => x.id === id)?.on;
    expect(on("k")).toBe(true);
    expect(on("n")).toBe(true);
    expect(on("a")).toBe(false);
    expect(on("x")).toBe(false);
  });
  it("ticks people at the same address, and leaves people in another household unticked", () => {
    const hh: Household[] = [{ id: "h2", members: ["d", "z"], place: "Topsfield" }];
    const c = householdCandidates("s", { people, ties: [], households: hh, today });
    expect(c.find((x) => x.id === "d")?.on).toBe(false);
    expect(householdCandidates("d", { people, ties: [], households: [], today }).find((x) => x.id === "s")?.on).toBe(true);
  });
});
