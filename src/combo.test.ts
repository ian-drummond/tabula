import { describe, it, expect } from "vitest";
import { comboMatches, offerAdd } from "./combo";

const people = ["Dana Lassen", "Dan Smith", "Jordan Dane", "Aidan Ruiz", "Zoë Danforth"];

describe("comboMatches", () => {
  it("lists everything, in order, when nothing is typed", () => {
    expect(comboMatches(people, "")).toEqual(people);
  });
  it("puts an exact match first, then a whole first word, then starts with, then a word that does, then anything containing it", () => {
    expect(comboMatches([...people, "Dan"], "dan")).toEqual(["Dan", "Dan Smith", "Dana Lassen", "Jordan Dane", "Zoë Danforth", "Aidan Ruiz"]);
  });
  it("matches each typed word against the start of any word", () => {
    expect(comboMatches(people, "las da")).toEqual(["Dana Lassen"]);
  });
  it("ignores case and accents", () => {
    expect(comboMatches(people, "ZOE")).toEqual(["Zoë Danforth"]);
  });
  it("drops repeats and blanks, and caps the list", () => {
    expect(comboMatches(["A", "a", "", "B"], "")).toEqual(["A", "B"]);
    expect(comboMatches(Array.from({ length: 100 }, (_, i) => "x" + i), "x", 10)).toHaveLength(10);
  });
  it("still shows a near name for a new one, so a typo is caught", () => {
    expect(comboMatches(people, "Dan Lassen")).toEqual(["Dana Lassen"]);
    expect(comboMatches(people, "Quinn")).toEqual([]);
  });
});

describe("offerAdd", () => {
  it("offers to add a name nobody has", () => {
    expect(offerAdd(people, "Dan Lassen")).toBe(true);
  });
  it("does not offer one already there, whatever the case", () => {
    expect(offerAdd(people, "dana lassen")).toBe(false);
  });
  it("offers nothing for an empty box", () => {
    expect(offerAdd(people, "  ")).toBe(false);
  });
});
