import { describe, it, expect } from "vitest";
import {
  buildCatalog, tagsOf, hasTag, tagsUnder, withTag, findTag, toLegacy, pathOf, ancestors, descendants, rulesFor, catalogText,
  sphereTagId, ROOT_SPHERES, ROOT_COLLS, counts, moveProblem, placeRecords, keywordTags, signalTag, sphereChoices, resolveSphere, sphereOfTags, fileTag, unfileTag, fileable, storedTags, hydrate, itemRecord, type Catalog, type TagRec,
} from "./tags";

const SPH = ["💼 Veracross", "🎓 Gordon College", "🏕️ Asbury Grove", "📚 Core Homeschool Learning", "🏠 Personal"];
const cat = (): Catalog => buildCatalog({
  spheres: SPH, defaultSphere: "🏠 Personal",
  colls: [{ id: "c-shows", name: "Shows & Movies" }, { id: "c2", name: "Reading", definition: "books to read" }],
  archColls: [{ id: "c9", name: "Old stuff", archivedAt: 1 }],
  colors: { "sphere:Gordon College": "#0af" },
});

describe("tags read layer", () => {
  it("builds spheres and collections as two branches", () => {
    const c = cat();
    expect(c.children.get(null)).toEqual([ROOT_SPHERES, ROOT_COLLS]);
    expect(c.children.get(ROOT_SPHERES)?.length).toBe(5);
    const g = c.byId.get(sphereTagId("🎓 Gordon College"))!;
    expect(g.name).toBe("Gordon College");
    expect(g.icon).toBe("🎓");
    expect(g.color).toBe("#0af");
    expect(c.byId.get("c9")?.archived).toBe(true);
  });

  it("works out an item's tags from today's fields, defaulting the sphere", () => {
    const c = cat();
    expect(tagsOf({ sphere: "🎓 Gordon College", colls: ["c2"] }, c)).toEqual([sphereTagId("🎓 Gordon College"), "c2"]);
    expect(tagsOf({}, c)).toEqual([sphereTagId("🏠 Personal")]);
    // the sphere and colls fields always win; an item's own tags only add what they can't hold
    expect(tagsOf({ sphere: "💼 Veracross", tags: ["c2", ROOT_COLLS, "nope"] }, c)).toEqual([sphereTagId("💼 Veracross")]);
  });

  it("stores the full tag list on save, and a stale copy never wins", () => {
    const c = cat();
    // the sphere, collections and unknown (still loading) ids are kept; a removed collection and branch ids are not
    expect(storedTags({ sphere: "🎓 Gordon College", colls: ["c2"], tags: [sphereTagId("💼 Veracross"), "c-shows", ROOT_COLLS, "t-later"] }, c))
      .toEqual([sphereTagId("🎓 Gordon College"), "c2", "t-later"]);
    const it0 = { sphere: "💼 Veracross", colls: [] as string[], tags: storedTags({ sphere: "🎓 Gordon College", colls: ["c2"] }, c) };
    expect(tagsOf(it0, c)).toEqual([sphereTagId("💼 Veracross")]);
    expect(toLegacy(storedTags({ sphere: "🏕️ Asbury Grove", colls: ["c-shows", "c-gone"] }, c), c)).toEqual({ sphere: "🏕️ Asbury Grove", colls: ["c-shows", "c-gone"] });
  });

  it("stores items without colls and reads them back losslessly (step 5b)", () => {
    const c = cat();
    const it0 = { id: "i1", sphere: "🎓 Gordon College", colls: ["c2", "c-gone"], text: "x" };
    const rec = itemRecord(it0, c);
    expect("colls" in rec).toBe(false);
    expect(rec.sphere).toBe("🎓 Gordon College");
    const back: Record<string, unknown> = { ...rec };
    expect(hydrate(back, c)).toBe(true);
    expect(back.colls).toEqual(["c2", "c-gone"]);
    expect(tagsOf(back, c)).toEqual(tagsOf(it0, c));
    // an item never read back is still saved with its collections
    expect(itemRecord({ sphere: "🏠 Personal", tags: [sphereTagId("🏠 Personal"), "c2"] }, c).tags).toEqual([sphereTagId("🏠 Personal"), "c2"]);
    // an old record with colls is left alone
    const old = { sphere: "🏠 Personal", colls: ["c-shows"], tags: ["c2"] };
    expect(hydrate(old, c)).toBe(false);
    expect(old.colls).toEqual(["c-shows"]);
  });

  it("a group read before the tag list loads is sorted out on the second read", () => {
    const early = cat(), it1: { tags: string[]; colls?: string[] } = { tags: [sphereTagId("🏠 Personal"), "c2", "t-fam"] };
    hydrate(it1, early);
    expect(it1.colls).toEqual(["c2", "t-fam"]); // unknown yet: kept, not dropped
    const late = buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [{ id: "c2", name: "Reading" }],
      records: [{ id: "t-fam", group: true, name: "Family", branch: ROOT_SPHERES, parent: sphereTagId("🏠 Personal") }] });
    expect(toLegacy(it1.tags, late).colls).toEqual(["c2"]);
    expect(itemRecord({ ...it1, colls: ["c2"] }, late).tags).toEqual([sphereTagId("🏠 Personal"), "c2", "t-fam"]);
  });

  it("filters include tags below a branch unless exact", () => {
    const c = cat(), it0 = { sphere: "🎓 Gordon College", colls: ["c2"] };
    expect(hasTag(it0, ROOT_SPHERES, c)).toBe(true);
    expect(hasTag(it0, ROOT_SPHERES, c, true)).toBe(false);
    expect(hasTag(it0, "c-shows", c)).toBe(false);
    expect(tagsUnder(it0, ROOT_COLLS, c)).toEqual(["c2"]);
  });

  it("one per item: a new sphere replaces the old, collections add up", () => {
    const c = cat(), g = sphereTagId("🎓 Gordon College"), p = sphereTagId("🏠 Personal");
    expect(withTag([p, "c2"], g, c)).toEqual(["c2", g]);
    expect(withTag([p, "c2"], "c-shows", c)).toEqual([p, "c2", "c-shows"]);
    expect(rulesFor(g, c).perItem).toBe("one");
    expect(rulesFor("c2", c).perItem).toBe("many");
  });

  it("finds tags by name, path or old sphere string, never archived ones", () => {
    const c = cat();
    expect(findTag("gordon college", c)?.id).toBe(sphereTagId("🎓 Gordon College"));
    expect(findTag("Spheres > Gordon College", c)?.id).toBe(sphereTagId("🎓 Gordon College"));
    expect(findTag("🏠 Personal", c)?.id).toBe(sphereTagId("🏠 Personal"));
    expect(findTag("Old stuff", c)).toBeUndefined();
    expect(pathOf("c2", c)).toBe("Collections › Reading");
  });

  it("round-trips to today's fields", () => {
    const c = cat(), item = { sphere: "🏕️ Asbury Grove", colls: ["c-shows", "c-gone"] };
    expect(toLegacy(tagsOf(item, c), c)).toEqual({ sphere: "🏕️ Asbury Grove", colls: ["c-shows", "c-gone"] });
    expect(toLegacy([ROOT_COLLS], c)).toEqual({ sphere: "🏠 Personal", colls: [] });
    // a sphere deleted from the list is not mistaken for a collection
    expect(toLegacy(tagsOf({ sphere: "⛪ Church", colls: ["c2"] }, c), c).colls).toEqual(["c2"]);
  });

  it("walks the tree safely and prints a catalog for prompts", () => {
    const c = cat();
    expect(ancestors("c2", c)).toEqual([ROOT_COLLS]);
    expect(descendants(ROOT_COLLS, c).has("c2")).toBe(true);
    // a loop in bad data must not hang
    c.byId.get(ROOT_SPHERES)!.parent = sphereTagId("🏠 Personal");
    expect(ancestors(sphereTagId("🏠 Personal"), c).length).toBeLessThan(5);
    const txt = catalogText(cat());
    expect(txt).toContain("- Spheres [pick at most one]");
    expect(txt).toContain("  - Reading: books to read");
    expect(txt).not.toContain("Old stuff");
  });
});

