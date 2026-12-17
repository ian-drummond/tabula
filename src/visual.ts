/* The desktop's visual language (owner, 2026-12-07: "a lot of text, not a lot of visual distinction… chips and cards and clear icons
   that are consistent"; mockups in project files visual-desktop/). One icon per kind and per field, used the same way on a row, a
   card and the task panel. This module holds the parts that are decisions, not drawing: the icon set, which icon a kind and a source
   take, the Inbox layout setting, and how Review mode steps through the Inbox. app.js draws (window.tabulaVisual, `VZ` there). */

/** 16×16 stroked paths, the same grid and stroke as app.js's ICON set (merged into it on load). */
export const ICONS: Record<string, string> = {
  /* hidden because it may be sensitive: an eye struck through (redacted passages) */
  eyeOff:
    '<path d="M2 8s2.2-4.2 6-4.2c1.2 0 2.2.4 3.1 1M14 8s-2.2 4.2-6 4.2c-1.2 0-2.2-.4-3.1-1"/><path d="M6.6 9.4a2 2 0 0 1 2.8-2.8M2.5 13.5l11-11"/>',
  /* a voice note (src/voice.ts): a recording's waveform, on rows, the record button and the Audio page */
  wave: '<path d="M2.5 7v2M5 5v6M7.5 2.5v11M10 5.5v5M12.5 7v2"/>',
  kTask: '<circle cx="8" cy="8" r="5.8"/><path d="m5.4 8.2 1.8 1.8 3.5-3.7"/>',
  kEvent: '<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5.5 1.8v2.4M10.5 1.8v2.4"/>',
  kMeet:
    '<circle cx="5.5" cy="6" r="2.1"/><circle cx="11" cy="6" r="2.1"/><path d="M1.8 13.5c.4-2.3 2-3.5 3.7-3.5s3.3 1.2 3.7 3.5M8.8 10.3c.6-.2 1.4-.3 2.2-.3 1.7 0 3.3 1.2 3.7 3.5"/>',
  kNote: '<path d="M4 2h5.5L12.5 5v9H4z"/><path d="M9.5 2v3h3M6 8h4.5M6 10.5h4.5"/>',
  kDoc: '<path d="M10.5 5.5 6 10a1.6 1.6 0 0 0 2.3 2.3l5-5a3 3 0 0 0-4.3-4.3l-5 5a4.3 4.3 0 0 0 6.1 6.1l3.4-3.4"/>',
  kPerson: '<circle cx="8" cy="5.5" r="2.7"/><path d="M2.8 14c.6-3 2.7-4.6 5.2-4.6s4.6 1.6 5.2 4.6"/>',
  kOrg: '<path d="M3 14V3.5L8.5 2v12M8.5 6H13v8M2 14h12M5 6h1.5M5 8.5h1.5M5 11h1.5M10.5 8.5H11M10.5 11H11"/>',
  due: '<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5.5 1.8v2.4M10.5 1.8v2.4M5.5 9.5h1.5"/>',
  hourglass: '<path d="M4.5 2h7M4.5 14h7M5 2c0 3.2 6 3.8 6 6s-6 2.8-6 6M11 2c0 3.2-6 3.8-6 6s6 2.8 6 6"/>',
  mail: '<rect x="2" y="3.5" width="12" height="9" rx="1.6"/><path d="m2.5 4.5 5.5 4.3 5.5-4.3"/>',
  pen: '<path d="M10.8 2.7a1.6 1.6 0 0 1 2.3 2.3L6 12.1l-3.1.8.8-3.1z"/>',
  spark: '<path d="M8 2v3M8 11v3M2 8h3M11 8h3M4 4l2 2M10 10l2 2M4 12l2-2M10 6l2-2"/>',
  quote: '<path d="M3 9.5h3V13H3zM3 9.5c0-3 1-4.5 3-5M9.5 9.5h3V13h-3zM9.5 9.5c0-3 1-4.5 3-5"/>',
  stack: '<rect x="3" y="5" width="10" height="9" rx="1.6"/><path d="M4.5 3h7M6 1.5h4"/>',
  grid: '<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>',
  rows: '<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/>',
  place: '<path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14z"/><circle cx="8" cy="6.5" r="1.6"/>',
  photo: '<rect x="2" y="3" width="12" height="10" rx="2"/><circle cx="6" cy="6.8" r="1.3"/><path d="m2.5 11.5 3.3-3 2.5 2.2 2-1.7 3.2 2.8"/>',
  person: '<circle cx="8" cy="5.5" r="2.7"/><path d="M2.8 14c.6-3 2.7-4.6 5.2-4.6s4.6 1.6 5.2 4.6"/>',
  cake: '<path d="M3 14V9.5A1.5 1.5 0 0 1 4.5 8h7A1.5 1.5 0 0 1 13 9.5V14M2 14h12M3 11c1.2.9 2.2.9 3.3 0s2.2-.9 3.4 0 2.2.9 3.3 0M8 5.5V8M8 2.5c.8.8.8 1.8 0 2.2-.8-.4-.8-1.4 0-2.2z"/>',
  phone: '<path d="M4 2.5h2l1 3-1.5 1a7 7 0 0 0 3.5 3.5l1-1.5 3 1v2a1.5 1.5 0 0 1-1.5 1.5A10.5 10.5 0 0 1 2.5 4 1.5 1.5 0 0 1 4 2.5z"/>',
  /* document types (src/library.ts docType): a page with its corner turned, and what is on it */
  fDoc: '<path d="M4 1.8h5.3L12 4.5v9.7H4z"/><path d="M9.3 1.8v2.7H12M6 7.5h4M6 9.7h4M6 11.9h2.6"/>',
  fSheet: '<path d="M4 1.8h5.3L12 4.5v9.7H4z"/><path d="M9.3 1.8v2.7H12M5.8 7h4.4v5.2H5.8zM5.8 9.6h4.4M8 7v5.2"/>',
  fSlides: '<path d="M4 1.8h5.3L12 4.5v9.7H4z"/><path d="M9.3 1.8v2.7H12"/><rect x="5.6" y="7.2" width="4.8" height="3.6" rx=".6"/>',
  fPdf: '<path d="M4 1.8h5.3L12 4.5v9.7H4z"/><path d="M9.3 1.8v2.7H12M5.7 12c1.3-.6 3.2-3.6 2.6-5.1-.5-1.2-1.6.4-.4 2.1.9 1.3 2.4 2 2.6 1.3.2-.8-2.2-.6-4.8 1.7z"/>',
  fWeb: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c1.8 1.8 2.6 3.8 2.6 6S9.8 12.2 8 14M8 2C6.2 3.8 5.4 5.8 5.4 8s.8 4.2 2.6 6"/>',
  fFile: '<path d="M4 1.8h5.3L12 4.5v9.7H4z"/><path d="M9.3 1.8v2.7H12"/>',
  /* the note editor's formatting bar and / menu (src/liveText.ts, src/liveEditor.ts) */
  fBold: '<path d="M4.8 2.8h3.9a2.5 2.5 0 0 1 0 5H4.8zM4.8 7.8h4.6a2.7 2.7 0 0 1 0 5.4H4.8z" stroke-width="1.9"/>',
  fItalic: '<path d="M7 2.8h5M4 13.2h5M9.6 2.8 6.4 13.2"/>',
  fStrike: '<path d="M2.5 8h11M11 4.4c-.5-1-1.6-1.6-3-1.6-1.8 0-3 .9-3 2.3 0 .8.4 1.4 1.1 1.8M5 11.4c.5 1.1 1.6 1.8 3.1 1.8 1.8 0 3-.9 3-2.4 0-.4-.1-.8-.3-1.1"/>',
  fCode: '<path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5"/>',
  fHead: '<path d="M4 2.8v10.4M12 2.8v10.4M4 8h8"/>',
  fH1: '<path d="M2.5 3.5v9M8.5 3.5v9M2.5 8h6M11.3 7.6l1.7-1.1v6"/>',
  fH2: '<path d="M2.5 3.5v9M8.5 3.5v9M2.5 8h6M10.8 7.4a1.5 1.5 0 0 1 2.9.5c0 1.2-2.9 2.6-2.9 4.6h3"/>',
  fH3: '<path d="M2.5 3.5v9M8.5 3.5v9M2.5 8h6M10.8 6.8h2.8l-1.6 2a1.6 1.6 0 1 1-1.4 2.6"/>',
  fUl: '<path d="M6.5 4h7.5M6.5 8h7.5M6.5 12h7.5"/><circle cx="3" cy="4" r="1" fill="currentColor" stroke="none"/><circle cx="3" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="3" cy="12" r="1" fill="currentColor" stroke="none"/>',
  fOl: '<path d="M6.5 4h7.5M6.5 8h7.5M6.5 12h7.5M2.2 3.2 3.3 2.6v3M2.1 9.1a.9.9 0 0 1 1.8.2c0 .7-1.8 1.4-1.8 2.4h1.9" stroke-width="1.3"/>',
  fCheck: '<rect x="1.8" y="2.2" width="4" height="4" rx="1"/><rect x="1.8" y="9.8" width="4" height="4" rx="1"/><path d="m2.7 11.8.9.9 1.6-1.8M8 4.2h6M8 11.8h6"/>',
  fQuote: '<path d="M3 2.8v10.4M6.5 5h7M6.5 8h7M6.5 11h4.5"/>',
  fHr: '<path d="M2 8h12"/><path d="M4 4.5h8M4 11.5h8" opacity=".4"/>',
  fText: '<path d="M3.5 3.5h9M8 3.5v9.5"/>',
  fIn: '<path d="M7 4h7M7 8h7M7 12h7M2 5.5 4.5 8 2 10.5"/>',
  fOut: '<path d="M7 4h7M7 8h7M7 12h7M4.5 5.5 2 8l2.5 2.5"/>',
  /* "won't be added" on a calendar suggestion (src/calSkip.ts) */
  ban: '<circle cx="8" cy="8" r="5.8"/><path d="m3.9 3.9 8.2 8.2"/>',
};

