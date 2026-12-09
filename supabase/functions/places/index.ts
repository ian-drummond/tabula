// Second Thoughts: look up places for the Where sheet and New Place (src/places.ts; owner, 2026-12-08). Only signed-in users can
// call it. Ops:
//   search  { q, lat?, lng? }  places and addresses matching words, near the owner when the point is given
//   nearby  { lat, lng }       named places within about 150 m, nearest first ("You're near")
//   reverse { lat, lng }       the address at a point (Drop a Pin Where I Am)
//   status  {}                 whether the Google key is set
// With the secret GOOGLE_MAPS_KEY (Places API (New) and Geocoding API enabled on it) it asks Google; without it, or when Google
// refuses, OpenStreetMap (Nominatim, Overpass). Building requests and reading answers lives in ../_shared/places.ts (tested).
// Replies are always 200 with { ok: true, via, results } or { ok: false, reason }, so the app can say why in plain words. Nothing
// about the owner is sent to either service: only the words typed or the point.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  fromGeocode, fromGoogle, fromNominatim, fromOverpass, googleMask, googleNearbyBody, googleSearchBody, nominatimReverseUrl,
  nominatimSearchUrl, okPoint, OSM_AGENT, overpassQuery, tidy, type Found,
} from "../_shared/places.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const T = 8000;

class Refused extends Error {}

async function getJson(url: string, init: RequestInit = {}): Promise<any> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(T) });
  if (r.status === 401 || r.status === 403) { await r.body?.cancel().catch(() => {}); throw new Refused("status_" + r.status); }
  if (!r.ok) { await r.body?.cancel().catch(() => {}); throw new Error("status_" + r.status); }
  return r.json();
}

/* ---------- Google ---------- */
async function gPlaces(key: string, path: "searchText" | "searchNearby", body: Record<string, unknown>): Promise<Found[]> {
  const j = await getJson("https://places.googleapis.com/v1/places:" + path, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": googleMask() },
    body: JSON.stringify(body),
  });
  if (j && j.error) throw new Refused(String(j.error.status || j.error.message || "refused"));
  return (Array.isArray(j.places) ? j.places : []).map(fromGoogle).filter(Boolean) as Found[];
}
async function gReverse(key: string, at: { lat: number; lng: number }): Promise<Found[]> {
  const j = await getJson("https://maps.googleapis.com/maps/api/geocode/json?" + new URLSearchParams({ latlng: at.lat + "," + at.lng, key, language: "en" }));
  if (j && (j.status === "REQUEST_DENIED" || j.status === "OVER_DAILY_LIMIT")) throw new Refused(String(j.status));
  const f = fromGeocode(j);
  return f ? [f] : [];
}

/* ---------- OpenStreetMap ---------- */
const osmHead = { "user-agent": OSM_AGENT, accept: "application/json" };
async function oSearch(q: string, at?: { lat: number; lng: number }): Promise<Found[]> {
  const j = await getJson(nominatimSearchUrl(q, at), { headers: osmHead });
  return (Array.isArray(j) ? j : []).map(fromNominatim).filter(Boolean) as Found[];
}
async function oReverse(at: { lat: number; lng: number }): Promise<Found[]> {
  const f = fromNominatim(await getJson(nominatimReverseUrl(at), { headers: osmHead }));
  return f ? [f] : [];
}
async function oNearby(at: { lat: number; lng: number }): Promise<Found[]> {
  const j = await getJson("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { ...osmHead, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: overpassQuery(at, 150) }).toString(),
  });
  return (Array.isArray(j.elements) ? j.elements : []).map(fromOverpass).filter(Boolean) as Found[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(jwt);
    if (!u?.user?.id) return json({ error: "not signed in" }, 401);
    const body = await req.json().catch(() => ({}));
    const op = String(body.op || "");
    const key = (Deno.env.get("GOOGLE_MAPS_KEY") || "").trim();
    if (op === "status") return json({ ok: true, google: !!key });
    const at = okPoint(body.lat, body.lng) || undefined;
    const q = String(body.q || "").trim().slice(0, 200);
    if (op === "search" && !q) return json({ ok: true, via: key ? "google" : "osm", results: [] });
    if ((op === "nearby" || op === "reverse") && !at) return json({ ok: false, reason: "no_point" });
    if (!["search", "nearby", "reverse"].includes(op)) return json({ ok: false, reason: "unknown_op" });

    let via: "google" | "osm" = "osm", warn = "";
    let results: Found[] = [];
    if (key) {
      try {
        results = op === "search" ? await gPlaces(key, "searchText", googleSearchBody(q, at))
          : op === "nearby" ? await gPlaces(key, "searchNearby", googleNearbyBody(at!, 150))
          : await gReverse(key, at!);
        via = "google";
      } catch (e) {
        /* a key Google refuses (an API not enabled, billing off) still gets an answer: OpenStreetMap's, with a word why */
        if (!(e instanceof Refused)) return json({ ok: false, reason: (e as Error).name === "TimeoutError" ? "timeout" : "network" });
        warn = "google_refused";
      }
    }
    if (via === "osm") {
      try {
        results = op === "search" ? await oSearch(q, at) : op === "nearby" ? await oNearby(at!) : await oReverse(at!);
      } catch (e) {
        return json({ ok: false, reason: (e as Error).name === "TimeoutError" ? "timeout" : "network", warn: warn || undefined });
      }
    }
    return json({ ok: true, via, warn: warn || undefined, results: tidy(results, at, op === "search" ? 8 : 10, op !== "search") });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}
