/* Type-to-filter with quick add for every text box that offers a list (owner, 2026-12-07: "make sure that all drop-downs
   are quick filtering and allow quick adds").

   Any <input list="…"> in the app (a person, an organization, a label, a filter value) gets this menu instead of the
   browser's own datalist popup, which Safari draws oddly and which never says that a new name is welcome. The menu
   filters as you type (best matches first) and, when the box says what it adds (data-add="person"), ends with
   "＋ Add new person “Dan Lassen”". Picking a row writes it into the box and fires input and change, so the code that
   already reads the box is unchanged; whatever creates the new record on save still does. Filters have no data-add,
   so they only filter. The look is the select menu's (.selmenu), so there is one picker style. */

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Options that match the typed words, best first: exact, then the first word, then starts with, then a word starts with, then contains. */
export function comboMatches(opts: readonly string[], query: string, max = 60): string[] {
  const q = fold(query), seen = new Set<string>(), out: [number, number, string][] = [];
  opts.forEach((o, i) => {
    const v = String(o ?? "").trim(), f = fold(v);
    if (!v || seen.has(f)) return;
    seen.add(f);
    if (!q) { out.push([0, i, v]); return; }
    const words = q.split(/\s+/).filter(Boolean);
    let rank = -1;
    if (f === q) rank = 0;
    else if (f.startsWith(q) && /^[\s,.()/-]/.test(f.slice(q.length))) rank = 1;
    else if (f.startsWith(q)) rank = 2;
    else if (words.every(w => f.split(/[\s,.()/-]+/).some(x => x.startsWith(w)))) rank = 3;
    else if (f.includes(q)) rank = 4;
    if (rank >= 0) out.push([rank, i, v]);
  });
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map(x => x[2]);
}

/** Whether to offer "Add new …" for the typed words: something typed that is not already one of the options. */
export function offerAdd(opts: readonly string[], query: string): boolean {
  const q = fold(query);
  return !!q && !opts.some(o => fold(String(o ?? "")) === q);
}

/* ---------- the menu ---------- */

type Row = { value: string; add?: boolean };
type Open = { inp: HTMLInputElement; menu: HTMLDivElement; rows: Row[]; hl: number };
let cur: Open | null = null;

const escHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function listOf(inp: HTMLInputElement): string[] {
  const id = inp.dataset.combo || "";
  const dl = id ? document.getElementById(id) : null;
  if (!dl) return [];
  return [...dl.querySelectorAll("option")].map(o => o.value || o.textContent || "");
}

/** Take over a box that has a list: keep the list's id, drop the native popup. */
function adopt(inp: HTMLInputElement): boolean {
  const l = inp.getAttribute("list");
  if (l) { inp.dataset.combo = l; inp.removeAttribute("list"); inp.setAttribute("autocomplete", "off"); }
  return !!inp.dataset.combo;
}

export function closeCombo(): void { if (cur) { cur.menu.remove(); cur = null; } }

function place(o: Open): void {
  const r = o.inp.getBoundingClientRect(), vv = window.visualViewport, vh = vv ? vv.height + vv.offsetTop : innerHeight;
  const m = o.menu;
  m.style.minWidth = Math.max(220, Math.round(r.width)) + "px";
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - Math.max(220, r.width) - 8)) + "px";
  const below = vh - r.bottom - 8, above = r.top - 8;
  const h = Math.min(320, m.scrollHeight || 320);
  if (below >= Math.min(h, 200) || below >= above) { m.style.top = r.bottom + 2 + "px"; m.style.bottom = ""; m.style.maxHeight = Math.max(120, below) + "px"; }
  else { m.style.top = ""; m.style.bottom = innerHeight - r.top + 2 + "px"; m.style.maxHeight = Math.max(120, above) + "px"; }
}

function paint(o: Open): void {
  const q = o.inp.value.trim(), opts = listOf(o.inp), noun = o.inp.dataset.add || "";
  const hits = comboMatches(opts, q);
  o.rows = hits.map(v => ({ value: v }));
  if (noun && offerAdd(opts, q)) o.rows.push({ value: q, add: true });
  if (!o.rows.length) { o.menu.hidden = true; return; }
  o.menu.hidden = false;
  if (o.hl >= o.rows.length) o.hl = o.rows.length - 1;
  const same = fold(q);
  o.menu.innerHTML = `<div class="opts" role="listbox">${o.rows.map((r, i) => `<div class="opt${r.add ? " add" : ""}${!r.add && fold(r.value) === same ? " cur" : ""}${i === o.hl ? " hl" : ""}" role="option" data-i="${i}">${r.add ? `<span class="ink2">＋ Add new ${escHtml(noun)}</span> “${escHtml(r.value)}”` : escHtml(r.value)}</div>`).join("")}</div>`;
  place(o);
  const h = o.menu.querySelector(".hl") as HTMLElement | null;
  if (h && h.scrollIntoView) h.scrollIntoView({ block: "nearest" });
}

function show(inp: HTMLInputElement): void {
  if (!cur || cur.inp !== inp) {
    closeCombo();
    const menu = document.createElement("div");
    menu.className = "selmenu combomenu";
    menu.setAttribute("data-combo-menu", "1");
    document.body.appendChild(menu);
    cur = { inp, menu, rows: [], hl: -1 };
    /* mousedown keeps focus in the box and picks (a tap on a phone sends it too, a scroll does not) */
    menu.addEventListener("mousedown", e => {
      e.preventDefault(); e.stopPropagation();
      const d = (e.target as HTMLElement).closest(".opt[data-i]") as HTMLElement | null;
      if (d && cur) choose(cur, cur.rows[+(d.dataset.i || 0)]);
    });
    menu.addEventListener("click", e => e.stopPropagation());
  }
  cur.hl = inp.value.trim() ? 0 : -1;
  paint(cur);
}

function choose(o: Open, r: Row | undefined): void {
  if (!r) return;
  const inp = o.inp;
  closeCombo();
  inp.value = r.value;
  inp.dataset.comboNew = r.add ? "1" : "";
  inp.dispatchEvent(new Event("input", { bubbles: true }));
  inp.dispatchEvent(new Event("change", { bubbles: true }));
}

let installed = false;
export function installCombos(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  const box = (t: EventTarget | null) => (t instanceof HTMLInputElement && (t.hasAttribute("list") || t.dataset.combo) ? t : null);
  document.addEventListener("focusin", e => { const i = box(e.target); if (i && !i.readOnly && !i.disabled && adopt(i)) show(i); }, true);
  /* a box drawn with focus already in it, or tapped again after Escape */
  document.addEventListener("mousedown", e => {
    const i = box(e.target);
    if (i && document.activeElement === i && adopt(i) && !cur) show(i);
    else if (cur && !(e.target as HTMLElement).closest?.("[data-combo-menu]") && e.target !== cur.inp) closeCombo();
  }, true);
  document.addEventListener("input", e => { const i = box(e.target); if (i && e.isTrusted && adopt(i)) show(i); }, true);
  document.addEventListener("focusout", e => { if (cur && e.target === cur.inp) setTimeout(() => { if (cur && document.activeElement !== cur.inp) closeCombo(); }, 0); }, true);
  /* runs before the page's own key handlers, so Enter on a row picks it and goes no further */
  document.addEventListener("keydown", e => {
    const o = cur;
    if (!o || e.target !== o.inp || o.menu.hidden) return;
    const n = o.rows.length;
    if (e.key === "ArrowDown") { o.hl = Math.min(n - 1, o.hl + 1); paint(o); }
    else if (e.key === "ArrowUp") { o.hl = Math.max(0, o.hl - 1); paint(o); }
    else if (e.key === "Escape") closeCombo();
    else if (e.key === "Enter" && o.hl >= 0) choose(o, o.rows[o.hl]);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  window.addEventListener("scroll", e => { if (cur && !(e.target instanceof Element && e.target.closest("[data-combo-menu]"))) place(cur); }, true);
  window.addEventListener("resize", () => { if (cur) place(cur); });
  window.visualViewport?.addEventListener("resize", () => { if (cur) place(cur); });
}
