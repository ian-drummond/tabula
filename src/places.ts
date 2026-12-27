/* Places (owner, 2026-12-08: "tracking places as objects that can be associated again with people and events and tasks and
   everything… this restaurant I'm at could have a location of Danvers and Massachusetts and work could have that as well and location
   should have types"; he okayed the mockups in project files places/ with "Proceed").

   A place is its own record (`places`): a name, a kind from src/kinds.ts (Restaurant, Church, Workplace… or Town, State, Country),
   the place it sits in (`parent`: a restaurant is in Danvers, Danvers is in Massachusetts), and optionally an address and a point on
   the map. Towns, states and countries are places too, so a town's page can gather everything in it.

   Links:
   - an item (task, event, note, document) lists its places in `places`; how strongly (Key or Mentioned) is kept in its `plink`, keyed
     by the place's id, like any other link (src/about.ts). An event's Key place is where it happens ("Where").
   - an organization has a place (`place` on the organization): work has a location too.
   - a person is linked to a place by name in `people` on the place; who lives in a town is read from where they live (src/ties.ts).
   A place named in text that isn't a record yet stays as words on the item (`whereText`) until the owner adds it.

   This module holds the decisions (labels, the chain of areas, matching, distances, map links, what a search result becomes, which
   organizations become places). app.js draws (window.tabulaPlaces, `PL` there); the Edge Function `places` does the looking up. */
import { isAreaKind, kindDef, kindLabel } from "./kinds";

export interface Place {
  id: string;
  name: string;
  kind?: string;
  /** the area it sits in: a town for a restaurant, a state for a town */
  parent?: string;
  address?: string;
  lat?: number;
  lng?: number;
  /** a state's or country's short name (MA, US) */
  short?: string;
  /** other names it goes by */
  akas?: string[];
  note?: string;
  /** people linked to it by the owner */
  people?: string[];
  /** where it was found: a Google place id, an OpenStreetMap id */
  gid?: string;
  osm?: string;
  src?: "google" | "osm" | "you" | "ai" | "org" | "glossary";
  created?: number;
  updated?: number;
  archivedAt?: number;
  [k: string]: unknown;
}

/** a place as a search finds it (the Edge Function's answer, or a place the owner already has) */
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
  /** meters from where the owner is, when known */
  dist?: number;
}

const clean = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const low = (s: unknown) => clean(s).toLowerCase();
const okNum = (n: unknown): n is number => typeof n === "number" && isFinite(n);

export const isArea = (p: Pick<Place, "kind"> | null | undefined): boolean => !!p && isAreaKind(p.kind);
export const hasPoint = (p: Pick<Place, "lat" | "lng"> | null | undefined): boolean => !!p && okNum(p.lat) && okNum(p.lng) && !(p.lat === 0 && p.lng === 0);
export const kindWord = (p: Pick<Place, "kind"> | null | undefined): string => (p && kindDef("place", p.kind) ? kindLabel("place", p.kind) : "Place");

/** what a place sits in, nearest first (Danvers, Massachusetts, United States); a loop or a missing parent ends it */
export function chain(p: Place | null | undefined, all: Place[]): Place[] {
  const out: Place[] = [];
  const by = new Map(all.map((x) => [x.id, x]));
  const seen = new Set<string>(p ? [p.id] : []);
  let cur = p && p.parent ? by.get(p.parent) : undefined;
  while (cur && !seen.has(cur.id) && out.length < 8) {
    out.push(cur);
    seen.add(cur.id);
    cur = cur.parent ? by.get(cur.parent) : undefined;
  }
  return out;
}

/** the town a place is in (itself when it is a town); else the nearest area above it */
export function townOf(p: Place | null | undefined, all: Place[]): Place | null {
  if (!p) return null;
  if (p.kind === "town") return p;
  const c = chain(p, all);
  return c.find((x) => x.kind === "town") || c[0] || null;
}

/** an area as people say it: "Danvers, MA" for a town in a state, "Massachusetts" for a state, the name for anything else */
export function areaLabel(a: Place | null | undefined, all: Place[]): string {
  if (!a) return "";
  if (a.kind === "town") {
    const st = chain(a, all).find((x) => x.kind === "region");
    return st ? a.name + ", " + (st.short || st.name) : a.name;
  }
  return a.name;
}

