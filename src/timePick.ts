/* The event time picker (owner, 2026-12-08: "the time picker is not very good either on desktop or mobile… I kinda like that I
   can type it so let's keep that… a quick tap with even increments… tap and slide something to easily indicate a time in round
   numbers").

   Any <input data-tpick> (an event's Time) keeps its text box, so typing "2:30pm-4" still works, and gets a picker:
   - an hour grid in three rows (Morning 6–11, Afternoon 12–5, Evening 6–11): a tap sets the start on the hour; pressing one hour
     and sliding to another sets the range across them, the way you draw an event on a calendar;
   - a minutes row (:00 :15 :30 :45) for the start, which keeps the length;
   - a length row (30m, 1h, 1h30, 2h, 3h) that sets the end from the start; tapping the lit one takes the end off;
   - All Day and Clear.
   On a desktop it drops under the box while the box keeps focus (typing updates it, a pick writes into the box). On a phone a tap
   on the box opens it as a sheet (Cancel · Time · Done) with its own text box at the top, so the keyboard only comes up when you
   tap that. Whatever is picked is written in the app's own form ("2:00 PM – 3:30 PM", see src/eventTime.ts) and handed over by
   firing input and change on the box, so the code that saves the box is unchanged. The look reuses the menu and segmented styles. */

import { normRange, normTime, timeMin, fmtMin } from "./eventTime";
import { fmtMinutes } from "./dates";

/* ---------- pure helpers (tested) ---------- */

export type Pick = { start: number | null; end: number | null; allDay: boolean };

/** The hour grid: three rows of six hours (24-hour numbers). */
export const ROWS: { label: string; hours: number[] }[] = [
  { label: "Morning", hours: [6, 7, 8, 9, 10, 11] },
  { label: "Afternoon", hours: [12, 13, 14, 15, 16, 17] },
  { label: "Evening", hours: [18, 19, 20, 21, 22, 23] },
];
export const MINUTES = [0, 15, 30, 45];
export const LENGTHS = [30, 60, 90, 120, 180];

/** What a time box says, as minutes after midnight: "2-3:30pm" → 840 and 930; "all day"; nothing readable → all null. */
export function readPick(s: unknown): Pick {
  const t = normRange(s);
  if (normTime(t) === "all day") return { start: null, end: null, allDay: true };
  const [a, b] = t.split(" – ");
  const start = timeMin(a), end0 = b ? timeMin(b) : null;
  if (start === null || start < 0) return { start: null, end: null, allDay: false };
  let end = end0 !== null && end0 >= 0 ? end0 : null;
  if (end !== null && end <= start) end += 1440; // runs past midnight
  return { start, end, allDay: false };
}

/** The text written into the box, in the app's form: "2:00 PM – 3:30 PM", "all day", or "". */
export function writePick(p: Pick): string {
  if (p.allDay) return "all day";
  if (p.start === null) return "";
  return p.end !== null && p.end > p.start ? fmtMin(p.start) + " – " + fmtMin(p.end) : fmtMin(p.start);
}

/** The big line at the top: "2:00 – 3:30 PM" when both are in the same half of the day, else both in full. */
export function showPick(p: Pick): string {
  if (p.allDay) return "All day";
  if (p.start === null) return "No time";
  if (p.end === null || p.end <= p.start) return fmtMin(p.start);
  const a = fmtMin(p.start), b = fmtMin(p.end);
  const sameHalf = p.end - p.start < 720 && a.slice(-2) === b.slice(-2) && Math.floor(p.start / 720) === Math.floor(p.end / 720);
  return (sameHalf ? a.slice(0, -3) : a) + " – " + b;
}

/** The length of a range ("1h30"), or "" when there is no end. */
export function lengthOf(p: Pick): number | null {
  return p.start !== null && p.end !== null && p.end > p.start ? p.end - p.start : null;
}
export const lengthText = (p: Pick): string => { const l = lengthOf(p); return l ? fmtMinutes(l) : ""; };

/** Tap or slide on the hour grid, from hour `a` to hour `b`: a tap keeps the length there was; a slide covers both hours. */
export function hourPick(p: Pick, a: number, b: number): Pick {
  if (a === b) {
    const len = lengthOf(p);
    return { start: a * 60, end: len ? a * 60 + len : null, allDay: false };
  }
  return { start: Math.min(a, b) * 60, end: (Math.max(a, b) + 1) * 60, allDay: false };
}