describe("tags: stored placement (step 2)", () => {
  const recs: TagRec[] = [
    { id: "t-work", group: true, name: "Work", branch: ROOT_SPHERES, order: 0 },
    { id: sphereTagId("💼 Veracross"), parent: "t-work" },
    { id: sphereTagId("🎓 Gordon College"), parent: "t-work", order: 1 },
    { id: sphereTagId("🏕️ Asbury Grove"), parent: sphereTagId("🏠 Personal") },
    { id: "c2", parent: sphereTagId("🏠 Personal") }, // across branches: ignored
    { id: "t-gone", group: true, name: "Gone", branch: ROOT_COLLS, deletedAt: 1 },
  ];
  const c2 = () => buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [{ id: "c-shows", name: "Shows" }, { id: "c2", name: "Reading" }], records: recs });

  it("places spheres under group tags and other spheres, within their branch only", () => {
    const c = c2();
    expect(pathOf(sphereTagId("🎓 Gordon College"), c)).toBe("Spheres › Work › Gordon College");
    expect(pathOf(sphereTagId("🏕️ Asbury Grove"), c)).toBe("Spheres › Personal › Asbury Grove");
    expect(pathOf("c2", c)).toBe("Collections › Reading");
    expect(c.byId.has("t-gone")).toBe(false);
    expect(c.children.get(ROOT_SPHERES)?.[0]).toBe("t-work");
  });

  it("filters and counts include everything below a group", () => {
    const c = c2(), items = [{ sphere: "💼 Veracross" }, { sphere: "🎓 Gordon College", colls: ["c2"] }, { sphere: "🏕️ Asbury Grove" }];
    expect(hasTag(items[0], "t-work", c)).toBe(true);
    expect(hasTag(items[2], "t-work", c)).toBe(false);
    const n = counts(items, c);
    expect(n.get("t-work")).toBe(2);
    expect(n.get(sphereTagId("🏠 Personal"))).toBe(1);
    expect(n.get(ROOT_SPHERES)).toBe(3);
    expect(n.get("c2")).toBe(1);
  });

  it("refuses moves into itself, across branches or of a branch", () => {
    const c = c2();
    expect(moveProblem("t-work", sphereTagId("💼 Veracross"), c)).toMatch("inside itself");
    expect(moveProblem("c2", "t-work", c)).toMatch("own branch");
    expect(moveProblem(ROOT_SPHERES, "t-work", c)).toMatch("stay at the top");
    expect(moveProblem("c-shows", "c2", c)).toBeNull();
  });

  it("works out new places and orders for a drop", () => {
    const c = c2(), v = sphereTagId("💼 Veracross"), g = sphereTagId("🎓 Gordon College");
    expect(placeRecords(g, v, "before", c)).toEqual([{ id: g, parent: "t-work", order: 0 }, { id: v, parent: "t-work", order: 1 }]);
    const inside = placeRecords("c-shows", "c2", "inside", c);
    expect(inside).toEqual([{ id: "c-shows", parent: "c2", order: 0 }]);
    expect(placeRecords("c2", "t-work", "inside", c)).toMatch("own branch");
    // a record that would make a loop is ignored
    const loop = buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [], records: [...recs, { id: "t-work", group: true, name: "Work", branch: ROOT_SPHERES, parent: sphereTagId("💼 Veracross") }] });
    expect(ancestors(sphereTagId("💼 Veracross"), loop).length).toBeLessThan(4);
  });
});