/** one quiet line about a place: "Restaurant · Danvers, MA"; for an area, what it is in ("Town · in Massachusetts") */
export function placeLine(p: Place, all: Place[]): string {
  const k = kindWord(p);
  if (isArea(p)) {
    const up = chain(p, all)[0];
    return up ? k + " · in " + up.name : k;
  }
  const t = townOf(p, all);
  return [k, t ? areaLabel(t, all) : ""].filter(Boolean).join(" · ");
}

/** everything inside an area, at any depth (a state holds its towns and their places) */
export function inside(area: Place, all: Place[]): Place[] {
  const kids = new Map<string, Place[]>();
  all.forEach((x) => { if (x.parent) (kids.get(x.parent) || kids.set(x.parent, []).get(x.parent)!).push(x); });
  const out: Place[] = [];
  const seen = new Set<string>([area.id]);
  const walk = (id: string) => (kids.get(id) || []).forEach((x) => { if (seen.has(x.id)) return; seen.add(x.id); out.push(x); walk(x.id); });
  walk(area.id);
  return out;
}

/** the names a place is known by */
const namesOf = (p: Place): string[] => [p.name, ...(Array.isArray(p.akas) ? p.akas : [])].map(clean).filter(Boolean);

/** the place with this name (or another name it goes by), any case. "Harbor Grill, Danvers" also reads the town after the comma, so
 *  two places with one name in different towns are told apart. A place over an area of the same name (Gordon College, not a town). */
export function byName(all: Place[], name: unknown): Place | null {
  const raw = clean(name);
  if (!raw) return null;
  const live = all.filter((p) => !p.archivedAt);
  const hit = (n: string) => live.filter((p) => namesOf(p).some((x) => x.toLowerCase() === n.toLowerCase()));
  let L = hit(raw);
  if (!L.length && raw.includes(",")) {
    const [head, ...rest] = raw.split(",");
    const town = low(rest.join(",").replace(/\b[A-Z]{2}\b\s*$/, ""));
    L = hit(clean(head));
    const inTown = L.filter((p) => { const t = townOf(p, all); return !!t && !!town && (low(t.name) === town || town.startsWith(low(t.name))); });
    if (inTown.length) L = inTown;
  }
  if (!L.length) return null;
  return L.find((p) => !isArea(p)) || L[0];
}

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** places a text names, as whole words. A town, state or country counts only after "in", "at", "to", "from" or "near" (Danvers in
 *  "dinner in Danvers"), since an area's name is often an ordinary word or part of another name. Longest names first, so "Harbor
 *  Grill" wins over a place called "Harbor". */
export function inText(all: Place[], text: unknown): Place[] {
  const t = String(text ?? "");
  if (!t.trim()) return [];
  const out: Place[] = [];
  const taken: [number, number][] = [];
  const names = all.filter((p) => !p.archivedAt).flatMap((p) => namesOf(p).filter((n) => n.length >= 3).map((n) => ({ p, n })));
  names.sort((a, b) => b.n.length - a.n.length);
  for (const { p, n } of names) {
    if (out.includes(p)) continue;
    const re = new RegExp((isArea(p) ? "\\b(?:in|at|to|from|near)\\s+" : "(?<![\\p{L}\\p{N}])") + "(" + reEsc(n).replace(/\s+/g, "\\s+") + ")(?![\\p{L}\\p{N}])", "giu");
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const s = m.index + m[0].length - m[1].length, e = m.index + m[0].length;
      if (taken.some(([a, b]) => s < b && e > a)) continue;
      taken.push([s, e]);
      out.push(p);
      break;
    }
  }
  return out;
}

/* ---------- distances ---------- */

