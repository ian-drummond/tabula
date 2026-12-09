import { describe, expect, it } from "vitest";
import {
  fromGeocode, fromGoogle, fromNominatim, fromOverpass, googleKind, googleMask, googleNearbyBody, googleSearchBody, nominatimSearchUrl,
  okPoint, osmKind, overpassQuery, tidy,
} from "./places";

describe("kinds from each service", () => {
  it("reads Google types", () => {
    expect(googleKind("italian_restaurant", [])).toBe("restaurant");
    expect(googleKind("", ["coffee_shop", "food"])).toBe("cafe");
    expect(googleKind("church", ["place_of_worship"])).toBe("church");
    expect(googleKind("locality", ["political"])).toBe("town");
    expect(googleKind("administrative_area_level_1", [])).toBe("region");
    expect(googleKind("hardware_store", [])).toBe("shop");
    expect(googleKind("", ["point_of_interest"])).toBe("other");
  });
  it("reads OpenStreetMap tags", () => {
    expect(osmKind({ amenity: "restaurant" })).toBe("restaurant");
    expect(osmKind({ amenity: "pub" })).toBe("cafe");
    expect(osmKind({ amenity: "place_of_worship", religion: "christian" })).toBe("church");
    expect(osmKind({ leisure: "park" })).toBe("park");
    expect(osmKind({ place: "town" })).toBe("town");
    expect(osmKind({ boundary: "administrative", admin_level: 4 })).toBe("region");
    expect(osmKind({ shop: "bakery" })).toBe("shop");
    expect(osmKind({ office: "company" })).toBe("workplace");
  });
});

describe("Google", () => {
  it("asks for the fields it reads, and for what is near", () => {
    expect(googleMask()).toBe("places.id,places.displayName,places.formattedAddress,places.location,places.types,places.primaryType,places.addressComponents");
    expect(googleSearchBody(" Harbor  Grill ", { lat: 42.5, lng: -70.9 })).toMatchObject({ textQuery: "Harbor Grill", locationBias: { circle: { center: { latitude: 42.5, longitude: -70.9 } } } });
    expect(googleNearbyBody({ lat: 1, lng: 2 })).toMatchObject({ rankPreference: "DISTANCE", locationRestriction: { circle: { radius: 150 } } });
  });
  it("reads a place with its town, state and country", () => {
    const f = fromGoogle({
      id: "ChIJ1", displayName: { text: "Harbor Grill" }, formattedAddress: "142 Water St, Danvers, MA 01923, USA",
      location: { latitude: 42.5751, longitude: -70.9301 }, primaryType: "seafood_restaurant", types: ["restaurant", "food"],
      addressComponents: [
        { longText: "Danvers", shortText: "Danvers", types: ["locality", "political"] },
        { longText: "Massachusetts", shortText: "MA", types: ["administrative_area_level_1", "political"] },
        { longText: "United States", shortText: "US", types: ["country", "political"] },
      ],
    });
    expect(f).toEqual({ name: "Harbor Grill", kind: "restaurant", town: "Danvers", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", lat: 42.5751, lng: -70.9301, address: "142 Water St, Danvers, MA 01923, USA", gid: "ChIJ1" });
    expect(fromGoogle({ displayName: {} })).toBeNull();
  });
  it("reads a dropped pin's street address", () => {
    const f = fromGeocode({ status: "OK", results: [
      { types: ["plus_code"], formatted_address: "H3G2+X5", geometry: { location: { lat: 1, lng: 1 } }, address_components: [] },
      { types: ["street_address"], place_id: "g2", formatted_address: "12 Elm St, Topsfield, MA 01983, USA", geometry: { location: { lat: 42.63, lng: -70.95 } },
        address_components: [{ long_name: "Topsfield", short_name: "Topsfield", types: ["locality"] }, { long_name: "Massachusetts", short_name: "MA", types: ["administrative_area_level_1"] }] },
    ] });
    expect(f).toMatchObject({ name: "12 Elm St", kind: "other", town: "Topsfield", stateShort: "MA", lat: 42.63, gid: "g2" });
  });
});

describe("OpenStreetMap", () => {
  it("builds a search near the owner", () => {
    const u = new URL(nominatimSearchUrl("Harbor Grill", { lat: 42.5, lng: -70.9 }));
    expect(u.searchParams.get("q")).toBe("Harbor Grill");
    expect(u.searchParams.get("viewbox")).toBe("-71.2000,42.8000,-70.6000,42.2000");
    expect(overpassQuery({ lat: 42.5, lng: -70.9 })).toContain("(around:150,42.500000,-70.900000)[name][amenity]");
  });
  it("reads a Nominatim result", () => {
    const f = fromNominatim({ osm_type: "node", osm_id: 77, lat: "42.57", lon: "-70.93", category: "amenity", type: "restaurant", name: "Harbor Grill",
      address: { house_number: "142", road: "Water Street", town: "Danvers", state: "Massachusetts", "ISO3166-2-lvl4": "US-MA", postcode: "01923", country: "United States", country_code: "us" } });
    expect(f).toEqual({ name: "Harbor Grill", kind: "restaurant", address: "142 Water Street, Danvers, Massachusetts 01923", town: "Danvers", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", lat: 42.57, lng: -70.93, osm: "n77" });
    const t = fromNominatim({ category: "boundary", type: "administrative", place_rank: 16, name: "Danvers", address: { town: "Danvers", state: "Massachusetts" }, lat: "42.5", lon: "-70.9" });
    expect(t).toMatchObject({ name: "Danvers", kind: "town" });
    expect(t?.address).toBeUndefined();
  });
  it("reads an Overpass element", () => {
    expect(fromOverpass({ type: "way", id: 5, center: { lat: 42.58, lon: -70.93 }, tags: { name: "St. Mary's", amenity: "place_of_worship", "addr:city": "Danvers" } }))
      .toEqual({ name: "St. Mary's", kind: "church", lat: 42.58, lng: -70.93, town: "Danvers", address: "Danvers", osm: "w5" });
    expect(fromOverpass({ tags: { amenity: "bench" } })).toBeNull();
  });
});

describe("one tidy list", () => {
  it("drops repeats, adds distances and sorts what is nearby", () => {
    const at = { lat: 42.5751, lng: -70.9301 };
    const L = tidy([
      { name: "Far Cafe", kind: "cafe", lat: 42.5790, lng: -70.9330 },
      null,
      { name: "Harbor Grill", kind: "restaurant", lat: 42.5751, lng: -70.9302 },
      { name: "harbor grill", kind: "restaurant", lat: 42.5752, lng: -70.9302 },
    ], at);
    expect(L.map((f) => f.name)).toEqual(["Harbor Grill", "Far Cafe"]);
    expect(L[0].dist).toBeLessThan(20);
    expect(tidy([{ name: "B", kind: "x", lat: 42.6, lng: -70.9 }, { name: "A", kind: "x", lat: 42.5751, lng: -70.9301 }], at, 8, false).map((f) => f.name)).toEqual(["B", "A"]);
  });
  it("accepts only real points", () => {
    expect(okPoint("42.5", -70.9)).toEqual({ lat: 42.5, lng: -70.9 });
    expect(okPoint(0, 0)).toBeNull();
    expect(okPoint(95, 10)).toBeNull();
    expect(okPoint("x", 1)).toBeNull();
  });
});