describe("tags: shortcuts (step 2b)", () => {
  it("shows a tag in other places of its branch, never counted twice, never inside itself", () => {
    const c = buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [{ id: "c1", name: "Latin" }, { id: "c2", name: "Homeschool" }, { id: "c3", name: "Gordon" }],
      records: [{ id: "c1", parent: "c3", shortcuts: ["c2", "c3", "c1", "nope", sphereTagId("🏠 Personal")] }, { id: "c3", shortcuts: ["c1"] }] });
    expect(c.byId.get("c1")?.shortcuts).toEqual(["c2"]); // not its home, not itself, not another branch, not a missing tag
    expect(c.shortcutsIn.get("c2")).toEqual(["c1"]);
    expect(c.byId.get("c3")?.shortcuts).toEqual([]); // c1 is inside c3: a shortcut there would loop
    expect(counts([{ colls: ["c1"] }], c).get("c2")).toBeUndefined();
    expect(hasTag({ colls: ["c1"] }, "c2", c)).toBe(false);
  });
});

describe("tags: AI on the catalog (step 3)", () => {
  const g = sphereTagId("🎓 Gordon College"), v = sphereTagId("💼 Veracross");
  const c3 = () => buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [{ id: "c-shows", name: "Shows & Movies" }],
    records: [
      { id: v, signals: { keywords: ["veracross", "release notes", "kb article"], domains: ["veracross.com"] }, definition: "my employer" },
      { id: g, signals: { keywords: ["latin", "task force", "students"], calendars: ["Gordon"] } },
      { id: "c-shows", signals: { keywords: ["watched", "episode", "season"] } },
    ] });
  it("finds tags by keyword, whole words only, case-insensitive, in tree order", () => {
    const c = c3();
    expect(keywordTags("Draft the Latin quiz", c, ROOT_SPHERES)).toEqual([g]);
    expect(keywordTags("Translate latinate words", c, ROOT_SPHERES)).toEqual([]);
    expect(keywordTags("Read the Release  Notes for Veracross", c, ROOT_SPHERES)).toEqual([v]);
    expect(keywordTags("Watched two episodes of it", c, ROOT_COLLS)).toEqual(["c-shows"]);
    expect(keywordTags("", c, ROOT_SPHERES)).toEqual([]);
  });
  it("finds tags by calendar name and email domain", () => {
    const c = c3();
    expect(signalTag("calendars", "gordon", c)).toBe(g);
    expect(signalTag("domains", "Veracross.com", c)).toBe(v);
    expect(signalTag("domains", "gmail.com", c)).toBeUndefined();
  });
  it("offers spheres with their meanings and reads answers back by value, name or path", () => {
    const c = c3(), ch = sphereChoices(c);
    expect(ch.map((x) => x.value)).toEqual(SPH);
    expect(ch.find((x) => x.value === "💼 Veracross")?.definition).toBe("my employer");
    expect(resolveSphere("🎓 Gordon College", c)).toBe("🎓 Gordon College");
    expect(resolveSphere("gordon college", c)).toBe("🎓 Gordon College");
    expect(resolveSphere("Spheres › Veracross", c)).toBe("💼 Veracross");
    expect(resolveSphere("Mars", c)).toBeNull();
    expect(resolveSphere(null, c)).toBeNull();
    expect(resolveSphere("Shows & Movies", c)).toBeNull(); // a collection is not a sphere
  });
});