/** meters between two points (haversine) */
export function distM(a: { lat?: number; lng?: number }, b: { lat?: number; lng?: number }): number {
  if (!hasPoint(a) || !hasPoint(b)) return Infinity;
  const R = 6371000, rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat! - a.lat!), dLng = rad(b.lng! - a.lng!);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat!)) * Math.cos(rad(b.lat!)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** a distance as the owner reads it (US units): "30 ft", "400 ft", "0.4 mi", "12 mi" */
export function fmtDist(m: number): string {
  if (!isFinite(m)) return "";
  const ft = m * 3.28084;
  if (ft < 1000) return Math.max(10, Math.round(ft / 10) * 10) + " ft";
  const mi = m / 1609.344;
  return (mi < 10 ? mi.toFixed(1) : String(Math.round(mi))) + " mi";
}
/** the owner's places near a point, nearest first (areas left out) */
export function near(all: Place[], at: { lat: number; lng: number }, within = 1500, max = 6): (Place & { dist: number })[] {
  return all
    .filter((p) => !p.archivedAt && !isArea(p) && hasPoint(p))
    .map((p) => ({ ...p, dist: distM(p, at) }))
    .filter((p) => p.dist <= within)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, max);
}

/* ---------- maps ---------- */

/** a link that opens the place in the phone's or computer's maps: Apple Maps on Apple devices, Google Maps elsewhere */
export function mapsLink(p: Place, apple: boolean): string {
  const q = [p.name, isArea(p) ? "" : clean(p.address)].filter(Boolean).join(", ");
  if (apple) {
    const a = new URLSearchParams({ q: p.name });
    if (hasPoint(p)) a.set("ll", p.lat + "," + p.lng);
    else if (p.address) a.set("address", clean(p.address));
    return "https://maps.apple.com/?" + a.toString();
  }
  const g = new URLSearchParams({ api: "1", query: hasPoint(p) && !q ? p.lat + "," + p.lng : q || p.lat + "," + p.lng });
  if (p.gid) g.set("query_place_id", p.gid);
  return "https://www.google.com/maps/search/?" + g.toString();
}
/** directions to it, in the same app */
export function directionsLink(p: Place, apple: boolean): string {
  const to = hasPoint(p) ? p.lat + "," + p.lng : clean(p.address) || p.name;
  return apple ? "https://maps.apple.com/?daddr=" + encodeURIComponent(to) : "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(to);
}

/* ---------- what a search result becomes ---------- */

/** Turns a found place into the records to save: the areas it sits in that the owner doesn't have yet (country, state, town, made
 *  with `mkId`), and the place itself (or, for a found town or state, that area). Areas the owner has are matched by name under the
 *  same parent, so Danvers is made once. `into` updates an existing place instead of making one (Find on the Map). */
export function fromFound(f: Found, all: Place[], mkId: () => string, now: number, into?: Place): { place: Place; make: Place[] } {
  const make: Place[] = [];
  const pool = () => [...all, ...make];
  const area = (name: string | undefined, kind: string, parent: string | undefined, short?: string): string | undefined => {
    const n = clean(name);
    if (!n) return parent;
    const have = pool().find((p) => p.kind === kind && !p.archivedAt && (low(p.name) === low(n) || (!!short && low(p.short) === low(short))) && (!parent || !p.parent || p.parent === parent));
    if (have) return have.id;
    const p: Place = { id: mkId(), name: n, kind, created: now, src: "you" };
    if (parent) p.parent = parent;
    if (short) p.short = clean(short).slice(0, 6);
    make.push(p);
    return p.id;
  };
  const kind = kindDef("place", f.kind) ? f.kind : "other";
  const country = kind === "country" ? undefined : area(f.country, "country", undefined, f.countryCode ? f.countryCode.toUpperCase() : undefined);
  const state = kind === "country" || kind === "region" ? country : area(f.state, "region", country, f.stateShort);
  const town = isAreaKind(kind) ? state : area(f.town, "town", state);
  const parent = kind === "country" ? undefined : kind === "region" ? country : kind === "town" ? state : town;
  /* a found area the owner already has is that area, not a second one */
  if (isAreaKind(kind) && !into) {
    const have = all.find((p) => p.kind === kind && !p.archivedAt && low(p.name) === low(f.name) && (!parent || !p.parent || p.parent === parent));
    if (have) return { place: have, make };
  }
  const place: Place = into ? { ...into } : { id: mkId(), name: clean(f.name).slice(0, 120) || "Untitled place", created: now };
  if (!into || !into.kind || into.kind === "other") place.kind = kind;
  if (parent && parent !== place.id) place.parent = parent;
  if (f.address && !isAreaKind(kind)) place.address = clean(f.address).slice(0, 200);
  if (okNum(f.lat) && okNum(f.lng)) { place.lat = +f.lat.toFixed(6); place.lng = +f.lng.toFixed(6); }
  if (f.gid) place.gid = f.gid;
  if (f.osm) place.osm = f.osm;
  if (kind === "region" && f.stateShort) place.short = clean(f.stateShort).slice(0, 6);
  if (kind === "country" && f.countryCode) place.short = f.countryCode.toUpperCase();
  if (!into) place.src = f.gid ? "google" : f.osm ? "osm" : "you";
  place.updated = now;
  return { place, make };
}

