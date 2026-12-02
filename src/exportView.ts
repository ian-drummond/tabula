/* Export This View: the items a list page shows, as Markdown or CSV. Pure builders; the legacy app turns each item into an
   ExportRow and saves the file. Handed over as window.tabulaExport (src/main.ts). */

export interface ExportRow {
  title: string;
  kind: "Task" | "Note" | "Event";
  day: string;
  due: string;
  list: string;
  status: string;
  sphere: string;
  tags: string[];
  people: string[];
}

export const CSV_COLUMNS = ["Title", "Kind", "Day", "Due", "List", "Status", "Sphere", "Tags", "People"] as const;

/** one CSV cell: quoted when it holds a comma, quote or line break; a leading = + @ is defused so a sheet won't run it */
export function csvCell(v: string): string {
  let s = String(v ?? "");
  if (/^[=+@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function buildCsv(rows: ExportRow[]): string {
  const out: string[] = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    out.push([r.title, r.kind, r.day, r.due, r.list, r.status, r.sphere, r.tags.join("; "), r.people.join("; ")].map(csvCell).join(","));
  }
  return out.join("\r\n") + "\r\n";
}

export function buildMarkdown(title: string, rows: ExportRow[]): string {
  const L = ["# " + title, "", rows.length + " item" + (rows.length === 1 ? "" : "s"), ""];
  for (const r of rows) {
    const task = r.kind === "Task";
    const box = task ? (r.status === "Done" ? "[x] " : r.status === "Dropped" ? "[-] " : "[ ] ") : "";
    const bits = [task ? "" : r.kind, task ? "" : r.day, r.due ? "due " + r.due : "", task && r.list && r.list !== "—" ? r.list : "", r.sphere].filter(Boolean);
    const tail = [...r.tags.map((t) => "#" + t.replace(/\s+/g, "-")), ...r.people.map((p) => "@" + p.replace(/\s+/g, "-"))];
    L.push(`- ${box}${r.title.replace(/\s*\n\s*/g, " ")}${bits.length ? " (" + bits.join(", ") + ")" : ""}${tail.length ? " " + tail.join(" ") : ""}`);
  }
  return L.join("\n") + "\n";
}

/** "Tasks: Next actions" on 2026-12-02 becomes "tasks-next-actions-2026-12-02.md" */
export function exportFilename(title: string, day: string, ext: "md" | "csv"): string {
  const slug = String(title || "view").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "view";
  return `${slug}-${day}.${ext}`;
}
