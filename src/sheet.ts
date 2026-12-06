/* Every sheet (the one pop-up, `#modal > #mbox`) laid out like an iOS sheet (owner, 2026-12-06, on the From your note sheet: "It
   looks clobbered together, not an Apple design", then "Do for all!"). The legacy app writes each sheet as loose markup: an h3 title,
   grey help, a form (`.f`: label, field, label, field…), and a last row of buttons. Rather than rewrite fifty sheets, this module
   reshapes that markup as it appears, the same way for every sheet:

   - the title becomes a navigation bar: Cancel at the left, the title in the middle, the one main action (Save, Done, Close) at
     the right, all moved as they are, so their ids and handlers keep working;
   - a form becomes an inset group of rows (label at the left, field at the right; a text box under its label; a check box a switch);
   - grey help becomes a footnote; the rest of the buttons stay at the bottom as one row.

   Sheets with a layout of their own (Capture, Ask, From your note) are left alone. Which button goes where is `planNav` (tested). */

export type Btn = { text: string; pri: boolean; id: string; act: string; close: boolean };
export type Plan = { left: number | null; right: number | null };

const CANCEL = /^(cancel|not now|decide later|never mind)$/i;
const DONE = /^(done|close|ok)$/i;

/* left: a Cancel. right: the one primary, if it is the only other button; else a lone Done or Close. Nothing moves when the
   bottom row holds more than one other action (they stay together there, under the content). */
export function planNav(bs: Btn[]): Plan {
  const left = bs.findIndex(b => CANCEL.test(b.text.trim()));
  const rest = bs.map((_, i) => i).filter(i => i !== left);
  let right: number | null = null;
  if (rest.length === 1) {
    const b = bs[rest[0]];
    if (b.pri || DONE.test(b.text.trim()) || b.act === "mclose") right = rest[0];
  } else if (rest.length > 1) {
    const pri = rest.filter(i => bs[i].pri);
    const done = rest.filter(i => !bs[i].pri && (DONE.test(bs[i].text.trim()) || bs[i].act === "mclose"));
    // "Close" beside other actions: the close goes up, the actions stay
    if (!pri.length && done.length === 1) right = done[0];
    else if (pri.length === 1 && DONE.test(bs[pri[0]].text.trim())) right = pri[0];
  }
  return { left: left < 0 ? null : left, right };
}

const OWN = ["capbox", "askbox", "ccbox"];
const isBtn = (e: Element): e is HTMLButtonElement => e.tagName === "BUTTON";

function describe(b: HTMLButtonElement): Btn {
  return {
    text: b.textContent || "",
    pri: b.classList.contains("pri"),
    id: b.id || "",
    act: b.dataset.act || "",
    close: b.getAttribute("aria-label") === "Close" || !!b.dataset.close,
  };
}

/* the title: a leading h3, or a header row whose first element is an h3 (with a × and maybe a link or two) */
function header(box: HTMLElement): { h: HTMLElement; row: HTMLElement | null } | null {
  const first = box.firstElementChild as HTMLElement | null;
  if (!first) return null;
  if (first.tagName === "H3") return { h: first, row: null };
  const h = first.querySelector(":scope > h3") as HTMLElement | null;
  if (h && (first.classList.contains("row") || first.classList.contains("sheet-h"))) return { h, row: first };
  return null;
}

/* the last row of the sheet that holds buttons directly (the actions) */
function actionRow(box: HTMLElement, skip: Element | null): HTMLElement | null {
  const kids = Array.from(box.children).reverse();
  for (const k of kids) {
    if (k === skip) continue;
    if (k.tagName === "BUTTON") return box; // a bare button at the end (Fields' Done)
    if (k.classList.contains("row") && Array.from(k.children).some(isBtn)) return k as HTMLElement;
    if (k.tagName === "P" || k.tagName === "DIV") break;
  }
  return null;
}

/* a form `.f` (label, then its field or fields, then the next label) becomes rows of one group */
function shapeForm(f: HTMLElement) {
  if (f.dataset.sh) return;
  f.dataset.sh = "1";
  const kids = Array.from(f.children) as HTMLElement[];
  let row: HTMLElement | null = null;
  for (const k of kids) {
    const lone = k.tagName === "LABEL" && !k.querySelector("input,select,textarea");
    if (lone || !row) {
      row = document.createElement("div");
      row.className = "sh-r";
      f.insertBefore(row, k);
    }
    row.appendChild(k);
  }
  f.querySelectorAll<HTMLElement>(".sh-r").forEach(r => {
    if (r.querySelector("textarea, .mdf, .chips, [contenteditable]") || r.children.length > 2) r.classList.add("sh-stack");
    if (r.children.length === 1 && r.firstElementChild?.tagName === "LABEL" && r.querySelector("input[type=checkbox]")) r.classList.add("sh-sw");
  });
  f.classList.add("sh-grp");
}

