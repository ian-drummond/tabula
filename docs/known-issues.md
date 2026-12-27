# Known issues
Remove a line when fixed.

## Environment limits (what a Claude session cannot do)
- Cannot sign in to the live app, Supabase or Vercel; deploys and dashboard settings are manual steps for the owner.
- iOS builds and signing need a Mac (relevant only if the phone app uses Capacitor).

## Code
- A task typed with a range of days ("Grade papers Jan 3-6") takes the first day and leaves "-6" in its title; only events read both days.
- Note editor (`div.rte`, 2026-12-17): the line being typed is drawn again after each change, so the browser's own undo can't follow;
  the box keeps its own (⌘Z / ⇧⌘Z, Edit menu Undo works through `historyUndo`). Typing with an input method (composition) is drawn
  only when the word is finished. Not tried in Safari; Chromium only.
- Voice notes (2026-12-13): an iOS web app loses the microphone when the phone locks or the app goes to the background, so a
  recording pauses there (pill says so; Resume starts a new piece). Pocket recording goes through Voice Memos instead. Long Voice
  Memos over 25 MB are decoded in the browser to cut them into parts, which takes memory on an old phone; their parts play and
  download one by one. The audio player restarts if the page repaints mid-playback. Only checked with Chromium's fake microphone.
- Today's block dragging (2026-12-09): the blocks fold a moment after the drag starts (folding inside `dragstart` can cancel a
  drag), so the drag picture is the block's title row as it looked unfolded. Checked only in Chromium; Safari and Firefox not tried.
- Pop-ups on a phone open the app's filter menu by cancelling the tap's `touchend` (app.js, type-to-filter block). Checked only in
  Chromium's iPhone emulation; if Safari still opens its wheel as well, the fix is there.
- Notifications: the iPhone shows no Done or Snooze buttons on a reminder (Safari's web push has no actions); a tap opens the task.
  A badge needs the installed app (Home Screen on iPhone, Dock or installed Chrome app on a Mac); a plain browser tab shows none.
  The server's Inbox count in the morning notification counts pending proposals only, so it can differ a little from the app's.
  The badge refreshes when the app draws or a notification arrives, so after midnight it can be a day behind until one of those.
  The badge counts the same tasks as Overdue + Due today: a week or month task counts from its period's first day.
  A tap on iPhone reaches the app through the worker's two-minute hand-off (`/__st-open` in `public/sw.js`), because Safari drops
  the message and ignores `openWindow`'s address; if the app takes over two minutes to come up, the tap opens nothing.
- Click to edit (item details, 2026-12-12): a section saves each field as it changes; Done only switches back to reading, with no
  Cancel (the person cards keep Cancel). Opening and closing are read on the press (mouse) or a short touch, not the click, because
  leaving a field saves it and can redraw the page so the click never arrives; a button or chip outside the section gets its click
  first and the section closes after (`cePend`). When the page redraws on that save, the outside button's own click can still be lost
  (as before this change). Checked in Chromium (desktop and iPhone emulation) only, not real iOS Safari.
- Edit mode (people, collections, organizations): a draft kept after leaving the page lives only in memory; it is gone after a reload (the browser asks first).
- `npm run lint` passes with warnings, all in the legacy `public/legacy/app.js` (and one in `src/importZip.ts`).
- The background sweep (`sweepBg`) runs only while the app is open on some device, so "Swept" can be old when it is first opened; it
  updates within about ten seconds. If Google can't be read the old time stays. The server's morning count still includes rows marked "won't be added".
- A failed save is retried once, then the screen reloads that record.
- Synced settings (`meta/prefs`, `src/prefs.ts`: priority cap, Inbox last looked, Today blocks, Needs a look Leave, swipe actions):
  the later change wins per setting, by each device's clock, so a device whose clock runs far ahead can win a race it shouldn't.
  The Inbox "last looked" time is sent at most once a minute. Tested with stand-ins only, not two real devices.
- Phone (iOS look): row hairlines start at one fixed indent (`--lead`), so on rows with a wide left column (event times) the line
  starts before the text. Sheets and dialogs keep their own headers (no centred title with Cancel / Done yet). The Inbox and Today
  cards are not yet inset-grouped. Only the Classic theme takes Apple's colours.
- Phone gestures (2026-12-05): pull to refresh, native page scrolling and hold-then-move drag were checked in a phone-sized Chromium with
  touch emulation, not on a real iPhone. Pull to refresh fetches changes since the device last looked (it does nothing in demo mode).
  The drop marker can sit under the lifted copy. Safari before 16 has no `overflow:clip`, so there the old inner scroll box comes back.
  A finger can't drag a chip (only a mouse can), and on a phone there is no sidebar to drop on, so pinning stays in the … menus.
- Desktop (Mac look, 2026-12-05): row hairlines start at one fixed indent, so on event rows (tile and time first) the line starts before the title; People rows keep a line under the last one. Checked in Chromium on demo data only, not Safari. Only the Classic theme takes the macOS colours.
- No Export This View on a phone yet. The Timeline layout shows a week-long task only on its last day.
- The hover bar on a row covers the right-hand due pill; it carries its own copy of the pill to click.
- Offline: the app opens, reads and edits with no connection (local copy in IndexedDB, edits wait in an outbox; src/offline.ts).
  Images and attachments don't show offline (their signed links go to Storage, which isn't kept on the device); Trash, the AI,
  Google and the assistant need the connection. Opening offline needs the app to have loaded once online on that device. The app's
  own housekeeping saves on every start, so "Offline · 2 changes waiting" can show before the owner has changed anything.
