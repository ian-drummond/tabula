/* Prefix search for the sidebar's "Search or ask" box: @ people, # tags and spheres, > pages. Pure functions; the legacy app
   (public/legacy/app.js) builds the rows and opens the picker. Handed over as window.tabulaSearch (src/main.ts). */

export type SearchMode = "all" | "people" | "tags" | "pages";
export interface ParsedSearch { mode: SearchMode; term: string }

/** "@ann" is people, "#work" is tags and spheres, ">set" is pages; anything else is the ordinary search. */
export function parseSearch(raw: string): ParsedSearch {
  const s = String(raw ?? "").replace(/^\s+/, "");
  const c = s.charAt(0);
  const mode: SearchMode = c === "@" ? "people" : c === "#" ? "tags" : c === ">" ? "pages" : "all";
  if (mode === "all") return { mode, term: s.trim() };
  return { mode, term: s.slice(1).trim() };
}

export interface PageEntry {
  id: string;
  label: string;
  /** a hash to open; "{today}" stands for today's day */
  hash?: string;
  /** or the name of a button action the app already has (data-act) */
  act?: string;
  /** other words that find it */
  alt?: string;
}

export const PAGES: PageEntry[] = [
  { id: "today", label: "Today", hash: "#day:{today}", alt: "daily day" },
  { id: "inbox", label: "Inbox", hash: "#review", alt: "review captures" },
  { id: "review", label: "Weekly Review", hash: "#weekly" },
  { id: "tasks", label: "Tasks", hash: "#list:tasks", alt: "all tasks" },
  { id: "next", label: "Next Actions", hash: "#list:lnext" },
  { id: "waiting", label: "Waiting For", hash: "#list:lwait" },
  { id: "someday", label: "Someday", hash: "#list:lsome" },
  { id: "notes", label: "Notes", hash: "#list:notes" },
  { id: "documents", label: "Documents", hash: "#list:documents" },
  { id: "people", label: "People", hash: "#people", alt: "contacts" },
  { id: "events", label: "Events", hash: "#events", alt: "calendar meetings" },
  { id: "tags", label: "Tags", hash: "#tags", alt: "collections" },
  { id: "spheres", label: "Spheres", hash: "#tags:spheres", alt: "work personal areas" },
  { id: "images", label: "Images", hash: "#images", alt: "photos pictures" },
  { id: "audio", label: "Audio", hash: "#audio", alt: "voice notes recordings memos transcripts" },
  { id: "archived", label: "Archived", hash: "#archived" },
  { id: "report", label: "Task Report", hash: "#report" },
  { id: "data", label: "Data & Export", hash: "#data", alt: "backup" },
  { id: "settings", label: "Settings: Appearance", act: "theme", alt: "theme settings" },
  { id: "capture", label: "Settings: Capture", act: "capset" },
  { id: "glossary", label: "Settings: Glossary", act: "glossset" },
  { id: "assistant", label: "Settings: Assistant", act: "asstset" },
];

/** how well a name fits a typed term: 3 starts with it, 2 a word starts with it, 1 contains it, 0 no */
export function nameScore(name: string, term: string, alt = ""): number {
  const t = term.trim().toLowerCase();
  if (!t) return 1;
  const n = String(name ?? "").toLowerCase();
  if (n.startsWith(t)) return 3;
  if (n.split(/\s+/).some((w) => w.startsWith(t))) return 2;
  if (n.includes(t)) return 1;
  return String(alt ?? "").toLowerCase().includes(t) ? 1 : 0;
}

/** keep what matches, best fit first (ties keep their order) */
export function rankByName<T>(rows: T[], term: string, name: (r: T) => string, alt?: (r: T) => string): T[] {
  return rows
    .map((r, i) => ({ r, i, s: nameScore(name(r), term, alt ? alt(r) : "") }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.r);
}

export function matchPages(term: string, pages: PageEntry[] = PAGES): PageEntry[] {
  return rankByName(pages, term, (p) => p.label, (p) => p.alt ?? "");
}

export function pageHash(p: PageEntry, today: string): string {
  return (p.hash ?? "").replace("{today}", today);
}
