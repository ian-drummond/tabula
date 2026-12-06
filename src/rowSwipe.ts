/*
  Swipe actions on rows, drawn the iOS Mail way (docs/DESIGN.md › Phone › Gestures; the choices are in src/swipeActions.ts).
  - A finger moves a row sideways: the actions for that direction show behind it, the first at the edge. Let go past half of them
    and the row stays open on its buttons; a long swipe (more than half the row) runs the first action. Tap elsewhere or scroll to close.
  - On a desktop a two-finger trackpad swipe on a row does the same (as in Mail on a Mac); a click runs a shown button.
  - Settings › Swipe Actions… chooses, for tasks, notes and events, the Inbox, People, Tags and Captures, up to three actions a side;
    the first is the full swipe.
  Every action is also a button or a right-click / … menu item on the row, and runs through the same code (`window.tabulaRows.run`).
*/
import { ACTIONS, DEFAULTS, MAX_PER_SIDE, ROW_KINDS, actionsFor, loadCfg, saveCfg, shownActions } from "./swipeActions";
import type { RowInfo, RowKind, Shown, Side, SwipeCfg } from "./swipeActions";
import { axisOf, swipesOn, velocity } from "./gestures";

type Rows = { info(row: HTMLElement): RowInfo | null; run(row: HTMLElement, id: string, x: number, y: number): unknown };
type W = Window & { tabulaRows?: Rows; ic?: (n: string) => string; openModal?: (h: string) => void; closeModal?: () => void };
const w = () => window as W;
const icon = (n: string) => w().ic?.(n) || "";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/* tasks, notes, events and Inbox rows; People (list cards), Library › Tags and Captures rows */
const ROW_SEL = "#content .it.prow, #content .it[data-id], #content .ibcard, #content .pcard[data-go], #content .tgrow[data-tid], #content .cprow";
const BTN = 74; // one button's width when a row is open
const SKIP = "input, select, textarea, [contenteditable=true], .menu, .swtray";

type G = { row: HTMLElement; info: RowInfo; acts: Record<Side, Shown[]>; dx: number; side: Side | null; tray: HTMLElement | null; full: boolean };
let open: G | null = null;

const trayHtml = (acts: Shown[]) => acts.map((a) => `<button type="button" class="t-${a.tone}" data-swa="${esc(a.id)}">${icon(a.icon)}<span>${esc(a.label)}</span></button>`).join("");

function start(row: HTMLElement): G | null {
  const info = w().tabulaRows?.info(row);
  if (!info) return null;
  const cfg = loadCfg();
  return { row, info, acts: { right: shownActions(cfg, info, "right"), left: shownActions(cfg, info, "left") }, dx: 0, side: null, tray: null, full: false };
}

/** How wide the open buttons are (narrower on a narrow row), and where a long swipe starts: past half the row and past the buttons. */
const openWidth = (g: G, n: number) => n * Math.min(BTN, Math.max(56, (g.row.clientWidth - 64) / Math.max(n, 1)));
const fullAt = (g: G, n: number) => Math.max(g.row.clientWidth * 0.55, openWidth(g, n) + 48);

/** Move the row to dx, drawing the tray for that side. */
function setDx(g: G, dx: number) {
  const side: Side = dx > 0 ? "right" : "left", acts = g.acts[side];
  if (!acts.length) dx = Math.sign(dx) * Math.min(Math.abs(dx) * 0.15, 24); // nothing that way: a little give, no tray
  if (side !== g.side || !g.tray) {
    g.tray?.remove();
    g.side = side;
    g.tray = null;
    if (acts.length) {
      const t = document.createElement("div");
      t.className = "swtray swtray-" + side;
      t.innerHTML = trayHtml(acts);
      g.row.appendChild(t);
      g.tray = t;
    }
  }
  g.dx = dx;
  g.row.classList.add("swiping");
  g.row.style.setProperty("--sx", dx + "px");
  if (g.tray) {
    g.tray.style.width = Math.abs(dx) + "px";
    const full = Math.abs(dx) > fullAt(g, acts.length);
    if (full !== g.full) { g.full = full; g.tray.classList.toggle("full", full); if (full && navigator.vibrate) navigator.vibrate(8); }
  }
}

