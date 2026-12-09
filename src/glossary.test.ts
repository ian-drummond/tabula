import { describe, expect, it } from "vitest";
import { cleanEntry, fromData, heardList, notPeople, promptText, readGlossary, respell, toField, type GlossEntry } from "./glossary";
import { unknownNames } from "./captureKind";

const vc: GlossEntry = { id: "g1", term: "Veracross", kind: "org", heard: ["Vera Cross"] };
const db: GlossEntry = { id: "g2", term: "Double Bowl", kind: "place", heard: ["Double Bull"], note: "restaurant in Beverly" };

describe("glossary records", () => {
  it("reads the stored record, leaving out removed and blank entries, A to Z", () => {
    const rec = { g2: toField(db), g1: toField(vc), g3: { term: "Gone", gone: true }, g4: { term: "  " }, at: 5 };
    expect(readGlossary(rec).map((e) => e.term)).toEqual(["Double Bowl", "Veracross"]);
    expect(readGlossary(rec)[0].note).toBe("restaurant in Beverly");
  });
  it("cleans an entry: unknown kind is a word, heard-as split and deduped, the term itself dropped", () => {
    const e = cleanEntry("g9", { term: " Kerry-Ann ", kind: "nope", heard: "Carrie Ann, carrie ann; Kerry-Ann" })!;
    expect(e).toMatchObject({ term: "Kerry-Ann", kind: "word", heard: ["Carrie Ann"] });
    expect(heardList("a, Bb, bb")).toEqual(["Bb"]);
  });
});

describe("words known from the data", () => {
  it("takes organizations, spheres, tags and people (with their other names), never the owner", () => {
    const L = fromData({
      people: [{ name: "Siobhan Kelly", akas: ["Shivon"] }, { name: "Ian Drummond", isSelf: true }],
      orgs: [{ name: "Veracross" }],
      spheres: ["💼 Work"],
      tags: ["Reading"],
    });
    expect(L.map((e) => [e.term, e.kind])).toEqual([
      ["Veracross", "org"],
      ["Work", "sphere"],
      ["Reading", "tag"],
      ["Siobhan Kelly", "person"],
    ]);
    expect(L[3].heard).toEqual(["Shivon"]);
  });
  it("takes places with their other names, but not archived ones", () => {
    const L = fromData({ places: [{ name: "Harbor Grill", akas: ["the Grill"] }, { name: "Old Diner", archivedAt: 5 }] });
    expect(L.map((e) => [e.term, e.kind, e.heard])).toEqual([["Harbor Grill", "place", ["the Grill"]]]);
  });
});

describe("respell", () => {
  it("puts wrong spellings and other cases right, whole words only", () => {
    expect(respell("Dinner with VeraCross friends at Double Bull and trivia", [vc, db]).text).toBe("Dinner with Veracross friends at Double Bowl and trivia");
    expect(respell("call vera cross support", [vc]).text).toBe("call Veracross support");
    expect(respell("Veracrossing the street", [vc]).text).toBe("Veracrossing the street");
  });
  it("leaves links, addresses and tags alone, and says what it changed", () => {
    expect(respell("see veracross.com and #veracross", [vc]).text).toBe("see veracross.com and #veracross");
    expect(respell("Veracross is fine.", [vc]).fixed).toEqual([]);
    expect(respell("veracross.", [vc])).toEqual({ text: "Veracross.", fixed: [{ from: "veracross", to: "Veracross" }] });
  });
});

describe("processing", () => {
  it("a glossary word is never a new person", () => {
    expect(unknownNames("Dinner with Veracross friends", [], notPeople([vc]))).toEqual([]);
    expect(unknownNames("Dinner with Vera Cross friends", [], notPeople([vc]))).toEqual([]);
    expect(notPeople([{ id: "g", term: "Siobhan", kind: "person", heard: [] }])).toEqual([]);
  });
  it("tells the AI the spellings, or nothing when there are none", () => {
    expect(promptText([])).toBe("");
    const p = promptText([vc, db]);
    expect(p).toContain("Veracross (organization; heard or typed as Vera Cross)");
    expect(p).toContain("Double Bowl (place: restaurant in Beverly; heard or typed as Double Bull)");
    expect(p).toContain("never a person");
  });
});
