# Known issues
Remove a line when fixed.

## Environment limits (what a Claude session cannot do)
- Cannot sign in to the live app, Supabase or Vercel; deploys and dashboard settings are manual steps for the owner.
- iOS builds and signing need a Mac (relevant only if the phone app uses Capacitor).

## Code
- `npm run lint` passes with warnings, all in the legacy `public/legacy/app.js`.
- No tests and no `npm test` script yet (`vitest` is installed).
- Deleting a record erases it for good; the `deleted_at` column exists but is unused (soft delete is planned).
- A failed save leaves the on-screen copy changed until reload; two devices can silently overwrite each other.
- No offline support: nothing loads without a connection.

## Phone (found 2026-12-01; fixes are steps A and C of `docs/product/plan-mobile-and-assistant.md`)
- Dictation on iPhone: the Dictate button records but no text appears on Stop. Likely cause: `makeDictation` in `src/platform.ts`
  keeps only "final" results, and iPhone Safari often sends only interim ones; every error except a declined microphone is hidden.
- Settings, Capture… opens behind the side panel on a phone (`#modal` is layer 20, the drawer 50, and the drawer stays open).
  The tab bar (layer 40) also covers the bottom of ordinary sheets.
- More in the tab bar opens the drawer from the left. New appears twice on a phone (top bar and tab bar).
- Tap targets are under 44 px (the only floor is 36; checkboxes 19, chips 21). Row actions that appear on hover cannot be reached
  by touch. `#modal` sheets sit at the top of the screen on a phone, unlike the other two kinds of sheet.
- Capture keeps one draft, on that device only; a second capture overwrites it. Enter submits a short one-line capture.
- The Dictate and close buttons in Capture use emoji, against the design guide. Task rows say "overdue · was due Nov 30" and
  "↪2", against the guide's Copy rule.

## Process
- No CI: build, lint and `check:design` run only when someone runs them.
- The database schema is applied by hand in the Supabase SQL editor; there is no `supabase/config.toml`.
- Connectors (Google Mail, Calendar, Evernote) cannot be set up in the app yet; the settings status shows "connectors off". Needs an OAuth edge function.
- Compact density only changes rows, panels and tiles; some pages may still look unchanged.
- Weekly review "Pick date…" asks for typed YYYY-MM-DD, not a date picker.
- Smart capture step 1 is untested in a browser; check quick add, the Review link, Edit, and Confirm on a real session.
- Smart capture step 2 is untested in a browser, and the AI re-read depends on the `ai` edge function being deployed.
- The correction box does not yet learn from corrections or link and merge with existing items.
- Attachments and similar-item suggestions are untested in a browser. File uploads reuse the `images` bucket (no size limit set server-side; the app caps files at 25 MB). Deleting an item does not delete its uploaded files.
- Ignored people are only filtered from suggestions and review; an ignored person's record still shows in pickers and keeps existing tags. Not built for events, tasks or organizations.
- Sweeps page, custom sweeps and ignore for tasks, events and organizations are untested in a browser. "Add to person's notes" appends to the person's context line.
- Collection types are untested in a browser. Renaming or deleting a type is not possible yet.
- Google sign-in code is untested against Google. While the Google app is in Testing mode, the connection expires about every 7 days and must be reconnected.
- Gmail pull sends each recent email to the AI (up to 8 per Review Today, today only). Drive reading is not built. Evernote still has no connection.
- People enrichment is untested against Google. Matching uses full names, so unusual spellings or two contacts with the same name are skipped rather than guessed.
- Names, pacing and background enrichment are untested in a browser. Names are split by a simple rule (last word is the last name, with common particles and Jr/Sr handled); check unusual names. Preferred names are shown in most lists and headers but not yet everywhere.
- Organization history editing and note mining are untested in a browser. The cleanup page and the Google enrichment still edit only the current organization. Mining sends up to 12 records a day to the AI, including your people and organization records.
- Fuzzy dates, group add, org types and the event-reference link are untested in a browser. A year-only date sits on July 1 and a season on its middle day in the daily log. Group add reads names with the AI and can misread a photo, so check the list before confirming.
- Layout switcher, org related items and Find more are untested in a browser. Find more for a person does not search Gmail on its own (use Look up in Google in the same window); collections match by name only.
- Fixed: the sidebar Settings menu closed itself whenever the sidebar redrew (background tasks redraw after Google, contacts and scans finish). Its open state is now kept across redraws. Other popovers may still close on a redraw.
- Fixed: the app script `/legacy/app.js` was loaded without a version, so a browser could keep showing an old copy after a deploy. It now carries a build id in its address. Browsers that already cached the old script need one hard refresh.
- Fixed (2026-11-30): the Settings menu fix in PR 15 lost a pair of braces, so every click closed the menu and Settings could not be opened. Lesson: after editing event handlers, test the click in a browser, not only syntax.
- A calendar's events take the sphere you last confirmed for that calendar (`meta/maint` calSphere), else a sphere named like the calendar. Proposals already in the Inbox keep the sphere they were made with.
- The fit and slip sweep is untested in a browser. Month placement uses the task's `monthly` flag and the first of the month as its due date; it relies on the AI's reading of the next 14 days of events.
- Today blocks are untested in a browser. The block layout is saved per device. Minimized and hidden blocks both stay off the page; By Sphere and Timeline layouts do not use blocks.
- The shared header bar is untested in a browser. Notes, Events, Images and other pages that build their own control rows may not match yet; check them and move them onto `pbar()`.
- Mentions, the hover card, formatting every capture and the note re-sync are untested in a browser. The `@` picker only opens in note and description boxes. A capture's formatting adds one AI call per capture. Existing items made from notes before this change keep thin descriptions until you run Update Linked Items from This Note or the sweep.