function settle(g: G, dx: number, done?: () => void) {
  g.row.classList.add("swsettle");
  setDx(g, dx);
  setTimeout(() => { g.row.classList.remove("swsettle"); done?.(); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230);
}
function cleanup(g: G) {
  g.tray?.remove();
  g.row.classList.remove("swiping", "swsettle");
  g.row.style.removeProperty("--sx");
}
export function closeOpen() {
  const g = open;
  open = null;
  if (g) settle(g, 0, () => cleanup(g));
}
function run(g: G, id: string, x: number, y: number) {
  open = null;
  const r = w().tabulaRows;
  settle(g, 0, () => cleanup(g));
  if (r) Promise.resolve(r.run(g.row, id, x, y)).catch(() => {});
}

/** Let go: run the first action, stay open on the buttons, or close. */
function release(g: G, v: number, x: number, y: number) {
  const acts = g.side ? g.acts[g.side] : [], openW = openWidth(g, acts.length), ad = Math.abs(g.dx), sgn = Math.sign(g.dx);
  if (!acts.length || ad < 4) { cleanup(g); open = null; return; }
  if (g.full) {
    const first = acts[0];
    settle(g, sgn * g.row.clientWidth, () => run(g, first.id, x, y));
    return;
  }
  const flick = Math.sign(v) === sgn && Math.abs(v) > 0.45;
  if (ad > openW / 2 || (flick && ad > 20)) { open = g; settle(g, sgn * openW); }
  else { open = null; settle(g, 0, () => cleanup(g)); }
}

let installed = false;
export function installRowSwipes() {
  if (installed) return;
  installed = true;
  let g: (G & { x: number; y: number; base: number; on: boolean; pts: { d: number; t: number }[] }) | null = null;
  let swallow = false;

  // a tap or a press anywhere else closes an open row (and only closes it)
  const outside = (t: EventTarget | null) => !!open && !(t instanceof Element && t.closest(".swtray") && open.row.contains(t));
  document.addEventListener("touchstart", (e) => {
    g = null;
    swallow = false;
    const t = e.target as Element;
    if (outside(t)) {
      swallow = true; // a tap that only closes the open row
      if (!(t instanceof Element && open!.row.contains(t))) { closeOpen(); return; }
    }
    if (e.touches.length > 1 || !(t instanceof Element) || t.closest(SKIP) || !swipesOn()) return;
    const row = t.closest<HTMLElement>(ROW_SEL);
    if (!row || row.classList.contains("selrow")) return;
    const base = open && open.row === row ? open : null;
    const s = base || start(row);
    if (!s) return;
    const p = e.touches[0];
    g = { ...s, x: p.clientX, y: p.clientY, base: base ? base.dx : 0, on: false, pts: [] };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!g) return;
    if (document.querySelector(".tdlift")) { g = null; return; } // held long enough to drag the row instead
    const p = e.touches[0], dx = p.clientX - g.x, dy = p.clientY - g.y;
    if (!g.on) {
      const a = axisOf(dx, dy, 12);
      if (!a) return;
      if (a === "y") { g = null; return; }
      g.on = true;
      open = null;
    }
    if (e.cancelable) e.preventDefault();
    const d = g.base + dx;
    g.pts.push({ d, t: e.timeStamp }); if (g.pts.length > 8) g.pts.shift();
    setDx(g, d);
  }, { passive: false });
  const end = (e: TouchEvent) => {
    const s = g; g = null;
    if (!s || !s.on) return;
    const p = e.changedTouches[0];
    swallow = true; // the lifted finger's click is not a tap on the row
    release(s, velocity(s.pts), p ? p.clientX : s.x, p ? p.clientY : s.y);
  };
  document.addEventListener("touchend", end);
  document.addEventListener("touchcancel", () => { const s = g; g = null; if (s && s.on) { open = null; settle(s, 0, () => cleanup(s)); } });

  // the buttons in an open row, and the click that only closed a row
  document.addEventListener("click", (e) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-swa]") : null;
    // stopImmediatePropagation: the phone's "a tap outside closes menus" listener would otherwise shut the menu More just opened
    if (b && open && open.row.contains(b)) { e.preventDefault(); e.stopImmediatePropagation(); run(open, b.dataset.swa!, e.clientX, e.clientY); swallow = false; return; }
    if (swallow && e.isTrusted) { swallow = false; if (open) closeOpen(); e.preventDefault(); e.stopPropagation(); return; }
  }, true);
  document.addEventListener("mousedown", (e) => { if (outside(e.target)) { closeOpen(); } }, true);
  addEventListener("scroll", () => { if (open && !g) closeOpen(); }, { passive: true });
  addEventListener("hashchange", () => { open = null; });

  // a two-finger trackpad swipe on a row (desktop)
  let wg: (G & { last: number; base: number; t: number; done: boolean }) | null = null;
  document.addEventListener("wheel", (e) => {
    if (e.ctrlKey || !swipesOn()) return;
    const t = e.target;
    if (!(t instanceof Element) || t.closest(SKIP)) return;
    const row = t.closest<HTMLElement>(ROW_SEL);
    if (wg && (wg.row !== row || e.timeStamp - wg.last > 220)) wg = null;
    if (!row || row.classList.contains("selrow")) return;
    if (!wg) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2 || Math.abs(e.deltaX) < 2) return;
      const base = open && open.row === row ? open : null;
      if (open && !base) closeOpen();
      const s = base || start(row);
      if (!s) return;
      wg = { ...s, last: e.timeStamp, base: base ? base.dx : 0, t: 0, done: false };
      open = null;
    }
    e.preventDefault(); // the page does not go back through history, the calendar page does not change day
    wg.last = e.timeStamp;
    if (wg.done) return; // the trackpad's glide after the fingers lifted
    wg.base -= e.deltaX * 0.7;
    setDx(wg, wg.base);
    clearTimeout(wg.t);
    const cur = wg, r = row.getBoundingClientRect();
    cur.t = window.setTimeout(() => { cur.done = true; release(cur, 0, r.right - 40, r.top + r.height / 2); }, 140);
  }, { passive: false });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { e.stopPropagation(); closeOpen(); } }, true);
}

