/* Feedback on every tap (owner, 2026-12-05: "as soon as the tap happens on any interface element in the entire app, it should
   immediately update to reflect that something is happening and disable the button so it can't be repeatedly clicked … and
   anything that will take more than about a second should show how long it will take").

   - A tap on any button or link shows its pressed state at once (`.tapped`), before the app has done anything.
   - If the tap starts work (a save, a delete, the AI), the control is locked (`.busy`, disabled, aria-busy) until the work ends,
     so a second tap does nothing; a repeat tap on the same control nudges the progress pill instead.
   - Work that lasts past a moment shows the progress pill under the toolbar: a ring that fills toward the expected time with a
     countdown ("3s"), learned from how long the same kind of work took before; past the estimate it spins and says "Almost done".
   - When a tap's saves finish and the app said nothing itself, a short "Saved" toast confirms it.

   Work is counted where it happens (`instrument`, wrapping the database and AI handed to the legacy app), never guessed from the DOM. */

export type Kind = "save" | "delete" | "ai";
const LABEL: Record<Kind, string> = { save: "Saving", delete: "Deleting", ai: "Processing" };
const FIRST_GUESS: Record<Kind, number> = { save: 600, delete: 600, ai: 5000 };
const SHOW_AFTER = 350; // a pill for work that ends faster than this would only flicker
const QUIET = 250; // work counts as finished once nothing has run for this long (a batch of saves runs one after another)
const ATTACH = 800; // work that starts this soon after a tap belongs to that tap
const TAPPABLE = "button,a[href],[role=button],[data-act],[data-cc],.lnk,summary,label.chip";
/* controls that answer a tap themselves, at once (a task's tick circle fills and pops): no dimming, no lock, no spinner on them,
   which only made the tick flicker and refuse a quick second tap (owner, 2026-12-12: "stuttering"). */
const OWN_FEEDBACK = ".chk,.doc-chk";
const own = (el: Element) => !!el.closest(OWN_FEEDBACK);

type Tap = { el: HTMLElement; key: string; at: number; kinds: Set<Kind>; locked: boolean; toastAt: number };

let running = 0;
let started = 0; // when the current stretch of work began
let stretchKinds = new Set<Kind>();
let tap: Tap | null = null;
let quietTimer: ReturnType<typeof setTimeout> | undefined, showTimer: ReturnType<typeof setTimeout> | undefined, tickTimer: ReturnType<typeof setInterval> | undefined, releaseTimer: ReturnType<typeof setTimeout> | undefined;
const UI = typeof document !== "undefined";
const locked = new Set<string>();

/* rolling estimate per kind, in ms, kept on the device */
const EST_KEY = "st-busy-ms";
function estimates(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(EST_KEY) || "{}") || {}; } catch { return {}; }
}
export function estimate(kind: Kind): number { const e = estimates()[kind]; return typeof e === "number" && e > 0 ? e : FIRST_GUESS[kind]; }
export function learn(kind: Kind, ms: number, prev = estimates()): Record<string, number> {
  const old = typeof prev[kind] === "number" ? prev[kind] : FIRST_GUESS[kind];
  const next = { ...prev, [kind]: Math.round(old * 0.7 + Math.min(ms, 60000) * 0.3) };
  try { localStorage.setItem(EST_KEY, JSON.stringify(next)); } catch { /* private mode: keep the first guess */ }
  return next;
}
/* the countdown's words: whole seconds left, then "Almost done" once past the estimate */
export function countdown(estMs: number, elapsedMs: number): string {
  const left = Math.ceil((estMs - elapsedMs) / 1000);
  return left >= 1 ? left + "s" : "Almost done";
}

/* a stable name for a control, so a repaint that replaces the button does not unlock it while its work still runs */
export function keyOf(el: Element): string {
  const d = (el as HTMLElement).dataset || {};
  const parts = [el.tagName, el.id, d.act, d.cc, d.id, d.k, d.v, el.getAttribute("aria-label"), (el.textContent || "").trim().slice(0, 40)];
  return parts.filter(Boolean).join("|");
}

