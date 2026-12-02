import { describe, it, expect } from "vitest";
import {
  buildCatalog, tagsOf, hasTag, tagsUnder, withTag, findTag, toLegacy, pathOf, ancestors, descendants, rulesFor, catalogText,
  sphereTagId, ROOT_SPHERES, ROOT_COLLS, type Catalog,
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
    expect(tagsOf({ tags: ["c2"] }, c)).toEqual(["c2"]); // once migrated, tags win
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
