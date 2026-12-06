/*
  Picking from a pile of photos (an import from Apple Photos): group them by day or by the event they were taken during,
  keep the best one or two of each group, and suggest where each group goes. Pure and tested; `app.js` draws the review
  and does the saving (`photoImport`). No AI: "best" is the most detailed photo that isn't a screenshot, and two picks
  from one day are spread apart in time.
*/
export type Rule = "day" | "event" | "two" | "all";
export type Photo = { id: string; taken?: string; at?: string; bytes?: number; w?: number; h?: number; png?: boolean };
export type Ev = { id: string; date: string; time?: string; minutes?: number; text?: string };
export type Group = { key: string; day: string; eventId?: string; ids: string[]; picks: string[] };
export type Options = { skipScreens?: boolean; eventDaysOnly?: boolean };

/** "9:30 AM", "13:05" → minutes after midnight; null when there is no time */
export function minutesOf(t?: string | null): number | null {
  const m = String(t || "").match(/(\d{1,2}):(\d{2})\s*([AP])?\.?M?/i);
  if (!m) return null;
  let h = +m[1] % (m[3] ? 12 : 24);
  if (m[3] && /p/i.test(m[3])) h += 12;
  return h * 60 + +m[2];
}

const dayOf = (p: Photo) => String(p.taken || p.at || "").slice(0, 10);
const minOf = (p: Photo) => minutesOf(String(p.taken || p.at || "").slice(11, 16));
/** a screenshot: a PNG, or a photo with no camera date (screenshots and saved images carry none) */
export const isScreen = (p: Photo) => !!p.png || !p.taken;
const detail = (p: Photo) => (p.bytes || 0) + (p.w || 0) * (p.h || 0) / 10;

/** The event a photo was taken during: same day, from half an hour before it starts to half an hour after it ends
 *  (two hours when no length is known). Events without a time are never matched. */
export function eventFor(p: Photo, evs: Ev[]): Ev | undefined {
  const d = dayOf(p), m = minOf(p);
  if (m == null) return undefined;
  let best: Ev | undefined, gap = Infinity;
  for (const e of evs) {
    const s = e.date === d ? minutesOf(e.time) : null;
    if (s == null) continue;
    const end = s + (e.minutes || 120);
    if (m < s - 30 || m > end + 30) continue;
    const g = Math.abs(m - (s + end) / 2);
    if (g < gap) { gap = g; best = e; }
  }
  return best;
}

/** The best n of a group: most detailed first; a second pick at least an hour away from the first when there is one. */
export function pickBest(ps: Photo[], n: number): string[] {
  const order = ps.slice().sort((a, b) => Number(isScreen(a)) - Number(isScreen(b)) || detail(b) - detail(a));
  if (n >= ps.length) return ps.map((p) => p.id);
  const out: Photo[] = [];
  for (const p of order) {
    if (out.length >= n) break;
    const far = out.every((q) => Math.abs((minOf(p) ?? 0) - (minOf(q) ?? 0)) >= 60);
    if (far) out.push(p);
  }
  for (const p of order) { if (out.length >= n) break; if (!out.includes(p)) out.push(p); }
  return out.map((p) => p.id);
}

/** Groups in time order (newest day first), each with its picks and, when one fits, the event it belongs to. */
export function groupPhotos(photos: Photo[], evs: Ev[], rule: Rule, o: Options = {}): Group[] {
  const use = photos.filter((p) => dayOf(p) && !(o.skipScreens && isScreen(p)));
  const groups = new Map<string, { day: string; ps: Photo[]; votes: Record<string, number> }>();
  for (const p of use) {
    const d = dayOf(p), e = eventFor(p, evs);
    const key = rule === "event" && e ? "e:" + e.id : "d:" + d;
    const g = groups.get(key) || { day: d, ps: [], votes: {} };
    if (e) g.votes[e.id] = (g.votes[e.id] || 0) + 1; // a day's group goes to the event most of its photos were taken during
    g.ps.push(p);
    groups.set(key, g);
  }
  const daysWithEvents = new Set(evs.map((e) => e.date));
  const n = rule === "two" ? 2 : rule === "all" ? Infinity : 1;
  const out: Group[] = [];
  for (const [key, g] of groups) {
    if (o.eventDaysOnly && !daysWithEvents.has(g.day)) continue;
    const eventId = key.startsWith("e:") ? key.slice(2) : Object.entries(g.votes).sort((a, b) => b[1] - a[1])[0]?.[0];
    const ps = g.ps.slice().sort((a, b) => String(a.taken || a.at).localeCompare(String(b.taken || b.at)));
    out.push({ key, day: g.day, ...(eventId ? { eventId } : {}), ids: ps.map((p) => p.id), picks: pickBest(ps, n) });
  }
  return out.sort((a, b) => b.day.localeCompare(a.day) || a.key.localeCompare(b.key));
}

/** "Nov 6 to Dec 5" style range of the photos' days */
export function dayRange(photos: Photo[]): [string, string] | null {
  const ds = photos.map(dayOf).filter(Boolean).sort();
  return ds.length ? [ds[0], ds[ds.length - 1]] : null;
}
