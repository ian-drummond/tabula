# Plan: safety, quality and a phone app

Written 2026-11-28 after a read-through of the repo. It is meant to be read by someone who does not write code,
so each item says what it is, why it matters, what we will do, and how we will know it is done.
Anything that changes what the app looks like must follow `docs/DESIGN.md` (see "Rules for every phase" below).

## Words used in this plan

- **CI (continuous integration):** a robot on GitHub that runs our checks every time a change is proposed, and
  shows a green tick or a red cross. It catches mistakes before they reach the live app.
- **Test:** a small program that checks one piece of the app does what it should. Tests are how we change code
  without being afraid of breaking it.
- **Migration:** a numbered file describing one change to the database. Running them in order rebuilds the
  database the same way every time.
- **Edge function:** a small program that runs on Supabase's servers rather than in your browser. We use one
  (`ai`) to hold the Anthropic key, which must never be inside the app itself.
- **Soft delete:** marking a record as deleted instead of erasing it, so it can be brought back.
- **Optimistic update:** showing a change on screen immediately and saving it in the background.
- **Service worker:** a small script the browser keeps, which lets an app load without internet.
- **PWA (progressive web app):** a website that can be installed on a phone's home screen and behaves like an app.
- **Capacitor:** a tool that wraps a website in a real iPhone/Android app shell so it can go in the App Store.

## Rules for every phase

- One small change per pull request, so each is easy to check and to undo.
- Any change to what you see (Trash page, offline banner, backup status) must follow `docs/DESIGN.md`, use the
  tokens, and pass `npm run check:design`. Where a new thing is needed, prefer an existing component, a menu item
  or Settings over a new kind of screen.
- Nothing here touches your existing data without a backup first (Phase 1 gives us that).

---

## Phase 0: housekeeping (about an hour)

| Item | What | Done when |
|---|---|---|
| Finish the rename deploy | Run `supabase functions deploy ai` so the live function uses the new name. | A test AI call works after the deploy. |
| Vercel and redirect URLs | After renaming the Vercel project, update the preview pattern in Supabase (Authentication, URL configuration) and in the README. | Sign-in links work on a preview build. |
| Old name in the docs | Update the README's `tabula-data` and preview URL mentions when those are renamed. | `grep -ri tabula` shows only the deliberate leftovers listed in the rename commit. |

---

## Phase 1: protect your data (highest value)

Your journal is the thing that cannot be replaced, so this comes first.

### 1.1 Automatic backup to a private GitHub repo
- **Why:** today your only backup is pressing "Download all". If the Supabase project were lost or a bug wrote
  bad data, there would be nothing recent to restore from.
- **What:** build the planned `git-sync` edge function. Once a day it writes every record as a Markdown file with
  YAML frontmatter into a private GitHub repo, and only commits files that changed. The `sync_state` table in
  the schema already exists for this bookkeeping. A GitHub token with access to that one repo only is stored in
  Supabase secrets.
- **Bonus:** the repo history gives you a free time machine. You can see any note as it was last month.
- **Done when:** a day's edits appear as a commit, and a test restore from the repo into a fresh Supabase
  project succeeds. A backup you have never restored is only a hope, so the restore test is part of the job.
- **You decide:** the repo name (`second-thoughts-data` suggested) and creating the token.

### 1.2 Soft delete and a Trash
- **Why:** deleting currently erases the record for good, even though the database already has a `deleted_at`
  column that nothing uses. An accidental delete cannot be undone.
- **What:** change delete so it sets `deleted_at` instead of erasing. Add a Trash view where items can be
  restored, and permanently remove items after 30 days. Reads already skip deleted rows.
- **Design note:** Trash should be a menu item or a view in the existing list layout, not a new kind of screen.
- **Done when:** delete, then restore, brings back the same record, including after a refresh and on a second
  device.

### 1.3 Fix saves that fail
- **Why:** `set()` updates the on-screen copy first and then saves. If the save fails (bad connection, expired
  sign-in), the screen shows data that was never stored, and it looks fine until the next reload loses it.