- Offline status words count records, not taps: two edits to one task while offline count as one change.
- Deleted records stay in the database for 30 days (soft delete), then the app removes them in the background when it opens.

- Select mode shows checkboxes only in the List and Board layouts; in Cards and Table, Select all still works.
- Swipe actions on Library › Tags skip a branch's top row and shortcut rows; People swipe in the List and Board layouts, not Table;
  Collections rows have none. A swiped Captures row has no … menu, so More is not offered there.
- Collection types were removed from the interface; old `ctype` values stay in stored collections, unused.
- A collection row's … menu (Merge With…, Archive) appears on hover; on a phone use Select Collections or the collection
  page's More menu.

- Tags: group tags (Work, Hobbies…) only organize the tree until the migration; an item can't be filed under a group yet. Tags
  stay inside their branch (Spheres or Collections).

## Capture from outside the app
- Forwarded email is only read while the app is open somewhere (on open, on return, at most every 10 minutes); nothing runs on a
  server. Each forwarded email opens the From your note card like any capture.
- A Gmail body over 20,000 characters is cut; attachments in forwarded mail are not read.
- If a capture sent from outside is processed while the Shared photos sheet is open, its From your note card replaces the
  sheet; the sheet comes back the next time the app returns to the front.
- Photos to sort: a photo whose date the picker or Shortcut didn't pass groups under the day it arrived and counts as a
  screenshot (Skip screenshots leaves it out). Picks are by size, not by looking at the photo; blurry shots can win.
- Shared photos have no AI description (it needs the image in the browser at upload); the Images sweep "no description" lists them.

## Capture card
- Library › Captures lists older long notes by matching the Journal note to the items whose `parent` is it. Items filed before `parent` was kept, people and organizations, and anything declined aren't counted, so an old row can show fewer things than were made. A long note with nothing left linked to it is left out.
- "Names I caught" is a local guess: a capitalised word in the middle of a sentence that is not something you have
  shows as a dashed "new?" chip, so a surname or product ("Hartley") can appear. The AI's own reading, not this line, decides what the card offers.
- A trip is matched by words (2026-12-27): a note on a trip that names neither it, a place on it nor anything about travel is not linked; tag one place on the trip ("Vero Beach") and later notes naming it are.
- A move or cancellation is only found for events near the note's day (a long note: 10 days back to 45 ahead; a short one: about a year).
- A list capture (one item per line) is split by a local rule: a list with any prose line, or a line over 160 characters, is
  left whole for the AI. With Auto, the AI's reading wins unless it returns fewer items than lines.