/** the owner's place as a Found, so search results can list it beside new ones */
export function asFound(p: Place, all: Place[]): Found {
  const t = townOf(p, all), st = chain(p, all).find((x) => x.kind === "region");
  return { name: p.name, kind: p.kind || "other", address: p.address, lat: p.lat, lng: p.lng, town: t && t !== p ? t.name : undefined, state: st ? st.name : undefined, stateShort: st ? st.short : undefined };
}

/** A found place the owner already has: the same Google or OpenStreetMap id, or the same name within about 150 m (or the same name
 *  and town when neither has a point). Search lists those once, as the owner's. */
export function sameAs(f: Found, all: Place[]): Place | null {
  return (
    all.find((p) => !p.archivedAt && ((!!f.gid && p.gid === f.gid) || (!!f.osm && p.osm === f.osm))) ||
    all.find((p) => {
      if (p.archivedAt || low(p.name) !== low(f.name)) return false;
      if (hasPoint(p) && okNum(f.lat) && okNum(f.lng)) return distM(p, f) < 150;
      const t = townOf(p, all);
      return !f.town || !t || low(t.name) === low(f.town);
    }) ||
    null
  );
}

const STATES = new Map(
  ("Alabama AL,Alaska AK,Arizona AZ,Arkansas AR,California CA,Colorado CO,Connecticut CT,Delaware DE,Florida FL,Georgia GA,Hawaii HI,Idaho ID," +
    "Illinois IL,Indiana IN,Iowa IA,Kansas KS,Kentucky KY,Louisiana LA,Maine ME,Maryland MD,Massachusetts MA,Michigan MI,Minnesota MN," +
    "Mississippi MS,Missouri MO,Montana MT,Nebraska NE,Nevada NV,New Hampshire NH,New Jersey NJ,New Mexico NM,New York NY,North Carolina NC," +
    "North Dakota ND,Ohio OH,Oklahoma OK,Oregon OR,Pennsylvania PA,Rhode Island RI,South Carolina SC,South Dakota SD,Tennessee TN,Texas TX," +
    "Utah UT,Vermont VT,Virginia VA,Washington WA,West Virginia WV,Wisconsin WI,Wyoming WY").split(",").map((x): [string, string] => [x.slice(0, -3).toLowerCase(), x.slice(-2)]),
);
const COUNTRIES = new Set(
  ("united states,canada,mexico,england,scotland,ireland,wales,united kingdom,france,germany,italy,spain,portugal,greece,austria,switzerland,belgium," +
    "netherlands,denmark,norway,sweden,finland,iceland,poland,hungary,croatia,turkey,egypt,israel,morocco,kenya,south africa,india,china,japan," +
    "south korea,thailand,vietnam,singapore,indonesia,philippines,australia,new zealand,brazil,argentina,peru,colombia,costa rica,cuba,jamaica,bahamas," +
    "puerto rico,guatemala,honduras,ukraine,russia").split(","),
);
/** "region" for a US state (by name, or by its two capital letters), "country" for a country, else "" */
export function areaKindOf(name: unknown): "region" | "country" | "" {
  const n = clean(name);
  if (STATES.has(low(n)) || (/^[A-Z]{2}$/.test(n) && [...STATES.values()].includes(n))) return "region";
  return COUNTRIES.has(low(n)) ? "country" : "";
}
/** the area of the owner's that a text means by "Florida" or "FL" */
export function areaNamed(all: Place[], name: unknown): Place | null {
  const n = clean(name), full = /^[A-Z]{2}$/.test(n) ? [...STATES].find(([, s]) => s === n)?.[0] || n : n;
  return byName(all, full) || all.find((p) => !p.archivedAt && isArea(p) && !!p.short && p.short === n) || null;
}