describe("tags: people (step 4), spheres as a field", () => {
  it("finds the sphere a person's tags point to; Family is an ordinary tag now", () => {
    const P = sphereTagId("🏠 Personal");
    const c = buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [], records: [{ id: "t-fam", group: true, name: "Family", branch: ROOT_SPHERES, parent: P }] });
    expect(sphereOfTags([sphereTagId("🎓 Gordon College"), "t-fam"], c)).toBe("🎓 Gordon College");
    expect(sphereOfTags(["t-fam"], c)).toBeNull();
    expect(sphereOfTags(["nope"], c)).toBeNull();
    // a group in Spheres that holds no sphere moves to the tags (top level); it no longer depends on the item's sphere
    expect(c.byId.get("t-fam")!.parent).toBe(ROOT_COLLS);
    expect(tagsOf({ sphere: "🎓 Gordon College", tags: ["t-fam"] }, c)).toEqual([sphereTagId("🎓 Gordon College"), "t-fam"]);
  });
});

describe("tags: filing items, rules and settings", () => {
  const P = sphereTagId("🏠 Personal");
  const recs: TagRec[] = [
    { id: "t-fam", group: true, name: "Family", branch: ROOT_SPHERES, parent: P },
    { id: "t-work", group: true, name: "Work", branch: ROOT_SPHERES, parent: ROOT_SPHERES },
    { id: sphereTagId("💼 Veracross"), parent: "t-work" },
    { id: "t-stat", group: true, name: "Reading status", branch: ROOT_COLLS, parent: ROOT_COLLS, rules: { perItem: "one" } },
    { id: "c-to", parent: "t-stat" }, { id: "c-done", parent: "t-stat" },
    { id: "b-ctx", root: true, name: "Context", order: 2, rules: { perItem: "one", show: { sidebar: true }, ai: "off" } },
    { id: "t-home", group: true, name: "@home", branch: "b-ctx", parent: "b-ctx" },
    { id: "t-pc", group: true, name: "@computer", branch: "b-ctx", parent: "b-ctx" },
  ];
  const cat = () => buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [{ id: "c-to", name: "To read" }, { id: "c-done", name: "Read" }, { id: "c2", name: "Reading" }], records: recs });
  it("Family files without touching the sphere; Work, which holds spheres, can't be filed", () => {
    const c = cat();
    expect(fileTag({ sphere: "🎓 Gordon College", colls: ["c2"] }, "t-fam", c)).toEqual({ sphere: "🎓 Gordon College", colls: ["c2"], tags: ["t-fam"] });
    expect(fileable("t-work", c)).toBe(false);
    expect(fileTag({ sphere: "🏠 Personal", tags: ["t-fam"] }, sphereTagId("💼 Veracross"), c)).toEqual({ sphere: "💼 Veracross", colls: [], tags: ["t-fam"] });
  });
  it("a one-per-item rule replaces the sibling; a tag made as a branch is a top-level tag with its settings", () => {
    const c = cat();
    expect(fileTag({ colls: ["c2", "c-to"] }, "c-done", c)!.colls).toEqual(["c2", "c-done"]);
    expect(c.byId.get("b-ctx")!.parent).toBe(ROOT_COLLS);
    expect(c.byId.get("b-ctx")!.rules).toEqual({ perItem: "one", show: { sidebar: true }, ai: "off" });
    expect(c.byId.get("t-home")!.parent).toBe("b-ctx");
    const a = fileTag({ sphere: "🏠 Personal" }, "t-home", c)!;
    expect(fileTag({ sphere: "🏠 Personal", tags: a.tags }, "t-pc", c)!.tags).toEqual(["t-pc"]);
  });
  it("a setting that isn't a per-item rule doesn't hide the rule above it", () => {
    const c = buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [{ id: "c-to", name: "To read" }, { id: "c-done", name: "Read" }], records: [...recs, { id: "c-to", parent: "t-stat", rules: { show: { sidebar: true } } }] });
    expect(fileTag({ colls: ["c-to"] }, "c-done", c)!.colls).toEqual(["c-done"]);
  });
  it("Spheres stay one per item; a rule can't be set on a sphere; bad settings are ignored", () => {
    const c = buildCatalog({ spheres: SPH, defaultSphere: "🏠 Personal", colls: [], records: [{ id: ROOT_SPHERES, rules: { perItem: "many", show: { sidebar: false } } }, { id: P, rules: { perItem: "many" } }, { id: "b-y", root: true, name: "Y", rules: { perItem: "lots" as never, show: { sidebar: "yes" as never } } }] });
    expect(c.byId.get(ROOT_SPHERES)!.rules).toMatchObject({ perItem: "one", show: { sidebar: false } });
    expect(c.byId.get(P)!.rules).toBeUndefined();
    expect(c.byId.get("b-y")!.rules).toBeUndefined();
  });
  it("taking a tag off; a sphere can't be taken off", () => {
    const c = cat();
    expect(unfileTag({ sphere: "🏠 Personal", colls: ["c2"], tags: ["t-fam"] }, "t-fam", c)).toEqual({ sphere: "🏠 Personal", colls: ["c2"], tags: [] });
    expect(unfileTag({ sphere: "🏠 Personal" }, P, c)).toBeNull();
  });
});
