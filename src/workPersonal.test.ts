import { describe, expect, it } from "vitest";
import { isWorkPlace, relSides, workPersonal, wpWhy } from "./workPersonal";

const gordon = { org: "o1", name: "Gordon College", rel: "Teacher" };
const church = { org: "o2", name: "Christ Church", rel: "Member" };

describe("relationships", () => {
  it("say Work, Personal, both or neither", () => {
    expect(relSides("Colleague")).toEqual(["Work"]);
    expect(relSides("Friend")).toEqual(["Personal"]);
    expect(relSides("Work friend")).toEqual(["Work", "Personal"]);
    expect(relSides("Client / partner")).toEqual(["Work"]);
    expect(relSides("Partner")).toEqual(["Personal"]);
    expect(relSides("Acquaintance")).toEqual([]);
    expect(relSides("Grandmother")).toEqual(["Personal"]);
  });
});

describe("organizations", () => {
  it("a job is a workplace; membership is personal life; no relation reads as a job", () => {
    expect(isWorkPlace(gordon)).toBe(true);
    expect(isWorkPlace({ name: "Acme", rel: "Works at" })).toBe(true);
    expect(isWorkPlace(church)).toBe(false);
    expect(isWorkPlace({ name: "Acme" })).toBe(true);
  });
});

describe("workPersonal", () => {
  it("a colleague at another organization is Work", () => {
    expect(workPersonal({ rels: ["Colleague"], orgs: [{ name: "Acme" }], myOrgs: [gordon] })).toMatchObject({ types: ["Work"], by: "rule" });
  });
  it("someone at my workplace is Work, by name or by id, and says why", () => {
    const r = workPersonal({ rels: [], orgs: [{ name: "gordon college" }], myOrgs: [gordon] });
    expect(r.types).toEqual(["Work"]);
    expect(r.work).toEqual(["also at Gordon College"]);
    expect(workPersonal({ rels: [], orgs: [{ org: "o1", name: "Gordon" }], myOrgs: [gordon] }).types).toEqual(["Work"]);
  });
  it("a past job of theirs or mine doesn't count", () => {
    expect(workPersonal({ rels: [], orgs: [{ name: "Gordon College", end: "2019" }], myOrgs: [gordon] }).types).toEqual([]);
    expect(workPersonal({ rels: [], orgs: [{ name: "Gordon College" }], myOrgs: [{ ...gordon, end: "2020" }] }).types).toEqual([]);
  });
  it("someone at my church is Personal", () => {
    expect(workPersonal({ rels: [], orgs: [{ org: "o2", name: "Christ Church" }], myOrgs: [church] })).toMatchObject({ types: ["Personal"], personal: ["also at Christ Church"] });
  });
  it("a work friend at another organization is both", () => {
    const r = workPersonal({ rels: ["Friend"], orgs: [{ org: "o1", name: "Gordon College" }], myOrgs: [gordon] });
    expect(r.types).toEqual(["Work", "Personal"]);
    expect(wpWhy(r)).toBe("Work (also at Gordon College) · Personal (Friend)");
  });
  it("family is Personal", () => {
    expect(workPersonal({ rels: [], family: true })).toMatchObject({ types: ["Personal"], personal: ["Family"] });
    expect(workPersonal({ rels: ["Extended family"], family: true }).personal).toEqual(["Extended family"]);
  });
  it("the owner's own choice wins, and an empty one means work it out", () => {
    expect(workPersonal({ rels: ["Friend"], override: ["Work"] })).toMatchObject({ types: ["Work"], by: "you" });
    expect(workPersonal({ rels: ["Friend"], override: [] })).toMatchObject({ types: ["Personal"], by: "rule" });
  });
  it("the older stored guess is used only when nothing else says", () => {
    expect(workPersonal({ rels: [], weak: ["Work"] })).toMatchObject({ types: ["Work"], by: "guess" });
    expect(workPersonal({ rels: ["Friend"], weak: ["Work"] })).toMatchObject({ types: ["Personal"], by: "rule" });
    expect(workPersonal({ rels: [] })).toMatchObject({ types: [], by: "" });
    expect(wpWhy(workPersonal({ rels: [] }))).toMatch(/Not known/);
  });
});

describe("how the owner knows them (owner, 2026-12-07: two people at Hackett read as friends)", () => {
  const hackett = { org: "o3", name: "Hackett", rel: "Client" };
  it("a job title or partner at a firm is Work, not a life partner", () => {
    expect(relSides("Partner at Hackett")).toEqual(["Work"]);
    expect(relSides("Managing partner")).toEqual(["Work"]);
    expect(relSides("Director of Technology at Hackett")).toEqual(["Work"]);
    expect(relSides("Works at Hackett")).toEqual(["Work"]);
    expect(relSides("Runs the family business")).toEqual(["Work"]);
    expect(relSides("Kate's partner")).toEqual(["Personal"]);
  });
  it("naming one of my organizations in how I know them counts like sharing it", () => {
    const r = workPersonal({ rels: [], context: "Ryan from Hackett", myOrgs: [hackett], weak: ["Personal"] });
    expect(r).toMatchObject({ types: ["Work"], by: "rule", work: ["also at Hackett"] });
    expect(workPersonal({ rels: [], context: "Hacketts' neighbour", myOrgs: [hackett] }).work).toEqual([]);
    expect(workPersonal({ rels: [], context: "met at Hackett", orgs: [{ org: "o3", name: "Hackett" }], myOrgs: [hackett] }).work).toEqual(["also at Hackett"]);
  });
});