/** Minutes past the hour for the start; the length stays. */
export function minutePick(p: Pick, m: number): Pick {
  if (p.start === null) return p;
  const start = Math.floor(p.start / 60) * 60 + m, len = lengthOf(p);
  return { start, end: len ? start + len : null, allDay: false };
}

/** A length from the start; the same length again takes the end off. */
export function lengthPick(p: Pick, len: number): Pick {
  if (p.start === null) return p;
  return { start: p.start, end: lengthOf(p) === len ? null : p.start + len, allDay: false };
}

/** Which grid hours are lit: the start's hour is "on", the rest of the range "in". */
export function hourState(p: Pick, h: number): "on" | "in" | "" {
  if (p.start === null) return "";
  const s = Math.floor(p.start / 60);
  if (h === s) return "on";
  if (p.end !== null && h * 60 > p.start && h * 60 < p.end) return "in";
  return "";
}

/* ---------- the picker ---------- */

type Open = {
  inp: HTMLInputElement;
  box: HTMLDivElement;
  scrim: HTMLDivElement | null;
  sheet: boolean;
  p: Pick;
  before: string;
  find: () => HTMLInputElement | null;
};
let cur: Open | null = null;
let drag: { from: number; to: number; base: Pick } | null = null;

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const h12 = (h: number) => String(h % 12 || 12);

function body(o: Open, p: Pick): string {
  const len = lengthOf(p), sm = p.start === null ? -1 : p.start % 60;
  const grid = ROWS.map(r => `<div class="tp-row"><span class="tp-lbl">${r.label}</span><div class="tp-hours">${r.hours
    .map(h => { const st = hourState(p, h); return `<button type="button" class="tp-h${st ? " " + st : ""}" data-h="${h}" aria-pressed="${st === "on"}" aria-label="${h12(h)} ${h < 12 ? "AM" : "PM"}">${h12(h)}</button>`; })
    .join("")}</div></div>`).join("");
  const off = p.start === null ? " disabled" : "";
  const mins = MINUTES.map(m => `<button type="button" data-m="${m}" class="${sm === m ? "on" : ""}"${off}>:${String(m).padStart(2, "0")}</button>`).join("");
  const lens = LENGTHS.map(l => `<button type="button" data-l="${l}" class="${len === l ? "on" : ""}"${off}>${fmtMinutes(l)}</button>`).join("");
  return `${o.sheet ? `<div class="tp-nav"><button type="button" class="lnk" data-tp="cancel">Cancel</button><b>Time</b><button type="button" class="lnk tp-done" data-tp="done">Done</button></div>
    <input class="tp-type" data-tp-type value="${esc(writePick(p))}" placeholder="Type a time, like 2:30pm-4" aria-label="Type a time" autocomplete="off" enterkeyhint="done">` : ""}
    <div class="tp-read"><b>${esc(showPick(p))}</b><span>${esc(len ? fmtMinutes(len) : p.start !== null ? "Slide across hours to set an end" : "Tap an hour, or slide across a few")}</span></div>
    <div class="tp-grid" data-tp-grid>${grid}</div>
    <div class="tp-line"><span class="tp-lbl">Minutes</span><span class="qb segq tp-seg">${mins}</span></div>
    <div class="tp-line"><span class="tp-lbl">Length</span><span class="qb segq tp-seg">${lens}</span></div>
    <div class="tp-foot"><button type="button" class="lnk${p.allDay ? " on" : ""}" data-tp="allday">All Day</button><button type="button" class="lnk mu" data-tp="clear">Clear</button>${o.sheet ? "" : `<span class="sp"></span><button type="button" class="pri" data-tp="done">Done</button>`}</div>`;
}

function paint(o: Open, p = o.p): void {
  const typed = o.box.querySelector("[data-tp-type]") as HTMLInputElement | null;
  const keep = typed && document.activeElement === typed ? typed.value : null;
  o.box.innerHTML = body(o, p);
  if (keep !== null) { const t = o.box.querySelector("[data-tp-type]") as HTMLInputElement; t.value = keep; t.focus(); }
  if (!o.sheet) place(o);
}

function place(o: Open): void {
  const r = o.inp.getBoundingClientRect(), m = o.box, vv = window.visualViewport, vh = vv ? vv.height + vv.offsetTop : innerHeight;
  const w = m.offsetWidth || 340, h = m.offsetHeight || 320;
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
  m.style.top = (vh - r.bottom - 8 >= h || r.top < h + 8 ? r.bottom + 4 : r.top - h - 4) + "px";
}

/** Set the pick; on a desktop the box shows it at once (input fires, change waits for close). */
function set(o: Open, p: Pick): void {
  o.p = p;
  if (!o.sheet) { o.inp.value = writePick(p); o.inp.dispatchEvent(new Event("input", { bubbles: true })); }
  else { const t = o.box.querySelector("[data-tp-type]") as HTMLInputElement | null; if (t && document.activeElement !== t) t.value = writePick(p); }
  paint(o);
}

export function closeTimePick(commit = true): void {
  const o = cur;
  if (!o) return;
  cur = null; drag = null;
  o.box.remove();
  o.scrim?.remove();
  if (!commit) return;
  const v = writePick(o.p), inp = o.inp.isConnected ? o.inp : o.find();
  if (!inp) return;
  if (o.sheet) {
    const typed = o.box.querySelector("[data-tp-type]") as HTMLInputElement | null;
    /* words typed in the sheet that aren't a clock time ("after lunch") are kept as typed, the way the box keeps them */
    const raw = typed ? typed.value.trim() : v, want = raw && !v ? raw : v;
    if (want === o.before) return;
    inp.value = want;
    inp.dispatchEvent(new Event("input", { bubbles: true }));
  } else if (inp.value.trim() === o.before) return;
  inp.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Find the same box again if the page was drawn anew while the picker was open. */
function finder(inp: HTMLInputElement): () => HTMLInputElement | null {
  const host = inp.closest("[data-xid],[data-pid],[data-mid]") as HTMLElement | null;
  const key = host ? [...host.attributes].find(a => /^data-(xid|pid|mid)$/.test(a.name)) : null;
  const id = inp.id;
  return () => (id ? document.getElementById(id) as HTMLInputElement | null
    : key ? document.querySelector(`[${key.name}="${CSS.escape(key.value)}"] input[data-tpick]`) : null);
}

function open(inp: HTMLInputElement, sheet: boolean): void {
  if (cur && cur.inp === inp) return;
  closeTimePick();
  const box = document.createElement("div");
  box.className = "tpick" + (sheet ? " tp-sheet" : " selmenu");
  box.setAttribute("data-tpick-box", "1");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Pick a time");
  let scrim: HTMLDivElement | null = null;
  if (sheet) {
    scrim = document.createElement("div");
    scrim.className = "tp-scrim";
    scrim.addEventListener("click", () => closeTimePick(false));
    document.body.appendChild(scrim);
    inp.blur();
  }
  document.body.appendChild(box);
  const o: Open = { inp, box, scrim, sheet, p: readPick(inp.value), before: inp.value.trim(), find: finder(inp) };
  cur = o;
  paint(o);
  wire(o);
}

function wire(o: Open): void {
  const m = o.box;
  /* a press in the picker never takes focus from the time box on a desktop */
  m.addEventListener("mousedown", e => { if (!(e.target as HTMLElement).closest("input")) e.preventDefault(); });
  m.addEventListener("click", e => {
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest("button") as HTMLButtonElement | null;
    if (!b || b.disabled || !cur) return;
    const c = cur;
    if (b.dataset.m) set(c, minutePick(c.p, +b.dataset.m));
    else if (b.dataset.l) set(c, lengthPick(c.p, +b.dataset.l));
    else if (b.dataset.tp === "allday") set(c, c.p.allDay ? { start: null, end: null, allDay: false } : { start: null, end: null, allDay: true });
    else if (b.dataset.tp === "clear") set(c, { start: null, end: null, allDay: false });
    else if (b.dataset.tp === "done") { const i = c.inp; closeTimePick(true); if (!c.sheet) i.blur(); }
    else if (b.dataset.tp === "cancel") closeTimePick(false);
  });
  /* the hour grid: press, slide, let go */
  const hourAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const h = el && el.closest && (el.closest("[data-h]") as HTMLElement | null);
    return h && m.contains(h) ? +(h.dataset.h || 0) : null;
  };
  m.addEventListener("pointerdown", e => {
    const h = (e.target as HTMLElement).closest("[data-h]") as HTMLElement | null;
    if (!h || !cur) return;
    e.preventDefault();
    const a = +(h.dataset.h || 0);
    drag = { from: a, to: a, base: cur.p };
    paint(cur, hourPick(drag.base, a, a));
  });
  m.addEventListener("pointermove", e => {
    if (!drag || !cur) return;
    const h = hourAt(e.clientX, e.clientY);
    if (h === null || h === drag.to) return;
    drag.to = h;
    paint(cur, hourPick(drag.base, drag.from, h));
  });
  const end = () => { if (!drag || !cur) return; const d = drag; drag = null; set(cur, hourPick(d.base, d.from, d.to)); };
  m.addEventListener("pointerup", end);
  m.addEventListener("pointercancel", () => { if (drag && cur) { const d = drag; drag = null; paint(cur, d.base); } });
  /* the sheet's own text box: what is typed shows in the grid as you go */
  m.addEventListener("input", e => {
    const t = e.target as HTMLInputElement;
    if (!t.matches("[data-tp-type]") || !cur) return;
    cur.p = readPick(t.value);
    paint(cur);
  });
  m.addEventListener("keydown", e => {
    if ((e.target as HTMLElement).matches("[data-tp-type]") && e.key === "Enter") { e.preventDefault(); closeTimePick(true); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeTimePick(false); }
  });
}

