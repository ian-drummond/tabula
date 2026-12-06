import { describe, expect, it } from "vitest";
import { builtins, cleanSpec, defaultLens, describePrompt, facets, lensFits, lensOfRecord, lensPass, lensesFor, parseDescribed, resolveValues, sameSpec, spanStart, type Lens, type LensItem, type PageInfo } from "./lens";

const T = "2026-12-05";
const jen: PageInfo = { kind: "person", id: "p1", attrs: { rel: ["wife", "family"], area: ["Family"] } };
const bob: PageInfo = { kind: "person", id: "p2", attrs: { rel: ["colleague"] } };
const saved = (id: string, extra: Partial<Lens>): Lens => ({ id, name: id, spec: {}, pageKind: "person", ...extra });

describe("which lenses a page offers", () => {
  it("gives a person the built-in lenses and other pages all but Between Us", () => {
    expect(builtins("person").map((l) => l.id)).toEqual(["recent", "between", "highlights", "notes", "sphere", "all"]);
    expect(builtins("tag").map((l) => l.id)).toEqual(["recent", "highlights", "notes", "sphere", "all"]);
  });

  it("fits a saved lens to one page, to the pages its rule picks, or to the whole kind", () => {
    const one = saved("one", { page: "p1" }), fam = saved("fam", { where: { f: "rel", v: "Family" } }), all = saved("all", {});
    expect([one, fam, all].map((l) => lensFits(l, jen))).toEqual([true, true, true]);
    expect([one, fam, all].map((l) => lensFits(l, bob))).toEqual([false, false, true]);
    expect(lensFits(saved("t", { pageKind: "tag" }), jen)).toBe(false);
    expect(lensesFor([all, fam, one], jen).slice(0, 3).map((l) => l.id)).toEqual(["one", "fam", "all"]);
  });

  it("opens on the narrowest saved default, else Recent for a person and Everything elsewhere", () => {
    const fam = saved("fam", { where: { f: "rel", v: "family" }, def: true }), one = saved("one", { page: "p1", def: true });
    expect(defaultLens(lensesFor([fam, one], jen), jen).id).toBe("one");
    expect(defaultLens(lensesFor([fam], jen), jen).id).toBe("fam");
    expect(defaultLens(lensesFor([fam], bob), bob).id).toBe("recent");
    expect(defaultLens(lensesFor([], { kind: "tag", id: "t" }), { kind: "tag", id: "t" }).id).toBe("all");
  });
});

describe("what a lens lets through", () => {
  const items = [
    { id: "old", kind: "note", date: "2025-01-01" },
    { id: "new", kind: "note", date: "2026-11-20" },
    { id: "ev", kind: "event", date: "2026-12-20" },
    { id: "open", kind: "task", date: "2026-01-01" },
    { id: "nodate", kind: "note", date: "" },
  ];
  const o = { today: T, dayOf: (i: LensItem) => String(i.date || ""), upcoming: (i: LensItem) => i.id === "ev" || i.id === "open" };
  const ids = (spec: Parameters<typeof lensPass>[1]) => lensPass(items, spec, o).map((i) => i.id);

  it("keeps a span and whatever is coming up", () => {
    expect(spanStart("30d", T)).toBe("2026-11-05");
    expect(spanStart("year", T)).toBe("2026-01-01");
    expect(ids({ span: "90d" })).toEqual(["new", "ev", "open"]);
    expect(ids({ span: "all" })).toEqual(["old", "new", "ev", "open", "nodate"]);
  });

  it("keeps kinds, and only what is still ahead for Between Us", () => {
    expect(ids({ kinds: ["note"] })).toEqual(["old", "new", "nodate"]);
    expect(ids({ scope: "open" })).toEqual(["ev", "open"]);
  });
});

describe("suggested chips", () => {
  it("offers what appears often, but not what is on nearly everything or only once", () => {
    const its = [
      { tag: ["Soccer"], sphere: ["Family"] }, { tag: ["Soccer"], sphere: ["Family"] }, { tag: ["Soccer", "School"], sphere: ["Family"] },
      { tag: ["School"], sphere: ["Family"] }, { tag: ["Health"], sphere: ["Family"] }, { tag: [], sphere: ["Work"] },
      { tag: [], sphere: ["Work"] }, { tag: ["—"], sphere: ["Family"] }, { tag: [], sphere: ["Family"] }, { tag: [], sphere: ["Family"] }, { tag: [], sphere: ["Family"] },
    ];
    const f = facets(its, ["tag", "sphere"], (i, k) => (i as unknown as Record<string, string[]>)[k]);
    expect(f.map((x) => x.f + ":" + x.v + ":" + x.n)).toEqual(["sphere:Family:9", "tag:Soccer:3", "tag:School:2", "sphere:Work:2"]);
    expect(facets(its.slice(0, 3), ["tag"], (i, k) => (i as unknown as Record<string, string[]>)[k])).toEqual([]);
  });
});

