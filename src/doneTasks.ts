/*
  Where completed tasks go in a list (owner, 2026-12-06: "keep completed tasks where they are, hide them, or move to bottom (of
  their section)"). One setting, chosen in More (…) on any page that shows tasks, kept in `bj_done` and synced to every device
  (src/prefs.ts). The legacy app reads it as `window.tabulaDone`:
  - keep:   a completed task stays where the page's sort puts it.
  - bottom: inside each section (a group, a sphere, a day), the completed tasks follow the open ones, in the same order as before.
  - hide:   completed tasks are left out, unless the page is showing completed tasks on purpose (the Done tab, a Status filter
            or rule). A task just ticked stays in place for a moment first (the app's hold), so the tap is seen.
*/

export const DONE_KEY = "bj_done";
export const DONE_MODES = [
  ["keep", "Keep Completed Tasks in Place"],
  ["bottom", "Move Completed Tasks to Bottom"],
  ["hide", "Hide Completed Tasks"],
] as const;
export type DoneMode = (typeof DONE_MODES)[number][0];

/** A stored value as a mode; anything unknown is "keep" (the old behaviour). */
export function doneModeOf(v: unknown): DoneMode {
  return DONE_MODES.some(([m]) => m === v) ? (v as DoneMode) : "keep";
}

/** The list with completed items moved after the rest (stable), or left out, or as it is. */
export function arrangeDone<T>(list: T[], mode: DoneMode, isDone: (x: T) => boolean): T[] {
  if (mode === "hide") return list.filter((x) => !isDone(x));
  if (mode === "bottom") return [...list.filter((x) => !isDone(x)), ...list.filter(isDone)];
  return list;
}

/** Whether a list hides completed tasks: not when it is showing them on purpose. */
export function hidesDone(mode: DoneMode, view: { tab?: string; statusFilter?: string; ruleFields?: string[] }): boolean {
  if (mode !== "hide") return false;
  if (view.tab && view.tab !== "Open") return false;
  if (view.statusFilter) return false;
  if ((view.ruleFields || []).includes("status")) return false;
  return true;
}
