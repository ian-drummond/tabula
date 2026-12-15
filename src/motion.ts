/* Things move instead of popping (owner, 2026-12-15: "all things should animate/move smoothly"). One place for the app's
   enter and leave motion, so every part moves the same way and all of it stops with reduced motion (docs/DESIGN.md › Motion):

   - a page eases in when you go to another page (`pageIn`), and rows new since the last paint of the same page fade in
     (`newRows`; a bulk change, such as a sync, lands without it);
   - the sheet (`#modal`) pops in on a desktop, rises on a phone, slides from the right when it is a side panel (Ask), and leaves
     the way it came (`modalOpened`/`modalClosed`); the phone's item sheet does the same through `enter`/`leave`.

   Kept small and quiet: ~200 ms, the app's `--ease` curve, short distances. */

const EASE = "cubic-bezier(.2,.8,.2,1)";
const EASE_IN = "cubic-bezier(.4,0,1,1)";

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

const rowIds = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>(".it[data-id]")].map(r => r.dataset.id || "").filter(Boolean);

let lastPage = "";
let lastIds: Set<string> | null = null;

/** Called after the page content is painted. `page` names the page (view and its argument). */
export function painted(c: HTMLElement, page: string): void {
  const ids = rowIds(c);
  const moved = page !== lastPage;
  const fresh = moved ? [] : freshIds(lastIds, ids);
  lastPage = page;
  lastIds = new Set(ids);
  if (!ok()) return;
  if (moved) {
    // opacity only: a transform on the page would move its fixed bars (the note toolbar, the review bar) for the moment
    c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    return;
  }
  for (const id of fresh) {
    c.querySelectorAll<HTMLElement>(`.it[data-id="${CSS.escape(id)}"]`).forEach(r =>
      r.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: EASE }));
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