function pill(): HTMLElement {
  let p = document.getElementById("busy");
  if (!p) {
    p = document.createElement("div");
    p.id = "busy";
    p.setAttribute("role", "status");
    p.setAttribute("aria-live", "polite");
    p.innerHTML = `<svg class="busy-ring" viewBox="0 0 20 20" aria-hidden="true"><circle class="busy-track" cx="10" cy="10" r="8"/><circle class="busy-fill" cx="10" cy="10" r="8" pathLength="100"/></svg><span class="busy-t"></span><span class="busy-n"></span>`;
    document.body.appendChild(p);
  }
  return p;
}
function mainKind(): Kind { return stretchKinds.has("ai") ? "ai" : stretchKinds.has("delete") ? "delete" : "save"; }
function paint() {
  const p = pill(), k = mainKind(), est = estimate(k), el = Date.now() - started;
  (p.querySelector(".busy-t") as HTMLElement).textContent = LABEL[k] + "…";
  const n = p.querySelector(".busy-n") as HTMLElement;
  /* a countdown only where there is something worth counting: the AI, or work already past a second */
  n.textContent = k === "ai" || est > 1000 || el > 1000 ? countdown(est, el) : "";
  const frac = Math.min(1, el / est);
  p.classList.toggle("over", el >= est);
  (p.querySelector(".busy-fill") as SVGElement).style.strokeDashoffset = String(100 - frac * 100);
}
function showPill() { const p = pill(); paint(); p.classList.add("on"); clearInterval(tickTimer); tickTimer = setInterval(paint, 250); }
function hidePill() { clearInterval(tickTimer); const p = document.getElementById("busy"); if (p) p.classList.remove("on", "over", "nudge"); }

function toastShowing(): boolean { const t = document.getElementById("toast"); return !!t && t.style.display === "block"; }
let lastToastChange = 0;
function watchToast() {
  const t = document.getElementById("toast");
  if (!t || (t as HTMLElement & { _bw?: boolean })._bw) return;
  (t as HTMLElement & { _bw?: boolean })._bw = true;
  new MutationObserver(() => { lastToastChange = Date.now(); }).observe(t, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["style"] });
}
function confirmToast(text: string) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = text; t.style.display = "block";
  const mine = t.textContent;
  setTimeout(() => { if (t.textContent === mine) t.style.display = "none"; }, 1500);
}

function lock(t: Tap) {
  if (t.locked) return;
  t.locked = true;
  locked.add(t.key);
  const el = t.el;
  el.classList.add("busy");
  el.setAttribute("aria-busy", "true");
  if ("disabled" in el && !(el as HTMLButtonElement).disabled) { (el as HTMLButtonElement).disabled = true; el.dataset.busyDis = "1"; }
}
function release(t: Tap) {
  locked.delete(t.key);
  const el = t.el;
  el.classList.remove("busy", "tapped");
  el.removeAttribute("aria-busy");
  if (el.dataset.busyDis) { delete el.dataset.busyDis; (el as HTMLButtonElement).disabled = false; }
  /* the button may have been repainted: unlock any copy with the same name */
  document.querySelectorAll(".busy").forEach((b) => { if (keyOf(b) === t.key) { b.classList.remove("busy"); b.removeAttribute("aria-busy"); } });
}

function finished() {
  if (!UI) { stretchKinds = new Set(); return; }
  const ms = Date.now() - started, k = mainKind();
  if (ms > SHOW_AFTER || k === "ai") learn(k, ms);
  clearTimeout(showTimer); hidePill();
  const t = tap;
  if (t && t.kinds.size) {
    /* a short word when the app itself said nothing about the tap's work */
    const said = lastToastChange > t.at || toastShowing();
    if (!said && !t.kinds.has("ai")) confirmToast((t.kinds.has("delete") && !t.kinds.has("save") ? "Deleted" : "Saved") + (navigator.onLine === false ? " on this device" : ""));
    release(t);
    tap = null;
  }
  stretchKinds = new Set();
}

