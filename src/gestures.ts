/*
  Page and sheet gestures, the Apple way (docs/DESIGN.md › Phone › Gestures). Each one has a visible twin:
  - Sheets: drag one down by its grab handle, or anywhere once it is scrolled to the top, and let go to close it. It does what
    the sheet's × does (or a tap outside, when it has none). Works on the #modal sheet, the phone inspector, menus shown as sheets
    and <dialog class="sheet">.
  - Back: on a page with the back chevron, swipe in from the left edge; the page follows the finger and lets go to the page before.
  - Days: on Today, Month and Year, swipe across the page for the day (a week in the week views), month or year before or after:
    right for earlier, left for later. The ‹ › stepper is the twin. Rows keep their own swipes.
  - On a desktop: a two-finger trackpad swipe across Today, Month or Year, or the ← → keys, steps the same way (like Calendar).
  More (…) › Swipe Actions on Rows turns the page swipes off on a device with the row swipes; closing sheets and going back always work.
  The legacy app is reached through `window.tabulaBridge` and its global functions (closeModal), looked up when a gesture ends.
*/
import { addDays } from "./dates";

// ---------- pure rules (tested in gestures.test.ts) ----------

export type Page = { view: string; date?: string; arg?: string; range?: string };
export const STEP_VIEWS = ["daily", "month", "year"];

/** The hash one step before (-1) or after (1) the given calendar page, or null for other pages. */
export function stepHash(p: Page, dir: 1 | -1, today: string): string | null {
  if (p.view === "daily") return "#day:" + addDays(p.date || today, dir * (p.range === "day" || !p.range ? 1 : 7));
  if (p.view === "month") {
    const m = /^(\d{4})-(\d{2})/.exec(p.arg || "") || /^(\d{4})-(\d{2})/.exec(today)!;
    const d = new Date(+m[1], +m[2] - 1 + dir, 1);
    return "#month:" + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }
  if (p.view === "year") {
    const y = parseInt(p.arg || "", 10) || parseInt(today, 10);
    return "#year:" + (y + dir);
  }
  return null;
}

/** Which way a touch is going once it has moved past the slop, or null while it is still a tap. */
export function axisOf(dx: number, dy: number, slop = 10): "x" | "y" | null {
  if (Math.abs(dx) < slop && Math.abs(dy) < slop) return null;
  return Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
}

/** Whether letting go finishes the gesture: far enough (a third of the way, at most `far`), or a quick flick. */
export function commits(d: number, v: number, size: number, far = 120): boolean {
  if (d <= 0) return false;
  return d > Math.min(size * 0.33, far) || (v > 0.45 && d > 24);
}

/** Speed in px/ms from the last points of a move, ignoring points older than 100 ms. */
export function velocity(pts: { d: number; t: number }[]): number {
  if (pts.length < 2) return 0;
  const last = pts[pts.length - 1];
  const first = pts.find((p) => last.t - p.t <= 100) || pts[0];
  const dt = last.t - first.t;
  return dt > 0 ? (last.d - first.d) / dt : 0;
}

// ---------- the page ----------

type Bridge = { S?: { view: string; date?: string; arg?: string; range?: string } };
type W = Window & { tabulaBridge?: Bridge; closeModal?: () => void };
const w = () => window as W;
const pageOf = (): Page | null => w().tabulaBridge?.S || null;
const todayStr = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const swipesOn = () => { try { return localStorage.getItem("bj_swipe") !== "off"; } catch { return true; } };
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s: string) => document.querySelector<HTMLElement>(s);
const shown = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0;
const anySheet = () => !!document.querySelector("#modal.on, dialog[open], .menu.open, #mmenu.open, #rowctx, .askbar");

/** Animate an element's transform to `to`, then run `done`. */
function glide(el: HTMLElement, to: string, ms: number, done?: () => void, ease = "cubic-bezier(.2,.8,.2,1)") {
  if (still()) ms = 0;
  el.style.transition = ms ? `transform ${ms}ms ${ease}, opacity ${ms}ms ${ease}` : "none";
  el.style.transform = to;
  const fin = () => { el.style.transition = ""; done?.(); };
  if (ms) setTimeout(fin, ms + 20); else fin();
}
const clear = (el: HTMLElement) => { el.style.transition = ""; el.style.transform = ""; el.style.opacity = ""; };

