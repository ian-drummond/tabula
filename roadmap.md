# Roadmap: open items only
Finished work lives in CHANGELOG.md and docs/archive/. Tick an item and delete it in the same change. Items marked **(confirm)** look done but were never ticked. Detail for each item: `docs/product/plan-safety-quality-phone.md`.

## 1. Manual steps waiting on the owner
- Enable People API, add the contacts scope, redeploy the `google` function, reconnect Google (see the end of `docs/product/guide-google-setup.md`).
- Deploy the Google sign-in: run the migration and deploy the two functions (Part 6 of `docs/product/guide-google-setup.md`), then press Connect Google on the Data page.
- Google Cloud project and OAuth client for the Google connector (click-by-click steps in `docs/product/guide-google-setup.md`).
- **(confirm)** Run `supabase functions deploy ai` so the live function uses the new name; test an AI call.
- **(confirm)** After renaming the Vercel project, update the preview Redirect URL pattern in Supabase and in the README.
- Decide the backup repo name (`second-thoughts-data` suggested) and create a GitHub token limited to that repo.
- In GitHub settings, require CI to pass before merging (after 2.1 exists).

## 2. Next product work (in order)
1. Phase 0: remove leftover old-name mentions (README `tabula-data`, preview URL).
2. 2.1 CI on every pull request (`.github/workflows/ci.yml`).
3. 2.2 `npm test`, then tests for `firstJson`, `importZip.ts`, the `db` adapter, the backup format.
4. 1.3 Undo and report failed saves.
5. 1.2 Soft delete and a Trash view (menu item or existing list layout; follow the design guide).
6. 1.1 Automatic backup to a private GitHub repo, with a tested restore.
7. 1.4 Stop two devices overwriting each other; 2.3 migrations tracked with `supabase/config.toml`; 2.4 Dependabot.
8. Phase 3: harden the `ai` edge function (daily cap, input validation, CORS, `deep` tier, quieter errors).
9. Phase 4: offline (service worker, local copy, queued edits, reconnect). Not before 1.3, 1.4 and 2.2.
10. Phone app: Option A (PWA polish) first.

## 3. Not built yet
- Fuzzy dates in more places: daily log pages and filters still treat an approximate date as its middle day; sorting by exact time ignores them.
- People as a story over time (see section 8 of `docs/product/smart-capture-and-sweeps.md`): the interview is just a journal note that is read and linked; make the person page lead with a timeline by default; show derived items on the original note's page; Find more for Gmail mentions.
- LinkedIn Connections export import, and paste-a-profile, to enrich people (no logging in to LinkedIn or Facebook: against their terms and a security risk).
- Smart capture and living reviews (ideation first): `docs/product/smart-capture-and-sweeps.md`. Includes the ignored state, guided Inbox review, attachments and customizable sweeps.
- Google connector, then attachment storage choice (in app, Drive, or link only): `docs/product/plan-google-and-attachments.md`. Waits on the owner steps listed there. Evernote follows the same pattern.
- Smart capture leftovers: suggest new organizations and spheres from a capture; Drive upload once Google is connected; smarter sweep suggestions from the AI (today they are fixed rules).
- Search using the database full-text index (only if search feels slow).
- Google Calendar and Evernote connections (`mcp` is off).
- Moving `public/legacy/app.js` into typed modules in `src/`, each piece with a test first.
- Phone app Option B (Capacitor) if notifications, share sheet or biometric lock are wanted.
- CHANGELOG.md.

## 4. Open questions for the owner
1. Backup repo name.
2. Daily AI call limit.
3. What to do with the `deep` model tier.
4. Google Calendar, Evernote, or neither.
5. App Store distribution (Option B) or home-screen install (Option A).

## 5. Verification backlog (things Claude cannot check itself)
- Restore test of a backup into a fresh Supabase project (after 1.1).
- Dictation behaviour on iOS Safari (Option A).
- Sign-in links on a Vercel preview build.
