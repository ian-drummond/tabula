# Product

> Draft: owner to review. Written from README.md and the plans.

**Second Thoughts** (formerly Tabula) is a personal planner and journal for one person, combining GTD (tasks and
lists), a bullet journal (daily logs, review) and a commonplace book (notes and a library). Markdown everywhere;
all data is exportable as a folder of Markdown files.

## Who uses it
A single owner (sign-ups are closed). Used in the browser; a phone experience is planned (see
`docs/product/plan-safety-quality-phone.md`).

## How it is built
- Vite + TypeScript shell in `src/`; the original app runs from `public/legacy/app.js` (about 3,600 lines) and
  moves into typed modules over time.
- `src/platform.ts` gives the app its capabilities, backed by Supabase and the browser: `db` (table
  `public.records`: `coll`, `id`, `data` jsonb, owner-only RLS, realtime), `sample` (AI, via the `ai` edge
  function holding the Anthropic key), `assets` (private Storage bucket `images/<user id>/…`), `downloads`,
  `dictation`. `mcp` (Google Calendar, Evernote) is off.
- Sign-in, password reset and the Account panel: `src/auth.ts`. Appearance settings: `src/appearance.ts`.
- Import of a "Download all" zip: `src/importZip.ts`. Export: Data → "Download all".
- Hosting: Vercel (Vite). Data and functions: Supabase. Setup steps: `README.md`.
- Interface rules: `docs/DESIGN.md`.