/* count a piece of work; returns the same promise */
export function track<T>(p: Promise<T>, kind: Kind): Promise<T> {
  if (running === 0) { clearTimeout(quietTimer); if (!stretchKinds.size) started = Date.now(); }
  running++;
  stretchKinds.add(kind);
  if (tap && Date.now() - tap.at < ATTACH + (tap.kinds.size ? 60000 : 0)) { tap.kinds.add(kind); lock(tap); }
  clearTimeout(showTimer);
  const p0 = UI ? document.getElementById("busy") : null;
  if (p0 && p0.classList.contains("on")) paint(); else if (UI) showTimer = setTimeout(showPill, kind === "ai" ? 0 : SHOW_AFTER);
  const done = () => {
    running = Math.max(0, running - 1);
    if (running === 0) { clearTimeout(quietTimer); quietTimer = setTimeout(() => { if (running === 0) finished(); }, QUIET); }
  };
  p.then(done, done);
  return p;
}

/* wrap what the legacy app is handed (window.claude.use): the database's writes and the AI calls are counted */
// deno-lint-ignore no-explicit-any
type AnyFn = (...a: any[]) => any;
export function instrument(caps: Record<string, unknown>): Record<string, unknown> {
  const out = { ...caps };
  const db = caps.db as { doc?: AnyFn } | undefined;
  if (db && typeof db.doc === "function") {
    const doc = db.doc.bind(db);
    out.db = Object.assign(Object.create(Object.getPrototypeOf(db)), db, {
      doc(path: string) {
        const d = doc(path);
        return { ...d, set: (o: unknown) => track(Promise.resolve(d.set(o)), "save"), delete: () => track(Promise.resolve(d.delete()), "delete") };
      },
    });
  }
  const sample = caps.sample as (AnyFn & { json?: AnyFn }) | undefined;
  if (typeof sample === "function") {
    const s: AnyFn & { json?: AnyFn } = Object.assign((...a: unknown[]) => track(Promise.resolve(sample(...a)), "ai"), sample);
    if (typeof sample.json === "function") { const j = sample.json; s.json = (...a: unknown[]) => track(Promise.resolve(j(...a)), "ai"); }
    out.sample = s;
  }
  return out;
}

/* the taps themselves */
function onDown(e: Event) {
  const el = (e.target as Element)?.closest?.(TAPPABLE) as HTMLElement | null;
  if (!el || (el as HTMLButtonElement).disabled || own(el)) return;
  el.classList.add("tapped");
  setTimeout(() => { if (!el.classList.contains("busy")) el.classList.remove("tapped"); }, 220);
}
function onClick(e: MouseEvent) {
  const el = (e.target as Element)?.closest?.(TAPPABLE) as HTMLElement | null;
  if (!el || own(el)) return;
  const key = keyOf(el);
  if (locked.has(key) || el.classList.contains("busy")) {
    /* still working on the first tap: swallow the repeat and point at the progress */
    e.preventDefault(); e.stopImmediatePropagation();
    const p = document.getElementById("busy");
    if (p) { p.classList.remove("nudge"); void p.offsetWidth; p.classList.add("nudge"); if (!p.classList.contains("on")) showPill(); }
    return;
  }
  if (tap && tap.kinds.size) return; // work from an earlier tap is still running; this tap is its own thing but leaves it locked
  tap = { el, key, at: Date.now(), kinds: new Set(), locked: false, toastAt: 0 };
  clearTimeout(releaseTimer);
  const mine = tap;
  releaseTimer = setTimeout(() => { if (tap === mine && !mine.kinds.size) { mine.el.classList.remove("tapped"); tap = null; } }, ATTACH);
}

export function installTapFeedback() {
  if ((window as unknown as { _tapFb?: boolean })._tapFb) return;
  (window as unknown as { _tapFb?: boolean })._tapFb = true;
  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("touchstart", () => {}, { passive: true, capture: true }); // lets :active show on iOS
  document.addEventListener("click", onClick, true);
  const w = () => watchToast();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", w); else w();
}
