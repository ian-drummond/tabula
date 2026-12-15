/* Things move instead of popping (owner, 2026-12-15: "all things should animate/move smoothly"). One place for the app's
   enter and leave motion, so every part moves the same way and all of it stops with reduced motion (docs/DESIGN.md › Motion):

   - a page eases in when you go to another page, rows new since the last paint of the same page fade in (a bulk change, such
     as a sync, lands without it), and rows that moved (one above unfolded, arrived or left) glide to their new place (`before` +
     `painted`);
   - menus close as they opened, and a <details> section eases its content in when it opens (`watchMenus`);
   - the sheet (`#modal`) pops in on a desktop, rises on a phone, slides from the right when it is a side panel (Ask), and leaves
     the way it came (`modalOpened`/`modalClosed`); the phone's item sheet does the same through `enter`/`leave`.

   Kept small and quiet: ~200 ms, the app's `--ease` curve, short distances. */

const EASE = "cubic-bezier(.2,.8,.2,1)";
const EASE_IN = "cubic-bezier(.4,0,1,1)";
/** What counts as a row: list rows and Inbox cards. */
const ROW = ".it[data-id], .ibcard[data-id]";

/** Motion is on unless the system asks for less (or the browser can't animate). */
export function ok(): boolean {
  return typeof window !== "undefined" && typeof Element.prototype.animate === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Ids now on the page that were not in the last paint of the same page; none when too many changed at once. */
export function freshIds(prev: ReadonlySet<string> | null, now: readonly string[], max = 6): string[] {
  if (!prev) return [];
  const f = now.filter(id => !prev.has(id));
  return f.length > max ? [] : f;
}

const rowIds = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>(ROW)].map(r => r.dataset.id || "").filter(Boolean);

let lastPage = "";
let lastIds: Set<string> | null = null;

/** Called after the page content is painted. `page` names the page (view and its argument). */
export function painted(c: HTMLElement, page: string): void {
  const ids = rowIds(c);
  const moved = page !== lastPage;
  const fresh = moved ? [] : freshIds(lastIds, ids);
  lastPage = page;
  lastIds = new Set(ids);
  if (!ok()) { spots = null; return; }
  if (moved) {
    spots = null;
    // opacity only: a transform on the page would move its fixed bars (the note toolbar, the review bar) for the moment
    c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    return;
  }
  glideRows(c);
  for (const id of fresh) {
    [...c.querySelectorAll<HTMLElement>(ROW)].filter(r => r.dataset.id === id).forEach(r =>
      r.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: EASE }));
  }
}

/* Rows glide (FLIP): just before the page repaints, `before` notes where each row sits; after, a row that moved (because one above
   unfolded, arrived or left) starts where it was and glides to its new place. Only rows on or near the screen, and only on the same
   page. */
type Spot = Map<string, number>;
let spots: Spot | null = null;
const MAX_ROWS = 80;
function rowSpots(c: HTMLElement): Spot {
  const m: Spot = new Map(), seen = new Map<string, number>(), h = window.innerHeight, y = window.scrollY;
  for (const r of c.querySelectorAll<HTMLElement>(ROW)) {
    const id = r.dataset.id || "", n = (seen.get(id) || 0) + 1; seen.set(id, n);
    const t = r.getBoundingClientRect().top;
    if (t < -h || t > 2 * h) continue; // on or near the screen (a row can move onto it from below)
    m.set(id + "#" + n, t + y);
    if (m.size >= MAX_ROWS) break;
  }
  return m;
}
/** Called just before the page content is replaced. */
export function before(c: HTMLElement, page: string): void {
  if (!ok() || page !== lastPage) { spots = null; return; }
  // painted twice in a row (the app often repaints again at once): the rows haven't started gliding yet, so keep where they were
  spots = lastGlide && performance.now() - lastGlide.at < 60 ? lastGlide.from : rowSpots(c);
}
let lastGlide: { from: Spot; at: number } | null = null;
/** How far each row moved, for those that moved more than a pixel (ids as `id#n`, the nth row with that id). */
export function moves(was: ReadonlyMap<string, number>, now: ReadonlyMap<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  for (const [k, y] of now) { const o = was.get(k); if (o != null && Math.abs(o - y) > 1) out.set(k, o - y); }
  return out;
}
function glideRows(c: HTMLElement): void {
  const was = spots; spots = null;
  if (!was || !was.size) return;
  lastGlide = { from: was, at: performance.now() };
  const now = rowSpots(c), mv = moves(was, now);
  if (!mv.size) return;
  const seen = new Map<string, number>();
  for (const r of c.querySelectorAll<HTMLElement>(ROW)) {
    const id = r.dataset.id || "", n = (seen.get(id) || 0) + 1; seen.set(id, n);
    const d = mv.get(id + "#" + n);
    if (d) r.animate([{ transform: `translateY(${Math.round(d)}px)` }, { transform: "none" }], { duration: 240, easing: EASE });
  }
}

/* Menus close as they opened: the app closes a menu by taking off `.open`, which hides it at once. A watcher sees that and puts a
   copy of the menu where it was for the moment it fades (a desktop) or sinks (a phone, where a menu is a sheet). The copy can't be
   clicked and isn't a menu to the rest of the app (no `.open`, no id). */