/** Step the calendar page, sliding the old page out and the new one in from the side it came from. */
export function stepPage(dir: 1 | -1, from = 0) {
  const p = pageOf(), h = p && stepHash(p, dir, todayStr()), c = $("#content");
  if (!h || !c) return;
  const out = dir > 0 ? -1 : 1, wdt = c.clientWidth || innerWidth;
  glide(c, `translateX(${out * Math.max(Math.abs(from), wdt * 0.25)}px)`, 120, () => {
    c.style.opacity = "0";
    let fired = false;
    const slideIn = () => {
      if (fired) return;
      fired = true;
      removeEventListener("hashchange", slideIn);
      c.style.transition = "none"; c.style.transform = `translateX(${-out * wdt * 0.25}px)`;
      requestAnimationFrame(() => { c.style.opacity = "1"; glide(c, "", 180, () => clear(c)); });
    };
    addEventListener("hashchange", slideIn); // the app repaints the page on hashchange first, then this slides it in
    setTimeout(slideIn, 300);
    location.hash = h;
  });
}

// ---------- sheets ----------

type Sheet = { el: HTMLElement; close: () => void };
const CLOSE = '[data-cc="close"],[data-close],[data-act="panelclose"],[data-act="inspclose"],[data-act="pp"],button[aria-label="Close"]';
function clickClose(root: HTMLElement): boolean {
  const b = [...root.querySelectorAll<HTMLElement>(CLOSE)].find(shown);
  if (b) { b.click(); return true; }
  return false;
}
function sheetOf(t: Element): Sheet | null {
  const box = t.closest<HTMLElement>("#modal.on > .box");
  if (box) return { el: box, close: () => { if (!clickClose(box)) w().closeModal?.(); } };
  const dlg = t.closest<HTMLDialogElement>("dialog[open]");
  if (dlg) return { el: dlg, close: () => { if (!clickClose(dlg)) dlg.close(); } };
  const menu = t.closest<HTMLElement>("#rowctx, #mmenu.open, .menu.open");
  // menus are sheets only on a phone, where they sit at the bottom over a scrim
  if (menu && getComputedStyle(menu).position === "fixed" && matchMedia("(max-width:700px)").matches)
    return { el: menu, close: () => { if (menu.id === "rowctx") menu.remove(); else menu.classList.remove("open"); } };
  const insp = t.closest<HTMLElement>("#insp");
  if (insp && !insp.hidden && getComputedStyle(insp).position === "fixed")
    return { el: insp, close: () => { if (!clickClose(insp.querySelector(".insp-h") || insp)) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); } };
  return null;
}
/** The nearest box between t and the sheet that scrolls up and down (or the sheet itself). */
function scrollerIn(t: Element, sheet: HTMLElement): HTMLElement {
  for (let n: HTMLElement | null = t as HTMLElement; n && n !== sheet; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 2) { const o = getComputedStyle(n).overflowY; if (o === "auto" || o === "scroll") return n; }
  }
  return sheet;
}
const scrollsX = (t: Element | null) => {
  for (let n = t as HTMLElement | null; n && n !== document.body; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2) { const o = getComputedStyle(n).overflowX; if (o === "auto" || o === "scroll") return true; }
  }
  return false;
};

