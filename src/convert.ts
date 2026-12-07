/*
  Convert an item to another kind: task, note, event or document. Owner's request (2026-12-02): "convert anything to anything else
  and make the appropriate changes".

  What changes:
  - The fields only the old kind uses are put aside in `was.<kind>` (a task's status, list, due and start dates,
    repeat and move history; an event's time, end, meeting and type fields; a note's journal flag), so the item doesn't
    carry stale task or event state, and converting back restores them.
  - Fields only the new kind uses come back from `was.<kind>` if the item was that kind before.
  - The day: a task's day is its due day (or its day), so a task becomes a note or event on that day. A note or event
    that becomes a task keeps its day unless that's in the past, when it lands on today (a new task shouldn't start
    overdue). Converting back to a task restores its old dates.
  - Everything else stays: title, details, sphere, collections, tags, people, links, attachments, created date, source.
  The legacy app gets this as `window.tabulaConvert`; the assistant's `convert_item` command uses the same function.
*/
export type ItemKind = "task" | "note" | "event" | "document";
export const KINDS: ItemKind[] = ["task", "note", "event", "document"];
export const KIND_FIELDS: Record<ItemKind, string[]> = {
  task: ["status", "list", "due", "start", "recur", "doneAt", "droppedOn", "history", "monthly", "dueKind", "minutes", "waitingOn", "listAuto"],
  event: ["time", "end", "sub", "subAuto", "subAI", "etype", "etypeAuto", "etypeAI", "main", "mainGuess", "mainNo", "shortTitle"],
  note: ["journal"],
  document: ["doc"], // the link and where its text came from (src/documents.ts)
};
type Rec = Record<string, unknown> & { kind?: string; was?: Record<string, Record<string, unknown>> };

/* the day an item is on: a task's due day, else its day */
const dayOf = (it: Rec) => String((it.kind === "task" ? it.due || it.date : it.date) || "");

/* converts in place; returns false when there's nothing to do */
export function convertItem(it: Rec, to: ItemKind, today: string): boolean {
  const from = (KINDS.includes(it.kind as ItemKind) ? it.kind : "note") as ItemKind;
  if (!KINDS.includes(to) || from === to) return false;
  const day = dayOf(it);
  const was: Record<string, Record<string, unknown>> = { ...(it.was || {}) };
  // put aside what only the old kind uses
  const aside: Record<string, unknown> = {};
  for (const f of KIND_FIELDS[from]) if (it[f] !== undefined) { aside[f] = it[f]; delete it[f]; }
  if (Object.keys(aside).length) was[from] = aside; else delete was[from];
  // bring back what the new kind had, if it was that kind before
  const back = was[to];
  delete was[to];
  if (back) for (const [k, v] of Object.entries(back)) if (KIND_FIELDS[to].includes(k)) it[k] = v;
  it.kind = to;
  if (day) it.date = day;
  if (to === "task") {
    if (!back) { it.status = "open"; if (it.date && String(it.date) < today) it.date = today; }
    if (!it.date) it.date = today;
  }
  if (Object.keys(was).length) it.was = was; else delete it.was;
  return true;
}

/* a short word for messages */
export const kindWord = (k: string) => (k === "task" ? "task" : k === "event" ? "event" : k === "document" ? "document" : "note");
