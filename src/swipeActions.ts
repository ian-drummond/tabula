/*
  Swipe actions on rows, chosen by the owner (Settings › Swipe Actions…), like Mail and Outlook: for each kind of row and each
  direction, up to three actions. A short swipe shows them as buttons; a long swipe runs the first one (the full swipe).
  The rules here are pure; src/rowSwipe.ts draws the buttons and the settings sheet, and the legacy app runs each action through the
  same code as the row's buttons and right-click menu (`window.tabulaRows.run` in app.js). Kept on the device, like Mail.
*/
import { setPref } from "./prefs";

export type RowKind = "task" | "item" | "inbox" | "person" | "tag" | "capture";
export type Side = "right" | "left"; // the way the finger moves: right shows the actions on the left edge
export type Tone = "green" | "accent" | "orange" | "purple" | "red" | "teal" | "grey";
export type Action = { id: string; label: string; icon: string; tone: Tone; kinds: RowKind[] };
/** What the row is right now, so actions can be skipped or relabelled (Done on a done task is Reopen). */
/** `processed` and `canProcess` are for Captures rows (Process Now on one that failed; nothing when the AI is not available); `menu: false`, a row without a … menu; `canPin: false`, one the sidebar can't hold (a sphere). */
export type RowInfo = { kind: RowKind; open?: boolean; star?: boolean; pinned?: boolean; list?: string; moveOn?: boolean; moveTo?: string; processed?: boolean; canProcess?: boolean; menu?: boolean; canPin?: boolean };
export type SideCfg = string[];
export type KindCfg = { right: SideCfg; left: SideCfg };
export type SwipeCfg = Record<RowKind, KindCfg>;

export const ROW_KINDS: [RowKind, string][] = [["task", "Tasks"], ["item", "Notes and events"], ["inbox", "Inbox"], ["person", "People"], ["tag", "Tags"], ["capture", "Captures"]];
export const MAX_PER_SIDE = 3;

const T: RowKind[] = ["task"], TI: RowKind[] = ["task", "item"];
/** Every action a swipe can show. Each one is also a button or menu item on the row (the visible twin). */
export const ACTIONS: Action[] = [
  { id: "done", label: "Done", icon: "check", tone: "green", kinds: T },
  { id: "moveon", label: "Move Forward", icon: "migrate", tone: "accent", kinds: T },
  { id: "today", label: "Today", icon: "today", tone: "accent", kinds: T },
  { id: "tomorrow", label: "Tomorrow", icon: "next", tone: "accent", kinds: T },
  { id: "nextweek", label: "Next Week", icon: "chev2", tone: "accent", kinds: T },
  { id: "pickday", label: "Pick a Day", icon: "events", tone: "teal", kinds: T },
  { id: "star", label: "Priority", icon: "bang", tone: "orange", kinds: T },
  { id: "next", label: "Next Action", icon: "next", tone: "teal", kinds: T },
  { id: "waiting", label: "Waiting", icon: "waiting", tone: "purple", kinds: T },
  { id: "someday", label: "Someday", icon: "someday", tone: "grey", kinds: T },
  { id: "confirm", label: "Confirm", icon: "check", tone: "green", kinds: ["inbox"] },
  { id: "edit", label: "Edit", icon: "edit", tone: "accent", kinds: ["inbox"] },
  { id: "snooze", label: "Snooze", icon: "clock", tone: "purple", kinds: ["inbox"] },
  { id: "dismiss", label: "Dismiss", icon: "close", tone: "red", kinds: ["inbox"] },
  { id: "process", label: "Process Again", icon: "refresh", tone: "teal", kinds: ["capture"] },
  { id: "open", label: "Open", icon: "edit", tone: "accent", kinds: ["task", "item", "person", "tag", "capture"] },
  { id: "tag", label: "Tag", icon: "tag", tone: "teal", kinds: TI },
  { id: "pin", label: "Pin", icon: "pin", tone: "orange", kinds: ["task", "item", "person", "tag"] },
  { id: "rename", label: "Rename", icon: "edit", tone: "teal", kinds: ["tag"] },
  { id: "more", label: "More", icon: "more", tone: "grey", kinds: ["task", "item", "inbox", "tag"] },
  { id: "drop", label: "Drop", icon: "close", tone: "red", kinds: T },
  { id: "archive", label: "Archive", icon: "inbox", tone: "red", kinds: TI },
];
const BY_ID = new Map(ACTIONS.map((a) => [a.id, a]));