let watching = false;
export function watchMenus(): void {
  if (watching || typeof MutationObserver === "undefined") return;
  watching = true;
  const mo = new MutationObserver(recs => {
    for (const r of recs) {
      const el = r.target as HTMLElement;
      if (!(el instanceof HTMLElement) || el.classList.contains("open") || el.classList.contains("out") || el.classList.contains("mghost")) continue;
      if (!/(^|\s)open(\s|$)/.test(r.oldValue || "")) continue;
      if (!(el.classList.contains("menu") || el.id === "mmenu") || !el.isConnected || !ok()) continue;
      ghost(el);
    }
    mo.takeRecords();
  });
  // a "More" or other <details> opens with its content easing in, rather than appearing all at once
  document.addEventListener("toggle", e => {
    const d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.open || !ok()) return;
    for (const k of d.children) if (k.tagName !== "SUMMARY")
      (k as HTMLElement).animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: EASE });
  }, true);
  mo.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
  function ghost(el: HTMLElement) {
    el.classList.add("open");
    const rc = el.getBoundingClientRect(), cs = getComputedStyle(el), sheet = cs.position === "fixed" && rc.bottom >= window.innerHeight - 40;
    const g = el.cloneNode(true) as HTMLElement;
    const keep = { display: cs.display, background: cs.backgroundColor, radius: cs.borderRadius, shadow: cs.boxShadow, filter: cs.backdropFilter };
    el.classList.remove("open");
    if (!rc.width || !rc.height) return;
    g.removeAttribute("id"); g.classList.remove("open"); g.classList.add("mghost");
    g.setAttribute("aria-hidden", "true"); g.inert = true;
    Object.assign(g.style, { position: "fixed", left: rc.left + "px", top: rc.top + "px", width: rc.width + "px", height: rc.height + "px",
      right: "auto", bottom: "auto", margin: "0", display: keep.display, backgroundColor: keep.background, borderRadius: keep.radius,
      boxShadow: keep.shadow, backdropFilter: keep.filter, pointerEvents: "none", boxSizing: "border-box", overflow: "hidden", zIndex: "var(--z-top)" });
    document.body.appendChild(g);
    const a = g.animate(sheet
      ? [{ transform: "none" }, { transform: `translateY(${Math.round(window.innerHeight - rc.top)}px)` }]
      : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-3px) scale(.98)" }],
      { duration: sheet ? 220 : 130, easing: EASE_IN, fill: "forwards" });
    const end = () => g.remove();
    a.onfinish = end; a.oncancel = end;
  }
}

/** Forget the last page, so the next paint counts as a new page (after signing in, say). */
export function reset(): void { lastPage = ""; lastIds = null; }

export type Kind = "sheet" | "pop" | "right";
const OUT: Record<Kind, Keyframe> = {
  sheet: { opacity: 1, transform: "translateY(calc(100% + 24px))" },
  right: { opacity: 1, transform: "translateX(100%)" },
  pop: { opacity: 0, transform: "translateY(4px) scale(.98)" },
};
const IN_MS: Record<Kind, number> = { sheet: 360, right: 280, pop: 180 };
const OUT_MS: Record<Kind, number> = { sheet: 220, right: 200, pop: 150 };

export type Leave = { cancel: () => void };

/** Play `el`'s way out, then run `done`. Returns a handle to stop it (when the same thing opens again first). With motion off,
    or while a finger is dragging it (it carries its own transform), `done` runs at once. */
export function leave(el: HTMLElement, kind: Kind, done: () => void): Leave | null {
  if (!ok() || el.style.transform) { done(); return null; }
  const a = el.animate([{ opacity: 1, transform: "none" }, OUT[kind]], { duration: OUT_MS[kind], easing: EASE_IN, fill: "forwards" });
  let over = false;
  a.onfinish = () => { if (over) return; over = true; done(); a.cancel(); };
  return { cancel: () => { if (over) return; over = true; a.onfinish = null; a.cancel(); } };
}

/** Play `el`'s way in ("sheet": up from the bottom edge; "right": in from the right edge; "pop": a small fade and grow). */
export function enter(el: HTMLElement, kind: Kind): void {
  if (!ok() || el.style.transform) return;
  el.animate([OUT[kind], { opacity: 1, transform: "none" }], { duration: IN_MS[kind], easing: kind === "pop" ? EASE : "cubic-bezier(.32,.72,0,1)" });
}

/* The sheet (#modal: a scrim holding #mbox). It opens with the box popping in on a desktop, or rising on a phone (where the box
   sits at the bottom), while the scrim fades; it closes the same way back. `on` keeps meaning "open" the whole time: a closing
   sheet only wears `.closing`, which keeps it drawn and lets clicks through. */
let modalOut: (() => void) | null = null;
/** How a sheet sits decides how it moves: at the bottom (a phone) it rises, at the right edge (Ask) it slides, else it pops. */
export function kindOf(alignItems: string, justifyContent: string): Kind {
  if (/(^|-)end$/.test(alignItems)) return "sheet"; // flex-end, end, or flow-end (as Chromium reports one)
  if (alignItems === "stretch" && /(^|-)end$/.test(justifyContent)) return "right";
  return "pop";
}
const kindIn = (m: HTMLElement) => { const cs = getComputedStyle(m); return kindOf(cs.alignItems, cs.justifyContent); };

export function modalOpened(m: HTMLElement, box: HTMLElement): void {
  const wasClosing = !!modalOut;
  if (modalOut) modalOut();
  if (!ok()) return;
  // after the caller's own code: some sheets get their layout class (askbox…) just after the box is filled
  queueMicrotask(() => {
    if (!m.classList.contains("on")) return;
    enter(box, kindIn(m));
    if (!wasClosing) m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
  });
}

export function modalClosed(m: HTMLElement, box: HTMLElement): void {
  if (modalOut) modalOut();
  if (!ok() || box.style.transform) return;
  const k = kindIn(m);
  m.classList.add("closing");
  const fadeOut = m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: OUT_MS[k], easing: "ease-in", fill: "forwards" });
  const h = leave(box, k, () => end());
  const end = () => { if (modalOut !== end) return; modalOut = null; h?.cancel(); fadeOut.cancel(); m.classList.remove("closing"); };
  modalOut = end;
}
