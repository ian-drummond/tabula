# Roadmap: open items only
Finished work lives in CHANGELOG.md and docs/archive/. Tick an item and delete it in the same change. Items marked **(confirm)** look done but were never ticked. Detail for each item: `docs/product/plan-safety-quality-phone.md`.

## 1. Manual steps waiting on the owner
- Voice notes (2026-12-13): add the Edge Function secret `OPENAI_API_KEY` (Supabase › Edge Functions › Secrets; key from
  platform.openai.com › API keys). Optional: `TRANSCRIBE_DAILY_CAP` (default 300 pieces a day). Then, for Voice Memos, build the
  "Send to Second Thoughts" Shortcut (`docs/product/guide-iphone-shortcut.md` › Voice Memos).
- Reconnect Google now (Data & export › Reconnect Google): the connection ended Dec 9–10. Optional, to stop the weekly
  sign-out: publish the Google app (`docs/product/guide-google-setup.md` › step 6), then reconnect once more.
- Redeploy the `google` Edge Function with the calendar, Gmail and contacts code, then Disconnect and Connect Google on the Data page (see the end of `docs/product/guide-google-setup.md`). The People API and contacts permission are already added.
- **(confirm)** After renaming the Vercel project, update the preview Redirect URL pattern in Supabase and in the README.
- Turn on the daily backup: in the private repo `ian-drummond/second-thoughts-data`, add the secrets `SUPABASE_URL` and
  `SUPABASE_SERVICE_ROLE_KEY` (Settings › Secrets and variables › Actions), then Actions › Daily backup › Run workflow (its README).
- In GitHub settings, require CI to pass before merging (the workflow exists now: `.github/workflows/ci.yml`).
- Add the permission rule that lets Claude merge without being blocked (Claude cannot edit its own permissions): in
  `.claude/settings.json`, `"permissions": {"allow": ["Bash(gh api repos/ian-drummond/tabula/pulls *)", "Bash(gh api -X PUT repos/ian-drummond/tabula/pulls/*/merge *)"]}`.
- Remove wrong person tags made before 2026-12-01's name fix (e.g. Don on notes that say "don't"): hover the link, then the unlink icon.
- Try the assistant (deployed 2026-12-02 with streaming; the `ai_usage` migration is run). Optional Supabase function secrets: `ASSISTANT_DAILY_CAP` (default 200), `AI_DAILY_CAP` (default 1000), `ASSISTANT_MODEL`, `ASSISTANT_EFFORT`.
- For the iPhone Shortcut (Share sheet, Control Center, Action button): set `CAPTURE_TOKEN` and `CAPTURE_OWNER`, then build the Shortcut (`docs/product/guide-iphone-shortcut.md` › 2).
- Email capture: connect Google on the Data page, then forward a test email to the address shown there.
- On the iPhone: Share › Add to Home Screen, so the app opens full screen.
- **(confirm)** On the iPhone: one tap opens and completes a task, and the More (…) sheet closes when dragged down.
- **(confirm)** On the iPhone: holding a task or event shows its actions sheet (Safari's own copy menu doesn't appear), and a swipe's More opens it.
- Turn on tracked migrations (`supabase/README.md` › One-time setup): add the secrets `SUPABASE_DB_PASSWORD` and
  `BACKUP_PASSPHRASE`, then Actions › Database migrations › Run workflow: `check`, then `baseline` once, then `check` again.
- **(confirm)** Dependabot's first weekly pull requests appear (Mondays) and pass CI.

## 2. Next product work (in order)
- Note editor (2026-12-17): try it on iPhone Safari (typing, autocorrect, dictation, selection bar under the words); move the
  other long boxes to it (meeting summary, Day note, person notes, About); a formatting bar above the phone keyboard if wanted.
0. Click to edit, next: look at it on real iOS Safari (items, people, and since 2026-12-19 images, tags, places, Day note,
   organizations, collections). Other pickers that could make a new thing from typed words if the owner wants (Merge or link with…).
0. Note types, next: look at what the daily reading's `retype` suggests on the owner's real notes and tune `src/noteType.ts`;
   a rule for notes that are really documents (a pasted article, a file) if he wants one.
0. Day log, next: an assistant command to read a day's log ("what did I do on Tuesday?"); look at the log on his real data and
   with two devices; maybe Week and Month logs built the same way.
0. Visual, next (if the owner wants it): the desktop chips, Inbox Review mode and person profile on the phone.
0. Day reviews, next: the AI rewording reflection prompts in the owner's voice; on the live app, check Start the Day and Close
   the Day with real data and the two notifications (`docs/product/plan-morning-review.md`); on iPhone Safari, check the Start the
   Day bar sits just above the tab bar and one press starts the day (2026-12-29). Maybe give Close the Day the same folded layout.
