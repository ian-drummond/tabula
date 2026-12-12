/* What a suggestion says in a review list (Start the Day, Close the Day), and what its peek sheet shows.

   Owner, 2026-12-12, during Start the Day: "one of the items simply said capture with no further detail. There should always be
   detail about what is being adjusted or suggested". The row used the item's title, which only an Add has, so an update or an
   event move showed the bare kind ("Update", "Change event") over the source's name ("Capture"). Here every kind gets a title
   that names the record and the change, and a line that says where it came from in words (the capture's own first words, the
   quote, the reason), never a bare source label. `app.js` passes the lookups in `Ctx`; the rules are tested. */

export type PropLike = {
  kind: string;
  item?: { text?: string; kind?: string; date?: string; time?: string; due?: string; detail?: string } | null;
  reason?: string; quote?: string; src?: { name?: string; loc?: string } | null; calName?: string; capture?: string | null;
  targetId?: string; keepId?: string; dropIds?: string[]; collName?: string; tagPeople?: string[]; tagColls?: string[];
  date?: string; newDate?: string; newTime?: string; cancel?: boolean;
};

export type Ctx = {
  /** a record's title ("" when it is gone) */
  title: (id?: string | null) => string;
  /** a capture's text ("" when there is none) */
  capText: (id?: string | null) => string;
  /** the app's own wording of an event move and of an update ("Move “Dentist” to Tue, Dec 15", "Jon Rodgers: note …") */
  moveText: (p: PropLike) => string;
  updText: (p: PropLike) => string;
  /** what an update replaces ("was …"), "" when nothing */
  wasText: (p: PropLike) => string;
  /** day words for an Add: "Today 9:00 AM", "Due Fri" */
  when: (p: PropLike) => string;
  day: (d: string) => string;
};

/** A reason or source that says only where something came from, not what it is. */
export const GENERIC = /^(from your (capture|note|entry|day note)|(your )?capture|your entry|read by ai|quick add|journal entry)\.?$/i;

/** The first words of a text on one line, cut at a word, with an ellipsis when cut. */
export function snippet(s: unknown, n = 70): string {
  const t = String(s ?? "").replace(/[*_#>`]+/g, "").replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n), sp = cut.lastIndexOf(" ");
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, "") + "…";
}

const q = (s: string) => (s ? "“" + s + "”" : "");
const KW: Record<string, string> = { task: "task", event: "event", note: "note", document: "document" };

/** Where it came from, in words: a calendar's name, an email's subject, a meeting, or the first words of the capture. */
export function sourceWords(p: PropLike, c: Ctx): string {
  const cap = p.capture ? snippet(c.capText(p.capture), 60) : "";
  if (cap) return "From your capture " + q(cap);
  if (p.calName) return p.calName + " calendar";
  const name = String((p.src && p.src.name) || "").trim();
  if (!name || GENERIC.test(name)) return "";
  return name.replace(/^Google Calendar: (.*)$/, "$1 calendar").replace(/^Gmail: (.*)$/, "Email: $1");
}

/** The row's title and quiet line. Neither is ever only a kind word or a source's name. */
export function propHead(p: PropLike, c: Ctx): { title: string; line: string } {
  const it = p.item || {}, tgt = c.title(p.targetId), T = q(snippet(tgt, 60));
  const reason = String(p.reason || "").trim(), quote = snippet(p.quote, 90);
  let title = "", lead: string[] = [];
  switch (p.kind) {
    case "add": {
      const k = KW[it.kind || "note"] || "note";
      title = String(it.text || "").trim() || snippet(p.quote, 70) || snippet(c.capText(p.capture), 70) || snippet(it.detail, 70) || "A new " + k + " with no title yet";
      lead = [c.when(p)];
      break;
    }
    case "upd": title = c.updText(p); lead = [c.wasText(p)]; break;
    case "moveEv": title = c.moveText(p); break;
    case "merge": {
      const keep = c.title(p.keepId) || String(it.text || ""), n = (p.dropIds || []).length;
      title = "Merge duplicates: " + (keep || "two copies");
      lead = [n ? "Folds in " + n + " other cop" + (n === 1 ? "y" : "ies") : ""];
      break;
    }
    case "docTags": {
      title = "Add people and tags to " + (T || "a document");
      lead = [[...(p.tagPeople || []), ...(p.tagColls || [])].join(", ")];
      break;
    }
    case "migrate": title = "Move " + (T || "a task") + (p.date ? " to " + c.day(p.date) : ""); break;
    case "collAdd": title = "Add " + (T || "an item") + " to " + (p.collName || "a collection"); break;
    default: {
      const k = p.kind ? p.kind[0].toUpperCase() + p.kind.slice(1) : "Suggestion", what = T || q(snippet(it.text, 60));
      title = what ? k + ": " + what : "";
    }
  }
  if (!title.trim()) title = reason && !GENERIC.test(reason) ? reason : "A suggestion with no details yet";
  const why = reason && !GENERIC.test(reason) && reason !== title ? reason : "";
  let src = sourceWords(p, c);
  // a one-line capture that became this very item: its words are the title already
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (p.kind === "add" && p.capture) { const ct = norm(c.capText(p.capture)), tt = norm(title); if (ct && tt && (ct.includes(tt) || tt.includes(ct)) && ct.length < tt.length + 25) src = ""; }
  // the reason usually names the source already ("From your capture “…”", "From calendar “Family” · 11:00 AM")
  // an Add's title says what it is, so its line is when and where from; a change also says why
  const tail = p.kind === "add" ? [src || (lead.some(Boolean) ? "" : why)] : [why, why && /^from /i.test(why) ? "" : src];
  if (!tail.some(Boolean) && quote) tail.push(q(quote));
  const line = [...lead, ...tail].map((s) => String(s || "").trim()).filter(Boolean).filter((s, i, a) => a.indexOf(s) === i).join(" · ");
  return { title, line };
}
