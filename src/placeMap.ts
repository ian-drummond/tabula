/* Maps on a place's page, a town's page and the Places page (src/places.ts; mockups in project files places/). app.js writes a
   placeholder, `<div class="pmap" data-map='{"key":…,"pins":[…]}'>`, and this module draws it with Leaflet, which is loaded only when a
   page first shows a map. The tiles are OpenStreetMap's, drawn in greys by the stylesheet (the owner's taste: neutral greys and one
   accent), with the chosen pin in the accent and the rest grey. A tap on a pin sends `tabula:mappin` with the place's id; app.js
   decides what it does (select it on the Places page, open it elsewhere).

   Pages are redrawn often (live sync). A map whose placeholder comes back with the same key and the same pins is moved into the new
   page as it is, so it doesn't flicker or reload its tiles. */
import type * as Leaflet from "leaflet";

export type Pin = { id: string; lat: number; lng: number; label?: string; on?: boolean };
export type MapSpec = { key?: string; pins: Pin[]; zoom?: number; me?: { lat: number; lng: number } | null; still?: boolean };

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const PIN = '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 29s9-9.5 9-16A9 9 0 0 0 3 13c0 6.5 9 16 9 16z" fill="currentColor"/><circle cx="12" cy="12.5" r="3.6" fill="var(--surface)"/></svg>';

let L: typeof Leaflet | null = null;
let loading: Promise<typeof Leaflet> | null = null;
async function lib(): Promise<typeof Leaflet> {
  if (L) return L;
  if (!loading) loading = Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]).then(([m]) => (L = ((m as unknown as { default?: typeof Leaflet }).default || m) as typeof Leaflet));
  return loading;
}

type Drawn = { el: HTMLElement; spec: string; map: Leaflet.Map };
const drawn = new Map<string, Drawn>();

/** the spec a placeholder carries, cleaned: only pins with a real point */
export function readSpec(raw: string | null | undefined): MapSpec | null {
  try {
    const o = JSON.parse(String(raw || "")) as MapSpec;
    const pins = (Array.isArray(o.pins) ? o.pins : []).filter((p) => p && typeof p.lat === "number" && typeof p.lng === "number" && isFinite(p.lat) && isFinite(p.lng) && !(p.lat === 0 && p.lng === 0));
    if (!pins.length && !o.me) return null;
    return { ...o, pins };
  } catch {
    return null;
  }
}

/** the view a set of pins needs: one pin (or only "me") at a street-level zoom, several fitted with some room */
export function viewOf(spec: MapSpec): { center: [number, number]; zoom: number } | { bounds: [[number, number], [number, number]] } {
  const pts = [...spec.pins.map((p) => [p.lat, p.lng] as [number, number]), ...(spec.me ? [[spec.me.lat, spec.me.lng] as [number, number]] : [])];
  if (pts.length === 1 || pts.every((p) => p[0] === pts[0][0] && p[1] === pts[0][1])) return { center: pts[0], zoom: spec.zoom || 15 };
  const lats = pts.map((p) => p[0]), lngs = pts.map((p) => p[1]);
  return { bounds: [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]] };
}

async function draw(el: HTMLElement) {
  const raw = el.dataset.map || "";
  const spec = readSpec(raw);
  el.dataset.drawn = "1";
  if (!spec) { el.classList.add("pmap-none"); return; }
  const key = spec.key || "";
  const had = key ? drawn.get(key) : undefined;
  if (had && had.spec === raw && had.el !== el && !had.el.isConnected) {
    /* the same map as before: move it into the redrawn page */
    had.el.className = el.className;
    el.replaceWith(had.el);
    had.map.invalidateSize();
    return;
  }
  if (had && !had.el.isConnected) { had.map.remove(); drawn.delete(key); }
  const Lf = await lib();
  if (!el.isConnected) return;
  const map = Lf.map(el, { zoomControl: !spec.still, attributionControl: true, scrollWheelZoom: false, dragging: !spec.still, touchZoom: !spec.still, doubleClickZoom: !spec.still, boxZoom: false, keyboard: !spec.still });
  map.attributionControl.setPrefix(false);
  Lf.tileLayer(TILES, { maxZoom: 19, attribution: ATTR, crossOrigin: true }).addTo(map);
  for (const p of spec.pins) {
    const icon = Lf.divIcon({ className: "pmpin" + (p.on ? " on" : ""), html: PIN, iconSize: p.on ? [26, 33] : [20, 25], iconAnchor: p.on ? [13, 32] : [10, 24] });
    const m = Lf.marker([p.lat, p.lng], { icon, title: p.label || "", keyboard: true, zIndexOffset: p.on ? 1000 : 0 }).addTo(map);
    if (p.label) m.bindTooltip(p.label, { direction: "top", offset: [0, p.on ? -30 : -22], className: "pmtip" });
    m.on("click", () => el.dispatchEvent(new CustomEvent("tabula:mappin", { bubbles: true, detail: { id: p.id } })));
  }
  if (spec.me) Lf.circleMarker([spec.me.lat, spec.me.lng], { radius: 6, className: "pmme", weight: 2 }).addTo(map);
  const v = viewOf(spec);
  if ("bounds" in v) map.fitBounds(v.bounds, { padding: [28, 28], maxZoom: 16 });
  else map.setView(v.center, v.zoom);
  if (key) drawn.set(key, { el, spec: raw, map });
}

/** draw every map placeholder now in the page, and any added later */
export function installMaps() {
  const scan = () => document.querySelectorAll<HTMLElement>(".pmap[data-map]:not([data-drawn])").forEach((el) => { void draw(el); });
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
}
