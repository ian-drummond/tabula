# Roadmap: open items only
Finished work lives in CHANGELOG.md and docs/archive/. Tick an item and delete it in the same change. Items marked **(confirm)** look done but were never ticked. Detail for each item: `docs/product/plan-safety-quality-phone.md`.

## 1. Manual steps waiting on the owner
- Redeploy the `google` Edge Function with the calendar, Gmail and contacts code, then Disconnect and Connect Google on the Data page (see the end of `docs/product/guide-google-setup.md`). The People API and contacts permission are already added.
- **(confirm)** Run `supabase functions deploy ai` so the live function uses the new name; test an AI call.
- **(confirm)** After renaming the Vercel project, update the preview Redirect URL pattern in Supabase and in the README.
- Decide the backup repo name (`second-thoughts-data` suggested) and create a GitHub token limited to that repo.
- In GitHub settings, require CI to pass before merging (after 2.1 exists).

## 2. Next product work (in order)
0. **Phone design, assistant and capture drafts:** proposal in `docs/product/plan-mobile-and-assistant.md`, waiting for the owner's
   answers to its questions. Its steps A to F then slot in here; its safety steps (B) are items 2 to 5 and 8 below.
1. Phase 0: remove leftover old-name mentions (README `tabula-data`, preview URL).
2. 2.1 CI on every pull request (`.github/workflows/ci.yml`).
3. 2.2 `npm test`, then tests for `firstJson`, `importZip.ts`, the `db` adapter, the backup format.
4. 1.3 Undo and report failed saves.
5. 1.2 Soft delete and a Trash view (menu item or existing list layout; follow the design guide).
6. 1.1 Automatic backup to a private GitHub repo, with a tested restore.
7. 1.4 Stop two devices overwriting each other; 2.3 migrations tracked with `supabase/config.toml`; 2.4 Dependabot.
8. Phase 3: harden the `ai` edge function (daily cap, input validation, CORS, `deep` tier, quieter errors).
9. Phase 4: offline (service worker, local copy, queued edits, reconnect). Not before 1.3, 1.4 and 2.2.
10. Phone app: Option A (PWA polish) first. Now step C10 of `docs/product/plan-mobile-and-assistant.md`.

## 3. Not built yet
- Today blocks: more block types (people to see, meetings summary, priorities), three-column width, saving the block layout to the account instead of the device,.
- Style review of the rest of the app against the new "Icons over buttons" rule (People, Notes, Collections and list pages still have labelled buttons and the old filter bars).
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
0. The 12 questions at the end of `docs/product/plan-mobile-and-assistant.md` (More as a page, the centre button, assistant model and
   daily cap, speech-to-text fallback, the Veracross sphere, how much the assistant does without asking, Journal, and others).
1. Backup repo name.
2. Daily AI call limit.
3. What to do with the `deep` model tier.
4. Evernote: connect it, or leave it.
5. App Store distribution (Option B) or home-screen install (Option A).

## 5. Verification backlog (things Claude cannot check itself)
- Restore test of a backup into a fresh Supabase project (after 1.1).
- Dictation behaviour on iOS Safari (Option A). Reported broken on iPhone 2026-12-01; fix is step A1 of the plan, then the owner tests.
- Sign-in links on a Vercel preview build.
