# Roadmap: open items only
Finished work lives in CHANGELOG.md and docs/archive/. Tick an item and delete it in the same change. Items marked **(confirm)** look done but were never ticked. Detail for each item: `docs/product/plan-safety-quality-phone.md`.

## 1. Manual steps waiting on the owner
- Redeploy the `google` Edge Function with the calendar, Gmail and contacts code, then Disconnect and Connect Google on the Data page (see the end of `docs/product/guide-google-setup.md`). The People API and contacts permission are already added.
- **(confirm)** Run `supabase functions deploy ai` so the live function uses the new name; test an AI call.
- **(confirm)** After renaming the Vercel project, update the preview Redirect URL pattern in Supabase and in the README.
- Turn on the daily backup: in the private repo `ian-drummond/second-thoughts-data`, add the secrets `SUPABASE_URL` and
  `SUPABASE_SERVICE_ROLE_KEY` (Settings › Secrets and variables › Actions), then Actions › Daily backup › Run workflow (its README).
- In GitHub settings, require CI to pass before merging (the workflow exists now: `.github/workflows/ci.yml`).
- Add the permission rule that lets Claude merge without being blocked (Claude cannot edit its own permissions): in
  `.claude/settings.json`, `"permissions": {"allow": ["Bash(gh api repos/ian-drummond/tabula/pulls *)", "Bash(gh api -X PUT repos/ian-drummond/tabula/pulls/*/merge *)"]}`.
- Remove wrong person tags made before 2026-12-01's name fix (e.g. Don on notes that say "don't"): hover the link, then the unlink icon.
- In the Supabase SQL editor, run `supabase/migrations/20261201000000_ai_usage.sql` (the daily AI counter). The assistant refuses to run
  until it exists; the `ai` function just skips its cap.
- Deploy the functions: `supabase functions deploy assistant`, `supabase functions deploy ai`, `supabase functions deploy capture-in`.
  Optional secrets: `ASSISTANT_DAILY_CAP` (default 200), `AI_DAILY_CAP` (default 1000), `ASSISTANT_MODEL`, `ASSISTANT_EFFORT`.
- For the iPhone Shortcut: set `CAPTURE_TOKEN` and `CAPTURE_OWNER`, then build the Shortcut (`docs/product/guide-iphone-shortcut.md`).
- On the iPhone: Share › Add to Home Screen, so the app opens full screen.

## 2. Next product work (in order)
0. Tags (`docs/product/plan-tags.md`, approved 2026-12-02): steps 1 to 4, organizations' tags and 5a done; all steps done (5b reshaped). Left: Needs a look in the tag manager, rules editing, filing items under groups.
1. Phase 0: remove leftover old-name mentions (README `tabula-data`, preview URL).
2. 2.2 more tests: `firstJson`, `importZip.ts`, the `db` adapter, the backup format (`npm test` exists; dictation and commands are covered).
3. Backup of image and attachment files from Supabase Storage (records are backed up daily; files are not). Owner to decide.
4. 1.4 Stop two devices overwriting each other; 2.3 migrations tracked with `supabase/config.toml`; 2.4 Dependabot.
5. Assistant: stream answers; commands for people, organizations, collections, Find More and meeting summaries; server-side
   transcription if Safari dictation stays unreliable (needs a speech service and key: owner's call).
6. Phase 4: offline editing (local copy, queued edits, reconnect). The app shell and captures already work offline. Not before 1.4.

## 3. Not built yet
- Select mode in the Cards and Table layouts (checkboxes show in List and Board only). Drag a task, note or event onto a
  collection row to file it there.
- Start dates in the Month and Year calendars, the Due today list and filters (today they use the due day only).
- Editing overhaul, the rest: organizations (fold Set Type… and Rename… into an Edit on the page), events as objects, and the people-review form using the same fields as the person edit mode. Warn before leaving a page with unsaved edits. Approximate "About" (circa) for organization dates.
- Today blocks: more block types (people to see, meetings summary, priorities), three-column width, saving the block layout to the account instead of the device,.
- Style review of the rest of the app against the new "Icons over buttons" rule (Images and the person page still have labelled buttons; Collections done 2026-12-02; some pages still use emoji such as the people-type pills).
- Phone: the Inbox's quick fields as a proper half sheet; Notes and the note editor on a phone; spoken replies (owner said maybe later); reminders and notifications (needs the installed app).
- Fuzzy dates in more places: daily log pages and filters still treat an approximate date as its middle day; sorting by exact time ignores them.
- People as a story over time (see section 8 of `docs/product/smart-capture-and-sweeps.md`): the interview is just a journal note that is read and linked; make the person page lead with a timeline by default; show derived items on the original note's page; Find more for Gmail mentions.
- LinkedIn Connections export import, and paste-a-profile, to enrich people (no logging in to LinkedIn or Facebook: against their terms and a security risk).
- Drive: store attachments in the owner's Drive (needs the `drive.file` scope already granted) and read existing files (needs one more permission). Evernote connection follows the same pattern as Google.
- Smart capture leftovers: suggest new spheres from a capture; smarter sweep suggestions from the AI (today they are fixed rules); other pop-ups that keep their open state only in the page.
- Search using the database full-text index (only if search feels slow).
- Moving `public/legacy/app.js` into typed modules in `src/`, each piece with a test first.
- Phone app Option B (Capacitor) if notifications, share sheet or biometric lock are wanted.
- CHANGELOG.md.

## 4. Open questions for the owner
1. Backup repo name.
2. What to do with the `deep` model tier.
3. Evernote: connect it, or leave it.
4. App Store distribution (Option B) or home-screen install (Option A, now built).

## 5. Verification backlog (things Claude cannot check itself)
- Restore test of a backup into a fresh Supabase project (after 1.1).
- Sign-in links on a Vercel preview build.
- Collections on the live data (2026-12-02): Select Collections, merge two (both ways), drag one onto another, Undo; Select
  Items on a collection page, Add to Collection…; a task with a start date shows each day until due.
- On the iPhone, after #25 is live: dictation (say a sentence, tap Stop; the words should appear, or a message says why); Settings ›
  Capture… opens on top; Enter makes a new line; Drafts (close Capture with text, reopen, find it under Drafts); airplane mode then
  Save and Process (it waits, then sends); swipes on a task and an Inbox row; hold + to talk to the assistant; More page; Go to sheet.
- The assistant against the live data: "What's overdue?", "Process my inbox", "Move <a task> to Saturday", then Undo.
- Soft delete: delete something, find it under Archived › Deleted, Restore it.
