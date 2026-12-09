// Looking up places: what the `places` Edge Function asks Google or OpenStreetMap, and how their answers become one shape (`Found`,
// the same as src/places.ts). No I/O here, so vitest tests it; the function only fetches.
//
// Google (when the owner has added GOOGLE_MAPS_KEY): Places API (New) Text Search for words, Nearby Search for "You're near", and
// the Geocoding API for a dropped pin. OpenStreetMap otherwise: Nominatim for words and a dropped pin, Overpass for what is nearby.

export interface Found {
  name: string;
  kind: string;
  address?: string;
  lat?: number;
  lng?: number;
  town?: string;
  state?: string;
  stateShort?: string;
  country?: string;
  countryCode?: string;
  gid?: string;
  osm?: string;
  dist?: number;
}

const s = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const num = (v: unknown): number | undefined => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return isFinite(n) ? n : undefined;
};

/* ---------- kinds: what each service calls a place, as one of the app's place kinds (src/kinds.ts) ---------- */

const G_KIND: [RegExp, string][] = [
  [/^(locality|postal_town|sublocality(_level_\d)?|neighborhood|administrative_area_level_3)$/, "town"],
  [/^administrative_area_level_1$/, "region"],
  [/^country$/, "country"],
  [/(^|_)(restaurant|meal_takeaway|meal_delivery|food_court|diner|steak_house|pizza|sandwich_shop)($|_)/, "restaurant"],
  [/^(cafe|coffee_shop|bar|pub|wine_bar|night_club|bakery|tea_house|brewery|cafeteria|ice_cream_shop|dessert_shop|donut_shop|juice_shop)$/, "cafe"],
  [/^(church|place_of_worship|synagogue|mosque|hindu_temple|buddhist_temple)$/, "church"],
  [/^(school|primary_school|secondary_school|university|preschool|school_district)$/, "school"],
  [/^(hospital|doctor|dentist|dental_clinic|pharmacy|drugstore|physiotherapist|medical_lab|health|chiropractor|veterinary_care|wellness_center)$/, "medical"],
  [/^(park|national_park|state_park|hiking_area|campground|beach|playground|dog_park|garden|botanical_garden|marina|ski_resort|golf_course)$/, "park"],
  [/^(stadium|arena|movie_theater|performing_arts_theater|museum|event_venue|concert_hall|art_gallery|bowling_alley|zoo|aquarium|amusement_park|library|community_center|convention_center|banquet_hall|wedding_venue|cultural_center|sports_complex|tourist_attraction)$/, "venue"],
  [/^(lodging|hotel|motel|bed_and_breakfast|inn|resort_hotel|guest_house|hostel|campground)$/, "lodging"],
  [/^(corporate_office|coworking_space|business_center)$/, "workplace"],
  [/(^|_)(store|shop|market|mall|salon|bank|gas_station|car_repair|car_dealer|hair_care|beauty_salon|gym|fitness_center|laundry|florist|post_office|supermarket|grocery_store|hardware_store|pharmacy|real_estate_agency|insurance_agency|lawyer|accounting|travel_agency)($|_)/, "shop"],
];
/** a Google place's kind from its primary type, then its other types */
export function googleKind(primary: unknown, types: unknown): string {
  const list = [s(primary), ...(Array.isArray(types) ? types.map(s) : [])].filter(Boolean);
  for (const t of list) for (const [re, k] of G_KIND) if (re.test(t)) return k;
  return "other";
}

/** an OpenStreetMap feature's kind from its tags (Overpass) or its category and type (Nominatim) */
export function osmKind(tags: Record<string, unknown>): string {
  const t = (k: string) => s(tags[k]).toLowerCase();
  const amenity = t("amenity"), shop = t("shop"), leisure = t("leisure"), tourism = t("tourism"), place = t("place"), office = t("office"), boundary = t("boundary");
  if (["restaurant", "fast_food", "food_court", "ice_cream"].includes(amenity)) return amenity === "ice_cream" ? "cafe" : "restaurant";
  if (["cafe", "bar", "pub", "biergarten", "nightclub"].includes(amenity)) return "cafe";
  if (amenity === "place_of_worship") return "church";
  if (["school", "college", "university", "kindergarten"].includes(amenity)) return "school";
  if (["hospital", "clinic", "doctors", "dentist", "pharmacy", "veterinary"].includes(amenity)) return "medical";
  if (["theatre", "cinema", "arts_centre", "library", "community_centre", "events_venue", "conference_centre"].includes(amenity)) return "venue";
  if (["park", "nature_reserve", "playground", "garden", "dog_park", "beach_resort", "golf_course", "marina"].includes(leisure) || t("natural") === "beach") return "park";
  if (["stadium", "sports_centre", "ice_rink", "bowling_alley"].includes(leisure)) return "venue";
  if (["hotel", "motel", "guest_house", "hostel", "apartment", "chalet", "camp_site"].includes(tourism)) return tourism === "camp_site" ? "park" : "lodging";
  if (["museum", "zoo", "theme_park", "aquarium", "gallery", "attraction"].includes(tourism)) return "venue";
  if (["city", "town", "village", "hamlet", "suburb", "borough", "neighbourhood", "quarter"].includes(place)) return "town";
  if (place === "state" || place === "province") return "region";
  if (place === "country") return "country";
  if (boundary === "administrative") {
    const lvl = num(tags.admin_level);
    if (lvl === 2) return "country";
    if (lvl === 4) return "region";
    if (lvl !== undefined && lvl >= 6) return "town";
  }
  if (office) return "workplace";
  if (shop || ["bank", "fuel", "post_office", "car_wash", "marketplace"].includes(amenity)) return "shop";
  return "other";
}

