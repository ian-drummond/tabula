/*
  Task reminders, on the app's side. A task's reminder is `remindAt`: one moment, in milliseconds since 1970, so it means the same
  instant on every device and on the server (supabase/functions/push sends it; supabase/functions/_shared/remind.ts decides when).
  Here: reading and writing it through a datetime-local field, the quick picks under that field, and how it reads in a task's
  details ("Today at 3:00 PM").
*/
const pad = (n: number) => String(n).padStart(2, "0");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MORNING_HOUR = 9, EVENING_HOUR = 18;

export const validRemind = (v: unknown): v is number => typeof v === "number" && isFinite(v) && v > 0;

/** A moment as the value of an <input type="datetime-local"> in this device's time zone. */
export function toLocalInput(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** A datetime-local value (or "YYYY-MM-DD HH:MM") as a moment; anything else is null. */
export function fromLocalInput(s: unknown): number | null {
  const m = typeof s === "string" && /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(s.trim());
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return isNaN(d.getTime()) ? null : d.getTime();
}

const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function clock(d: Date): string {
  const h = d.getHours(), m = d.getMinutes();
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
}

/** "Today at 3:00 PM", "Tomorrow at 9:00 AM", "Tue, Dec 9 at 9:00 AM" (with the year when it isn't this year). */
export function remindLabel(ms: number, now = Date.now()): string {
  const d = new Date(ms), n = new Date(now);
  const t = new Date(n); t.setDate(t.getDate() + 1);
  const y = new Date(n); y.setDate(y.getDate() - 1);
  const day = ymd(d);
  const dayW = day === ymd(n) ? "Today" : day === ymd(t) ? "Tomorrow" : day === ymd(y) ? "Yesterday"
    : `${WD[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}${d.getFullYear() !== n.getFullYear() ? ", " + d.getFullYear() : ""}`;
  return `${dayW} at ${clock(d)}`;
}

export type Pick = { v: string; label: string; at: number };

/** The quick picks under the field: In 1 Hour, This Evening (before 5 PM), Tomorrow Morning, and the due day's morning when it
    is after tomorrow. `due` is the task's due day (YYYY-MM-DD), if any. */
export function quickPicks(now = Date.now(), due?: string | null): Pick[] {
  const n = new Date(now), out: Pick[] = [];
  const at = (days: number, h: number) => { const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + days, h, 0); return d.getTime(); };
  const hour = new Date(now + 3600e3); hour.setSeconds(0, 0); if (hour.getMinutes() % 5) hour.setMinutes(hour.getMinutes() + 5 - (hour.getMinutes() % 5));
  out.push({ v: "hour", label: "In 1 Hour", at: hour.getTime() });
  if (n.getHours() < EVENING_HOUR - 1) out.push({ v: "evening", label: "This Evening", at: at(0, EVENING_HOUR) });
  out.push({ v: "tomorrow", label: "Tomorrow Morning", at: at(1, MORNING_HOUR) });
  if (due && /^\d{4}-\d\d-\d\d$/.test(due)) {
    const [a, b, c] = due.split("-").map(Number), dd = new Date(a, b - 1, c, MORNING_HOUR, 0).getTime();
    if (dd > at(1, MORNING_HOUR)) out.push({ v: "due", label: "Due Day Morning", at: dd });
  }
  return out;
}

/** The moment a quick pick stands for, or null. */
export function pickAt(v: string, now = Date.now(), due?: string | null): number | null {
  return quickPicks(now, due).find((p) => p.v === v)?.at ?? null;
}

/** The app icon's badge: open tasks overdue or due today, given the first day each task's due covers (dates.ts dueFrom), so a week or month task counts like the Due today list. */
export function badgeFor(days: (string | null | undefined)[], today: string): number {
  return days.filter((d) => !!d && d <= today).length;
}

/** The row's pill: the time when it is today, "Tomorrow", else the day ("Wed, Dec 9"). */
export function remindShort(ms: number, now = Date.now()): string {
  const d = new Date(ms), n = new Date(now), t = new Date(n); t.setDate(t.getDate() + 1);
  if (ymd(d) === ymd(n)) return clock(d);
  if (ymd(d) === ymd(t)) return "Tomorrow";
  return `${WD[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}${d.getFullYear() !== n.getFullYear() ? ", " + d.getFullYear() : ""}`;
}

/** Is the reminder still to come (worth a pill on the row)? */
export const pending = (v: unknown, now = Date.now()): v is number => validRemind(v) && v > now;
