// What each day held, for the calendars that show a day at a glance (docs/product/plan-day-calendar.md): the Month grid,
// the Year in days, and the photo strips on a person's timeline. This module only decides which items and photos belong
// to a day, how full the day was (a level from 0 to 3) and which photo stands for it; the legacy app draws them.

export interface DAItem {
  id: string;
  kind?: string;
  date?: string;
  main?: boolean;
  mainGuess?: boolean;
  mainNo?: boolean;
  [k: string]: unknown;
}

export interface DAImg {
  id: string;
  /** when the photo was taken, from the camera (ISO, local time first); older photos have none */
  taken?: string;
  /** when it was added (app.js `localIso()`) */
  at?: string;
  created?: number;
  parent?: string;
  links?: string[];
  people?: string[];
  [k: string]: unknown;
}

export interface DayInfo {
  day: string;
  /** how much happened: items plus photos */
  n: number;
  /** 0 nothing, 1 quiet, 2 ordinary, 3 full, relative to the other days in the range */
  level: 0 | 1 | 2 | 3;
  items: DAItem[];
  photos: DAImg[];
  /** the day's main event (confirmed before guessed), if any */
  main?: DAItem;
  /** the photo that stands for the day */
  cover?: DAImg;
}

export interface DayOptions {
  /** first and last day, "YYYY-MM-DD", both included */
  from: string;
  to: string;
  /** the day an item sits on (app.js `tday`); defaults to its date */
  dayOf?: (it: DAItem) => string;
  /** the day of the item a photo is attached to, for photos with no taken date */
  parentDay?: (id: string) => string;
  /** photos that never stand for a day, such as profile photos and tag pictures */
  skipImg?: (m: DAImg) => boolean;
  /** the photo of an item (app.js `keyImg`), so a main event's own photo covers its day */
  coverOf?: (it: DAItem) => DAImg | null | undefined;
}

const DAY = /^\d{4}-\d\d-\d\d/;
const pad = (n: number) => String(n).padStart(2, "0");
const localDay = (t: number) => {
  const d = new Date(t);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
};

/** the day a photo belongs to: when it was taken (the camera's local date), else the item it is attached to, else when it
 * was added */
export function photoDay(m: DAImg, parentDay?: string): string {
  if (m.taken && DAY.test(m.taken)) return m.taken.slice(0, 10);
  if (parentDay && DAY.test(parentDay)) return parentDay.slice(0, 10);
  if (m.at && DAY.test(String(m.at))) return String(m.at).slice(0, 10);
  if (typeof m.created === "number" && m.created > 0) return localDay(m.created);
  return "";
}

/** the cut-offs between quiet, ordinary and full days: thirds of the days that had anything */
export function thresholds(counts: number[]): [number, number] {
  const a = counts.filter((n) => n > 0).sort((x, y) => x - y);
  if (!a.length) return [0, 0];
  const at = (q: number) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
  return [at(1 / 3), at(2 / 3)];
}

export function levelOf(n: number, t: [number, number]): 0 | 1 | 2 | 3 {
  if (n <= 0) return 0;
  if (t[0] === t[1] && n === t[0]) return 2; // every day alike: show them as ordinary, not all quiet
  if (n < t[0]) return 1;
  if (n < t[1]) return 2;
  return 3;
}

/** every day from `from` to `to`, oldest first, with what it held */
export function buildDays(items: DAItem[], imgs: DAImg[], o: DayOptions): Map<string, DayInfo> {
  const out = new Map<string, DayInfo>();
  const [fy, fm, fd] = o.from.split("-").map(Number);
  for (let d = new Date(fy, fm - 1, fd); ; d.setDate(d.getDate() + 1)) {
    const k = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    if (k > o.to) break;
    out.set(k, { day: k, n: 0, level: 0, items: [], photos: [] });
  }
  const dayOf = o.dayOf || ((it: DAItem) => (DAY.test(String(it.date || "")) ? String(it.date).slice(0, 10) : ""));
  const seen = new Set<string>();
  for (const it of items) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    const e = out.get(dayOf(it));
    if (e) e.items.push(it);
  }
  for (const m of imgs) {
    if (o.skipImg && o.skipImg(m)) continue;
    const pd = !m.taken && m.parent && o.parentDay ? o.parentDay(m.parent) : "";
    const e = out.get(photoDay(m, pd));
    if (e) e.photos.push(m);
  }
  const takenAt = (m: DAImg) => String(m.taken || m.at || "") || String(m.created || "");
  for (const e of out.values()) {
    e.photos.sort((a, b) => takenAt(a).localeCompare(takenAt(b)));
    e.n = e.items.length + e.photos.length;
    const evs = e.items.filter((i) => i.kind === "event");
    e.main = evs.find((i) => i.main) || evs.find((i) => i.mainGuess && !i.mainNo);
    const own = e.main && o.coverOf ? o.coverOf(e.main) : null;
    e.cover = own || e.photos[0];
  }
  const t = thresholds([...out.values()].map((e) => e.n));
  for (const e of out.values()) e.level = levelOf(e.n, t);
  return out;
}
