# Decisions log
One line per decision, newest first. Rules the code must follow go in AGENTS.md; this file is the "when and why".

| Date | Decision | Detail |
|---|---|---|
| 2026-11-30 | Fixes from a single wrong example change the general logic (AI guide, rules, learning) and add a row to `docs/product/capture-examples.md`. Every auto capture now goes through the AI re-read, with the owner's past corrections as examples, and wide event search for linking. | `AGENTS.md` |
| 2026-11-30 | Organizations: an entry on a person has a relationship (student, employee…) separate from a title; organizations have a type. Approximate dates keep a real middle date so sorting works, and carry a precision. The money-and-pipeline side of a CRM is out of scope: this is a personal CRM of relationships and memories. | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-30 | People review requires only a first name by default. A person has many organizations over time (start and end as a full date or a year); the AI only suggests changes, never applies them. | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-30 | Review load: maintenance reviews are paced at 5 a day by default; time-sensitive ones are never paced. People review requires only first and last name unless the owner ticks more. Preferred name replaces the first name for display only; matching and data flows keep the legal name. | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-30 | Do not log in to LinkedIn or Facebook as the owner to look people up (terms of service, account risk, credential storage). Use Google Contacts and email now; LinkedIn export and pasted profiles later. Enrichment only fills empty fields and is always confirmed. | `docs/decisions.md` |
| 2026-11-30 | The Google connection is exposed to the app as `S.mcp` (same shape as the old MCP hooks) so calendar pull needed no rewrite; mail is read through a separate `Gmail` server name and always lands as Inbox proposals. | `src/platform.ts` |
| 2026-11-30 | Google sign-in: refresh token stored in `google_tokens` (row level security on, no policies, so only Edge Functions can read it), unencrypted at the application level. Scopes: calendar.readonly, gmail.readonly, drive.file, openid, email. | `supabase/functions/google/index.ts` |
| 2026-11-30 | A collection type is only a label (`ctype` on the collection; types in `meta/ctypes`). No per-type fields; the owner did not ask for them. | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-30 | Sweeps stay in the existing maintenance system (`MAINT`); per-sweep settings, custom sweeps and suggestions are stored in `meta/maint` (`cfg`, `custom`, `declined`). Suggestions are fixed rules for now, not AI. | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-30 | "Ignored" is a stored name list (`meta/ignored`) plus a hidden flag on existing person records; ignored people are tracked only to stop suggestions. | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-30 | Attachments are stored as `files` records `{where: app or link}` on captures and items; the storage choice is a device setting in Appearance. Files share the private `images` bucket. | `docs/product/plan-google-and-attachments.md` |
| 2026-11-30 | All quick adds (capture box, inline add boxes, monthly-log add) go through the Inbox; AI re-read runs only for longer entries (14+ words, several sentences or lines). | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-30 | Smart capture: the AI always asks (Inbox proposal), then learns through the existing auto-file rules (5 clean accepts offers auto-file per kind). Attachments get a per-owner storage choice: in the app, own Google Drive, or link only. | `docs/product/plan-google-and-attachments.md` |
| 2026-11-30 | Density switch moves into the More menu; quick add defaults to a note, not a task, when there is no action cue. | `docs/DESIGN.md` |
| 2026-11-30 | Smart capture, ignored items and customizable sweeps are designed before built. | `docs/product/smart-capture-and-sweeps.md` |
| 2026-11-29 | Adopt the docs standard (STATE, roadmap, decisions, known issues, Stop hook). Design guide stays at `docs/DESIGN.md`. | `docs/README.md` |
| 2026-11-28 | Safety, quality and phone-app work is planned in phases; data safety first. | `docs/product/plan-safety-quality-phone.md` |
| 2026-11-27 | App renamed from Tabula to Second Thoughts. | git log |