/** The starting set: what the rows did before they could be changed (right completes or confirms, left moves forward or dismisses). */
export const DEFAULTS: SwipeCfg = {
  task: { right: ["done", "star"], left: ["moveon", "more"] },
  item: { right: ["pin"], left: ["archive", "more"] },
  inbox: { right: ["confirm"], left: ["dismiss", "snooze", "edit"] },
  person: { right: ["pin"], left: ["open"] },
  tag: { right: ["pin"], left: ["more", "rename"] },
  capture: { right: ["process"], left: ["open"] },
};

export const actionsFor = (kind: RowKind) => ACTIONS.filter((a) => a.kinds.includes(kind));

/** Clean a saved setting: known actions only, right for the kind, no repeats, at most three a side; missing parts take the default. */
export function normalize(raw: unknown): SwipeCfg {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out = {} as SwipeCfg;
  for (const [k] of ROW_KINDS) {
    const kc = src[k] && typeof src[k] === "object" ? (src[k] as Record<string, unknown>) : {};
    const side = (s: Side): SideCfg => {
      const v = kc[s];
      if (!Array.isArray(v)) return [...DEFAULTS[k][s]];
      const seen = new Set<string>();
      return v.filter((id): id is string => typeof id === "string" && !!BY_ID.get(id)?.kinds.includes(k) && !seen.has(id) && !!seen.add(id)).slice(0, MAX_PER_SIDE);
    };
    out[k] = { right: side("right"), left: side("left") };
  }
  return out;
}

export type Shown = { id: string; label: string; icon: string; tone: Tone };
/** The buttons a row shows for one direction, first (the full swipe) first. Actions that don't fit the row are left out. */
export function shownActions(cfg: SwipeCfg, info: RowInfo, side: Side): Shown[] {
  const ids = (cfg[info.kind] || DEFAULTS[info.kind])[side];
  const out: Shown[] = [];
  for (const id of ids) {
    const a = BY_ID.get(id);
    if (!a || !a.kinds.includes(info.kind)) continue;
    const s = resolve(a, info);
    if (s) out.push(s);
  }
  return out;
}

const TASK_OPEN_ONLY = new Set(["moveon", "today", "tomorrow", "nextweek", "pickday", "star", "next", "waiting", "someday", "drop"]);
function resolve(a: Action, i: RowInfo): Shown | null {
  const s: Shown = { id: a.id, label: a.label, icon: a.icon, tone: a.tone };
  if (i.kind === "task") {
    if (TASK_OPEN_ONLY.has(a.id) && i.open === false) return null;
    if (a.id === "moveon" && i.moveOn === false) return null;
    if (a.id === "moveon" && i.moveTo) return { ...s, label: i.moveTo }; // the button says where the task goes (Today, Tomorrow, Next Week)
    if (a.id === "done" && i.open === false) return { ...s, id: "reopen", label: "Reopen", icon: "refresh", tone: "grey" };
    if (a.id === "star" && i.star) return { ...s, label: "Not Priority", tone: "grey" };
    if ((a.id === "next" || a.id === "waiting" || a.id === "someday") && (i.list || "next") === a.id) return null;
  }
  if (a.id === "pin" && i.canPin === false) return null;
  if (a.id === "pin" && i.pinned) return { ...s, label: "Unpin", tone: "grey" };
  if (a.id === "process") { if (i.canProcess === false) return null; if (i.processed === false) return { ...s, label: "Process Now" }; }
  if (a.id === "more" && i.menu === false) return null;
  return s;
}

const KEY = "bj_swipe_cfg";
export function loadCfg(store: Pick<Storage, "getItem"> | null = safeStore()): SwipeCfg {
  try { return normalize(JSON.parse((store && store.getItem(KEY)) || "null")); } catch { return normalize(null); }
}
/* saved through src/prefs.ts, so the choice follows the owner to their other devices */
export function saveCfg(cfg: SwipeCfg, store: Pick<Storage, "setItem"> | null = { setItem: (k, v) => setPref(k, v) }) {
  try { store?.setItem(KEY, JSON.stringify(normalize(cfg))); } catch { /* private mode: keep the defaults */ }
}
function safeStore(): Storage | null { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } }
