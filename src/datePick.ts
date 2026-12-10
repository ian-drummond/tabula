/* Dates you change where you read them (owner, 2026-12-10, on an event's Details sheet: "Make directly editable… Don't make me
   click Edit first. Make editing date a press and hold to scroll up and down through dates").

   Any element with `data-dpick` (a date shown as text in an item's read view, `expHtml` in app.js) carries the day it shows in
   `value` ("YYYY-MM-DD") and the field in `data-f`, and gets two gestures:
   - **Press and hold, then slide up or down**: the date runs a day per step under the finger (up is later, like a wheel), with a
     bubble above the finger saying the day; letting go saves it. A quick swipe without the hold still scrolls the page.
   - **A tap** opens the date wheel: on a phone a sheet (Cancel · Date · Done) with one column of days to scroll through, snapping
     to the middle row, and Today, Tomorrow and Calendar… (the system calendar, for a far jump) under it; on a computer the same
     wheel drops under the date. `data-dpick="hold"` keeps only the hold, so a tap does what the element's own `data-act` does
     (a task's Due opens its due menu, which knows weeks and months).
   A pick is handed over by setting the element's `value` and firing `change` on it, so app.js saves it through the same code as
   the edit view's date boxes. */

import { addDays, longDate, shortDate, pd, today, WDN, MON } from "./basics";

/* ---------- pure helpers (tested) ---------- */

export const ROW = 44; // a wheel row, px
export const STEP = 22; // finger travel per day while scrubbing, px
export const SPAN = 400; // days either side of the picked day the wheel holds

const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s);
const dayDiff = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 86400000);

/** The day a scrub has reached: `dy` px moved since the hold began (negative = up = later). */
export function scrubDay(start: string, dy: number, step = STEP): string {
  const n = Math.trunc(-dy / step);
  return n ? addDays(start, n) : start;
}

/** A quiet word beside a date: Today, Tomorrow, Yesterday, "in 3 days", "5 days ago"; "" further than two weeks. */
export function nearWord(s: string, t = today()): string {
  if (!isDay(s)) return "";
  const n = dayDiff(t, s);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (Math.abs(n) <= 14) return n > 0 ? `in ${n} days` : `${-n} days ago`;
  return "";
}

/** A wheel row's words: "Wed Dec 9", with the year when it isn't this year; "Today" for today. */
export function wheelLabel(s: string, t = today()): string {
  if (s === t) return "Today";
  const d = pd(s), y = d.getFullYear() !== pd(t).getFullYear() ? " " + d.getFullYear() : "";
  return `${WDN[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}${y}`;
}

/** The days the wheel shows, centred on `mid`. */
export function wheelDays(mid: string, span = SPAN): string[] {
  const out: string[] = [];
  for (let i = -span; i <= span; i++) out.push(addDays(mid, i));
  return out;
}

/* ---------- the wheel ---------- */

type Open = { el: HTMLElement; find: () => HTMLElement | null; box: HTMLDivElement; scrim: HTMLDivElement | null; sheet: boolean; mid: string; v: string; before: string };
let cur: Open | null = null;

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const isPhone = () => typeof matchMedia === "function" && matchMedia("(max-width: 760px), (pointer: coarse)").matches;

/** Find the same date again if the page was drawn anew while the wheel was open. */
function finder(el: HTMLElement): () => HTMLElement | null {
  const host = el.closest("[data-xid]") as HTMLElement | null, f = el.dataset.f || "";
  const sel = host ? `[data-xid="${CSS.escape(host.dataset.xid || "")}"] ${el.tagName.toLowerCase()}[data-dpick][data-f="${CSS.escape(f)}"]` : "";
  return () => (el.isConnected ? el : sel ? document.querySelector(sel) as HTMLElement | null : null);
}

