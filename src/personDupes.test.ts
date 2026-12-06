import { describe, expect, it } from "vitest";
import { explainPair, orgNow } from "./personDupes";

describe("explainPair", () => {
  const a = { id: "a", name: "Mike Agostino", email: "mike@old.org" };
  const b = { id: "b", name: "Mike Agostino", email: "Mike@old.org", orgs: [{ name: "Gordon College", role: "Dean", end: "" }] };

  it("says why, which is kept, and what moves", () => {
    const w = explainPair(a, b, "same", { items: 2, last: "2026-11-09", ties: 1 }, { items: 12 }, (d) => "D" + d);
    expect(w.reason).toMatch(/same full name/);
    expect(w.keepWhy).toBe("Keeps the one named on more items (12 against 2).");
    expect(w.facts.find((f) => f.label === "Email")).toMatchObject({ clash: false });
    expect(w.facts.find((f) => f.label === "Mentioned on")).toMatchObject({ from: "2 items · last D2026-11-09", to: "12 items" });
    expect(w.facts.find((f) => f.label === "Relationships")).toMatchObject({ from: "1", to: "0" });
    expect(w.moves).toBe("Merging moves 2 items and 1 relationship over. Undo puts both back.");
    expect(w.sure).toBe(true);
  });

  it("flags facts that differ and leaves out empty rows", () => {
    const w = explainPair({ ...a, phone: "(978) 555-0101", born: "1970" }, { ...b, email: "m@new.org", phone: "+1 978 555 0101", born: "1971-02-03" }, "same", { items: 1 }, { items: 1 });
    expect(w.clashes).toEqual(["Email", "Birthday"]);
    expect(w.sure).toBe(false);
    expect(w.facts.map((f) => f.label)).not.toContain("Place");
    expect(w.keepWhy).toMatch(/both are named on 1 item\./);
  });

  it("explains a first name matched to the only full name", () => {
    const w = explainPair({ id: "x", name: "Mike", place: "Wenham" }, b, "first", { items: 0 }, { items: 3 });
    expect(w.reason).toBe("“Mike” is only a first name, and Mike Agostino is the only person called Mike.");
    expect(w.moves).toBe("Merging fills in place. “Mike” is kept as another name. Undo puts both back.");
  });

  it("reads the current organization, else the older company field", () => {
    expect(orgNow({ id: "p", name: "P", orgs: [{ name: "Old", end: "2020" }, { name: "New", role: "Chair" }] })).toEqual({ org: "New", role: "Chair" });
    expect(orgNow({ id: "p", name: "P", company: "Acme", role: "CEO" })).toEqual({ org: "Acme", role: "CEO" });
  });
});