/* ---------- Google ---------- */

export const GOOGLE_FIELDS = ["id", "displayName", "formattedAddress", "location", "types", "primaryType", "addressComponents"];
/** the field mask for Text Search and Nearby Search (each field is read from `places.`) */
export const googleMask = () => GOOGLE_FIELDS.map((f) => "places." + f).join(",");

/** Text Search: words, biased toward where the owner is when that is known */
export function googleSearchBody(q: string, at?: { lat: number; lng: number }): Record<string, unknown> {
  const b: Record<string, unknown> = { textQuery: s(q).slice(0, 200), maxResultCount: 8, languageCode: "en" };
  if (at) b.locationBias = { circle: { center: { latitude: at.lat, longitude: at.lng }, radius: 20000 } };
  return b;
}
/** Nearby Search: what is around a point, nearest first */
export function googleNearbyBody(at: { lat: number; lng: number }, radius = 150): Record<string, unknown> {
  return { maxResultCount: 10, rankPreference: "DISTANCE", languageCode: "en", locationRestriction: { circle: { center: { latitude: at.lat, longitude: at.lng }, radius } } };
}

type GComp = { longText?: string; shortText?: string; long_name?: string; short_name?: string; types?: string[] };
function fromComponents(cs: unknown): Pick<Found, "town" | "state" | "stateShort" | "country" | "countryCode"> {
  const L = (Array.isArray(cs) ? cs : []) as GComp[];
  const find = (...ts: string[]) => { for (const t of ts) { const c = L.find((x) => (x.types || []).includes(t)); if (c) return c; } return null; };
  const long = (c: GComp | null) => s(c && (c.longText ?? c.long_name));
  const short = (c: GComp | null) => s(c && (c.shortText ?? c.short_name));
  const town = find("locality", "postal_town", "sublocality", "administrative_area_level_3", "neighborhood");
  const st = find("administrative_area_level_1"), co = find("country");
  const out: Pick<Found, "town" | "state" | "stateShort" | "country" | "countryCode"> = {};
  if (long(town)) out.town = long(town);
  if (long(st)) { out.state = long(st); if (short(st) && short(st) !== long(st)) out.stateShort = short(st); }
  if (long(co)) { out.country = long(co); if (short(co)) out.countryCode = short(co).toUpperCase(); }
  return out;
}

/** one place from Places API (New) */
export function fromGoogle(p: unknown): Found | null {
  const x = (p && typeof p === "object" ? p : {}) as Record<string, any>;
  const name = s(x.displayName && x.displayName.text);
  if (!name) return null;
  const f: Found = { name, kind: googleKind(x.primaryType, x.types), ...fromComponents(x.addressComponents) };
  const lat = num(x.location && x.location.latitude), lng = num(x.location && x.location.longitude);
  if (lat !== undefined && lng !== undefined) { f.lat = lat; f.lng = lng; }
  if (s(x.formattedAddress)) f.address = s(x.formattedAddress);
  if (s(x.id)) f.gid = s(x.id);
  if (f.kind === "town" && f.town && f.town !== name) f.name = f.town;
  return f;
}

/** a dropped pin from the Geocoding API: the street address there, as a plain place in its town */
export function fromGeocode(r: unknown): Found | null {
  const x = (r && typeof r === "object" ? r : {}) as Record<string, any>;
  const L = Array.isArray(x.results) ? x.results : [x];
  const best = L.find((z: any) => (z.types || []).some((t: string) => t === "street_address" || t === "premise" || t === "establishment")) || L[0];
  if (!best || !best.geometry) return null;
  const c = fromComponents(best.address_components);
  const addr = s(best.formatted_address);
  const f: Found = { name: addr.split(",")[0] || c.town || "Dropped pin", kind: "other", address: addr || undefined, ...c };
  const lat = num(best.geometry.location && best.geometry.location.lat), lng = num(best.geometry.location && best.geometry.location.lng);
  if (lat !== undefined && lng !== undefined) { f.lat = lat; f.lng = lng; }
  if (s(best.place_id)) f.gid = s(best.place_id);
  return f;
}

/* ---------- OpenStreetMap ---------- */

/** what the services ask an app to send: its name, never the owner's details */
export const OSM_AGENT = "SecondThoughts/1.0 (personal planner)";

export function nominatimSearchUrl(q: string, at?: { lat: number; lng: number }): string {
  const u = new URLSearchParams({ q: s(q).slice(0, 200), format: "jsonv2", addressdetails: "1", limit: "8", "accept-language": "en" });
  if (at) u.set("viewbox", [at.lng - 0.3, at.lat + 0.3, at.lng + 0.3, at.lat - 0.3].map((n) => n.toFixed(4)).join(","));
  return "https://nominatim.openstreetmap.org/search?" + u.toString();
}
export function nominatimReverseUrl(at: { lat: number; lng: number }): string {
  return "https://nominatim.openstreetmap.org/reverse?" + new URLSearchParams({ lat: String(at.lat), lon: String(at.lng), format: "jsonv2", addressdetails: "1", zoom: "18", "accept-language": "en" }).toString();
}
/** one result from Nominatim (search or reverse) */
export function fromNominatim(r: unknown): Found | null {
  const x = (r && typeof r === "object" ? r : {}) as Record<string, any>;
  const a = (x.address || {}) as Record<string, string>;
  const kind = osmKind({ [s(x.category)]: x.type, ...(x.category === "boundary" ? { admin_level: x.place_rank >= 16 ? 8 : x.place_rank >= 8 ? 4 : 2 } : {}) });
  const town = s(a.city || a.town || a.village || a.hamlet || a.suburb || a.municipality);
  const iso = s(a["ISO3166-2-lvl4"]);
  const name = s(x.name) || (kind === "town" ? town : "") || s(x.display_name).split(",")[0];
  if (!name) return null;
  const f: Found = { name, kind };
  const street = [s(a.house_number), s(a.road)].filter(Boolean).join(" ");
  const addr = [street, town, [s(a.state), s(a.postcode)].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  if (addr && kind !== "town" && kind !== "region" && kind !== "country") f.address = addr;
  if (town) f.town = town;
  if (s(a.state)) f.state = s(a.state);
  if (/^[A-Z]{2}-[A-Z0-9]{1,3}$/.test(iso)) f.stateShort = iso.split("-")[1];
  if (s(a.country)) f.country = s(a.country);
  if (s(a.country_code)) f.countryCode = s(a.country_code).toUpperCase();
  const lat = num(x.lat), lng = num(x.lon);
  if (lat !== undefined && lng !== undefined) { f.lat = lat; f.lng = lng; }
  if (x.osm_type && x.osm_id) f.osm = s(x.osm_type).charAt(0) + s(x.osm_id);
  return f;
}

/** Overpass: named shops, places to eat, churches, schools, parks and the like within `radius` meters */
export function overpassQuery(at: { lat: number; lng: number }, radius = 150): string {
  const around = `(around:${Math.round(radius)},${at.lat.toFixed(6)},${at.lng.toFixed(6)})`;
  return `[out:json][timeout:10];(nwr${around}[name][amenity];nwr${around}[name][shop];nwr${around}[name][leisure];nwr${around}[name][tourism];nwr${around}[name][office];);out center 25;`;
}
/** one element from Overpass */
export function fromOverpass(el: unknown): Found | null {
  const x = (el && typeof el === "object" ? el : {}) as Record<string, any>;
  const t = (x.tags || {}) as Record<string, string>;
  const name = s(t.name);
  if (!name) return null;
  const f: Found = { name, kind: osmKind(t) };
  const lat = num(x.lat ?? (x.center && x.center.lat)), lng = num(x.lon ?? (x.center && x.center.lon));
  if (lat !== undefined && lng !== undefined) { f.lat = lat; f.lng = lng; }
  const street = [s(t["addr:housenumber"]), s(t["addr:street"])].filter(Boolean).join(" ");
  const addr = [street, s(t["addr:city"]), s(t["addr:state"])].filter(Boolean).join(", ");
  if (addr) f.address = addr;
  if (s(t["addr:city"])) f.town = s(t["addr:city"]);
  if (x.type && x.id) f.osm = s(x.type).charAt(0) + s(x.id);
  return f;
}

/* ---------- together ---------- */

/** meters between two points */
export function distM(a: { lat?: number; lng?: number }, b: { lat?: number; lng?: number }): number {
  if (a.lat === undefined || a.lng === undefined || b.lat === undefined || b.lng === undefined) return Infinity;
  const R = 6371000, rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** one list: no two with the same name within about 60 m, each with its distance from `at` when known; nearest first when `byDist`
 *  (what is nearby), else in the service's order (a search's best match first) */
export function tidy(L: (Found | null)[], at?: { lat: number; lng: number }, max = 10, byDist = true): Found[] {
  const out: Found[] = [];
  for (const f of L) {
    if (!f) continue;
    if (out.some((o) => o.name.toLowerCase() === f.name.toLowerCase() && (distM(o, f) < 60 || (o.lat === undefined && f.lat === undefined)))) continue;
    if (at) { const d = distM(at, f); if (isFinite(d)) f.dist = Math.round(d); }
    out.push(f);
  }
  if (at && byDist) out.sort((a, b) => (a.dist ?? Infinity) - (b.dist ?? Infinity));
  return out.slice(0, max);
}

/** a point the function accepts */
export function okPoint(lat: unknown, lng: unknown): { lat: number; lng: number } | null {
  const a = num(lat), b = num(lng);
  return a !== undefined && b !== undefined && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0) ? { lat: a, lng: b } : null;
}
