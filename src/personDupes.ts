/*
  Why two people are suggested as duplicates on the People page, and what a merge would do (app.js draws it).
  The pair is [from, to]: `from` is merged into `to`, which is the one kept (the one named on more items).
  - reason: the rule that matched, in plain words;
  - keepWhy: why that one is kept;
  - facts: what each record holds, side by side, only rows where either has something;
  - clashes: identity facts that differ (email, phone, birthday, organization), worth a look before merging;
  - moves: what the kept record gains.
*/
export type DupPerson = {
  id: string; name: string; email?: string; phone?: string; born?: string; place?: string; nick?: string;
  company?: string; role?: string; rel?: string; rels?: string[]; ptype?: string[]; akas?: string[];
  orgs?: { name?: string; role?: string; end?: string }[];
};
export type DupStats = { items: number; last?: string; ties?: number };
export type DupKind = "same" | "first";
export type DupFact = { label: string; from: string; to: string; clash: boolean };
export type DupWhy = { reason: string; keepWhy: string; facts: DupFact[]; clashes: string[]; moves: string; sure: boolean };

const s = (v: unknown) => String(v ?? "").trim();
const low = (v: string) => v.toLowerCase().replace(/\s+/g, " ");
const digits = (v: string) => v.replace(/\D/g, "");
const plural = (n: number, w: string) => n + " " + w + (n === 1 ? "" : "s");

/* the organization now (one with no end date), else the latest listed; older records keep it in company */
export function orgNow(p: DupPerson): { org: string; role: string } {
  const L = (p.orgs || []).filter((o) => s(o.name));
  const o = L.find((x) => !s(x.end)) || L[L.length - 1];
  return o ? { org: s(o.name), role: s(o.role) } : { org: s(p.company), role: s(p.role) };
}
const relsOf = (p: DupPerson) => (Array.isArray(p.rels) ? p.rels : s(p.rel).split(/[;,]/)).map(s).filter(Boolean);

export function explainPair(from: DupPerson, to: DupPerson, kind: DupKind, sf: DupStats, st: DupStats,
  fmtDay: (d: string) => string = (d) => d): DupWhy {
  const of = orgNow(from), ot = orgNow(to);
  const rows: [string, string, string, ((a: string, b: string) => boolean)?][] = [
    ["Organization", of.org, ot.org, (a, b) => low(a) === low(b)],
    ["Role", of.role, ot.role],
    ["Email", s(from.email), s(to.email), (a, b) => low(a) === low(b)],
    ["Phone", s(from.phone), s(to.phone), (a, b) => digits(a).slice(-10) === digits(b).slice(-10)],
    ["Birthday", s(from.born), s(to.born), (a, b) => a.slice(0, Math.min(a.length, b.length)) === b.slice(0, Math.min(a.length, b.length))],
    ["Relationship", relsOf(from).join(", "), relsOf(to).join(", ")],
    ["Type", (from.ptype || []).join(", "), (to.ptype || []).join(", ")],
    ["Place", s(from.place), s(to.place)],
    ["Also known as", (from.akas || []).join(", "), (to.akas || []).join(", ")],
  ];
  const facts: DupFact[] = [];
  for (const [label, a, b, same] of rows) {
    if (!a && !b) continue;
    facts.push({ label, from: a, to: b, clash: !!(same && a && b && !same(a, b)) });
  }
  const seen = (x: DupStats) => (x.items ? plural(x.items, "item") + (x.last ? " · last " + fmtDay(x.last) : "") : "None");
  facts.push({ label: "Mentioned on", from: seen(sf), to: seen(st), clash: false });
  if (sf.ties || st.ties) facts.push({ label: "Relationships", from: String(sf.ties || 0), to: String(st.ties || 0), clash: false });
  const clashes = facts.filter((f) => f.clash).map((f) => f.label);

  const first = s(from.name).split(/\s+/)[0];
  const reason = kind === "same"
    ? "Both records have the same full name, which is almost always one person entered twice."
    : `“${s(from.name)}” is only a first name, and ${s(to.name)} is the only person called ${first}.`;
  const keepWhy = kind === "first"
    ? `Keeps ${s(to.name)}, the record with the full name.`
    : st.items > sf.items ? `Keeps the one named on more items (${st.items} against ${sf.items}).`
    : `Keeps the second one; both are named on ${plural(st.items, "item")}.`;

  const carried = [sf.items ? plural(sf.items, "item") : "", sf.ties ? plural(sf.ties, "relationship") : ""].filter(Boolean);
  const filled = facts.filter((f) => f.from && !f.to && !["Mentioned on", "Relationships", "Also known as"].includes(f.label)).map((f) => f.label.toLowerCase());
  const parts = [carried.length ? "moves " + and(carried) + " over" : "", filled.length ? "fills in " + and(filled) : ""].filter(Boolean);
  const nameNote = low(s(from.name)) === low(s(to.name)) ? "" : ` “${s(from.name)}” is kept as another name.`;
  const moves = (parts.length ? "Merging " + parts.join(" and ") + "." : "Merging just removes the extra record.") + nameNote + " Undo puts both back.";
  return { reason, keepWhy, facts, clashes, moves, sure: !clashes.length };
}
const and = (L: string[]) => (L.length > 1 ? L.slice(0, -1).join(", ") + " and " + L[L.length - 1] : L[0]);