1. Phase 0: the README's preview URL still names the old Vercel project (`tabula-git-…`); rename the Vercel project, then the URL.
5. Voice notes, next: look at real recordings from the iPhone (transcript quality, the clean-up, where the text lands); an
   assistant command to search transcripts; maybe a "pocket mode" that records with the screen dimmed.
6. Offline, what's left after Phase 4: images and attachments offline (signed Storage links aren't kept on the device), the AI and
   Google work offline (they need the connection; captures already wait in Drafts), and checking it on a real iPhone in Airplane Mode.

## 3. Not built yet
- Nested events, next: a trip or other multi-day event as a bar across its days on Month/Week/Today (children inside it); a "Part of" chip on event rows in lists; Part of on the task side panel and phone sheet; a processing step (PROC_LOG) that re-reads old captures for trips with dates (today the Suggested box covers older events without AI).
- Email threads, next: a place to see and undo "Skip mail from" senders (today only stored in `meta/mailsweep` `ignore`); propose new people and organizations from threads the owner wrote in (today only updates to records he has); a Sweeps or Inbox view of which threads made which suggestions.
- Places, next: "Lives in" on people as a town place (today a town matches by its words), households with a place, photo GPS offering "taken at X?" on images, a Places layer on the
  Year/Month pages. Task side panel and phone task sheet don't show Where yet.
- **Dictate a note about your day** (plan: `docs/product/plan-dictation-capture.md`): all of A–G built; what is left is checking it on the live app with real dictation and the real AI (§5), then tuning from what it gets wrong.
- Select mode in the Cards and Table layouts (checkboxes show in List and Board only). Drag a task, note or event onto a
  collection row to file it there.
- Start dates in the Due today list and filters (they use the due day only; Today, the week views, Month and Year show the span).
- Editing overhaul, the rest: approximate "About" (circa) for organization dates.
- Today blocks: more block types (people to see, meetings summary, priorities). Height resizing (a long block scrolling inside itself) if wanted.
- Interface leftovers (2026-12-04): the task row hover bar still has several icons (fold most into the … menu); the person and Images pages still have labelled buttons beside fields.
- Kind emoji leftovers (2026-12-04): the sidebar and task rows keep line icons and the check circle on purpose; kind tiles in the search results, the Week and Year pages and the Timeline layout.
- Style review of the rest of the app against the new "Icons over buttons" rule (Images and the person page still have labelled buttons; Collections done 2026-12-02; some pages still use emoji such as the people-type pills).
- Desktop Mac look: check it in Safari.
- Phone: the Inbox's quick fields as a proper half sheet; Notes and the note editor on a phone; spoken replies (owner said maybe later).
- Fuzzy dates in more places: daily log pages and filters still treat an approximate date as its middle day; sorting by exact time ignores them.
- People as a story over time (see section 8 of `docs/product/smart-capture-and-sweeps.md`): the interview is just a journal note that is read and linked; show derived items on the original note's page; Find more for Gmail mentions.
- Person timeline leftovers (`docs/product/plan-person-timeline.md`): sticky year headings (they would sit under the sticky top bar), a capture row that folds the items made from it.
- Day at a glance next steps (`docs/product/plan-day-calendar.md`): the same grid as a Calendar layout on person, tag and collection pages ("days with Nora"); photos for a week or month with no items on a timeline (no heading today, so no strip); keyboard Enter/Space on a grid day.
- Connected views leftovers (`docs/product/plan-connected-views.md`): a Mark as Highlight action on any item (today highlights are main events, starred items and milestones); dictation in Describe a View; lenses on event and note pages; editing a saved lens's rules in the save sheet (today: change the page, then Save Changes); renaming a grouping.
- Relationships leftovers (`docs/product/plan-relationships.md`): marriages and divorces as milestones on the person timeline; a household's address history (who lived where, when); words like wife or son (needs a pronoun field); relationships in Export.
- Key dates leftovers (`src/keyDates.ts`): other key dates read from notes ("their anniversary is June 14") as From your note rows
  (birthdays already are); key dates on the Month and Year grids and the person timeline; a reminder task a few days before a chosen
  date (buy a card); the Key dates block on Today's Timeline and By sphere layouts (only the blocks layout has it). Family: suggest people to add from shared last names; the assistant can't yet set immediate or extended.