// ---------- Settings › Swipe Actions… ----------

let kind: RowKind = "task";
const PREVIEW: Record<RowKind, string> = { task: "A task", item: "A note or an event", inbox: "A suggestion in the Inbox", person: "A person", tag: "A tag", capture: "A capture" };
const SIDES: [Side, string, string][] = [
  ["right", "Swipe right", "The actions show on the left; a long swipe does the first."],
  ["left", "Swipe left", "The actions show on the right; a long swipe does the first."],
];
const SLOT = ["Long swipe", "Second", "Third"];
function sheetHtml(cfg: SwipeCfg): string {
  const all = actionsFor(kind), on = swipesOn();
  const side = ([s, title, help]: [Side, string, string]) => {
    const ids = cfg[kind][s], n = Math.min(ids.length + 1, MAX_PER_SIDE);
    const sel = (i: number) => `<select data-sw="pick" data-side="${s}" data-i="${i}" id="sw_${s}${i}" aria-label="${title}: ${SLOT[i]}"><option value="">None</option>${all.map((a) => `<option value="${a.id}" ${ids[i] === a.id ? "selected" : ""} ${ids.includes(a.id) && ids[i] !== a.id ? "disabled" : ""}>${esc(a.label)}</option>`).join("")}</select>`;
    const prev = shownActions(cfg, { kind, open: true, list: "none" }, s);
    return `<section class="swside"><h4>${title}</h4>
      <div class="swprev swprev-${s}" style="--n:${Math.max(prev.length, 0)}" aria-hidden="true">${prev.length ? `<span class="swtray swtray-${s}">${trayHtml(prev)}</span>` : ""}<span class="swrow">${PREVIEW[kind]}</span></div>
      <div class="f">${Array.from({ length: n }, (_, i) => `<label for="sw_${s}${i}">${SLOT[i]}</label>${sel(i)}`).join("")}</div>
      <p class="mute dsm">${help}</p></section>`;
  };
  return `<div class="row" style="gap:var(--s3)"><h3 style="margin:0;flex:1">Swipe Actions</h3><button type="button" class="tbi" data-sw="close" aria-label="Close">${icon("close")}</button></div>
  <label class="swon"><input type="checkbox" data-sw="on" ${on ? "checked" : ""}> Swipe on rows and pages on this device</label>
  <p class="mute dsm">Swipe a row a little to show its buttons, or all the way to do the first one. On a Mac, swipe with two fingers on the trackpad. Every action is also on the row, its … menu or its page.</p>
  <div class="f"><label for="sw_kind">Rows</label><select id="sw_kind" data-sw="kind">${ROW_KINDS.map(([k, l]) => `<option value="${k}" ${k === kind ? "selected" : ""}>${l}</option>`).join("")}</select></div>
  ${on ? SIDES.map(side).join("") : ""}
  <div class="row"><button type="button" class="lnk" data-sw="reset">Restore Defaults</button><span class="sp"></span><button type="button" class="pri" data-sw="close">Done</button></div>`;
}
export function openSwipeSettings() {
  const W = w(), box = () => document.getElementById("mbox");
  if (!W.openModal) return;
  W.openModal(sheetHtml(loadCfg()));
  const paint = () => { const b = box(); if (b) { const st = b.scrollTop; b.innerHTML = sheetHtml(loadCfg()); b.scrollTop = st; } };
  const b = box()!;
  b.classList.add("swsheet");
  b.onclick = (e) => {
    const t = (e.target as Element).closest<HTMLElement>("[data-sw]");
    if (!t) return;
    const a = t.dataset.sw;
    if (a === "close") { W.closeModal?.(); return; }
    if (a === "reset") { const c = loadCfg(); c[kind] = { right: [...DEFAULTS[kind].right], left: [...DEFAULTS[kind].left] }; saveCfg(c); paint(); }
  };
  b.onchange = (e) => {
    const t = e.target as HTMLInputElement | HTMLSelectElement;
    if (t.dataset.sw === "kind") { kind = t.value as RowKind; paint(); return; } // six kinds of rows: a list, where a segmented control would not fit a phone
    if (t.dataset.sw === "on") { try { localStorage.setItem("bj_swipe", (t as HTMLInputElement).checked ? "on" : "off"); } catch { /* keep as is */ } paint(); return; }
    if (t.dataset.sw !== "pick") return;
    const side = t.dataset.side as Side, c = loadCfg();
    const vals = [...b.querySelectorAll<HTMLSelectElement>(`select[data-side="${side}"]`)].map((s) => s.value).filter(Boolean);
    c[kind][side] = [...new Set(vals)];
    saveCfg(c);
    paint();
  };
}

/** For tests and the settings sheet: every action id, so a stale saved id is easy to spot. */
export const ACTION_IDS = ACTIONS.map((a) => a.id);