/** the icon in a kind's tile: task, event, meeting, note, document, person, org */
export const KIND_ICON: Record<string, string> = {
  task: "kTask",
  event: "kEvent",
  meeting: "kMeet",
  note: "kNote",
  document: "kDoc",
  person: "kPerson",
  org: "kOrg",
  place: "place",
};
export const kindIcon = (key: string): string => KIND_ICON[key] || "kNote";

export type Source = { icon: string; label: string };
type Src = { name?: string; link?: string } | null | undefined;
/** Where an item (or an Inbox proposal) came from, as one small icon and a word, or null when it says nothing worth showing
 *  (made in the app by hand, added on an event, from a linked item). Reads `src.name` and, for proposals, `calName`/`srcType`. */
export function sourceOf(x: { src?: Src; calName?: string; srcType?: string; capture?: string } | null | undefined): Source | null {
  if (!x) return null;
  const name = String((x.src && x.src.name) || "").trim();
  const type = String(x.srcType || "");
  const tail = (s: string) => s.replace(/^[^:]*:\s*/, "").trim();
  if (x.calName) return { icon: "kEvent", label: x.calName };
  if (/^(gmail|email|mail)\b/i.test(name) || /mail/i.test(type)) return { icon: "mail", label: tail(name) || "Email" };
  if (/calendar/i.test(name) || /calendar/i.test(type)) return { icon: "kEvent", label: tail(name) || "Calendar" };
  if (/^meeting\b|transcript/i.test(name)) return { icon: "kMeet", label: "Meeting" };
  if (/^(quick add|capture|day note|assistant)$/i.test(name) || x.capture) return { icon: "pen", label: name === "Day note" ? "Day note" : "Your capture" };
  if (/^(photo|image)/i.test(name)) return { icon: "photo", label: "Photo" };
  if (/^(document|file)$/i.test(name)) return { icon: "kDoc", label: name };
  if (/sweep|suggest/i.test(name) || /sweep/i.test(type)) return { icon: "spark", label: "Sweep" };
  return null;
}

