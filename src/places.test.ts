import { describe, expect, it } from "vitest";
import {
  areaLabel, asFound, byName, chain, directionsLink, distM, fmtDist, fromFound, inText, inside, isArea, kindFromName, livesInTown,
  mapsLink, near, orgsToPlaces, placeLine, promptList, sameAs, townOf, type Place,
} from "./places";
import { KINDS, isAreaKind } from "./kinds";

const us: Place = { id: "us", name: "United States", kind: "country", short: "US" };
const ma: Place = { id: "ma", name: "Massachusetts", kind: "region", short: "MA", parent: "us" };
const danvers: Place = { id: "dv", name: "Danvers", kind: "town", parent: "ma" };
const beverly: Place = { id: "bv", name: "Beverly", kind: "town", parent: "ma" };
const grill: Place = { id: "hg", name: "Harbor Grill", kind: "restaurant", parent: "dv", lat: 42.5751, lng: -70.9301, address: "142 Water Street, Danvers, MA" };
const church: Place = { id: "sm", name: "St. Mary's", kind: "church", parent: "dv", lat: 42.5790, lng: -70.9330 };
const bowl: Place = { id: "db", name: "Double Bowl", kind: "restaurant", parent: "bv", akas: ["The Bowl"], lat: 42.5584, lng: -70.8800 };
const all = [us, ma, danvers, beverly, grill, church, bowl];

describe("place kinds", () => {
  it("has the areas last and every kind an icon", () => {
    const ids = KINDS.place.map((k) => k.id);
    expect(ids.slice(-3)).toEqual(["town", "region", "country"]);
    expect(KINDS.place.every((k) => !!k.icon)).toBe(true);
    expect(isAreaKind("town") && isAreaKind("country") && !isAreaKind("restaurant")).toBe(true);
  });
});

describe("the chain of areas", () => {
  it("walks up from a place and labels a town with its state", () => {
    expect(chain(grill, all).map((p) => p.id)).toEqual(["dv", "ma", "us"]);
    expect(townOf(grill, all)?.id).toBe("dv");
    expect(townOf(danvers, all)?.id).toBe("dv");
    expect(areaLabel(danvers, all)).toBe("Danvers, MA");
    expect(areaLabel(ma, all)).toBe("Massachusetts");
    expect(placeLine(grill, all)).toBe("Restaurant · Danvers, MA");
    expect(placeLine(danvers, all)).toBe("Town or city · in Massachusetts");
    expect(isArea(danvers) && !isArea(grill)).toBe(true);
  });
  it("stops at a loop", () => {
    const a: Place = { id: "a", name: "A", kind: "town", parent: "b" }, b: Place = { id: "b", name: "B", kind: "region", parent: "a" };
    expect(chain(a, [a, b]).map((p) => p.id)).toEqual(["b"]);
  });
  it("finds what is inside an area at any depth", () => {
    expect(inside(ma, all).map((p) => p.id).sort()).toEqual(["bv", "db", "dv", "hg", "sm"]);
    expect(inside(danvers, all).map((p) => p.id).sort()).toEqual(["hg", "sm"]);
  });
});

describe("names", () => {
  it("matches a name, another name, or a name with its town", () => {
    expect(byName(all, "harbor grill")?.id).toBe("hg");
    expect(byName(all, "The Bowl")?.id).toBe("db");
    const other: Place = { id: "hg2", name: "Harbor Grill", kind: "restaurant", parent: "bv" };
    expect(byName([...all, other], "Harbor Grill, Beverly")?.id).toBe("hg2");
    expect(byName([...all, other], "Harbor Grill, Danvers MA")?.id).toBe("hg");
    expect(byName(all, "Nowhere")).toBeNull();
  });
  it("finds places in text as whole words; a town only after in, at, to, from or near", () => {
    expect(inText(all, "Dinner at Harbor Grill with Sam").map((p) => p.id)).toEqual(["hg"]);
    expect(inText(all, "Grabbed lunch in Danvers").map((p) => p.id)).toEqual(["dv"]);
    expect(inText(all, "Danvers schools meeting").map((p) => p.id)).toEqual([]);
    expect(inText(all, "Harbor Grillers club").map((p) => p.id)).toEqual([]);
    expect(inText(all, "back to the bowl? no, The Bowl").map((p) => p.id)).toEqual(["db"]);
  });
  it("guesses a kind from a name", () => {
    expect(kindFromName("Harbor Grill")).toBe("restaurant");
    expect(kindFromName("Starbucks Coffee")).toBe("cafe");
    expect(kindFromName("First Baptist Church")).toBe("church");
    expect(kindFromName("Endicott Park")).toBe("park");
    expect(kindFromName("Smith's")).toBe("other");
  });
});

describe("distances", () => {
  it("measures and words a distance", () => {
    expect(Math.round(distM(grill, church))).toBeGreaterThan(400);
    expect(Math.round(distM(grill, church))).toBeLessThan(600);
    expect(fmtDist(9)).toBe("30 ft");
    expect(fmtDist(120)).toBe("390 ft");
    expect(fmtDist(650)).toBe("0.4 mi");
    expect(fmtDist(25000)).toBe("16 mi");
    expect(distM(grill, { lat: undefined, lng: undefined })).toBe(Infinity);
  });
  it("lists the owner's places near a point, nearest first, leaving out areas and far ones", () => {
    const n = near(all, { lat: 42.5752, lng: -70.9300 });
    expect(n.map((p) => p.id)).toEqual(["hg", "sm"]);
    expect(n[0].dist).toBeLessThan(30);
  });
});