let installed = false;
export function installGestures() {
  if (installed) return;
  installed = true;

  // --- drag a sheet down to close it ---
  let sd: { s: Sheet; x: number; y: number; on: boolean; pts: { d: number; t: number }[] } | null = null;
  document.addEventListener("touchstart", (e) => {
    sd = null;
    if (e.touches.length > 1) return;
    const t = e.target as Element;
    const s = t instanceof Element ? sheetOf(t) : null;
    if (!s) return;
    const p = e.touches[0], top = s.el.getBoundingClientRect().top, handle = p.clientY - top < 44;
    if (!handle) {
      if (t.closest("input, textarea, select, [contenteditable=true], [data-tdrag], [draggable=true]")) return;
      if (scrollerIn(t, s.el).scrollTop > 0 || s.el.scrollTop > 0) return;
    }
    sd = { s, x: p.clientX, y: p.clientY, on: false, pts: [] };
  }, { passive: true, capture: true });
  document.addEventListener("touchmove", (e) => {
    if (!sd) return;
    const p = e.touches[0], dx = p.clientX - sd.x, dy = p.clientY - sd.y;
    if (!sd.on) {
      // Safari hands a touch to its own scrolling (or the page's rubber band) on the first moves it is not told otherwise, and then
      // won't give it back: claim a downward move from the start, while it is still inside the slop.
      if (dy > 0 && dy >= Math.abs(dx) && e.cancelable) e.preventDefault();
      const a = axisOf(dx, dy, 8);
      if (!a) return;
      if (a === "x" || dy < 0) { sd = null; return; } // sideways, or scrolling the sheet's content up
      sd.on = true;
      sd.s.el.style.transition = "none";
    }
    if (e.cancelable) e.preventDefault();
    const d = Math.max(0, dy);
    sd.pts.push({ d, t: e.timeStamp }); if (sd.pts.length > 8) sd.pts.shift();
    sd.s.el.style.transform = `translateY(${d}px)`;
  }, { passive: false, capture: true });
  const sheetEnd = (cancel: boolean) => {
    const g = sd; sd = null;
    if (!g || !g.on) return;
    const el = g.s.el, d = g.pts.length ? g.pts[g.pts.length - 1].d : 0, h = el.getBoundingClientRect().height;
    if (!cancel && commits(d, velocity(g.pts), h, 140)) {
      glide(el, `translateY(${h + 40}px)`, 200, () => { g.s.close(); requestAnimationFrame(() => clear(el)); }, "ease-in");
    } else glide(el, "", 260, () => clear(el));
  };
  document.addEventListener("touchend", () => sheetEnd(false), true);
  // Safari can cancel a touch it decided was its own; a drag already past the line still closes the sheet
  document.addEventListener("touchcancel", () => sheetEnd(!sd?.on), true);

  // --- swipe in from the left edge to go back ---
  let eb: { x: number; y: number; on: boolean; btn: HTMLElement; pts: { d: number; t: number }[] } | null = null;
  const EDGE = 22;
  document.addEventListener("touchstart", (e) => {
    eb = null;
    const p = e.touches[0];
    if (e.touches.length > 1 || p.clientX > EDGE || anySheet()) return;
    const btn = $('#top [data-act="back"].mob');
    if (!shown(btn)) return;
    eb = { x: p.clientX, y: p.clientY, on: false, btn: btn!, pts: [] };
    e.stopImmediatePropagation(); // the edge belongs to Back: no row swipe, hold or drag starts here
  }, { passive: true, capture: true });
  document.addEventListener("touchmove", (e) => {
    if (!eb) return;
    const p = e.touches[0], dx = p.clientX - eb.x, dy = p.clientY - eb.y, m = $("#main");
    if (!eb.on) {
      const a = axisOf(dx, dy);
      if (!a) return;
      if (a === "y" || dx < 0) { eb = null; return; }
      eb.on = true;
      if (m) { m.style.transition = "none"; m.classList.add("tg-edge"); }
    }
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
    const d = Math.max(0, dx);
    eb.pts.push({ d, t: e.timeStamp }); if (eb.pts.length > 8) eb.pts.shift();
    if (m) m.style.transform = `translateX(${d}px)`;
  }, { passive: false, capture: true });
  const edgeEnd = (cancel: boolean) => {
    const g = eb; eb = null;
    if (!g || !g.on) return;
    const m = $("#main"), d = g.pts.length ? g.pts[g.pts.length - 1].d : 0, wdt = innerWidth;
    const done = () => { if (m) { m.classList.remove("tg-edge"); clear(m); } };
    if (!cancel && commits(d, velocity(g.pts), wdt, wdt * 0.4)) {
      if (!m) { g.btn.click(); return; }
      glide(m, `translateX(${wdt}px)`, 180, () => {
        let fired = false;
        const back = () => { if (fired) return; fired = true; removeEventListener("hashchange", back); m.style.transition = "none"; m.classList.remove("tg-edge"); m.style.transform = `translateX(${-wdt * 0.3}px)`; m.style.opacity = ".6"; requestAnimationFrame(() => { glide(m, "", 220, () => clear(m)); m.style.opacity = "1"; }); };
        addEventListener("hashchange", back);
        setTimeout(back, 450);
        g.btn.click();
      }, "ease-out");
    } else glide(m!, "", 220, done);
  };
  document.addEventListener("touchend", (e) => { if (eb?.on) e.stopImmediatePropagation(); edgeEnd(false); }, true);
  document.addEventListener("touchcancel", () => edgeEnd(true), true);

  // --- swipe across Today, Month or Year for the day, month or year before or after ---
  let ds: { x: number; y: number; on: boolean; pts: { d: number; t: number }[] } | null = null;
  const calPage = () => { const p = pageOf(); return !!p && STEP_VIEWS.includes(p.view); };
  document.addEventListener("touchstart", (e) => {
    ds = null;
    if (e.touches.length > 1 || !calPage() || !swipesOn() || anySheet()) return;
    const t = e.target as Element;
    if (!(t instanceof Element) || !t.closest("#content") || t.closest(".it, input, select, textarea, .menu, [data-tdrag], [draggable=true], .mev") || scrollsX(t)) return;
    const p = e.touches[0];
    ds = { x: p.clientX, y: p.clientY, on: false, pts: [] };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!ds) return;
    if (document.querySelector(".tdghost")) { ds = null; return; } // a hold-and-drag took over
    const p = e.touches[0], dx = p.clientX - ds.x, dy = p.clientY - ds.y, c = $("#content");
    if (!ds.on) {
      const a = axisOf(dx, dy, 12);
      if (!a) return;
      if (a === "y") { ds = null; return; }
      ds.on = true;
      if (c) c.style.transition = "none";
    }
    if (e.cancelable) e.preventDefault();
    ds.pts.push({ d: dx, t: e.timeStamp }); if (ds.pts.length > 8) ds.pts.shift();
    if (c) { c.style.transform = `translateX(${dx * 0.9}px)`; c.style.opacity = String(Math.max(0.4, 1 - Math.abs(dx) / (innerWidth * 1.2))); }
  }, { passive: false });
  const dayEnd = (cancel: boolean) => {
    const g = ds; ds = null;
    if (!g || !g.on) return;
    const c = $("#content"), d = g.pts.length ? g.pts[g.pts.length - 1].d : 0, v = velocity(g.pts), dir = d < 0 ? 1 : -1;
    if (!cancel && calPage() && commits(Math.abs(d), Math.abs(v), innerWidth, 70)) stepPage(dir, d);
    else if (c) { c.style.opacity = ""; glide(c, "", 220, () => clear(c)); }
  };
  document.addEventListener("touchend", () => dayEnd(false));
  document.addEventListener("touchcancel", () => dayEnd(true));

  // --- desktop: a two-finger trackpad swipe across Today, Month or Year ---
  let wh = { acc: 0, last: 0, fired: false };
  document.addEventListener("wheel", (e) => {
    if (e.ctrlKey || !calPage() || anySheet()) return;
    const t = e.target as Element;
    if (!(t instanceof Element) || !t.closest("#content") || scrollsX(t)) return;
    if (swipesOn() && t.closest("#content .it, #content .ibcard")) return; // a row's own swipe actions (src/rowSwipe.ts)
    if (e.timeStamp - wh.last > 250) wh = { acc: 0, last: 0, fired: false };
    wh.last = e.timeStamp;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !wh.acc) return;
    if (e.cancelable) e.preventDefault(); // not the browser's own swipe back through history
    if (wh.fired) return;
    wh.acc += e.deltaX;
    if (Math.abs(wh.acc) >= 110) { wh.fired = true; stepPage(wh.acc > 0 ? 1 : -1); }
  }, { passive: false });

  // --- desktop: ← and → step the calendar page when nothing else wants the keys ---
  document.addEventListener("keydown", (e) => {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    if (!calPage() || anySheet()) return;
    const t = e.target as HTMLElement | null;
    if (t && t !== document.body && t.closest("input, textarea, select, [contenteditable=true], [role=menu], [role=radiogroup], [role=listbox], [role=tree], [role=separator], .grip, .menu, #insp")) return;
    e.preventDefault();
    stepPage(e.key === "ArrowRight" ? 1 : -1);
  });
}