describe("cleaning a spec", () => {
  it("keeps what it knows and drops the rest", () => {
    const s = cleanSpec({ kinds: ["Events", "notes", "zebra"], span: "90d", detail: "digest", group: "sphere", mode: "timeline", scope: "open", mentions: "no", nonsense: 1,
      adv: { m: "any", c: [{ f: "sphere", o: "is", v: "Family" }, { f: "bogus", o: "is", v: "x" }, { f: "coll", o: "explode", v: "x" }, { f: "coll", o: "is", v: "" }, { f: "event", o: "empty" }] } }, ["sphere", "coll", "event"]);
    expect(s).toEqual({ kinds: ["event", "note"], span: "90d", detail: "digest", group: "sphere", mode: "timeline", scope: "open", mentions: "no", adv: { m: "any", c: [{ f: "sphere", o: "is", v: "Family" }, { f: "event", o: "empty", v: "" }] } });
    expect(cleanSpec({ kinds: ["Images"] }, [])).toEqual({ kinds: ["image"] }); // photos: a strip above the rows
    expect(cleanSpec("junk", [])).toEqual({});
    expect(cleanSpec({ span: "forever", group: "zodiac", adv: { c: "no" } }, [])).toEqual({});
  });

  it("reads a saved lens from a views record and ignores other records", () => {
    const l = lensOfRecord({ id: "v1", order: 2, lens: { name: "Kids", pageKind: "person", where: { f: "rel", v: "family" }, def: true, spec: { span: "year" } } }, []);
    expect(l).toEqual({ id: "v1", name: "Kids", spec: { span: "year" }, pageKind: "person", page: undefined, where: { f: "rel", v: "family" }, def: true, order: 2 });
    expect(lensOfRecord({ id: "v2", name: "A saved search", list: "tasks" }, [])).toBeNull();
    expect(lensOfRecord({ id: "v3", lens: { pageKind: "planet" } }, [])).toBeNull();
  });

  it("tells whether two specs show the same thing", () => {
    expect(sameSpec({ span: "all", kinds: [] }, {})).toBe(true);
    expect(sameSpec({ adv: { m: "all", c: [{ f: "sphere", o: "is", v: "Family" }] } }, { adv: { m: "all", c: [{ f: "sphere", o: "is", v: "family " }] } })).toBe(true);
    expect(sameSpec({ detail: "digest" }, { detail: "all" })).toBe(false);
  });
});

describe("describing a view", () => {
  const ctx = { kind: "person" as const, name: "Nora Hale", rel: ["Child"], today: T, labels: { coll: "Collection", sphere: "Sphere" }, values: { coll: [["Soccer", 139], ["School", 47]] as [string, number][], sphere: [["👪 Family", 392]] as [string, number][] } };

  it("gives the AI the page, its values and the request, and asks for settings only", () => {
    const p = describePrompt("lead with school, fold the practices", ctx);
    expect(p).toContain('the person "Nora Hale" (relationship: Child)');
    expect(p).toContain('- coll (Collection): "Soccer" ×139, "School" ×47');
    expect(p).toContain("Never write a summary or a story");
    expect(p.endsWith("REQUEST:\nlead with school, fold the practices")).toBe(true);
  });

  it("reads the answer as a lens and drops what it does not know", () => {
    const d = parseDescribed({ name: "School and  Activities", detail: "digest", span: "year", match: "any", rules: [{ f: "coll", o: "is", v: "School" }, { f: "coll", o: "is", v: "Soccer" }, { f: "magic", o: "is", v: "x" }], applies: "relationship", story: "Once upon a time" }, ["coll", "sphere"]);
    expect(d).toEqual({ name: "School and Activities", applies: "relationship", spec: { detail: "digest", span: "year", mode: "timeline", adv: { m: "any", c: [{ f: "coll", o: "is", v: "School" }, { f: "coll", o: "is", v: "Soccer" }] } } });
    expect(parseDescribed(null, [])).toBeNull();
    expect(parseDescribed({}, [])).toEqual({ name: "Described View", applies: "page", spec: { mode: "timeline" } });
  });

  it("takes the page's own spelling for a rule value, or falls back to contains", () => {
    const s = resolveValues({ adv: { m: "all", c: [{ f: "sphere", o: "is", v: "family" }, { f: "coll", o: "not", v: "errands" }, { f: "text", o: "has", v: "x" }] } }, { sphere: ["👪 Family", "🏠 Personal"], coll: ["Soccer"] }, (v) => v.replace(/^\S+\s/, ""));
    expect(s.adv!.c).toEqual([{ f: "sphere", o: "is", v: "👪 Family" }, { f: "coll", o: "nothas", v: "errands" }, { f: "text", o: "has", v: "x" }]);
  });
});