function commit(el: HTMLElement | null, v: string, before: string): void {
  if (!el || !isDay(v) || v === before) return;
  (el as HTMLButtonElement).value = v;
  el.setAttribute("value", v);
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function readLine(v: string): string {
  const w = nearWord(v);
  return `<b>${esc(longDate(v))}</b><span>${esc(w)}</span>`;
}

function paintWheel(o: Open): void {
  const days = wheelDays(o.mid), t = today();
  const w = o.box.querySelector("[data-dp-wheel]") as HTMLDivElement;
  w.innerHTML = `<div class="dp-pad"></div>${days.map(d => `<div class="dp-row${d === t ? " dp-today" : ""}" data-d="${d}">${esc(wheelLabel(d, t))}</div>`).join("")}<div class="dp-pad"></div>`;
  w.scrollTop = dayDiff(days[0], o.v) * ROW;
}

function setV(o: Open, v: string, scroll: boolean): void {
  o.v = v;
  const r = o.box.querySelector("[data-dp-read]");
  if (r) r.innerHTML = readLine(v);
  o.box.querySelectorAll(".dp-row.on").forEach(n => n.classList.remove("on"));
  const row = o.box.querySelector(`.dp-row[data-d="${v}"]`);
  if (row) row.classList.add("on");
  if (!scroll) return;
  if (Math.abs(dayDiff(o.mid, v)) > SPAN - 10) { o.mid = v; paintWheel(o); setV(o, v, false); return; }
  const w = o.box.querySelector("[data-dp-wheel]") as HTMLDivElement;
  w.scrollTo({ top: dayDiff(addDays(o.mid, -SPAN), v) * ROW, behavior: "smooth" });
}

export function closeDatePick(save = true): void {
  const o = cur;
  if (!o) return;
  cur = null;
  o.box.remove();
  o.scrim?.remove();
  if (save) commit(o.el.isConnected ? o.el : o.find(), o.v, o.before);
}

export function openDatePick(el: HTMLElement): void {
  const v0 = (el as HTMLButtonElement).value || el.getAttribute("value") || "";
  const v = isDay(v0) ? v0 : today();
  closeDatePick(false);
  const sheet = isPhone();
  const box = document.createElement("div");
  box.className = "dpick" + (sheet ? " dp-sheet" : " selmenu");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Pick a date");
  let scrim: HTMLDivElement | null = null;
  if (sheet) {
    scrim = document.createElement("div");
    scrim.className = "tp-scrim";
    scrim.addEventListener("click", () => closeDatePick(false));
    document.body.appendChild(scrim);
  }
  box.innerHTML = `${sheet ? `<div class="tp-nav"><button type="button" class="lnk" data-dp="cancel">Cancel</button><b>Date</b><button type="button" class="lnk tp-done" data-dp="done">Done</button></div>` : ""}
    <div class="dp-read" data-dp-read></div>
    <div class="dp-wrap"><div class="dp-band" aria-hidden="true"></div><div class="dp-wheel" data-dp-wheel tabindex="0" aria-label="Scroll through the days"></div></div>
    <div class="tp-foot"><button type="button" class="lnk" data-dp="today">Today</button><button type="button" class="lnk" data-dp="tomorrow">Tomorrow</button><label class="lnk dp-cal">Calendar…<input type="date" data-dp-cal aria-label="Pick from a calendar" value="${v}"></label>${sheet ? "" : `<span class="sp"></span><button type="button" class="pri" data-dp="done">Done</button>`}</div>`;
  document.body.appendChild(box);
  const o: Open = { el, find: finder(el), box, scrim, sheet, mid: v, v, before: isDay(v0) ? v0 : "" };
  cur = o;
  paintWheel(o);
  setV(o, v, false);
  if (!sheet) place(o);
  wire(o);
}

function place(o: Open): void {
  const r = o.el.getBoundingClientRect(), m = o.box, w = m.offsetWidth || 300, h = m.offsetHeight || 320;
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
  m.style.top = (innerHeight - r.bottom - 8 >= h || r.top < h + 8 ? r.bottom + 4 : r.top - h - 4) + "px";
}

function wire(o: Open): void {
  const m = o.box, w = m.querySelector("[data-dp-wheel]") as HTMLDivElement;
  let raf = 0;
  w.addEventListener("scroll", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (cur !== o) return;
      const i = Math.round(w.scrollTop / ROW), d = addDays(o.mid, i - SPAN);
      if (d !== o.v) setV(o, d, false);
    });
  });
  w.addEventListener("click", e => {
    const r = (e.target as HTMLElement).closest("[data-d]") as HTMLElement | null;
    if (r && r.dataset.d) setV(o, r.dataset.d, true);
  });
  w.addEventListener("keydown", e => {
    const n = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (n) { e.preventDefault(); setV(o, addDays(o.v, n), true); }
    if (e.key === "Enter") { e.preventDefault(); closeDatePick(true); }
  });
  m.addEventListener("mousedown", e => { if (!(e.target as HTMLElement).closest("input,[data-dp-wheel]")) e.preventDefault(); });
  m.addEventListener("click", e => {
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest("[data-dp]") as HTMLElement | null;
    if (!b || cur !== o) return;
    const a = b.dataset.dp;
    if (a === "today") setV(o, today(), true);
    else if (a === "tomorrow") setV(o, addDays(today(), 1), true);
    else if (a === "done") closeDatePick(true);
    else if (a === "cancel") closeDatePick(false);
  });
  const cal = m.querySelector("[data-dp-cal]") as HTMLInputElement;
  cal.addEventListener("change", () => { if (isDay(cal.value)) setV(o, cal.value, true); });
  m.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeDatePick(false); } });
  if (!o.sheet) setTimeout(() => w.focus({ preventScroll: true }), 0);
}

/* ---------- press, hold and slide ---------- */

const HOLD = 380; // ms before a press becomes a scrub
const SLOP = 8; // px a finger may drift during the hold
type Scrub = { el: HTMLElement; find: () => HTMLElement | null; id: number; touch: boolean; x: number; y: number; start: string; v: string; on: boolean; timer: number; bub: HTMLDivElement | null; label: string; off: () => void };
let sc: Scrub | null = null;
let eatClick = 0;

/* the page may be drawn anew under the finger (a save, a live update): show and save on the date as it is now */
const live = (s: Scrub) => (s.el.isConnected ? s.el : s.find());

