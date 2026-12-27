import { describe, expect, it } from "vitest";
import { freshNames, guessName, kindOrder } from "./heard";

const T = "We are at the house in Vero Beach in Florida with Philip and then back Home on Wednesday. We talked about Veracross.";

describe("freshNames", () => {
  it("finds new names once, without known ones, days or Home", () => {
    expect(freshNames(T, (n) => n === "Veracross")).toEqual(["Vero Beach", "Florida", "Philip"]);
  });
});

describe("guessName", () => {
  it("reads states, countries and towns as places", () => {
    expect(guessName("Florida", T)).toEqual({ kind: "place", placeKind: "region" });
    expect(guessName("Vero Beach", T)).toEqual({ kind: "place", placeKind: "town", inside: "Florida" });
    expect(guessName("Vero Beach", "drove to Vero Beach today")).toEqual({ kind: "place", placeKind: "town" });
    expect(guessName("Durham", "moved to Durham, NH last year")).toEqual({ kind: "place", placeKind: "town", inside: "NH" });
    expect(guessName("Portugal", "a week in Portugal")).toEqual({ kind: "place", placeKind: "country" });
    expect(guessName("Orlando", "we landed in Orlando")).toEqual({ kind: "place", placeKind: "town" });
  });
  it("tells restaurants, organizations and events apart", () => {
    expect(guessName("Harbor Grill", "dinner at Harbor Grill")).toEqual({ kind: "place", placeKind: "restaurant" });
    expect(guessName("Boston College", "she teaches at Boston College")).toEqual({ kind: "org" });
    expect(guessName("Miller Wedding", "before the Miller Wedding")).toEqual({ kind: "event" });
  });
  it("makes no claim about a bare name", () => {
    expect(guessName("Philip", T)).toEqual({ kind: "" });
    expect(guessName("Philip", "gave the keys to Philip")).toEqual({ kind: "" });
    expect(guessName("Georgia", "lunch with Georgia")).toEqual({ kind: "" });
  });
});

describe("kindOrder", () => {
  it("always offers every kind, the likely one first", () => {
    expect(kindOrder({ kind: "" })).toEqual(["person", "place", "org", "event"]);
    expect(kindOrder({ kind: "place" })).toEqual(["place", "person", "org", "event"]);
  });
});