- **What:** keep the optimistic update, but on failure put the old value back and show an error through the
  existing message component. Retry once before giving up.
- **Done when:** with the network switched off in the browser tools, an edit shows a clear "not saved" message
  and the screen returns to the saved value.

### 1.4 Stop two devices overwriting each other
- **Why:** every save replaces the whole record. If you edit a note on your phone and your laptop, whichever
  saves last silently wins and the other edit vanishes.
- **What:** when saving, send the `updated_at` the app last saw. If the server's copy is newer, do not overwrite;
  keep both and ask which to keep (or save the other as a copy). Numbered migration adds the server-side check.
- **Done when:** a test that edits the same record from two sessions shows a prompt rather than a lost edit.

---

## Phase 2: a safety net for changes

### 2.1 CI on every pull request
- **Why:** `build`, `lint` and `check:design` only run when someone remembers. A robot makes them automatic.
- **What:** add `.github/workflows/ci.yml` running `npm ci`, `npm run build`, `npm run lint`,
  `npm run check:design` (and tests once they exist) on every pull request. In GitHub settings, require it to
  pass before merging.
- **Done when:** a deliberately broken test pull request shows a red cross and cannot be merged.

### 2.2 Tests
- **Why:** `vitest` is installed but there are no tests and no `npm test` command.
- **What:** add `npm test`, then write tests in this order, since each covers something that would hurt if wrong:
  1. `firstJson` (reads the AI's replies; it must cope with fences, extra prose and broken JSON).
  2. `importZip.ts` (restores your whole archive).
  3. The `db` adapter in `platform.ts`, including the failure and conflict cases from 1.3 and 1.4.
  4. The backup file format (what 1.1 writes can be read back by the importer).
- **Done when:** tests run in CI and each of the four areas has cases for the normal path and the failures.

### 2.3 Database changes tracked properly
- **Why:** the schema is pasted into the SQL editor by hand, so nothing records which changes have been applied
  or in which order.
- **What:** add `supabase/config.toml`, link the project, and apply migrations with `supabase db push`. The same
  config file records that the `ai` function requires a signed-in user (`verify_jwt = true`), so that rule lives
  in the repo instead of in someone's memory. Document the deploy steps in the README. Later, a CI job can deploy
  functions automatically when `main` changes.
- **Done when:** a brand-new Supabase project can be built from the repo using only the README.

### 2.4 Dependency updates
- **What:** turn on Dependabot (weekly grouped pull requests). CI from 2.1 then tells us whether each update is
  safe. **Done when:** the first update pull request appears and passes.

---

## Phase 3: the AI function

The edge function is the one place a stranger could cost you money, so it gets tightened.

- **Spending cap:** count calls per user per day (a small table), and refuse past a limit you choose. Show a
  plain message in the app. *You decide:* the daily limit.
- **Validate inputs:** accept only image types the API supports, cap each image's size, and keep the 4-image limit.
- **CORS:** replace `*` with your own site addresses (the Vercel URL, previews and localhost).
- **The `deep` tier:** it currently uses the same model as `default`. Either point it at a stronger model or
  remove it, so a setting does not promise something it does not do. *You decide.*
- **Quieter errors:** return a short, safe message to the browser and keep the detail in the function's logs.
- **Done when:** a test call over the limit is refused, a bad image is rejected, and a call from another website
  is blocked.

---

## Phase 4: offline and speed (also the foundation for the phone app)

- **Why:** the manifest already says the app is installable, but with no connection nothing loads, and edits
  made on a train are lost.
- **Step 1, load offline:** add a service worker that stores the app's files so it opens without internet.
- **Step 2, keep a local copy:** store records in the browser's database (IndexedDB) so recent notes are
  readable offline.
- **Step 3, queue edits:** edits made offline wait in a list and are sent when the connection returns, using the
  conflict check from 1.4. The app shows a small "offline, N changes waiting" status (a design-guide-compliant
  indicator, in the existing toolbar area).
- **Step 4, reconnect:** after the connection returns, refetch what changed while away, since live updates do not
  replay what was missed.
- **Done when:** with airplane mode on, you can open the app, read and edit a note, and the edit appears on the
  other device after reconnecting.
- **Caveat:** this is the largest and riskiest item in the plan. It should not start until 1.3, 1.4 and the tests
  from 2.2 are in place.

---

## Phase 5: features

Smaller, independent items. Order them by what you want most.

1. **Search that uses the database index.** The schema already has a full-text index. Today the app probably
   searches an in-memory copy; for a personal journal that is fine for years, so this is only worth doing if
   search feels slow. Check first, then decide.
2. **Calendar and Evernote.** The `mcp` connection is switched off. Google Calendar needs sign-in through Google
   (OAuth) handled by an edge function so tokens stay on the server. Start with read-only calendar events on the
   Today view. *You decide:* whether to do Google Calendar, Evernote, or neither.
3. **Move code out of `public/legacy/app.js`.** Roughly 3,600 lines, with the remaining lint warnings. Move
   pieces into typed files in `src/` one at a time, starting with the data layer and import, because tests (2.2)
   can then protect them. Never move a piece without a test around it.

---

## Phase 6: a phone app

You can have a good phone experience in three steps, each usable on its own. Stop at whichever is enough.

### Option A: install it as a PWA (small, free)
- **What:** it already has icons and a manifest. Add the service worker (Phase 4, step 1), check the layout on
  real phone sizes, and set the iOS home-screen tags (status bar, safe areas, splash).
- **How you use it:** open the site in Safari, Share, Add to Home Screen. On Android, Chrome offers Install.
- **Limits:** not in the App Store; iPhone web apps get less background capability. The browser's speech
  recognition (used for dictation) may behave differently on iOS, so dictation needs testing there.
- **Cost:** none.

### Option B: wrap it as a real app with Capacitor (medium)
- **What:** Capacitor puts the same web app inside a native shell, so it can be installed from TestFlight (your
  own testing channel) or the App Store, and can use phone features: biometric unlock, share-sheet ("send to
  Second Thoughts"), notifications for reminders and the camera for photos.
- **Work involved:** add Capacitor to the project, produce iOS and Android projects, make sign-in links open
  the app (deep links) rather than the browser, check the Supabase redirect URL list, and replace browser-only
  features such as dictation with native ones where needed.
- **Cost:** Apple Developer Program (annual fee), Google Play (one-time fee), and a Mac with Xcode for iOS builds.
  I can write the project setup, but building and signing for iOS has to happen on a Mac, so this step needs your
  machine.
- **When it is worth it:** if you want notifications, the share sheet, or biometric lock. If not, Option A is
  enough.

### Option C: rewrite as a native app (large; not recommended)
Re-building in Swift or React Native would mean maintaining two codebases. For a single-user journal that is
rarely worth it. Revisit only if Option B hits a wall.

### Recommended path
Do Phase 1 and 4 first, because a phone makes offline and two-device editing happen daily. Then Option A, live
with it for a few weeks, and only then decide on Option B.

---

## Suggested order and size

| Order | Item | Size |
|---|---|---|
| 1 | Phase 0 housekeeping | Hours |
| 2 | 2.1 CI, then 2.2 test setup | A day |
| 3 | 1.3 failed saves, 1.2 soft delete | A day each |
| 4 | 1.1 automatic backup (with restore test) | 2 to 3 days |
| 5 | 1.4 conflict protection, 2.3 migrations tracked, 2.4 Dependabot | 1 to 2 days each |
| 6 | Phase 3 AI function hardening | 1 day |
| 7 | Phase 4 offline | 1 to 2 weeks |
| 8 | Option A PWA polish | 2 to 3 days |
| 9 | Phase 5 features, then Option B if wanted | Case by case |

CI and tests come early on purpose: they make every later step safer, and backups should exist before we change
how data is saved.

## Open decisions for you

1. Backup repo name, and creating a GitHub token limited to that repo.
2. Daily AI call limit.
3. What to do with the `deep` model tier.
4. Which of Google Calendar and Evernote, if any.
5. Whether you want App Store distribution (Option B) or home-screen install is enough (Option A).