/** The Inbox's layout on a desktop, kept on the device: List (the cards one under another), Cards (a board, one column per
 *  source) or Review (one card at a time). Anything else reads as List. */
export type IbxLayout = "list" | "cards" | "review";
export const IBX_LAYOUT_KEY = "bj_ibx_layout";
export const ibxLayout = (v: string | null | undefined): IbxLayout => (v === "cards" || v === "review" ? v : "list");

/** Review mode shows one proposal. Which one: the one asked for while it is still waiting; otherwise the one now at the place the
 *  last one held (so confirming or dismissing shows the next), clamped to the end; null when nothing waits. */
export function reviewPick(ids: string[], cur: string | null | undefined, lastIndex: number): string | null {
  if (!ids.length) return null;
  if (cur && ids.includes(cur)) return cur;
  const i = Math.max(0, Math.min(ids.length - 1, Number.isFinite(lastIndex) ? lastIndex : 0));
  return ids[i];
}
/** One step back (-1) or on (+1) from the current proposal, wrapping at either end. */
export function reviewStep(ids: string[], cur: string | null | undefined, dir: number): string | null {
  if (!ids.length) return null;
  const i = cur ? ids.indexOf(cur) : -1;
  if (i < 0) return ids[0];
  return ids[(i + (dir < 0 ? -1 : 1) + ids.length) % ids.length];
}
/** What a key does in Review mode, or null. Typing in a field never counts; neither does a key with ⌘, Ctrl or Alt. */
export type ReviewKey = "confirm" | "dismiss" | "edit" | "prev" | "next" | "details";
export function reviewKey(e: { key: string; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean }, inField: boolean): ReviewKey | null {
  if (inField || e.metaKey || e.ctrlKey || e.altKey) return null;
  switch (e.key) {
    case "Enter":
      return "confirm";
    case "x":
    case "X":
      return "dismiss";
    case "e":
    case "E":
      return "edit";
    case "ArrowLeft":
    case "k":
      return "prev";
    case "ArrowRight":
    case "j":
    case "s":
    case "S":
      return "next";
    case " ":
      return "details";
    default:
      return null;
  }
}

