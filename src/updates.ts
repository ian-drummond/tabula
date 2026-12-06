// Updates to records the owner already has, read from what a note says (owner, 2026-12-06: "the processing should always be
// looking for any kind of updates from notes to any kind of object in the data").
//
// When a capture or a note says something changed about a person, an organization, a task or an event already in the app
// ("Dan started at Acme as director", "Sam's new email is…", "the plumber came, that's done", "Northside Church is now
// Harbor Church"), the AI reader returns it in "updates". This module checks what it returned (`normUpdates`), works out
// what would change against what is stored now (`diffUpdate`, null when nothing would), and words it (`updateText`). The
// legacy app finds the record, files a proposal (`kind: "upd"`) on the From your note card and in the Inbox, and applies
// it only on Yes. Relationships, birth and death dates and where someone lives stay in src/ties.ts (ties and facts); an
// event moving or being cancelled stays a `moveEv`. Nothing here calls the AI.

export type Target = "person" | "org" | "task" | "event";

/** what each kind of record can be updated with */
export const FIELDS: Record<Target, readonly string[]> = {
  person: ["job", "left_job", "email", "phone", "address", "name", "preferred", "note"],
  org: ["name", "type", "note"],
  task: ["done", "drop", "due", "note"],
  event: ["note"],
};

/** one update, as checked */
export interface Update {
  target: Target;
  /** a person's or organization's name (or id), or a task's or event's id from the list the AI was given */
  ref: string;
  field: string;
  /** the new value: an email, a phone, a name, a due day, a line for the notes; for job, the organization */
  value: string;
  /** job only */
  role?: string;
  /** when it happened, if the text says: YYYY, YYYY-MM or YYYY-MM-DD */
  date?: string;
  quote: string;
  confidence: number;
}

/** what the record holds now, handed in by the app */
export interface Current {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  preferred?: string;
  /** a person's current organization and title */
  job?: { org: string; role?: string } | null;
  /** an organization's type */
  type?: string;
  /** a task's status (open, done, dropped) and due day */
  status?: string;
  due?: string | null;
  /** a person's or organization's note, an item's details */
  note?: string;
}

const TARGETS: Record<string, Target> = {
  person: "person", people: "person", contact: "person",
  org: "org", organization: "org", organisation: "org", company: "org", school: "org", church: "org",
  task: "task", todo: "task",
  event: "event",
};
/** the words the AI may use for a field, and what they mean */
const ALIAS: Record<string, string> = {
  job: "job", works_at: "job", employer: "job", organization: "job", company: "job", new_job: "job", role: "job", title: "job",
  left_job: "left_job", left: "left_job", retired: "left_job", quit: "left_job",
  email: "email", phone: "phone", mobile: "phone", cell: "phone", address: "address",
  name: "name", rename: "name", renamed: "name", new_name: "name", last_name: "name",
  preferred: "preferred", preferred_name: "preferred", goes_by: "preferred", nickname: "preferred",
  note: "note", notes: "note", news: "note", detail: "note", details: "note",
  type: "type", kind: "type",
  done: "done", complete: "done", completed: "done", finished: "done",
  drop: "drop", dropped: "drop", cancel: "drop", cancelled: "drop", canceled: "drop", not_needed: "drop",
  due: "due", due_date: "due", deadline: "due",
};