/** The kind a name suggests, when nothing else says (a place added by name, or read from text): "Harbor Grill" is a restaurant. */
export function kindFromName(name: unknown): string {
  const t = low(name), area = areaKindOf(name);
  if (area) return area;
  if (/\b(grill|restaurant|pizza|pizzeria|diner|bistro|kitchen|tavern|steakhouse|sushi|taqueria|bbq|burger|trattoria|ristorante|chophouse|eatery|noodle|ramen|thai|deli)\b/.test(t)) return "restaurant";
  if (/\b(caf[eé]|coffee|bakery|bar|pub|brewery|brewing|taproom|lounge|tea house|donuts?)\b/.test(t)) return "cafe";
  if (/\b(church|chapel|cathedral|parish|synagogue|temple|mosque|congregation|ministries)\b/.test(t)) return "church";
  if (/\b(school|college|university|academy|campus|elementary|high school|middle school|preschool)\b/.test(t)) return "school";
  if (/\b(hospital|clinic|medical|dental|dentist|pediatrics|urgent care|pharmacy|health)\b/.test(t)) return "medical";
  if (/\b(park|beach|trail|reservation|woods|forest|pond|lake|farm|garden|playground|field)\b/.test(t)) return "park";
  if (/\b(theat(?:er|re)|stadium|arena|museum|hall|center|centre|cinema|gallery|zoo|club)\b/.test(t)) return "venue";
  if (/\b(hotel|inn|motel|lodge|resort|airbnb|b&b)\b/.test(t)) return "lodging";
  if (/\b(office|hq|headquarters|cowork\w*)\b/.test(t)) return "workplace";
  if (/\b(store|shop|market|mall|salon|barber|bank|garage|auto|hardware|supermarket|pharmacy|outlet)\b/.test(t)) return "shop";
  return "other";
}

/* ---------- people ---------- */

/** whether where someone lives (their town, as written: "Danvers", "Danvers, MA", "Danvers MA") is this town */
export function livesInTown(lives: unknown, town: Place): boolean {
  const l = low(lives).replace(/[.]/g, "");
  if (!l || town.kind !== "town") return false;
  const n = low(town.name);
  return l === n || l.startsWith(n + ",") || l.startsWith(n + " ") && l.length <= n.length + 4;
}

/* ---------- organizations that are really places ---------- */

/** Which organizations become places (owner, 2026-12-08: restaurants and shops are places; organizations stay for groups you belong
 *  to or work for). A restaurant no one is linked to becomes a place and the organization goes; one people are linked to (someone
 *  works there) stays an organization and gets a place of its own. A shop has no organization type, so only Restaurant moves. */
export function orgsToPlaces(orgs: { id: string; name?: string; type?: string; place?: string }[], linked: (id: string) => boolean): { move: string[]; keep: string[] } {
  const move: string[] = [], keep: string[] = [];
  for (const o of orgs) {
    if (o.place || !clean(o.name)) continue;
    if (!/^restaurants?$/i.test(clean(o.type))) continue;
    (linked(o.id) ? keep : move).push(o.id);
  }
  return { move, keep };
}

/* ---------- prompts ---------- */

/** the owner's places for an AI prompt, one short entry each: "Harbor Grill (restaurant, Danvers)" */
export function promptList(all: Place[], max = 150): string {
  return all
    .filter((p) => !p.archivedAt && !isArea(p))
    .slice(0, max)
    .map((p) => { const t = townOf(p, all); return p.name + " (" + (p.kind || "place") + (t ? ", " + t.name : "") + ")"; })
    .join("; ");
}