/** A person's card in the People gallery (mockup D): at most two quiet facts with icons and, when a key date is a week away or
 *  less, one badge. Where they live first; then the next thing with them (an event to come, else an open task), else when you
 *  last had something with them, else when they were born. */
export type Fact = { icon: string; text: string };
export function personFacts(o: {
  place?: string;
  keyDate?: { when: string; inDays: number; label?: string } | null;
  nextEvent?: { text: string; when: string } | null;
  openTask?: string | null;
  last?: string | null;
  life?: string;
}): { facts: Fact[]; badge: Fact | null } {
  const facts: Fact[] = [];
  if (o.place) facts.push({ icon: "place", text: o.place });
  if (o.nextEvent) facts.push({ icon: "kEvent", text: o.nextEvent.text + " · " + o.nextEvent.when });
  else if (o.openTask) facts.push({ icon: "kTask", text: o.openTask });
  else if (o.last) facts.push({ icon: "kEvent", text: "Last: " + o.last });
  else if (o.life) facts.push({ icon: "cake", text: o.life });
  const k = o.keyDate;
  const badge = k && k.inDays >= 0 && k.inDays <= 7 ? { icon: "cake", text: k.when } : null;
  return { facts: facts.slice(0, 2), badge };
}
/** Where a person sits in the list you came from, for ‹ › on their page: the ids before and after, and "3 of 15". */
export function personNav(ids: string[], id: string): { prev: string | null; next: string | null; label: string } | null {
  const i = ids.indexOf(id);
  if (i < 0 || ids.length < 2) return null;
  return { prev: i > 0 ? ids[i - 1] : null, next: i < ids.length - 1 ? ids[i + 1] : null, label: `${i + 1} of ${ids.length}` };
}

/* ---------- quick view switches (owner, 2026-12-07: "break out the view options… beautiful icons, clearly showing their
   function, with hover-text", without "a gazillion separate buttons") ----------
   A page's layout seg (List, Table, Board…) is mirrored as icon buttons beside Filter; everything else in View is a dropdown. */