- LinkedIn Connections export import, and paste-a-profile, to enrich people (no logging in to LinkedIn or Facebook: against their terms and a security risk).
- **Documents** (plan: `docs/product/plan-documents.md`): a `document` item kind that keeps a link and the stripped text. Drop or
  paste a link (Google Doc or any page) or a file; upload to a "Second Thoughts" Drive folder. Five pull requests, in that file.
  The owner has allowed `drive.readonly`. Pull requests 1 (the kind), 2 (text from web pages and files) and 3 (read Drive through
  the `google` function) and 4 (upload to a "Second Thoughts" Drive folder, `where: "drive"`) are built, and 5 (AI summary and clear title, summaries on list rows, Inbox suggestions of people, tags and sphere). Left: a "changed in Drive since" hint; every tab of a Google Sheet (first only today); joining several photos of one letter into one document.
- Views leftovers (2026-12-03): nested rule groups (rules are one level today); a Rules row on the People, Events and Tags pages' own
  controls (their lists accept rules but only list pages can save a view); pin by touch on a phone (there is no sidebar to drop on; pins reorder by touch on the More page);
  a saved view's own icon or emoji; "Tag is under…" in rules.
- Evernote connection follows the same pattern as Google.
- Smart capture leftovers: suggest new spheres from a capture; smarter sweep suggestions from the AI (today they are fixed rules); other pop-ups that keep their open state only in the page.
- Search: check the AI search on real data (Hackett / Ryan); consider image descriptions and capture text too; the database full-text index only if search feels slow.
- Leftovers from the work-tracker ideas (2026-12-02): attention tiles in the Timeline and By Sphere layouts; Export This View on a phone and on the Tags
  page; due periods in the AI's capture output and in exports; the priority advice should count by `tday()` (due periods);
  Timeline shows a week-long task on its last day only.
- Phone app Option B (Capacitor) if share sheet or biometric lock are wanted (notifications work as a web app since 2026-12-06).
- Reminders, next steps: reminders on events (minutes before), reading "remind me at 3pm" in quick add and captures, Snooze lengths other than an hour.
- Moving `public/legacy/app.js` into typed modules in `src/`, each piece with a test first. Started 2026-12-06 (event times,
  basics, rough dates, `parseWhen`, name checks, list rules, capture kind); next: `fieldVals`/`sortItems` and `findPeople` with their
  state passed in.
- CHANGELOG.md.

## 4. Open questions for the owner
1. Backup repo name.
2. What to do with the `deep` model tier.
3. Evernote: connect it, or leave it.
4. App Store distribution (Option B) or home-screen install (Option A, now built).

## 5. Verification backlog (things Claude cannot check itself)
- Voice notes (2026-12-13), on the iPhone after the key is added: open a note, tap in its text, tap the wave beside ✨, talk for a
  minute, Stop. The words should arrive tidied with an Undo, the row get a wave, and the Voice notes block play and download. Then
  a 5-minute recording (two pieces), locking the phone halfway (it should pause and offer Continue), the capture sheet's wave button,
  and a Voice Memo sent with the Shortcut (a new note should appear within a minute or two of opening the app). Imports: on the Mac,
  drag an MP3 into the app and onto a note's row; export an Evernote notebook as ENEX and drag it in (notes, text, tags,
  pictures, files and recordings should all arrive; drag it again and nothing new is added); on the iPhone,
  share a WhatsApp voice message through the Shortcut (it arrives as .opus).
- Email threads (2026-12-11), on the live app: after the `google` function redeploys, Data › Google › Review Email… › Past Week › Find Threads should count real threads (archived ones too); Read them, then check the Inbox's Email group: a reply about a project should give a note or an update, newsletters nothing. If Find says Gmail can't be reached, Disconnect and Connect Google once.
- Places (2026-12-09), on the live app and the iPhone: Library › Places should offer to convert restaurant organizations (check the
  list, Convert, then Undo works). On the phone at a restaurant: an event › Where › Choose a place: "You're near" should list it
  (allow location). Search "Harbor Grill Danvers": the results header should say "Found on Google Maps" (the key was added
  2026-12-09; "OpenStreetMap" or a "Google turned the key down" line means the key or its APIs need fixing).
- Glossary (2026-12-08), on the live app: Settings › Glossary… › Add a Word…: Veracross (Organization), and Double Bowl (Place,
  also heard as Double Bull). Then capture "dinner with VeraCross friends at Double Bull" with no type picked: the card should show
  one event today, "Veracross" and "Double Bowl" spelled right, and no new person. Close the card without adding: a toast should say
  it waits in the Inbox. The older dinner still in the Inbox needs Add once (and untick Vera).
