// Small helpers the whole legacy app leans on: day strings ("2026-12-06"), dates written for people, and a few text helpers.
// Moved out of public/legacy/app.js unchanged in behaviour; the legacy app reads it as `window.tabulaBasics` (`BX` in app.js).

export const WDN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A local date → "YYYY-MM-DD". */
export function ymd(d: Date): string {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/** Today in the device's time zone, as "YYYY-MM-DD". */
export function today(): string {
  return ymd(new Date());
}
/** "YYYY-MM-DD" → local midnight of that day. */
export function pd(s: string): Date {
  const [a, b, c] = s.split("-").map(Number);
  return new Date(a, b - 1, c);
}
export function addDays(s: string, n: number): string {
  const d = pd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
/** The Sunday that starts the day's week. */
export function weekStart(s: string): string {
  const d = pd(s);
  d.setDate(d.getDate() - d.getDay());
  return ymd(d);
}
/** Week of the year, counting weeks from the Sunday on or before January 1. */
export function weekNo(s: string): number {
  const d = pd(s),
    j = new Date(d.getFullYear(), 0, 1);
  const st = new Date(j);
  st.setDate(j.getDate() - j.getDay());
  return Math.floor((d.getTime() - st.getTime()) / 604800000) + 1;
}

/** ", 2025" when the date isn't in this year, else "". */
export const yrSfx = (d: Date): string => (d.getFullYear() !== new Date().getFullYear() ? ", " + d.getFullYear() : "");
/** "Monday, Nov 9" (with the year when it isn't this year). */
export function longDate(s: string): string {
  const d = pd(s);
  return WDL[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate() + yrSfx(d);
}
/** "Mon, Nov 9"; anything that isn't a day string comes back as text. */
export function shortDate(s: unknown): string {
  if (!/^\d{4}-\d\d-\d\d/.test(String(s || ""))) return String(s || "");
  const d = pd(String(s).slice(0, 10));
  return WDN[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate() + yrSfx(d);
}
/** Today, Tomorrow, Yesterday, a weekday within the next week, else shortDate. */
export function rel(s: string): string {
  if (!s) return "";
  const t = today(),
    n = Math.round((pd(s).getTime() - pd(t).getTime()) / 86400000);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n > 1 && n < 7) return WDN[pd(s).getDay()];
  return shortDate(s);
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Safe to put in HTML text or a quoted attribute. */
export function esc(s: unknown): string {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC[c]);
}
/** A new id: the prefix, the time in base 36 and four random characters. */
export function uid(p: string): string {
  return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
/** "Lunch with Mom!" → "lunch-with-mom", at most 40 characters, "x" when nothing is left. */
export function slug(s: unknown): string {
  return (
    String(s)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "x"
  );
}
/** A steady hue (0–359) for a name, for avatar colours. */
export function hue(s: unknown): number {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
/** "Priya Shah" → "PS", "Dan" → "D". */
export function initials(n: unknown): string {
  const p = String(n).trim().split(/\s+/);
  return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