describe("map links", () => {
  it("opens Apple Maps on Apple devices and Google Maps elsewhere", () => {
    expect(mapsLink(grill, true)).toBe("https://maps.apple.com/?q=Harbor+Grill&ll=42.5751%2C-70.9301");
    expect(mapsLink({ ...grill, gid: "ChIJx" }, false)).toContain("query_place_id=ChIJx");
    expect(directionsLink(grill, true)).toBe("https://maps.apple.com/?daddr=42.5751%2C-70.9301");
    expect(directionsLink({ id: "x", name: "Barn", address: "1 Main St" }, false)).toBe("https://www.google.com/maps/dir/?api=1&destination=1%20Main%20St");
  });
});

describe("a found place becomes records", () => {
  let n = 0;
  const mk = () => "new" + ++n;
  it("reuses the state and country and makes a new town once", () => {
    n = 0;
    const r = fromFound({ name: "Café Nero", kind: "cafe", town: "Salem", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "us", lat: 42.52, lng: -70.89, address: "1 Front St, Salem, MA", gid: "g1" }, all, mk, 5);
    expect(r.make.map((p) => [p.name, p.kind, p.parent])).toEqual([["Salem", "town", "ma"]]);
    expect(r.place).toMatchObject({ name: "Café Nero", kind: "cafe", parent: r.make[0].id, lat: 42.52, gid: "g1", src: "google" });
  });
  it("makes the whole chain when nothing is known", () => {
    n = 0;
    const r = fromFound({ name: "Le Bistro", kind: "restaurant", town: "Lyon", state: "Auvergne-Rhône-Alpes", country: "France", countryCode: "fr" }, [], mk, 5);
    expect(r.make.map((p) => p.kind)).toEqual(["country", "region", "town"]);
    expect(r.make[0].short).toBe("FR");
    expect(chain({ ...r.place }, [...r.make, r.place]).map((p) => p.name)).toEqual(["Lyon", "Auvergne-Rhône-Alpes", "France"]);
  });
  it("a found town the owner has is that town", () => {
    const r = fromFound({ name: "Danvers", kind: "town", state: "Massachusetts", country: "United States" }, all, mk, 5);
    expect(r.place.id).toBe("dv");
    expect(r.make).toEqual([]);
  });
  it("Find on the Map fills in an existing place and keeps its own kind", () => {
    const old: Place = { id: "pb", name: "Pizza Barn", kind: "restaurant" };
    const r = fromFound({ name: "Pizza Barn", kind: "other", town: "Danvers", state: "Massachusetts", country: "United States", lat: 42.57, lng: -70.95, address: "9 Elm St" }, [...all, old], mk, 7, old);
    expect(r.place).toMatchObject({ id: "pb", kind: "restaurant", parent: "dv", lat: 42.57, address: "9 Elm St", updated: 7 });
    expect(r.make).toEqual([]);
  });
  it("tells a found place the owner has from a new one", () => {
    expect(sameAs({ name: "Harbor Grill", kind: "restaurant", lat: 42.5752, lng: -70.9302 }, all)?.id).toBe("hg");
    expect(sameAs({ name: "Harbor Grill", kind: "restaurant", lat: 42.70, lng: -70.90 }, all)).toBeNull();
    expect(sameAs({ name: "x", kind: "other", gid: "g9" }, [...all, { id: "q", name: "Q", gid: "g9" }])?.id).toBe("q");
    expect(asFound(grill, all)).toMatchObject({ name: "Harbor Grill", town: "Danvers", state: "Massachusetts", stateShort: "MA" });
  });
});

describe("people and organizations", () => {
  it("reads where someone lives as a town", () => {
    expect(livesInTown("Danvers", danvers)).toBe(true);
    expect(livesInTown("Danvers, MA", danvers)).toBe(true);
    expect(livesInTown("danvers ma", danvers)).toBe(true);
    expect(livesInTown("Danversport Road, Salem", danvers)).toBe(false);
    expect(livesInTown("Danvers", grill)).toBe(false);
  });
  it("moves restaurants no one is linked to, and gives linked ones a place", () => {
    const orgs = [
      { id: "o1", name: "Gordon College", type: "College" },
      { id: "o2", name: "Pizza Barn", type: "Restaurant" },
      { id: "o3", name: "Harbor Grill", type: "restaurant" },
      { id: "o4", name: "Already Done", type: "Restaurant", place: "p1" },
    ];
    expect(orgsToPlaces(orgs, (id) => id === "o3")).toEqual({ move: ["o2"], keep: ["o3"] });
  });
  it("lists places for a prompt without areas", () => {
    expect(promptList(all)).toBe("Harbor Grill (restaurant, Danvers); St. Mary's (church, Danvers); Double Bowl (restaurant, Beverly)");
  });
});