- Processed things leaving the screen (2026-12-24), on the phone: open the app, wait ten seconds: Inbox should say "Swept just now". Select
  all, Confirm: the list should be empty, "won't be added" rows included. After a long capture, Accept All should close the sheet; See Them opens it.
- Won't-add calendar suggestions (2026-12-15), on the phone: Inbox and Start the Day's Bring in step should list them last under
  "Won't be added" with a grey "Add anyway" (no blue ✓); Select all should leave them out. (Jen's events were seen marked on 12-15.)
- Note titles and the Notes and Documents pages (2026-12-07), on the live app: after opening, a toast should say how many notes got
  a short title. Skim Notes (List by month, then Cards): titles should name each note and the grey line show the body. A minute or two
  later the AI's better titles replace the first-words ones. If any title is worse, rename it (it then stays yours); if the sweep is
  wrong overall, Notes › … › Undo Note Titles…. Then Documents: Cards, List and Table.
- Image tags (2026-12-06), on the live app: open an image with a description, tap Suggest with AI, check the sphere and tags make
  sense, Add them; open that tag's page and see it in the Images strip. Try Library › Images › Filter › a sphere.
Short version for the work of 2026-12-03 to 12-05: `docs/iphone-test.md` (about 15 minutes on the iPhone, then Safari). Tick items
here off once it has been run.
- Sensitive, redacted (2026-12-12), on the live app: open the Anchor breakfast event. The title stays, with a lock; James's and
  Matthew's sentences should be blurred, each showing on a click. Details › Sensitive › Choose Parts… to add or drop sentences; try
  Hide Whole Text and back. Notes cards should black out the same parts.
- Sensitive: marking and unmarking aren't assistant commands yet (`src/commands.ts`); add `set_sensitive` with whole/parts.
- Story (2026-12-07), on the live app: open Jen's page (Recent). Check November reads as a chapter with a sensible AI recap (it appears a few seconds after opening), that Jen's 50th gathers its notes and tasks into one card, and that a card and a month open and close at once. Same on the iPhone.
- Key or Mentioned (2026-12-07, every link 2026-12-08), on the live app: a few minutes after opening, check Inbox › Mentioned lists the Lingua Latina note for Jen, Keep it, and check her Story no longer shows it as a row. On an event, check Connected (From, Made from this, Key, Mentioned), add a task with + Add, and hold a row to Mark as Mentioned.
- Connected as a full section on the task side panel and the phone's task sheet (they have chips, Key or Mentioned… and, since 2026-12-21, + Add…).
- Look-alike events (2026-12-21), on the live app: on Becca's page, + Add…, type "reunion", open "3 look like the same event", merge the three Nov 14 ones and check Becca is on the result and the photos and links are still there.
- Connected views (2026-12-05), on the live app: open a person with a long history; it should open on Recent as a digest. Tap a folded line, a suggested chip, then … › Describe a View… and type "just notes and events this year, by sphere"; check the page matches and Save as a Lens for "every person". Then … › Groupings… › Suggest Groupings and check the proposals are sensible on real titles. Same on the iPhone and in Safari.
- Short titles (2026-12-05), on the live app: dictate a long note about several things and a long one-line task; check the titles read like "Note about …" and "Call the insurance company about the claim" with the full wording in the body, and that every Captures row says Processed or Not processed. Then Sweeps › **Titles that hold the whole text**: try it on a few old auto-captured tasks (it rewrites the title and moves the text into the description). Tell Claude any title that reads badly.
- Tap feedback (2026-12-05): on the iPhone, tap Accept all on a From your note card and a few row buttons; each should dim at once, show a small ring while it saves, ignore repeat taps, and say "Saved". Capture a long note: the pill at the top should count down while the AI reads it. Say if the countdown runs far off.
- Capture processing status (2026-12-05), on the iPhone: open Library › Captures; your Cabot Street dictation should read **Not processed** (under Waiting). Open it, tap **Process now**, and decide on the card. Also try a note's … menu › Process This Note. If a dictation fails again, tell Claude the reason the toast gives.
- Phone test fixes (2026-12-03, landed 2026-12-05): with auto-confirm on, capture two things the AI is sure of and check the Added sheet; Notes and
  People filter dropdowns keep working after more than one tap; People › Select two people › More › Merge… and Undo; two records
  with the same name show under Possible duplicates; dictate with the screen kept awake, then lock and unlock (expect a message or
  a resume, not lost text), and shake the phone while dictating.
- Documents (2026-12-03): drag a file from Drive's own list into the app, and drag a link from the address bar and from a page; the
  app reads `text/uri-list`, `text/x-moz-url` and `text/html`, but what Drive puts in its drag was not checked. If nothing is made,
  paste the address on Documents instead and tell Claude what happened.
- Documents, text (2026-12-03): after the merge deploys `fetch-doc`, add a news article link and a PDF link and a real Word file on
  Documents; check the words saved and the title. Tell Claude what read badly.
- Documents, Drive (2026-12-03): after the merge deploys the `google` function, Data page › Google › Disconnect, then Connect Google
  (allow "See and download all your Google Drive files"). Then drop a Google Doc link: expect its real name and text. Also try a
  PDF in Drive and a Sheet. Tell Claude what read badly. Then Settings › Appearance › Attachments › My Google Drive, drop a file on
  Documents: expect a "Second Thoughts" folder in Drive holding it; move the file elsewhere in Drive and check the link still opens.
- Drag anything in (2026-12-06), after the merge deploys the `google` function, with Settings › Appearance › Attachments › My Google Drive:
  drop a photo on Today (Shared photos sheet; the image's page links Original in Drive), a PDF (a document, its file in the Second Thoughts
  folder), a file over 10 MB such as a video (it goes straight from the browser to Drive, not yet tried against real Drive), a text
  selection from Mail or Safari (New capture opens filled in), and a PDF onto a task row (attached). In Safari too.
- Views and pins (2026-12-03), on the live data and in Safari: Library › All items, Filter, add two rules, Match any, Save as a View, reload
  and open it from Views; pin a person from their … menu, a task by dragging its row onto the sidebar, a collection from its … menu;
  drag to reorder; × and Undo; Library › Tags › Spheres still reachable. Today: the day stepper and swiping the day on the iPhone.
- Swipe actions (2026-12-05), on the iPhone: swipe a task a little (buttons), tap one; swipe all the way (Done); Settings › Swipe Actions…,
  change Tasks' swipe left, check a task; swipe an Inbox card both ways. On the Mac: two-finger swipe on a task row. Say which actions are missing.
- Swipe actions on more rows (2026-12-05), on the iPhone: swipe a person (Pin, Open), a tag in Library › Tags (Pin, More, Rename) and a
  capture (Process Now on a failed one, Open). Say which actions those rows should have. Collections rows have none yet.
- Swipes (2026-12-05), on the iPhone home-screen app: open a task and drag its sheet down by the handle; open From your note on Captures and
  drag it down (it should say what is still waiting); open an event from Tasks and swipe in from the left edge; swipe Today, Month and Year.
  On the Mac: two-finger swipe across Today and Month, and ← →.
- Phone gestures (2026-12-05), on the iPhone home-screen app: pull down at the top of Tasks to refresh; scroll a long list (momentum,
  bounce); hold a task until it lifts and drop it on another (Merge or Link sheet); hold and let go (… menu); reorder pins on More.
- Round two of the finish (2026-12-04), in Safari and on the iPhone: capsule buttons and the Month icon toggles, today's badge on a month page, Guess Main Events then Confirm one and Not main the rest (the guess bar should vanish without Clear), kind tiles in Inbox and Today, a theme's own accent under Settings › Appearance › Accent › Theme (pick Theme if you had chosen Blue).
- Drawers (2026-12-04), in Safari and on the iPhone: open a task, tap + Start date and a quick pick, + Duration, More; open an event and a note's Details; edit a person; open a tag's drawer.
- Capture sheet (2026-12-04), live: try Auto with a short line, a long entry and a dictated one; Task, Event and Note; attach a file and add a link; the … menu toggles; Save Only; × then Drafts. Check what each became under Inbox › Added for you.
- Restore test of a backup into a fresh Supabase project (after 1.1).
- Sign-in links on a Vercel preview build.
- Collections on the live data (2026-12-02): Select Collections, merge two (both ways), drag one onto another, Undo; Select
  Items on a collection page, Add to Collection…; a task with a start date shows each day until due.
- On the iPhone, after #25 is live: dictation (say a sentence, tap Stop; the words should appear, or a message says why); Settings ›
  Capture… opens on top; Enter makes a new line; Drafts (close Capture with text, reopen, find it under Drafts); airplane mode then
  Save and Process (it waits, then sends); swipes on a task and an Inbox row; hold + to talk to the assistant; More page; Go to sheet.
- The assistant against the live data: "What's overdue?", "Process my inbox", "Move <a task> to Saturday", then Undo.
- Soft delete: delete something, find it under Archived › Deleted, Restore it.