function bubble(s: Scrub, x: number, y: number): void {
  if (!s.bub) { s.bub = document.createElement("div"); s.bub.className = "dp-bub"; s.bub.setAttribute("aria-live", "polite"); document.body.appendChild(s.bub); }
  const w = nearWord(s.v);
  s.bub.innerHTML = `<b>${esc(longDate(s.v))}</b>${w ? `<span>${esc(w)}</span>` : ""}`;
  const bw = s.bub.offsetWidth || 180;
  s.bub.style.left = Math.max(8, Math.min(x - bw / 2, innerWidth - bw - 8)) + "px";
  s.bub.style.top = Math.max(8, y - 84) + "px";
}

function moveScrub(s: Scrub, x: number, y: number): void {
  if (!s.on) { if (Math.hypot(x - s.x, y - s.y) > SLOP) endScrub(false); return; }
  const v = scrubDay(s.start, y - s.y);
  if (v !== s.v) {
    s.v = v;
    try { navigator.vibrate?.(3); } catch { /* not on iPhone */ }
    const el = live(s);
    if (el) {
      el.classList.add("dp-scrubbing");
      const w = nearWord(v), chip = el.classList.contains("xc") && el.lastElementChild;
      /* a chip (the date under an item's title) keeps its icon and shows the short date; a details row shows it in full */
      if (chip) chip.textContent = shortDate(v);
      else el.innerHTML = `${esc(longDate(v))}${w ? ` <span class="mute dsm">${esc(w)}</span>` : ""}`;
    }
  }
  bubble(s, x, y);
}

function endScrub(save: boolean): void {
  const s = sc;
  if (!s) return;
  sc = null;
  clearTimeout(s.timer);
  s.off();
  s.bub?.remove();
  const el = live(s);
  s.el.classList.remove("dp-scrubbing");
  el?.classList.remove("dp-scrubbing");
  if (!s.on) return;
  eatClick = Date.now();
  if (save && s.v !== s.start) commit(el, s.v, s.start);
  else if (el === s.el) el.innerHTML = s.label;
}

let installed = false;
export function installDatePick(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  const target = (t: EventTarget | null) => (t instanceof Element ? (t.closest("[data-dpick]") as HTMLElement | null) : null);
  document.addEventListener("pointerdown", e => {
    const el = target(e.target);
    if (!el || e.button > 0 || sc) return;
    const v0 = (el as HTMLButtonElement).value || el.getAttribute("value") || "";
    if (!isDay(v0)) return;
    const touch = e.pointerType === "touch";
    const s: Scrub = { el, find: finder(el), id: e.pointerId, touch, x: e.clientX, y: e.clientY, start: v0, v: v0, on: false, timer: 0, bub: null, label: el.innerHTML, off: () => {} };
    if (touch) {
      /* a finger's touch events keep going to the element it landed on even if the page is drawn anew, so listen there */
      const tgt = e.target as Node;
      const tm = (t: TouchEvent) => { if (sc !== s) return; if (s.on) t.preventDefault(); const p = t.touches[0]; if (p) moveScrub(s, p.clientX, p.clientY); };
      const te = () => { if (sc === s) endScrub(true); };
      const tc = () => { if (sc === s) endScrub(s.on); };
      tgt.addEventListener("touchmove", tm as EventListener, { passive: false });
      tgt.addEventListener("touchend", te);
      tgt.addEventListener("touchcancel", tc);
      s.off = () => { tgt.removeEventListener("touchmove", tm as EventListener); tgt.removeEventListener("touchend", te); tgt.removeEventListener("touchcancel", tc); };
    }
    s.timer = window.setTimeout(() => {
      if (sc !== s) return;
      s.on = true;
      live(s)?.classList.add("dp-scrubbing");
      try { navigator.vibrate?.(8); } catch { /* not on iPhone */ }
      bubble(s, s.x, s.y);
    }, HOLD);
    sc = s;
  }, true);
  /* a mouse or pen: pointer events on the page */
  document.addEventListener("pointermove", e => { if (sc && !sc.touch && e.pointerId === sc.id) moveScrub(sc, e.clientX, e.clientY); }, true);
  document.addEventListener("pointerup", e => { if (sc && !sc.touch && e.pointerId === sc.id) endScrub(true); }, true);
  document.addEventListener("pointercancel", e => { if (sc && !sc.touch && e.pointerId === sc.id) endScrub(sc.on); }, true);
  /* once the hold has begun, the finger moves the date, not the page */
  document.addEventListener("touchmove", e => { if (sc && sc.on) e.preventDefault(); }, { passive: false, capture: true });
  document.addEventListener("contextmenu", e => { if (target(e.target)) e.preventDefault(); }, true);
  document.addEventListener("click", e => {
    const el = target(e.target);
    if (!el) return;
    if (Date.now() - eatClick < 500) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (el.dataset.dpick === "hold") return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (cur && cur.el === el) { closeDatePick(true); return; }
    openDatePick(el);
  }, true);
  document.addEventListener("mousedown", e => {
    if (cur && !cur.sheet && !(e.target as HTMLElement).closest?.(".dpick") && !target(e.target)) closeDatePick(true);
  }, true);
  window.addEventListener("resize", () => { if (cur && !cur.sheet) place(cur); });
}