const isBox = (t: EventTarget | null): HTMLInputElement | null =>
  t instanceof HTMLInputElement && t.hasAttribute("data-tpick") && !t.disabled ? t : null;

let installed = false;
let touched: HTMLInputElement | null = null;
export function installTimePick(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  /* a finger on the box: keep the keyboard down (readonly before the focus that follows) and open the sheet on the tap */
  document.addEventListener("touchstart", e => {
    const i = isBox(e.target);
    if (i) { touched = i; i.readOnly = true; i.setAttribute("inputmode", "none"); }
  }, { capture: true, passive: true });
  document.addEventListener("click", e => {
    const i = isBox(e.target);
    if (i && touched === i) { e.preventDefault(); open(i, true); }
  }, true);
  document.addEventListener("focusin", e => {
    const i = isBox(e.target);
    if (!i || touched === i) return;
    if (i.readOnly) { i.readOnly = false; i.removeAttribute("inputmode"); }
    open(i, false);
  }, true);
  /* typing in the box moves the picker with it */
  document.addEventListener("input", e => {
    const i = isBox(e.target);
    if (i && cur && cur.inp === i && e.isTrusted) { cur.p = readPick(i.value); paint(cur); }
  }, true);
  document.addEventListener("keydown", e => {
    if (!cur || cur.sheet || e.target !== cur.inp) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cur.inp.value = cur.before; cur.p = readPick(cur.before); closeTimePick(false); }
    else if (e.key === "Enter" || e.key === "Tab") { if (e.key === "Enter") e.preventDefault(); const o = cur; o.p = readPick(o.inp.value); o.inp.value = writePick(o.p) || o.inp.value; closeTimePick(true); }
  }, true);
  /* the box's own change (typing, then leaving it) is what gets saved; the picker closes with it */
  document.addEventListener("change", e => { if (cur && !cur.sheet && e.target === cur.inp && e.isTrusted) cur.before = cur.inp.value.trim(); }, true);
  document.addEventListener("focusout", e => {
    if (cur && !cur.sheet && e.target === cur.inp) setTimeout(() => { if (cur && !cur.sheet && document.activeElement !== cur.inp) closeTimePick(true); }, 0);
  }, true);
  document.addEventListener("mousedown", e => {
    /* a click in a box that already has focus (after Enter or Escape) opens it again */
    const i = isBox(e.target);
    if (i && !cur && touched !== i && document.activeElement === i) { open(i, false); return; }
    if (cur && !cur.sheet && !(e.target as HTMLElement).closest?.("[data-tpick-box]") && e.target !== cur.inp) closeTimePick(true);
  }, true);
  window.addEventListener("scroll", e => { if (cur && !cur.sheet && !(e.target instanceof Element && e.target.closest("[data-tpick-box]"))) place(cur); }, true);
  window.addEventListener("resize", () => { if (cur && !cur.sheet) place(cur); });
}