export const VIEW_SVGS: Record<string, string> = {
  vList: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><circle cx="2.8" cy="4" r=".6"/><circle cx="2.8" cy="8" r=".6"/><circle cx="2.8" cy="12" r=".6"/>',
  vTable: '<rect x="2" y="2.5" width="12" height="11" rx="1.6"/><path d="M2 6h12M2 9.5h12M6.5 6v7.5"/>',
  vBoard: '<rect x="2" y="2.5" width="3.5" height="11" rx="1"/><rect x="6.25" y="2.5" width="3.5" height="7.5" rx="1"/><rect x="10.5" y="2.5" width="3.5" height="9" rx="1"/>',
  vCards: '<rect x="2" y="2" width="5.2" height="5.2" rx="1.2"/><rect x="8.8" y="2" width="5.2" height="5.2" rx="1.2"/><rect x="2" y="8.8" width="5.2" height="5.2" rx="1.2"/><rect x="8.8" y="8.8" width="5.2" height="5.2" rx="1.2"/>',
  vCal: '<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M6 6.5V14M10 6.5V14M2 10.2h12"/>',
  vTime: '<path d="M4 2v12"/><circle cx="4" cy="4.5" r="1.3"/><circle cx="4" cy="11" r="1.3"/><path d="M7 4.5h6.5M7 11h6.5"/>',
  vOpts: '<path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6"/><circle cx="10" cy="4.5" r="1.5"/><circle cx="6" cy="11.5" r="1.5"/>',
  laySide: '<rect x="2" y="2.5" width="12" height="11" rx="1.6"/><path d="M6.5 2.5v11"/>',
  layTop: '<rect x="2" y="2.5" width="12" height="11" rx="1.6"/><path d="M2 7h12"/>',
  vMap: '<path d="M2 4 6 2.5l4 1.5 4-1.5v9.5L10 13.5 6 12l-4 1.5zM6 2.5V12M10 4v9.5"/>',
};
/* layout labels (as a seg's buttons read) to their icon */
export const VIEW_ICONS: Record<string, string> = {
  list: "vList",
  table: "vTable",
  board: "vBoard",
  cards: "vCards",
  gallery: "vCards",
  grid: "vCards",
  calendar: "vCal",
  timeline: "vTime",
  map: "vMap",
};
/* the quick switches for a seg whose buttons read these labels: null unless there are two or more and every one is a layout */
export function viewSwitch(labels: string[]): { icon: string; title: string }[] | null {
  const t = labels.map((l) => String(l || "").trim().toLowerCase().replace(/\s+\d+$/, ""));
  if (t.length < 2 || t.some((l) => !VIEW_ICONS[l])) return null;
  return t.map((l) => ({ icon: VIEW_ICONS[l], title: l[0].toUpperCase() + l.slice(1) }));
}

/* ---------- the person page's cards (owner, 2026-12-07: "different 'cards' that can be moved around the page or re-ordered
   with grab handle icons"; "an option to put their info at the top, with related stuff below") ---------- */
export const PCARDS_KEY = "bj_pcards";
export const PLAYOUT_KEY = "bj_play";
export type PersonLayout = "side" | "top";
export const personLayout = (v: string | null | undefined): PersonLayout => (v === "top" ? "top" : "side");
/* the saved order first (dropping ids that no longer exist), then any new ids in their default order */
export function cardOrder(saved: unknown, ids: string[]): string[] {
  const s = Array.isArray(saved) ? saved.filter((x): x is string => typeof x === "string" && ids.includes(x)) : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of [...s, ...ids]) if (!seen.has(x)) { seen.add(x); out.push(x); }
  return out;
}
/* move one card before another (or to the end when before is null) */
export function moveCard(order: string[], id: string, before: string | null): string[] {
  if (!order.includes(id) || id === before) return order.slice();
  const rest = order.filter((x) => x !== id);
  const i = before ? rest.indexOf(before) : -1;
  if (i < 0) return [...rest, id];
  return [...rest.slice(0, i), id, ...rest.slice(i)];
}