/* loose rows at the top level of a sheet (a list of `.mlr` rows, or check boxes one per line) go in one inset group */
const boxLine = (e: Element) =>
  (e.tagName === "LABEL" && !!e.querySelector(":scope > input[type=checkbox], :scope > input[type=radio]")) ||
  (e.tagName === "P" && e.children.length === 1 && e.firstElementChild!.tagName === "LABEL" && !!e.firstElementChild!.querySelector(":scope > input[type=checkbox], :scope > input[type=radio]"));
function groupRuns(box: HTMLElement) {
  const kinds: [string, (e: Element) => boolean][] = [["sh-list", e => e.classList.contains("mlr")], ["sh-sws", boxLine]];
  for (const [cls, test] of kinds) {
    let run: Element[] = [];
    const flush = () => {
      if (run.length) {
        const g = document.createElement("div");
        g.className = "sh-grp " + cls;
        run[0].before(g);
        run.forEach(e => {
          const l = e.tagName === "P" ? e.firstElementChild! : e;
          if (cls === "sh-sws") { l.classList.add("sh-r", "sh-sw1"); g.appendChild(l); if (e !== l) e.remove(); }
          else { e.classList.add("sh-r"); g.appendChild(e); }
        });
      }
      run = [];
    };
    Array.from(box.children).forEach(c => (test(c) ? run.push(c) : flush()));
    flush();
  }
}

export function shapeSheet(box: HTMLElement) {
  if (box.querySelector(":scope > .sh-nav")) return;
  box.classList.remove("sh");
  if (OWN.some(c => box.classList.contains(c))) return;
  const hd = header(box);
  if (!hd) return;
  box.classList.add("sh");
  const nav = document.createElement("div");
  nav.className = "sh-nav";
  const L = document.createElement("span"), T = document.createElement("div"), R = document.createElement("span");
  L.className = "sh-l"; T.className = "sh-t"; R.className = "sh-rt";
  nav.append(L, T, R);

  // the title (its count, if any, stays with it)
  const h = hd.h;
  h.style.margin = "";
  T.appendChild(h);
  if (hd.row) {
    // what else the header row held (a ×, History, Drafts…) goes to the right; the rest of the row (a lead line) stays
    Array.from(hd.row.children).forEach(c => {
      if (c.classList.contains("sp")) c.remove();
      else if (isBtn(c) || c.tagName === "A") R.appendChild(c);
    });
    if (!hd.row.children.length) hd.row.remove();
    else hd.row.classList.add("sh-head");
  }
  box.insertBefore(nav, box.firstChild);

  // the actions
  const ar = actionRow(box, nav);
  if (ar) {
    const bs = (ar === box ? [box.lastElementChild!] : Array.from(ar.children)).filter(isBtn) as HTMLButtonElement[];
    const p = planNav(bs.map(describe));
    const hasX = Array.from(R.children).some(c => isBtn(c) && (describe(c).close || (!c.textContent?.trim() && !!c.querySelector("svg"))));
    if (p.left != null) { bs[p.left].classList.add("lnk"); L.appendChild(bs[p.left]); }
    if (p.right != null && !hasX) {
      const b = bs[p.right];
      b.classList.remove("pri");
      b.classList.add("lnk", "sh-main");
      R.appendChild(b);
    }
    if (ar !== box) {
      Array.from(ar.querySelectorAll(":scope > .sp")).forEach(s => s.remove());
      if (!Array.from(ar.children).some(c => isBtn(c) || c.tagName === "A" || c.tagName === "INPUT" || c.tagName === "SELECT")) ar.remove();
      else ar.classList.add("sh-acts");
    }
  }
  // a header × is the right-hand control; a grey round one, as on iOS
  Array.from(R.children).forEach(c => { if (isBtn(c) && (describe(c).close || (!c.textContent?.trim() && c.querySelector("svg")))) c.classList.add("sh-x"); });

  box.querySelectorAll<HTMLElement>(":scope > .f, :scope > div > .f").forEach(shapeForm);
  groupRuns(box);
  box.querySelectorAll<HTMLElement>(":scope > p.mute, :scope > .sheet-h > p, :scope > .mute.dsm").forEach(p => p.classList.add("sh-note"));
}

/* reshape whenever a sheet's content is written (openModal, or a sheet that repaints itself) */
export function installSheets() {
  const box = document.getElementById("mbox");
  if (!box) return;
  const run = () => { try { shapeSheet(box); } catch { /* a sheet keeps its own layout */ } };
  new MutationObserver(run).observe(box, { childList: true });
}