const st = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const low = (v: unknown) => st(v).toLowerCase();
const okDay = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s + "T12:00:00"));
/** YYYY, YYYY-MM or YYYY-MM-DD; anything else is dropped */
export const okWhen = (s: unknown) => {
  const t = st(s);
  return /^\d{4}$/.test(t) || /^\d{4}-(0[1-9]|1[0-2])$/.test(t) || okDay(t) ? t : "";
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
/** a phone number keeps its own spacing; it must hold 7 to 15 digits */
const okPhone = (s: string) => {
  const d = s.replace(/\D/g, "");
  return d.length >= 7 && d.length <= 15 && /^[+()\d\s.-]+$/.test(s);
};

/** the AI's "updates", checked: unknown kinds, fields and values are dropped, and repeats are folded */
export function normUpdates(raw: unknown): Update[] {
  const out: Update[] = [];
  for (const x of Array.isArray(raw) ? raw : []) {
    if (!x || typeof x !== "object") continue;
    const r = x as Record<string, unknown>;
    const target = TARGETS[low(r.target || r.kind || r.type)];
    const field = ALIAS[low(r.field).replace(/[\s-]+/g, "_")];
    const ref = st(r.ref ?? r.id ?? r.name).slice(0, 120);
    if (!target || !field || !ref || !FIELDS[target].includes(field)) continue;
    let value = st(r.value ?? (field === "job" ? r.org : "")).slice(0, field === "note" ? 400 : 120);
    if (field === "email") value = value.toLowerCase();
    if (field === "email" && !EMAIL.test(value)) continue;
    if (field === "phone" && !okPhone(value)) continue;
    if (field === "due" && !okDay(value)) continue;
    if (["job", "name", "preferred", "note", "type", "address"].includes(field) && !value) continue;
    if (field === "done" || field === "drop") value = "";
    const u: Update = { target, ref, field, value, quote: st(r.quote).slice(0, 240), confidence: Math.max(0, Math.min(1, Number(r.confidence) || 0.6)) };
    const role = st(r.role).slice(0, 80);
    if (field === "job" && role) u.role = role;
    const when = okWhen(r.date ?? r.when);
    if (when) u.date = when;
    if (out.some((o) => sigOf(o) === sigOf(u))) continue;
    out.push(u);
  }
  return out;
}

/** the same update to the same record, for spotting one already suggested or turned down */
export function sigOf(u: Pick<Update, "target" | "ref" | "field" | "value">, id = ""): string {
  return [u.target, low(id || u.ref), u.field, low(u.value)].join("|");
}

const words = (s: string) => new Set(low(s).match(/[a-z0-9]{3,}/g) || []);
/** a line already in the notes when most of its words are there */
export function noteHas(note: string, line: string): boolean {
  const w = [...words(line)];
  if (!w.length) return true;
  const have = words(note);
  return w.filter((x) => have.has(x)).length / w.length >= 0.8;
}

/** what would change, as before and after words; null when the record already says it */
export function diffUpdate(u: Update, cur: Current): { from: string; to: string } | null {
  const same = (a: unknown, b: unknown) => low(a) === low(b);
  switch (u.field) {
    case "job": {
      const j = cur.job;
      if (j && same(j.org, u.value) && (!u.role || same(j.role, u.role))) return null;
      return { from: j ? j.org + (j.role ? " (" + j.role + ")" : "") : "", to: u.value + (u.role ? " (" + u.role + ")" : "") };
    }
    case "left_job": {
      const j = cur.job;
      if (!j || (u.value && !same(j.org, u.value))) return null;
      return { from: j.org + (j.role ? " (" + j.role + ")" : ""), to: "" };
    }
    case "done":
      return cur.status === "done" || cur.status === "dropped" ? null : { from: "open", to: "done" };
    case "drop":
      return cur.status === "done" || cur.status === "dropped" ? null : { from: "open", to: "dropped" };
    case "due":
      if (cur.status === "done" || cur.status === "dropped" || same(cur.due, u.value)) return null;
      return { from: st(cur.due), to: u.value };
    case "note":
      return noteHas(st(cur.note), u.value) ? null : { from: "", to: u.value };
    case "email":
    case "phone":
    case "address":
    case "name":
    case "preferred":
    case "type": {
      const was = st((cur as Record<string, unknown>)[u.field]);
      if (u.field === "phone" ? was.replace(/\D/g, "") === u.value.replace(/\D/g, "") : same(was, u.value)) return null;
      return { from: was, to: u.value };
    }
  }
  return null;
}

/** a line that adds to a record's notes: the day it was learned, then the news */
export const noteLine = (value: string, day: string) => `- ${day}: ${st(value)}`;

/** the update in words, for the card and the Inbox: "Dan Moss works at Acme (Director)" */
export function updateText(u: Update, label: string, d: { from: string; to: string }, fmtDay: (s: string) => string = (s) => s): string {
  const L = label || "It";
  switch (u.field) {
    case "job": return `${L} works at ${d.to}`;
    case "left_job": return `${L} left ${d.from.replace(/ \(.*\)$/, "")}`;
    case "email": return `${L}’s email is ${d.to}`;
    case "phone": return `${L}’s phone is ${d.to}`;
    case "address": return `${L}’s address is ${d.to}`;
    case "name": return u.target === "org" ? `${L} is now called ${d.to}` : `${L} is now ${d.to}`;
    case "preferred": return `${L} goes by ${d.to}`;
    case "type": return `${L} is a ${d.to.toLowerCase()}`;
    case "done": return `Mark “${L}” done`;
    case "drop": return `Drop “${L}”`;
    case "due": return `“${L}” is due ${fmtDay(d.to)}`;
    case "note": return `Add to ${u.target === "task" || u.target === "event" ? "“" + L + "”" : L + "’s notes"}: ${d.to}`;
  }
  return L;
}

/** the "was" line under it; empty when there was nothing before */
export function wasText(u: Update, d: { from: string; to: string }, fmtDay: (s: string) => string = (s) => s): string {
  if (u.field === "note" || u.field === "done" || u.field === "drop" || u.field === "left_job" || !d.from) return "";
  return "was " + (u.field === "due" ? fmtDay(d.from) : d.from);
}

/** a short name for the kind of update, for the lessons the AI is given */
export const fieldWord = (u: Pick<Update, "target" | "field">) =>
  ({ person: "person", org: "organization", task: "task", event: "event" })[u.target] + " " + u.field.replace("_", " ");

/** for the reader's prompt: what "updates" holds and when to use it */
export const UPDATE_SPEC =
  `"updates":[{"target":"person|organization|task|event","ref":"the exact known name of the person or organization, or the id of a task or event from the lists above","field":"person: job|left_job|email|phone|address|name|preferred|note; organization: name|type|note; task: done|drop|due|note; event: note","value":"the new value: job = the organization's name; name = the full new name; due = YYYY-MM-DD; type = the organization's kind; note = one short line of news worth keeping on that record, in the writer's words; empty for done, drop and left_job","role":"job only: their title, if said","date":"when it happened, YYYY or YYYY-MM or YYYY-MM-DD, if said","quote":"the words it comes from, 20 words or fewer","confidence":0.8}]`;
export const UPDATE_RULE =
  "When the text says something changed about a person, organization, task or event the owner already has (a new job or title, leaving or retiring, a new email, phone, address or name, a task that is now done, no longer needed or due another day, news worth keeping on that record), put it in \"updates\" for that record and do not also output a new item for it. Only for records that are already known, only when the text clearly says it, never a guess. Marriages, divorces, births, deaths and where someone lives go in \"ties\" and \"facts\", not in updates.";