- Not checked with the real AI: how well it finds moves, relations and organizations, or applies a spoken correction.

## Phone and assistant (built 2026-12-01, `docs/product/plan-mobile-and-assistant.md`)
- Nothing from that day has run on a real iPhone or against the live data; it was checked in a phone-sized browser on demo data.
- Dictation: iPhone Safari rarely marks results final; the app now keeps interim text at Stop. If it still fails, the fallback is
  server-side transcription with a separate speech service (needs the owner's go-ahead and a key).
- Dictation (2026-12-03): the screen wake lock, the pause and resume across a lock and the Shake to Undo guard follow how iOS Safari
  is documented to behave and are untested on a phone. A web page cannot listen while the phone is locked, so words stop at the lock
  and listening restarts when the app is shown; if Safari refuses to restart without a tap, a message says to tap Dictate. Wake lock
  on a home-screen app needs iOS 18.4 or later.
- Background redraws (2026-12-03): live sync waits while a finger is down or a dropdown has focus (`bgRender`). A best guess at why
  the Notes filter dropdowns worked once and then stopped on the phone; unconfirmed.
- People merge has no assistant command yet (`mergePeopleSet` in `app.js`).
- On a phone the Inbox row's quick fields appear inline after a tap, not yet in a half sheet.
- Hover-only row actions (pop out, edit, unlink) are still hover-only on a desktop; on touch, hold a row or open it instead.
- The single-tap and sheet-drag fixes of 2026-12-06 were checked only in Chromium's iPhone emulation; Safari on a real iPhone is
  untested from a cloud session.
- A task due within a week (`dueKind: "week"`) leaves Today as soon as it is ticked, whatever More › completed tasks says (its
  completed copy isn't in Today's range); single-day tasks stay.
- Hide Completed Tasks covers Today, the week views, Month, and object pages; task lists that list only open tasks (This week, All
  tasks) already drop completed tasks, so Keep and Bottom don't bring them back there.
- The service worker serves the cached app when offline; after a deploy the first load fetches the new version (network first).
  It matches cached files with `ignoreVary` (the host sends `Vary: Origin`, which made module scripts miss the cache), and the page
  hands it the files loaded before it was in charge, so the first visit is enough.
- The people-type pills and a few older pages still use emoji.
- Person tags added before the 2026-12-01 name fix stay on their items (e.g. Don on a note that says "don't"); unlink them by hand.
- Merging a pull request can still be refused by Claude Code's permission check until the owner adds the allow rule (roadmap §1).

## Places (built 2026-12-09)
- Leaflet is its own chunk, loaded on the first map; tiles come from OpenStreetMap's public servers (fine for one person, no key),
  greyed by CSS. With no network the map is blank grey; the place page still works.
- GPS is asked only while the place sheet is open; a phone that denies location just shows no "You're near".
- OpenStreetMap search is weaker for business names than Google (it may miss a restaurant by name alone; adding the town helps).
- The place sheet's result groups must not scroll on their own (`.mpk` has a max-height elsewhere): in a flex column that
  squeezed the rows so they drew over each other on an iPhone (fixed 2026-12-09). "Add without an address" sits above the results so the
  phone keyboard can't cover it.
- Calendar locations that are only words (no known place) stay as words with a dashed "find it" token until chosen.

## Dates changed in place (built 2026-12-10, `src/datePick.ts`)
- Press-and-hold scrubbing was checked in Chromium's iPhone emulation only. iOS Safari may still start its text-selection
  magnifier on a long press despite `-webkit-touch-callout:none`/`user-select:none`; if it does, the hold time (`HOLD`) or a
  `touchstart` preventDefault on `[data-dpick]` is the place to fix it. iPhones have no vibration API, so there's no tick per day there.
- A finger's touch events keep going to the element it landed on even after a re-render detaches it, so the scrub listens on that
  element, not the document (a save mid-scrub otherwise froze it).
- Fuzzy dates (a week, month, season or year) and week/month dues don't scrub; they keep their menus or Edit.

## Task tick (2026-12-12)
- The tick's feel was checked only in Chromium's iPhone emulation. If iOS Safari still shows a grey flash or a lag, look at
  `-webkit-tap-highlight-color` / `touch-action` on `.it .chk` and at capture-phase click listeners that run before the app's.
- A repaint between the tap and the slide (another save, a sync) drops the done row at once instead of sliding it.

## Process
- CI runs on pull requests (`.github/workflows/ci.yml`); requiring it before merge is a GitHub setting for the owner.
- Tracked migrations: GitHub runners have no IPv6, so live runs go through the connection pooler; the workflow fetches its
  address itself when `supabase link` doesn't save it (first `check`, run #4, failed on this). That fetch needs an access token that
  can read database settings.
- Tracked migrations (2026-12-05): the live-database runs of the Database migrations workflow (`check`, `baseline`, `apply`) have never run;
  they need `SUPABASE_DB_PASSWORD` and `BACKUP_PASSPHRASE`. Until `baseline` has run, `apply` would try to re-run the first three
  migrations and fail on the existing tables. Only the pull-request check (a throwaway database) was tried, locally. The `check`
  step's schema diff may list Supabase-managed grants as noise.
- Connectors (Google Mail, Calendar, Evernote) cannot be set up in the app yet; the settings status shows "connectors off". Needs an OAuth edge function.
- Compact density only changes rows, panels and tiles; some pages may still look unchanged.
- Weekly review "Pick date…" asks for typed YYYY-MM-DD, not a date picker.
- Smart capture step 1 is untested in a browser; check quick add, the Review link, Edit, and Confirm on a real session.
- Smart capture step 2 is untested in a browser, and the AI re-read depends on the `ai` edge function being deployed.
- The correction box does not link or merge with existing items. What the owner types in it is not itself a lesson; the edits and
  dismissals that follow are.
- Learning from corrections (`src/lessons.ts`) only covers AI suggestions made from 2026-12-05 on (older ones have no `ai` copy), reads
  the last 120 days, and only lives in the prompt: nothing is fine-tuned. Plain Dismiss (no reason) counts toward "suggest fewer" but
  gives no example line.
- Attachments and similar-item suggestions are untested in a browser. File uploads reuse the `images` bucket (no size limit set server-side; the app caps files at 25 MB). Deleting an item does not delete its uploaded files.
- Ignored people are only filtered from suggestions and review; an ignored person's record still shows in pickers and keeps existing tags. Not built for events, tasks or organizations.
- Sweeps page, custom sweeps and ignore for tasks, events and organizations are untested in a browser. "Add to person's notes" appends to the person's context line.
- Collection types are untested in a browser. Renaming or deleting a type is not possible yet.
- While the Google app is in Testing mode, the connection expires about every 7 days and must be reconnected (Dec 9 → 11, 2026, it ended silently and Today showed no events for two days). Since 2026-12-11 the push function checks every 3 hours (7 AM–10 PM, the owner's time zone) and sends "Reconnect Google" once; the app shows a Reconnect line (`calOffHtml`) on Today, Start the Day and Close the Day, kept per device (localStorage `st-caloff`) until a calendar read works. If the `google` function notices first (a sweep), it removes the connection and no push is sent: the app is open then and shows the line. Publishing the Google app (guide-google-setup.md) should stop the expiry.
- Gmail is read as threads (`src/mailSweep.ts`): one AI reading per thread, about 70 seconds of reading per Review Today, so the first
  week can take a few sweeps (or use Data › Google › Review Email…). A search over 1,000 threads reads only the first 1,000 and leaves
  the range unmarked. New people and organizations named in email are not proposed (only updates to records he has). The skip rule for
  automated mail is by sender address words (no-reply, notifications…), so a real person writing from info@ or support@ is skipped unless
  he wrote in the thread, unless the mail asks him to act (`isActionable`: a fixed phrase list such as "ready for pickup", "is due",
  "please sign"; a notice worded otherwise from a no-reply sender is still skipped). Mail is also read in the background only while the
  app is open somewhere (at most every 45 minutes); nothing reads it on a server. A "Skip mail from" sender can't be un-skipped in the app yet. The Quick Check asks only about threads that gave
  suggestions (a sender whose threads gave nothing can't be skipped there). Reading stops while the phone has the app in the background or locked (iOS pauses web apps); the Today/Inbox line then says where it
  stopped and Carry On resumes. Untried against the real Gmail and AI. Evernote still has no connection.
- Reading scans and photos (2026-12-24): the AI can misread a name or number (the page says so). At most 20 scanned pages of a file are read. Each photo becomes its own document, so a three-page letter photographed gives three. HEIC pictures open in Safari only; Chrome says it can't open them. TIFF isn't read. Pictures inside Word files aren't read.
- Documents (2026-12-03): text is read from web pages (`fetch-doc` function) and from Word, PDF, HTML and text files (in the browser), and from Google Drive links (step 3; needs Google reconnected once after the deploy, until then a Drive link says it needs reconnecting and stays "Untitled Google Doc"). A Google Sheet gives its first sheet only, as CSV. Drive reading and Drive upload (Settings › Appearance › Attachments › My Google Drive) were tried only against stand-ins in demo mode, never the real Drive. Uploads pass through the `google` function as base64, so they are capped at 10 MB; removing a file chip never deletes the file from Drive; the Appearance choice is saved per device, not synced. Scans and pictures have no text (OCR is later). Pages that need JavaScript or a sign-in give little or nothing. `fetch-doc` checks every address and redirect, but resolves the name itself before fetching, so a hostile DNS server could in theory answer differently the second time. Word and PDF reading were tested on small hand-built files only, not on real documents in a browser. `fetch-doc` deploys on merge to main; until then web pages read as "Couldn't reach the page" on the live app. Documents are not shown on Today or the day pages. Not tried on a phone or against the live data; only Add, drop and paste were run in demo mode (drop was simulated, not a real drag from Drive).
- Documents, AI suggestions (2026-12-06): only the first 3,000 characters of a document are read, so people and tags named only later are missed. Only people already in the app are suggested; someone new in a document has to be added by hand. Documents read before today got no suggestions (Summarize runs only when there is no summary yet). Tried only with the demo stand-in AI.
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
- Today blocks are untested in a browser. The block layout follows the owner across devices. Minimized and hidden blocks both stay off the page; By Sphere and Timeline layouts do not use blocks.
- The shared header bar is untested in a browser. Notes, Events, Images and other pages that build their own control rows may not match yet; check them and move them onto `pbar()`.
- Mentions, the hover card, formatting every capture and the note re-sync are untested in a browser. The `@` picker only opens in note and description boxes. A capture's formatting adds one AI call per capture. Existing items made from notes before this change keep thin descriptions until you run Update Linked Items from This Note or the sweep.
- Items are stored without `colls` (tags step 5b). A device still running code from before 2026-12-02 would drop collections from any item it saves: reload the app on each device (phone home-screen app included).
- An item's stored `tags` keeps ids the tag list doesn't know when it is saved, so a deleted collection's id can linger and shows back up in `colls` (it is skipped wherever a collection is looked up by id). Restoring that collection from the trash brings its items back with it.
- "The assistant isn't reachable": the app now says whether the `assistant` function is not deployed or failed before answering. It deploys from GitHub once the `SUPABASE_ACCESS_TOKEN` secret is added; the `ai_usage` migration is pasted into the SQL editor (roadmap §1).
- The daily backup (`second-thoughts-data`) was tested only against a stand-in for Supabase; its first real run is when the owner adds the secrets. It doesn't back up image and attachment files in Storage. A scheduled GitHub job pauses after 60 days without repository activity; the daily commit (the manifest's date changes) keeps it active.
- Converting a calendar event to a task or note keeps its title and day, so the next calendar pull still recognises it and doesn't re-propose it. The pull also knows an event by its Google link, or by the same start time that day plus a distinctive word in common (`src/calMatch.ts`); two different events at the same time that share a distinctive word ("Larcom board" and "Larcom concert" at 7) would show only once. A task converted from an event has no time (the time is kept aside in `was.event`).
- Two devices: settings records (`meta/…`) are still last-write-wins, and a field both devices changed keeps the later save's value (the toast's Undo restores the other). The catch-up after waking fetches at most 10,000 changed records.
- Streaming answers are untested against the live function (it needs redeploying). If streaming fails before any text arrives, the plain retry counts against the daily cap a second time.
- Deleting a tag leaves its id on items that had it (harmless; it no longer shows).
- Tags redesign (2026-12-02): groups in Spheres that hold no sphere (Family, Friends, Church) show among the tags because the catalog moves them when it's built; their stored records still say Spheres until one is moved with Move To…. Spheres take no image (their emoji is part of the name). The backup's `files/` copy doesn't know which image belongs to a tag beyond the tag record's `img` id.
- Inbox Dismiss reasons teach the AI reader (`src/lessons.ts`), but non-AI sweeps (calendar, migrations) don't read them; "Never Suggest This Again" blocks the same title outright, in the calendar pull too (it didn't before 2026-12-06), and dismisses any other waiting card with that title. Merge Into… adds the proposal's title and notes to the chosen item's notes and its people to the item; it doesn't move dates.
- Views and rules (2026-12-04): a rule's value is applied when the field loses focus or Enter is pressed (the list redraws then), not on every key. Pins and saved views are device-synced `views` records but their order is only as fresh as the last save; two devices reordering at once can interleave. A pin to a deleted item keeps its saved name and opens Today. A chip dragged to the sidebar becomes draggable only after a mouse first moves over it, and a chip inside a task row never does (the row's drag merges). Rules on pages other than the list pages (People, Tags…) filter but can't be saved.
- Connected views (2026-12-05): the Digest's run test is by title after dropping times, numbers and bracketed asides, so "Soccer practice" and "Practice" are separate until grouped in Groupings…; groupings apply everywhere, not per page; a described view is lost on reload unless saved as a lens.
- His own Google calendar ("My Calendar") also holds events Gmail made from mail (flights, tickets), sometimes twice (Gmail's copy and the airline's). The pull drops the second only when the time matches and a distinctive word is shared (`src/calMatch.ts`); "Flight to Denver (UA 2297)" and "Flight UA 2297 from BOS to DEN" share "2297", but other pairs may both reach the Inbox. A mail-made task or event for the same thing is matched by title only.
- A calendar or mail call that times out during a sweep keeps running in the background and can still add proposals after the sweep's toast.
- Timeline copies (2026-12-07): two notes with the same title, day and time show once with "2 copies · Merge". What saved the owner's "Family Furniture" note twice (a capture at 10:40-10:41 on Dec 5) is not traced; Merge fixes the data, not the cause.
- Sweep record (2026-12-07): when two devices save the sweep time at once and this one had not heard of the other's save, the merge keeps this device's time but can keep the other's count if this device's count equals its own previous one (`src/merge.ts` merges field by field). Rare and only the count.
- Redaction (2026-12-12): a redacted passage on a page is blurred, not removed, so its words are still in the page (a screen reader or a hard copy-and-paste can reach them); card previews and rows hold no hidden text. Sentences are split at . ! ? and line breaks, so "Dr. Smith" splits a sentence in two.
- Motion (2026-12-15): the toast fades out with `transition-behavior: allow-discrete`; Safari before 17.4 hides it at once. A row removed from a list vanishes (the rows below glide up into its place); the leaving row itself is not animated. Menus closed by repainting their whole container (not by taking off `.open`) still vanish.
