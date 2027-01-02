# Current state
The one living status file. Rewrite at the end of every session that changes code or decisions. Last updated: 2027-01-02.

## Where we are
- **Removed 2027-01-02, newest (owner: "remove the automatic notifications that run to remind me to reflect… I'm not really using them
  and the notifications are a little annoying"):** the daily Start the Day (7:30 AM) and Close the Day (8 PM) notifications, with their
  times in Settings › Notifications and the "Opened from your … notification" line. The server no longer has code to send them, so old
  saved times do nothing. Kept: task reminders, Reconnect Google, the icon count, and both pages with their strip on Today.
- **Built 2026-12-29, newest (owner: "Yes please" to the same for Close the Day):** tasks still open come first, How today went, Reflect
  and Set up tomorrow are folded and optional, and **Close the Day** is pinned throughout. Closing keeps a reflection typed but not saved.
  Checked in demo mode at 1300×850 and on an emulated iPhone 13. **Not checked: Safari, his real data.**
- **Built 2026-12-29, earlier (owner: "opening the day… feels very laborious… There should be a single click to start the day once I've
  chosen or confirmed the things I wanna bring in"):** Start the Day has no Next button or numbered steps any more. What's new is open,
  Close yesterday, Plan today and Reflect are folded lines marked Optional, and **Start the Day** is pinned at the foot throughout.
  Undecided things stay in the Inbox. The press also keeps an intention, a reflection or a line about yesterday typed without saving.
  On a phone, toasts now sit above the bar instead of over the button. Checked in demo mode at 1300×850 and on an emulated iPhone 13.
  **Not checked: Safari, his real data.**
- **Built 2026-12-27, newest (owner: "Why didn't it set the dates correctly before?… if an event has the dates in the title or in the
  description or if there's a note or something else attached to that event that mentions the dates"):** `src/eventDates.ts` finds days
  an event's title, details or linked items give that differ from its saved ones, with no AI. It shows as a row in Review › Event times
  and days for every event, old ones too, and so in the event's Suggested box: it quotes the words, and **Set the Dates** (Undo) or
  Dates are right answers it. It replaces the earlier title-only rule. Linked items only lengthen a trip. New events get their last day as they come
  in (`addProp`), and typed lines ("Maine trip Jan 3-6") take both days. A moved multi-day event keeps its length. Run read-only over
  the 282 events in the backup: three hits, no false alarms seen. Cause of the original miss: the first import (2026-11-26) wrote no
  last day for any event. **Not checked: the real AI, Safari.**
- **Built 2026-12-27, earlier (owner, on a note written in Florida: "should have recognized Vero Beach in Florida as places… it should
  offer all options… should've figured out that this was related to my Florida trip"):** his trip was "Dec 25-30: Florida" from the old
  future log, saved with no end date, so it counted as one day. (1) An event whose title gives its days now covers them (`titleSpan`),
  and its Suggested box offers **Set the Dates**. (2) `tripFor` finds the trip a text is about (its title's words, places on it, or
  travel words during it; never the day alone). Captured notes link to it, events read from them are **Part of** it (a chip with × on
  From your note), and older notes and tasks get "Link to … trip?" in Suggested. Work events stay out by sphere. (3) Names I caught
  shows places you have and the trip (tap: Not About This), guesses what a new name is ("Vero Beach · new place?"), and always offers
  person, place, organization, event and tag (`src/heard.ts`). All-day calendar events over several days keep their last day. Checked
  in demo mode with a stand-in AI at 1300×850 and on an emulated iPhone 13. **Not checked: the real AI, Safari, his real calendar.**
- **Built 2026-12-24, newest (owner: "yeah" to reading scans and photos):** the text in pictures is read. A scanned PDF, dropped or
  linked from Drive or the web, is drawn page by page and copied out by the AI (up to 20 scanned pages; mixed PDFs keep their own text on
  the other pages); a picture on the Documents page is read too. Every other new image is looked at once (the description call now also
  says whether it is a page of text): only a letter, flyer, receipt, screenshot of a message, whiteboard or handwriting becomes a
  **document** with the photo on it, named, searchable and processed like any other, with Undo; ordinary photos cost no extra call and
  never reach the Inbox. Handwriting goes to the better model. Photos shared from the phone are looked at once they are placed (they never
  were before). The image page has **Read Its Text**; Read Text Again works for kept files and photos. Each day the background pass looks at
  a few older images and scans (`lookBudget`). Logic in `src/readPictures.ts` (tested). Checked in demo mode with a stand-in AI (JPEG,
  fax and JPEG 2000 scans drawn right in Chromium) at 1300×850 and on an emulated iPhone 13. **Not checked: the real AI's reading
  of real scans, photos and handwriting, a real Drive scan, Safari.**
- **Built 2026-12-24, newest (owner, on the phone: "I look at the inbox and it still shows the things that I ignored… last swept date
  is consistently wrong… when I process things I want them to disappear"; and on a capture: "I just want to click a button and it
  disappears"):** his backup showed six calendar rows marked "won't be added" (Dec 21 and 22) left behind: Select all skips them and
  only a sweep cleared them, and no sweep had run since Dec 21, while mail filled the Inbox without one. Now (1) confirming or
  dismissing everything there was to decide also sets the marked rows aside (`setAside`, `CS.decidesAll`), their heading has **Clear
  All** with Undo, past ones clear on open, and the phone's Inbox badge and "N left" no longer count them; one failing suggestion can't
  stop a bulk confirm. (2) `sweepBg` sweeps by itself on open, on return and while open, at most every 45 minutes: calendars, then the
  time is saved, then mail (which can be cut off by putting the phone away). Start the Day's own sweep was once per page load, which on
  a phone is days; it is timed now. (3) From your note: **Accept All** closes the sheet at once and adds behind it, with "Added N from
  your note · See Them"; Done stays pinned at the top, and is the bottom button after deciding one by one; each added row opens what it
  made. Checked in demo mode on an emulated iPhone 13 and at 1300×850 with a stand-in Google; not in Safari or on his real calendars.
- **Fixed 2026-12-21, newest (owner, Events page in Safari: "doesn't let me type more than one letter"):** the search box on Events,
  People, Places, Tags, Collections and Captures lost focus after each letter or pause. The page redraws as you type and puts focus
  back, but the list header was then built a moment later by a MutationObserver, which moved the box and so dropped its focus.
  `paintContent` now builds the header itself (`window.ctlFix`) before anything is focused. The caret also stays put when typing
  mid-word on Events. Checked in Chromium in demo mode at 1300×850 and on an emulated iPhone 13; not checked in Safari.
- **Built 2026-12-21, newest (owner, adding a reunion to Becca: "am seeing four equivalent looking things… from anywhere, pretty much
  anything related can be added"):** one Add sheet, `openAddTo(t, record)`, replaces the person, place and Connected ones and is now
  on organization, collection and tag pages, and in the task side panel and phone task sheet. It links items, people, organizations,
  places and tags (`ADD_TYPES`) or makes new ones (`ADD_NEW`). Rows say time, place, people, Part of, how the details start and
  which Evernote log it came from. Same-day events with a telling word in common (`lookAlikes`, `src/eventTime.ts`) get one row that
  compares and merges them, then links the merged one, all under one Undo. Items can link to an organization itself (`it.orgs`;
  assistant: `link_person` with item_id and org_id). Merging now also keeps places, files, links, Key or Mentioned, Part of, From,
  photos and recordings (`src/mergeItems.ts`); it used to drop them. Checked in demo mode at 1300×850 and on an emulated iPhone 13;
  not in Safari. His own three Nov 14 reunion events are not merged: he does that from the sheet.
- **Built 2026-12-21 (owner, on Becca's page: "not clear where I add orgs to them… I'd like to be able to directly add things
  on her record, e.g., an event we both attended or something that occurs to me"):** a person's page has **+ Add Event, Note or
  Task…** beside the item count (now `openAddTo`): one box that finds something already in the app and links it as Key, or makes a new
  note, event, task or organization from the words. The Work card and its Add link are now called **Organizations** and open on an
  empty row; in the narrow side column the organization's name gets its own line. The assistant can do the same (`link_person`; the
  assistant is now at its limit of 80 commands, so the next new one must replace or join another). Checked in demo mode at 1300×850
  and on an emulated iPhone 13; not checked in Safari.
- **Fixed 2026-12-21, newest (owner: "why is my meeting with Rebecca Oser not on my calendar for today?"):** the meeting was on his
  own (primary) Google calendar, which the calendar pull had skipped by name since v0.1; only Veracross, Drummond Family and Apple
  Personal ever came in. `setupDayRun` now reads it under the name "My Calendar" (`MYCAL`, from the `primary` flag the google
  function already sent), and `myCalCatchUpOnce` (maint `myCalBackV`) reads it once for the last 14 days and today into the Inbox,
  kept until every day reaches Google. The google function now passes each attendee's `self` and `responseStatus` (so
  `calSkip.selfReply` finally works: "You declined it", or an accepted invitation is never marked "won't add") and the event type,
  and drops working-location markers. Checked with vitest and in demo mode (a primary-calendar invitation arrives as "My
  Calendar"); not yet seen on his real calendar.
- **Built 2026-12-21 (owner: "the 'reconnect to google' should be a persistent banner on the today view, not just on a toast"):**
  the Reconnect Google line lived inside the Events block (day range, today or later), so a hidden or minimized Events block, Log
  mode or another range showed nothing but the sweep toast. It is now a light orange strip at the top of Today on every range
  (bold "Reconnect Google", one grey line, filled Reconnect button, no close). Background and sweep mail reads that hit an ended
  connection now raise it too (`gOffFrom`). Checked in demo mode at 1300×850 and iPhone 13 by setting the state by hand (demo's
  Google always reads as connected); not seen with a real expired connection.
- **Built 2026-12-21, (owner: "why didn't the inbox pick up an email… from CVS that my photo order is ready to pick up? That
  seems like it should become a task. And others like that. Doesn't it scan my email?"):** his backup showed mail reviewed only to
  Dec 17, because mail was read only inside a sweep and no sweep had run since then. Now `pullMailBg` reads mail on its own while
  the app is open (on open and on return, at most every 45 minutes, not during a Review Email run; toast "N new suggestions from
  your email" › Inbox), sharing one run with the sweep's `pullMail`. The email guide now makes a task from an automated notice that
  asks him to act (order or prescription ready for pickup, a hold, a bill due, a renewal, something to sign, an appointment to
  confirm, a missed delivery), one per thing, none once done or archived over two days; shipping news and receipts stay nothing.
  `MS.isActionable` keeps such mail from the no-reply skip, and the thread text tells the AI whether it is still in the Inbox.
  Checked with vitest and in demo mode; not yet seen with the real AI on his mail.
- **Built 2026-12-19, newest (owner: "when adding suggested people, it didn't let me remove individual people… I'd like to be able
  to add or remove suggestions for anything on the fly before accepting them"):** a suggestion's parts are chips with × and a ＋ box
  before it is accepted. Suggested box: "named in it" people (× remembers "not this one" for the record via `rs|nl|`; ＋ person, new
  names made by the picker, waits in `S.rsAdd`; title becomes "Add these people?"), photos taken during an event (× on the corner,
  `rs|phx|`), a document's People and tags proposal. Capture card: a waiting row that tags people shows them as chips with × and
  ＋ person. Start the Day's suggestion sheet: People and Tags rows are editable while it waits. Inbox card details unchanged (already
  had chips), now with the same × button. Fixes found on the way: typing in an Inbox card's ＋ person box and clicking away made a
  stray tag on the page's item (`addToItem` on change; `pprop` boxes now excluded); a mouse press on a picker row could repaint the
  page before the click landed (rows now keep focus in the box); a picker in a sheet scrolled the sheet sideways (`fitPick` keeps it
  inside the sheet). Checked in demo mode at 1300×850 and on an emulated iPhone 13 (remove, add new, accept; capture card; sheet with
  Enter to keep adding; document proposal; Inbox card). Not checked in Safari.
- **Built 2026-12-19 (owner, screenshot of an image's "Attached to" picker saying "Nothing matches. Type to add it." for
  "Christmas 2026": "this should let me create a new event (or anything really). also I don't want to have to click Edit to edit
  things, just clicking on them should let me do that"):** pickers make what you type. The item/image picker (`pickMenu`) always
  ends with "＋ Add new event/task/note/person “…”" (first, so Enter picks it, when nothing matches); on an image, `createFromPick`
  makes the event, task or note on the photo's day in its sphere and attaches it. Part of an Event… has an "Or a new one" box that
  makes the umbrella event and nests this one in it; a place's Link Something I Have offers Add new event/task/note at the place.
  The last Edit buttons are gone: an image's page and a tag's details open in place on a click on a row (`.ce-t[data-cel]`,
  `pgTap`/`pgEdClose`, field of the clicked row focused; Done, Esc or a click elsewhere reads again); a place's detail rows open its
  Edit Place sheet; an organization's name or note and a collection's definition, dates or note open the edit form (`data-ced`); what
  is written in a Day note opens its boxes (`data-dnd`, Save/Cancel kept). Empty places say "Click to…" or have an Add link.
  Checked in demo mode at 1300×850 (image: attach a new event by Enter, description, source, outside click, Esc; tag Name; place
  sheet; Day note; organization; Part of new event; place new event) and on an emulated iPhone 13 (image tap → picker). Not checked
  in Safari.
- **Built 2026-12-17, newest (owner, before/after screenshots of a note: "I don't like how the note displays differently when
  editing vs not. Should be the same. Also, the editor should be more beautiful, like Slack or Evernote or Confluence"):** an item's
  notes are typed into the same drawing they are read in. `src/liveText.ts` draws Markdown as lines (`.rl`) whose text is exactly the
  stored Markdown (markers in hidden `.mk` spans that show faintly only around the word being typed; heading, list and quote markers
  never show; a blank line is a paragraph's gap) and holds the formatting commands as pure, tested functions. `src/liveEditor.ts`
  makes `div.rte` editable and gives it a textarea's face (`value`, selection offsets in the Markdown, `setRangeText`, `input`/
  `change`), its own undo, Enter/Backspace/Tab list handling, paste as text, and click-to-tick checkboxes. In `app.js`, `noteEditor`
  draws it (raw Markdown setting keeps the textarea), `rteRead` draws the side panel's read view the same way, `isTA` replaces
  textarea checks (pickers, link bar, Tag, ✨, voice, pasted images, `typing()`), the selection Tag button became a bar with inline
  formats, `/` opens a blocks menu, and an icon formatting bar shows while typing. Opening the notes in the side panel puts the caret
  where you clicked. Checked in demo mode at 1300×850 and on an emulated iPhone 13 (read and edit screenshots identical; typing, lists,
  ⌘B, undo, / menu, @ picker, link bar, Tag, paste, checkbox ticks, saving). Not checked in Safari (iOS text input, autocorrect and
  dictation go through the browser's own typing, then the line is drawn again).
- **Built 2026-12-17, newest (owner: a capture asking for a Florida trip event only made a Florida place; "there should be… the
  umbrella event is the overall Florida trip with the child events… even a couple of different levels"):** events nest. `src/nest.ts`
  (`window.tabulaNest`, `NS` in app.js): an event's `within` is the event it is Part of, any depth, never a loop (`canNest`). The
  umbrella's page lists "Inside this trip" by day, with tasks/notes on the events inside folded under "On the events inside"; a child
  shows "Part of A › B" at the top (tap to change); item menu › Part of an Event…; + Add › Event on an event puts it inside. Suggested
  box rule "Part of X?" for an event whose days fall in a trip, gathering or multi-day event (`umbrellaFor`). Capture: the AI sees
  trips and longer events a month back to a year ahead, can output `end`, `ekind`, `partOf`, and `for` (a task for a NEW event in the
  same text links to it; accepting the task brings the event in, `withProp`). Checked with vitest, demo screenshots (desktop, iPhone 13)
  and an engineFile run in demo mode; not yet tried with the real AI on his data. Not built: multi-day bars on the calendars.
- **Built 2026-12-17, newest (owner, Veracross day list: "why did some of these come in as 'events'? They are clearly all
  Veracross meetings"):** his Veracross calendar is shared without attendees or organizer (0 of 71 suggestions had any), and the
  word rules missed "Check in" (space), "Ian/Greg", "catch-up" and topic titles. `src/kinds.ts` now learns meetings calendars
  (`meetingCalendars`, ≥6 events and ≥35% meetings by words or the owner) and `guessEventKind(it, {meetingCal})` makes a plain
  event on one a Meeting unless it is time off, in the office, a reserved room or a party. `MEETRE` in app.js is now
  `KN.MEETING_RE`. One-time repair `fixCalKindsOnce` (maint `calKindFixV`): run on his 2026-12-17 backup, Veracross is the only
  meetings calendar and 40 plain Events there become Meetings (rule guesses); "In the Office", PTO, the room booking and two
  parties stay. Family calendars unchanged. Checked with vitest and in demo mode; not yet seen in his real app.
- **Built 2026-12-15, newest (owner: "all things should animated/move smoothly"):** `src/motion.ts` (`window.tabulaMotion`) moves
  things in and out. The sheet (`#modal`) pops in on a desktop, rises on a phone, slides in from the right as Ask, and leaves the
  same way with its scrim fading (`.closing` keeps it drawn for ~200 ms; `on` is already off). The phone item sheet (`#insp`)
  rises and sinks with a fading scrim (`body.insp-closing`). `<dialog>` sheets pop or rise. A new page fades in (opacity only); rows
  new since the last paint of the same page fade in (not when more than 6 arrive). A finger-dragged sheet closes without a second
  animation. Checked in demo mode at 1300×850, on an emulated iPhone 13, and with reduced motion (nothing moves). Not checked in
  Safari. Second pass the same day: menus close with motion (a `.mghost` copy fades or sinks), rows and Inbox cards glide when one above unfolds, arrives or leaves (FLIP via `before`/`painted`), the toast fades out, and `<details>` content eases in. Checked the same way (desktop, iPhone 13, reduced motion).
- **Built 2026-12-15, newest (owner: "drawer pullouts from the right should be smoothly animated"):** the desktop side panel
  (`#insp`: a task, an Edit panel, tag details, a page's Details) slides in from the right edge (~260 ms, ease-out) and back out
  (~200 ms), animating its right margin so the page beside it narrows in step and the panel's text never rewraps. Closing keeps its
  content until it is off screen (no clicks meanwhile, `.insp-out`); opening while it closes turns back from where it is. Switching
  between items with the panel open doesn't re-slide. `inspShow`/`inspHide` in app.js. No slide on the phone sheet or with reduced
  motion. Checked in demo mode at 1400×850 (margin −400 → 0 on open, 0 → −400 then hidden on close, mid-close reopen) and at
  phone size (no slide). Not checked in Safari.
- **Built 2026-12-15, newest (owner, phone Inbox: "Unclear what's going to be added. I see little gray text but then clicking a
  check mark makes it seem like they would be added"):** a calendar suggestion that won't be added (src/calSkip.ts) no longer has
  the blue ✓. In the Inbox list and Start the Day's Bring in step it sits last, under a "⊘ Won't be added · N" heading (Inbox adds:
  "Left alone, they're never added and clear once their day passes. Select all skips them."); its line is the ⊘ and the reason, and
  its actions are a grey "Add anyway" capsule (adds it now, and teaches the model) and ✕ (clears it now). Select all ticks only
  what will be added; the header says "12 waiting · 3 won't be added"; Start the Day's button reads "Confirm All N" with N the ones
  it adds. An unfolded card shows "Add Anyway" (not blue) instead of Confirm. Helpers `skipLine`, `rowActs`, `skipHead` in app.js.
  Checked in demo mode on an emulated iPhone 13 and at 1280×800 (Select all leaves them out; Add anyway made the event).
  Not checked on iPhone Safari.
- **Built 2026-12-15, newest (owner, after PR 237 merged: "I don't see a difference on the phone"):** the Home Screen app kept
  the old page in memory when brought back. `src/appUpdate.ts` now, each time the app returns to the screen (at most once a
  minute, online), fetches `/` uncached and compares its main script (new name every build) with the running one; if it differs
  and no box is focused, no sheet is open and nothing is recording, it reloads (once per build, `sessionStorage st-upd`). Checked
  with `vite preview`: same build no reload; after a rebuild, a return reloads into the new one. Not checked on iPhone.
- **Built 2026-12-15, newest (owner, on the phone: "do I click the button called start the day but then what about the things I
  have to review?"; picked mockup A):** Start the Day is numbered steps (Close yesterday when it wasn't closed · Bring in what's new
  · Plan today · Reflect when there is something). One step is open, the others are folded lines you can tap; a pinned bar above
  the phone tab bar (at the foot of the page on desktop) says which step you're on and has one button: "Next: …", then "Start the
  Day" on the last step, then "Go to Today" once started. Pure parts in `src/morning.ts` (`startSteps`, `currentStep`, `stepBar`,
  tested); the open step is kept for the visit (`S.mrStep`), so peeking at a suggestion and closing it comes back to the same
  step. The Start/Close switch is gone from both reviews (it read as a button); each links to the other at its foot. The busy line
  says "Setting up tomorrow…"/"Checking today…" instead of a raw date, and no longer shows twice on the review pages. Checked in
  demo mode at iPhone 13 and desktop sizes (every step, Next through to Start the Day, no page errors). Not checked on iPhone Safari.
- **Built 2026-12-15, newest (owner, on the "Completed: … Undo" box on phone: "large and intrusive and unnecessary… kind of
  ugly"; Reminders just crosses items off):** ticking a task no longer toasts. `tickMark` wraps the title in `.strk` and draws a
  line through it left to right (`.it.striking`, 0.32 s; off with reduced motion); tapping the circle again undoes it. About 35
  toasts for changes visible in place were removed, and `src/busy.ts` no longer adds a "Saved" toast after every tap. The toast
  that remains is a small glass pill (ink2, small text, Undo/Go as accent words, fade-up), Undo pills 4 s, Go pills at most 8 s,
  and any pill with a button closes at the next tap elsewhere. Rule in AGENTS.md. Checked in demo mode on an emulated iPhone 13
  (tick: no toast, strike animates 0→100% in ~300 ms; Undo pill; a two-line error pill) and at 1280×800. Not checked: Safari.
- **Built 2026-12-13, newest (owner, asked whether the Evernote import should bring in each note's typed text too: "Yeah include
  all"):** an Evernote export (.enex) now comes in whole. `src/enex.ts` (`window.tabulaEnex`) reads every note: title, created and
  updated dates, tags, ENML as plain text with simple Markdown (lists, ☐ ☑ checkboxes, headings, links as "words (address)"), and its
  attachments. `enexImport` in app.js confirms with counts, then makes each note a note (date and src "Evernote", `enKey` so a
  re-import skips it), matches tags by name (makes missing ones), adds pictures as its images, other files as attachments (as
  Settings › Appearance says), and its recordings as voice notes whose cleaned-up words go below the typed text (`voiceImport`
  now takes a host per file and a `quiet` mode). Up to 3 new notes are processed at once; more are left to the daily sweep.
  Undo archives the imported notes. Checked in demo mode: a two-note export (text, tags, recording, picture, PDF; text-only
  note), the confirm, the result, the same export again skipped. Not checked: a real Evernote export (large files, odd ENML).
- **Built 2026-12-13, newest (owner: "the ability to import voice notes… from other sources like Evernote… just like with the
  picture, just like with the document, you can add it by dragging it in or sharing it in or clicking an add new… then it would
  do the same thing"):** audio files dragged anywhere into the app, picked with Library › Audio › **+ Add audio**, or with an
  item's … › **Add Audio File…** become voice notes and go through the same pipeline as a recording (stored, transcribed, tidied,
  named). Dropped or picked on an item (a list row, its page), the words go into that item's text and the recording attaches to it;
  elsewhere they become a note of their own. An Evernote export (.enex) dragged in or picked is read for its audio attachments,
  each named and dated like its Evernote note (text and other files are not imported). The same file twice (name and size) is
  skipped. Formats the speech service doesn't take (AMR, AIFF) are converted to WAV in the browser; device names like "Voice 041"
  or "AUD-…-WA0003" get an AI title. Sharing in: the iPhone Shortcut now takes any recording (WhatsApp, Files, Evernote), with the
  file's extension in `x-file-name`. `sortDrop` gained `audio` and `enex` buckets (50 MB and 300 MB limits); helpers `extFrom`,
  `enexAudio`, `b64Bytes`, `isDuplicate`, `isoLocal` in `src/voice.ts`; `voiceImport`, `enexImport`, `voicePick` in `app.js`.
  Checked in demo mode at 1300 wide: + Add audio, the same file again, a drop on the page, a drop on a note's row, an .enex drop,
  the item menu. Not checked: real files from iPhone apps, a real Evernote export, Safari's file picker.
- **Built 2026-12-13, newest (owner: Safari dictation is unreliable for long talking; wants Evernote-style voice notes from any long
  text box, the audio kept as an asset like photos and documents, transcribed on Stop without asking, then the Light edit +
  structure pass, and every recording keeping audio + raw transcript (never changes) + cleaned-up text (the only part regenerated);
  later also "make use of Apple's Voice Memos"):** a wave button beside ✨ on any long text box (item text and details notes, person
  notes, Day note, event description, the capture sheet's own toolbar button). Recording shows a pill at the bottom (time, Stop);
  the screen is kept awake; audio is saved on the device in 4 s slices and cut into 4-minute pieces (`src/recorder.ts`, IndexedDB
  `st-voice`), each piece uploaded to the private `images` bucket as soon as it ends. A locked phone or a switch away pauses it (the
  pill says so, Continue). On Stop each piece is transcribed by the new `transcribe` Edge Function (OpenAI gpt-4o-transcribe, whisper-1
  over 8 minutes; text cached beside the audio as `<path>.txt`, so a retry or a second device never pays twice; work finishes
  server-side if the app is closed), then one AI pass tidies it (`cleanPrompt` in `src/voice.ts`, doubts marked " [?]", chunked at
  1,500 words) and names it. The cleaned text goes into the box it was recorded in (Undo), else into that item's, person's or
  draft's field, else a new note. Records live in a new `audio` collection (`au-…`: pieces, transcript, clean, `on` links); items
  with one show a wave in their row and a Voice notes block (player, Download, Transcript "as heard", Cleaned-up text with
  Regenerate, Rename, Copy, Delete). Library › Audio lists them (filter, sort). Leftover pieces are sent and finished when the app
  next opens (`voiceResume`). Voice Memos: an iOS Shortcut in the Share sheet posts the file to `capture-in` (non-JSON body), which
  stores it and starts the transcript; the app does the clean-up and makes the note (setup in
  `docs/product/guide-iphone-shortcut.md`). Memos over 25 MB are cut into 10-minute WAV parts in the browser. Checked in demo mode
  with Chromium's fake microphone at 1300 wide and on an emulated iPhone 13: record on a note → pill → Stop → transcribed, cleaned,
  inserted with Undo, row icon and block; capture sheet → Save and Process → the accepted item carries the voice note; Regenerate;
  a recording cut off by a reload is recovered and placed. Tests in `src/voice.test.ts` and `_shared/transcribe.test.ts`.
  **Needs the owner:** add the `OPENAI_API_KEY` Edge Function secret (until then recordings are kept and say transcription is not set up; they finish by themselves the next time the app opens after the key is added),
  then try it on the iPhone and set up the Shortcut. Not checked: real iOS Safari's recorder, the real OpenAI service, piece
  rotation at 4 minutes, a long Voice Memo.
- **Fixed 2026-12-12, newest (owner, screenshot of the day page's "In the app" as squashed overlapping grey columns):** each
  activity chip in `actHtml` was missing its closing `</span>` since PR 205, so every chip nested inside the one before. Closed it;
  checked in demo mode's Log view at 1400 wide and 390 wide (a wrapping list of chips again).
- **Changed 2026-12-12, newest (owner: "when deleting a linked name, it single-delete[s] the last name so it moves to the first
  name, then deleting again goes to nickname, then finally to deleting the whole thing"):** Backspace with the cursor right after a
  linked person's name, while typing in an item's text, replaces it with the next step (`nameSteps` / `nextName` in `src/names.ts`,
  2 tests: full name → first or preferred name → nicknames and one-word other names → gone); the link follows (`it.refs`), ⌘Z undoes
  a step. Other linked words drop their last word. Checked in demo mode at 1280 wide and on an emulated iPhone 13 ("Sam Rivera" →
  "Sam" → "Sammy" → gone, tinted at each step). Not checked: real iOS Safari's keyboard (its Backspace sends the same key event).
- **Changed 2026-12-12, newest (owner: "when someone is highlighted, it's not clear how to change the link… make it easy to both see
  and change… remove text from the link like… on Facebook… first names or even nicknames/preferred names"):** while typing in an
  item's text, putting the cursor in a tinted word shows a bar under it (`.lnkpop`): icon, the name it links to and its kind,
  Change (the @ picker with the words filled in), Open, Unlink. Words linked by hand are kept per item in `it.refs` (lower-cased
  words → "kind:id", "" = not a link) and win over the name rules in `linkTerms`; Tag from a selection now keeps the words as typed
  and records them there instead of swapping in the full name. Deleting the end of a linked name keeps the link on what's left
  (`shortRef` in `src/names.ts`, 2 tests). Unlink doesn't untag. Checked in demo mode at 1280 wide and on an emulated iPhone 13:
  shorten "Sam Rivera" → "Sam", bar on Priya, Change to another person, Tag "Jenny", Unlink "Sam", click out → read view links
  match. Not checked: real iOS Safari (its own selection menu).
- **Changed 2026-12-12, newest (owner, with screenshots of "@[Mark Dirksen](person:…)" and "@[Jennifer Drummond](person:p-jen)"
  showing raw while editing: "gross name that got filled in… highlighting anything should show an icon… that it can be tagged…
  in addition to typing @… an icon/subtle emoji for different types of references, e.g. people or tasks or other notes"):** an
  item's text box (full page body and the task side panel's notes) shows written links as plain words (`mnPlain`); the @ and #
  pickers insert plain names and tag the item; old markup becomes plain words when that text is next saved (what it pointed at
  stays only if the item is tagged with it). Links in text carry their kind's icon (`refIc`: person, task, note, document, event,
  place, collection, tag), before the words when reading and as a small badge on the tint while typing. Selecting words shows a
  **Tag** button (inside `.ta-hlw`) that opens the @ picker with the words filled in; the picker now lists places, and places and
  #tags link in text too. A capital word before a first name no longer blocks its link ("Then Sam came": only a surname after it
  counts). Checked in demo mode at 1280 wide and on an emulated iPhone 13 (plain text, select → Tag → pick → tagged and tinted,
  links still come back after a click out). Not checked: real iOS Safari (its own selection menu beside the Tag button).
- **Changed 2026-12-12, newest (owner: "when I'm in edit mode, names or other things don't seem to be tagged. Shouldn't they be?
  Otherwise how can I tell if they are tagged correctly?"):** while typing in a task, event, note or document's text, the words that
  link in its read view (tagged people's names, linked events and collections, @-links) keep a soft accent tint. A copy of the text
  sits behind the transparent box (`.ta-hlw`/`.ta-hl`, `hlPaint`/`hlHtml` in `app.js`), repainted on each keystroke with the box's
  own font and padding. A new name is untinted until you click out and it is tagged; the hint line in the details says so. Checked in
  demo mode at 1280 wide and on an emulated iPhone 13 (tints line up with the words, wrap with them). Not checked: real iOS Safari.
  The task side panel's small notes box is not covered.
- **Changed 2026-12-12, newest (owner, after click to edit went live: "clicking doesn't seem to directly edit yet"):** on a
  sensitive item's page, the body and a hidden title were read-only with only "Show All and Edit". Now a click on the text around the
  hidden parts (or on the hidden title, or in the Details pane's notes) asks once to show it, then opens it for typing with the cursor
  in it. Normal items already worked (full page: title and body typed into directly; details: click a section). Checked in demo mode.
- **Changed 2026-12-12, newest (owner: "Ideally I'd like to just be able to start editing anything by clicking into it. I don't like
  having to click 'edit'"):** no Edit buttons or pencils on item details or person pages. In an item's details (task side panel, the
  Details pane beside a full page, its sheet on a phone) a click on a section's text opens only that section's fields in place, with
  the row clicked in focus; the title opens on its own; chips, links and the in-place date, time, kind and due controls still do
  their own thing. Done at the section's heading, Esc or a click anywhere else goes back to reading; an empty Notes or Connections says
  "Click to add". A person page's cards and name open their group's fields the same way (Save and Cancel kept; a click outside or Esc
  saves); their notes too, and an empty Notes is an Add link. Redacted text never opens by a click (its Show asks first, from the
  redaction change that landed just before). `ED`, `xSecOf`, `ceTap`, `xceOpen`, `xceClose`, `pcdEdit` in `app.js`. Full pages
  already had the title and body typed into directly. Checked in demo mode at 1400 wide and on an emulated iPhone 13 (open a section
  by its label, type, click outside, Esc, notes, title, person Contact and name). Not checked: real iOS Safari. Still with Edit: tag
  settings, image page, place details, Day note, organizations, collections (roadmap).
- **Changed 2026-12-12, newest (owner: hover message on redacted parts, confirm before showing, auto-hide after a few minutes or on
  leaving the page, an info icon, a tag on the item):** each hidden passage starts with a struck-through eye and its hover says it
  may be sensitive; clicking a passage, the whole-text block, Show All and Edit, or Edit asks first; what is shown hides again after
  3 minutes (later while typing in the page) or on navigation. A Sensitive tag shows in rows (replacing the lock), cards, the page's
  tokens and Details › Tags. Checked in demo mode at 1100 wide. Not checked: the 3-minute hide end to end, real iOS Safari.
- **Changed 2026-12-12, newest (owner, with a screenshot of his Anchor breakfast event: "'sensitive note' isn't helpful. I'd like to
  always title the note descriptively and simply put the icon next to it, then when showing the note, scrub out just the part that's
  considered sensitive and require a click to view, more like redacting a document. Unless the entire note is about something
  sensitive…"):** sensitive items are redacted, not hidden. Rows, cards, search, hover cards and the page show the item's own title
  with the lock (a vague "Note about Matthew" only while the title itself holds sensitive words; shown, never saved). The page and the
  task panel open straight away with only the sentences that hold sensitive words blurred, one click per passage, and Show All and
  Edit; Whole Text (or nothing to tell apart) is one redaction block. Card previews black the parts out. Details › Sensitive: how many
  parts, Hide Whole Text / Hide Only Sensitive Parts, Choose Parts… (a tick per sentence), all with Undo. Rules in `src/sensitive.ts`
  (`redactPlan`, `titleSafe`, `vagueTitle`, `markSpans`, `wrapMarked`, `blackOut`; 7 new tests); new trigger words unemployment,
  counseling, mental health. No stored data changes. Checked in demo mode at 1300 wide and on an emulated iPhone 13. Not checked: his
  live breakfast note (it should show James's and Matthew's sentences blurred), real iOS Safari.
- **Built 2026-12-12 (owner: "this needs a really good search… a persistent search button on Mobile… fairly prominent on the
- **Changed 2026-12-12, newest (owner, with a screenshot of an event's text: "shouldn't it tag people's names in the description
  text in addition to tagging them on the note?"):** names of the people tagged on a task, event, note or document are links (tap
  opens the person) in its formatted text. That already existed but was rarely seen: one click into the text kept it raw Markdown
  for the session. Now the text goes back to formatted when you click out, Tab away, or click anywhere after a ✨ review (not while
  the ✨ menu, its work or its review is open, and not when Markdown is chosen everywhere). Which words link is `tagTerms` in
  `src/names.ts` (3 tests): full names, other names, nicknames, preferred names and first names, but not a first name two tagged
  people share; a first name beside a different surname isn't linked (`nameClash`). Checked in demo mode at 1280 wide and on an
  emulated iPhone 13: links before, click in and type, click out → links back, tapping one opens the person. Not checked: real iOS
  Safari, his real data.
- **Built 2026-12-12, newest (owner: "this needs a really good search… a persistent search button on Mobile… fairly prominent on the
  desktop… instantly filter things as I type… beautiful, not clicky and chunky… understand what I'm typing… start typing Hackett and
  find it, or Ryan… or ask the AI: find me all my notes or anything about my Hackett work"):** Search everywhere (`src/find.ts`,
  `window.tabulaFind`, 22 tests; `openFind` in `app.js`). Opened by a round Search button at the end of the phone tab bar, a Search
  field with ⌘K in the desktop toolbar, the sidebar box, ⌘K/Ctrl+K and `/`. Results update on every keystroke over tasks, events,
  notes, documents, people, organizations, tags, places and pages, ranked, with why each was found (a linked person, a tag, an
  organization of a linked person, a snippet). Understands kind words, time words, open/done, filler, typos, quotes and `@ # >`.
  Search with AI (a row; runs by itself for a sentence or question after a pause) asks the quick model to turn the words into a
  search (words and synonyms, people, tags, orgs, kinds, span), checked by `cleanAi`, shown as chips with Plain Search. ⌘K now opens
  Search instead of Ask; Ask is a row there (⌘↵). Checked in demo mode on an emulated iPhone 13 and at 1280 wide, with the AI answer
  stubbed. Not checked: the real model's answers on his data, real iOS Safari (keyboard on open).
- **Changed 2026-12-12, newest (owner, with a phone screenshot of a Day note: the ✨ "kind of floats weirdly around the screen as I
  scroll… where would it make more sense on Mobile… a persistent icon above the box? … below it"; and the top option "just… add[ed] a
  couple of paragraph breaks, but it kept the bad grammar… the verbal pauses… what I'd really like is… a very light edit… and to ask
  me if there's anything that needs clarifying… quick buttons… so I can review what it did"):** on a phone the ✨ no longer floats:
  it sits in the box's own corners (top right of a long box, bottom right always), in zero-height holders beside the box
  (`.aiq-anc`), so it scrolls with the text; where the box sits in a row or grid it falls back to the desktop's fixed button. Its menu
  is the phone's bottom sheet and opening it puts the keyboard away. The menu now starts with **Light edit** (`src/lightEdit.ts`,
  `window.tabulaLight`, `LE` in `app.js`; 13 tests): grammar, punctuation, filler words, run-ons, paragraphs, with the glossary and
  known people's names; where it isn't sure it marks the spot and a review under the box asks, with its guess filled in and quick
  answers (other options, As I wrote it, Other… to type), plus Show changes (a word diff), Undo and Done. "Tidy dictation" is folded
  into it; the old first item is now "Format with headings and lists", then "Formatting only", "Grammar only". Checked in demo mode
  on an emulated iPhone 13 (Day note and a note page) and at 1280×800 with a stubbed AI reply. Not checked: real iOS Safari, the real
  AI's questions on his text.
- **Changed 2026-12-12, newest (owner, with a phone screenshot: "What does the red dot next to the event mean?… It makes it look like
  it's something new or that needs attention… on Mobile… the more button is on the lower right but then… all the elements show up
  left aligned I find that a little jarring"):** the dot was the event's sphere colour (Personal is pink). A phone's event row now
  shows time, title and whose only (`.it .ttl.eg .tcol` hidden under 700 px; desktop still shows the sphere with its name, and the
  label has a "Sphere: …" tip). The tab bar's More now opens a panel that grows out of the More tab (`morePopOpen` in `app.js`,
  `#morepop`), its corner pinned above the tab, with the same rows as the More page; a row, a tap outside, another tab, Esc or More
  again closes it, and typing in its search goes to Search. `#more` is still a page. Checked on an emulated iPhone 13 in demo mode.
  Not checked: real iOS Safari.
- **Changed 2026-12-12, newest (owner: ran Review Email on last week, it took long, he navigated away and lost track; "There should be
  something in the interface both on Web and Mobile that flags me that is done or to go check it… I shouldn't have to go back to that
  data screen… confirm that it runs even if I navigate away"):** a run is not tied to the sheet or the page, so it keeps reading while
  he moves around the app. A line (`mailFlagHtml`, the `.cal-off` style with a mail icon) at the top of Today and the Inbox says
  "Reading email: N of M…" (updated in place), "the quick check… is ready", "N suggestions waiting for you to keep or skip" (held
  ones, so every device), or "stopped at N of M when the app was closed" with Carry On. The run is kept on the device
  (`st-mailrun`) so Carry On resumes it with the same batch; the screen is kept awake while reading (Wake Lock, where allowed). A run
  that finishes with the sheet closed no longer reopens it by itself. Checked in demo mode on an iPhone 13: flag while reading on
  Today, quick check flag in the Inbox, reload mid-run → stopped line → Carry On resumes.
- **Fixed 2026-12-12, newest (owner, during Start the Day: "one of the items simply said capture with no further detail… I wasn't
  able to tap it… make sure that everything is capable or clickable where it showed for review… pop open like a modal or an overlay…
  on Mobile… a long press pulled up the view and you can then scroll through it"):** a review row used the item's title, which only
  an Add has, so an update or an event move from a capture showed "Update" / "Change event" over the source name "Capture". Now
  `src/reviewPeek.ts` (`window.tabulaPeek`, `RPK` in `app.js`; `propHead`, 8 tests) gives every kind a title naming the record and
  the change and a line in words (the capture's first words, the calendar, the email; never a bare source word); the Inbox's folded
  rows use it for changes too. Tapping a suggestion's words in Start the Day or Close the Day, or holding them on a phone, opens
  `mrPeek`: one sheet with what changes, before, why, the quote, the whole capture (scrolls in its own box), Edit… for an Add,
  Dismiss and Confirm; ×, a tap outside, a drag down or Esc returns to the review untouched. Task rows in Yesterday wasn't closed,
  Still open and Done today open in the inspector on a tap or hold. Demo data has an update and an event move from a long capture.
  Checked in demo mode at 1400×1000 and on an emulated iPhone 13 (tap, hold, Confirm from the sheet, tap outside, task row opens
  the inspector). Not checked: real iOS Safari (hold callout), his real data (the backup predates his morning, so the exact row
  wasn't seen; the code path above is the only one that could print "Capture" alone).
- **Fixed 2026-12-12, newest (owner, with a phone screenshot: "It takes a moment for the checkbox to react and then it seems
  stuttering and puts a hover tax over it… It needs to be a smooth checkbox on Mobile just like completing a checklist item in Apple
  reminders"):** the tick waited for the save before anything changed, the tap feedback (`src/busy.ts`) dimmed and locked the circle
  meanwhile, and iOS's sticky hover left the "Mark complete" tip and blue ring on the next row once the done one vanished. Now the
  circle fills with a small pop on the tap itself (`tickMark` in `app.js`), `busy.ts` leaves `.chk`/`.doc-chk` alone, the page repaints
  only after the pop, the row stays about 1.6 s and then slides closed (`leaveRows`; a page that keeps done tasks just repaints).
  Hover-only tip and borders sit in `@media (hover:hover)`; the row's inline Undo is hidden on touch (the toast has one). Checked on an
  emulated iPhone 13 on Today, Tasks and a task list (instant tick, no dimming, slide away, untick before it leaves). Not checked: real iOS Safari.
- **Changed 2026-12-11, newest (owner, on the first real Review Email: read "Read 285" as past tense; then "this is not a tenable
  experience if it reads those threads and creates like 100 items for my inbox… review the results before even committing them…
  answer a couple of questions about them to make sure it's fine tuned"; chose "Tune on 10, then one review list"):** Review Email…
  now says "Found N threads. Nothing has been read yet" with **Start Reading**, then shows a progress bar (it can be hidden and keeps
  going). After the first 10 threads (`MS.TUNE_N`, runs over 15) a **Quick Check** lists what they gave, one card per thread:
  untick with a reason (Not important, Already handled, Nothing to act on, Wrong details; these are Dismiss reasons, so aiLessons
  learns from them; `minor` is new in `src/lessons.ts`) and tick "Skip mail from …" (stored as `ignore` in `meta/mailsweep`; such
  threads are skipped without AI, `MS.isIgnored`). Then the rest are read and a **Review Suggestions** list does the same; ticked
  ones are added at once, nothing goes to the Inbox. A batch's suggestions wait as status `held` with `batch` and `mail` (thread,
  sender, subject, day); held ones left from an unfinished run show the next time Review Email… opens. The automatic Review Today
  sweep still files to the Inbox. Checked in demo mode on an iPhone 13 with 22 stand-in threads: tune, reason, ignore (4 threads
  then skipped), review, done; 0 held and 0 email items in the Inbox afterwards.
- **Changed 2026-12-11, newest (owner: "this layout needs to flow better. Allow blocks to be resized. move the event descriptions to
  a second full-width line when they are small… let text and info flow around each other"):** Today's blocks sit on six columns
  and take a third, half, two thirds or full (`src/blockSize.ts`, `BSZ`; stored as `s` beside the older `w` in `bj_dash`). Drag a
  block's right edge (`.blkrs`; outline and size name while dragging) or use ← → on it; the width icon is gone (owner: "If dragging resizes, can remove the little 'width' icon").
  Each block is a size container: under ~540 px on a wide screen an event shows time · whose · sphere on a first line and its title
  full width below, and a task's due chip wraps under the row. Task chips now follow the title (the hidden "+ time" moved to the end
  of the run instead of leaving a gap); Key dates' day no longer wraps. Fixed on the way: ← → on a block's grip also stepped the day
  (`src/gestures.ts` now skips `.grip` and separators). Checked in demo mode at 1400×1000 (drag to two thirds, arrow keys, icon,
  narrow events and tasks) and on an emulated iPhone 13 (unchanged one-line rows). Not checked: Safari, Firefox.
- **Built 2026-12-11, newest (owner: a reply from a friend about one of his projects, already answered and archived, wasn't found by
  the mail pull; "I definitely want it reading my threads… review last week and then going forward review the last day or two…
  an interface so I can say pull email for these dates… step back a month at a time… mark the dates it's reviewed"):** Gmail is
  read as whole threads from every folder but Spam, Trash and bulk categories, so archived mail and his own replies (marked "Me")
  count. Logic in `src/mailSweep.ts` (`window.tabulaMail`, `MS` in `app.js`; 19 tests); the `google` function's new
  `gmail_threads` action lists thread ids and fetches threads. Each thread is one AI reading (`engineRun` type `email`, now with
  updates and event moves), and the guide now allows one note for a significant update ("Sam: the beta is live") besides strict
  tasks and events. Automated threads he never wrote in are skipped without AI. Reviewed days live in `meta/mailsweep` (`ranges`,
  plus `seen` thread history ids so a thread is read again only when it has new messages, old ones marked "read before"). Review
  Today reads from the end of what is reviewed (the past week the first time) for about 70 seconds and carries on next sweep;
  Data › Google › Review Email… takes any dates (Past Week, Past Month, A Month Further Back), finds the threads first, then reads
  them with progress and Stop. Command `review_email`. Checked in demo mode (iPhone 13 and 1280×900): sweep, skip of an automated
  thread, second sweep reads nothing, ranges, the sheet's Find and Read. Not checked: the real Gmail and the real AI.
- **Fixed 2026-12-11, newest (owner: "Why are there no events showing for today?… my Veracross calendar I had several meetings
  today", then "Can the app tell me when that happens? So I know when I need to go click connect?"):** the code was fine; Google
  ended the app's connection (Testing mode, ~7 days). His backup shows calendar and mail suggestions every day to Dec 9 12:24 UTC,
  then none (the Dec 10 sweep found 0, mail stopped too); the only sign was a toast. Now: a Reconnect line (`calOffHtml`) on
  Today's Events (today and later), Start the Day's Today and Close the Day's Tomorrow; Data & export says the connection
  ended with Reconnect Google; the app asks `google` `status` with `check` on opening (tries the refresh token); a sweep runs after
  reconnecting; the sweep toast says "Google needs reconnecting". The push tick checks every 3 hours 7 AM–10 PM local
  (`googleCheckKey`, `googleEnded`) and sends "Reconnect Google" once (opens Data & export). Checked in demo mode on an
  emulated iPhone 13 (the line on Today). Not checked: against Google (no access from the cloud), the push on his phone. The
  owner still has to reconnect (roadmap §1); publishing the Google app should stop the weekly expiry (guide-google-setup.md).
- **Changed 2026-12-10, newest (owner, on the phone event Details sheet: "Make directly editable via clock. Don't make me click edit
  first. Make editing date a press and hold to scroll up and down through dates"):** in an item's details (phone Details sheet, side
  panel, full page) the Date / Day / Starts are buttons: a tap opens a date wheel (`src/datePick.ts`; a sheet with Cancel · Date ·
  Done on a phone, a drop-down on a computer, arrow keys and Enter work), press-and-hold then slide runs through days (up = later, a
  bubble shows the day, letting go saves). The date chip under an item's title does the same. An event always has a Time row: a
  borderless box ("Add a Time") that opens the time picker. Kind opens the kind menu, a task's Due opens its due menu on a tap and
  scrubs on a hold (day dues only), the sphere chip opens the sphere picker, and "+ Tag" follows the tags. Edit pencils remain for the
  rest. Checked on an emulated iPhone 13 (wheel, scrub on an event and a task's due, time, kind menu) and at 1400×1000 (drop-down
  wheel with keys). Not checked: real iOS Safari (long-press callout), see known-issues.
- **Fixed 2026-12-09, newest (owner: the app icon said 1 while Due today said 2 and Overdue was empty):** the badge now counts the
  same tasks as the Overdue and Due today lists. A week or month task counted only from its period's last day (`tday`), while Due
  today shows it for the whole period (`dueOn`); his 2 were one day task and one "week of Dec 6" task. Both the app
  (`notifyBadge` maps `DT.dueFrom`) and the push function (`badgeCount` uses the new `dueStart`) count from the period's first day.
  Someday tasks were already left out on both sides (`isOpen` excludes them). Close the Day's "still open" count is unchanged.
- **Changed 2026-12-09, newest (owner: "move the start note on today page to same row as the sweeps to save space. make the drag
  and drop better… if I start dragging something that's far on the bottom, it's not visually clear how I can drop it next to
  something else. make the width control as an icon"):** on a wide screen Today's Start the Day / Close the Day line (or, when one
  is due, its title, summary and button) now sits in the header's Sweeps row, and Log | Plan moved to the right end of that row;
  the two lines under the header are gone. A phone (which hides the Sweeps row) shows one line: the ritual (title and button only
  when due) beside a compact Log | Plan. Dragging a block's grip folds every block to its title row, so the whole layout fits on
  screen, fades the dragged block, and shows a blue bar on the side it will land (left/right of a half-width block, above/below a
  full-width one or when the dragged block is full width); the page scrolls near the top or bottom edge (`moveSec(a,b,after)`).
  Make Wider / Make Narrower is now an icon beside each block's … menu (`widen`, `narrow`). Checked in demo mode at 1400×1000
  (drags of a half and a full block, morning and evening times) and on an emulated iPhone 13. Not checked: Safari, Firefox.
- **Changed 2026-12-09, newest (owner, on a past day's log: "for previous days, doesn't make sense to still say to set an
  intention. and 'how it went' are those different. but I would like to add back-dated info"):** on a past day the Day note no longer
  offers an intention (unless one was set): empty, it says "Write about this day…"; with only Close the Day's words, those are the
  day's text instead of an empty line above a "How it went" section. Edit on a past day has "About this day" and an editable "How it
  went" (its "Rated …" line is kept; `dnHowVal`); both save as you type, Cancel puts both back, and Save reads what was added as a
  capture dated that day. The log's Events, Tasks and Notes & ideas boxes have Add (New … on that day, `mqAdd`). Checked in demo mode
  at 1400×1000.
- **Built 2026-12-09, newest (owner, on a Day note page: "they should be displayed differently… a separate section… enabled by
  default… like a system one that can't be changed… I kind of think of the dashboard as that daily note… what you would want to look
  back on is like a log… what you did that day what your tasks were and what your notes and ideas were. And also maybe a log of what
  you did in the app"; he okayed the mockups in project files day-log/ with "Build all of it"):** a single day now has **Log | Plan**
  at the top of the day page. Past days open in Log, today and later in Plan (the blocks as before); the switch is kept per day for
  the session (`dayMode`, `S.dayMode`). Log (`dayLogBody`): the rating and started/closed times; the Day note; Events; Tasks (done that
  day by `doneAt`, added that day, left open, moved away); Notes & ideas made or dated that day; Photos; **In the app**; and beside it
  on a desktop (below on a phone) the month shaded by ratings and **A year ago**. Opening a Day note anywhere opens its day as a log
  (`route`). A Day note can't be changed to another type (`convertItems`, item menu). Notes: **View › Day notes** Apart (default: a
  strip of the latest days on top), Mixed In, Hidden (`bj_daynotes`, per device); the sidebar's Notes count leaves them out.
  **Library › Day log** (`#daylog`, `pageDayLog`): every day with a Day note, rating or review, newest first, by month.
  **Activity log** (`src/activity.ts`, `ACTV`): every `save()` is compared with the record as last stored (`ACTB`, fed by the live
  snapshots); what the owner did (a tap or key in the last 4 s, or a busy action he started) goes on the day's list, stored in
  `meta/act-<day>` a few seconds later: added, updated (with field names), finished, archived, brought back, Inbox confirms and
  dismissals. The app's own saves are not kept. Days before 2026-12-09 show only what was added that day (from `created`/`loggedAt`)
  and say so. Also fixed: two functions were named `photoStrip`, so the Month day panel and the person timeline's photo strips drew
  nothing; the day one is now `dayPhotoStrip`. Checked in demo mode at 1400×1000 and on an emulated iPhone 13 (Log for yesterday and
  today; a task ticked, a person edited and one added show in the list; the Notes strip; Day log; a Day note link opens its day).
  Not checked: Safari, his real data, two devices writing the same day.
- **Built 2026-12-09, newest (owner, on a Day note holding only "How it went: Rated Great.": "part of the review should be to
  cull these kinds of stubs and recommend archiving"):** the note-type review now also suggests **Archive It** for stubs: a Day note
  with nothing but its rating (`isDayStub`), and a note that is only a title with nothing written, attached or linked (an
  "Attachment: x.jpg" whose file never came over says so). Things to do, events and notes on an event are still offered first.
  The rating is safe: it is also kept on the day (`meta/morning` `rate`), which the Year page reads. Close the Day no longer makes
  a Day note when the rating is all there is (`dnWorth`); an archived Day note no longer shows on its day. On his backup this finds
  15 stubs. Checked in demo mode.
- **Changed 2026-12-09, newest (owner, after the fix below: "it might have meant Start the Day, actually. I guess I just want it to
  be clear"):** notifications now say what a tap opens. Titles are "Start the Day" and "Close the Day" (they were "Morning
  review" and "Close the day"); the lines end "Tap to start the day." / "Tap to close the day."; a reminder says "Task reminder.
  Tap to open it." The page a tap opens says so: Start the Day and Close the Day show "Opened from your … notification" under
  the switch for 15 minutes (`mrFrom`, sessionStorage `st-from`), and a task opened from a reminder shows a short note. The
  server copy reaches the phone once Deploy functions runs on merge. Checked in demo mode on an emulated iPhone 13.
- **Built 2026-12-09, newest (owner: Inbox review is "a little cumbersome… most of the time I know from the first line what I
  wanna do"):** in the Inbox's List and Cards layouts, on phone and desktop, every suggestion starts as one row like Start the Day's
  list: select box, kind tile, title (two lines at most), one quiet line (day or due, time, where from, "Not sure"), round ✓ and ✕
  (`ibxMini` in `app.js`). A group's rows share one box with hairlines. A tap on the title unfolds the full card in place; its
  chevron folds it again (`pexp`, `S.ibxOpen`). Opening a suggestion from a record's Suggested box arrives unfolded. Review mode is
  unchanged. Select all and the bulk Confirm / Dismiss were already there. Checked in demo mode at 1280×1000, 1400×900 (Cards) and on
  an emulated iPhone 13 (unfold, fold, ✓). Not checked: Safari, swipe on the new rows on a real phone.
- **Fixed 2026-12-09, newest (owner: tapped the morning notification on his iPhone and "it just took me to the inbox screen. I
  wasn't sure what the actual notification was for"):** two causes. (1) On an iPhone the Home Screen app often never gets the
  service worker's message when woken, and `openWindow` ignores the address (WebKit bugs 252544, 259212), so the app stayed on
  whatever page it was on. `public/sw.js` now also keeps each tap for two minutes (cache key `/__st-open`) and `src/notify.ts`
  asks for it on load and whenever the app comes to the front; an id stops it opening twice. (2) The sweep the morning review
  starts by itself jumped to the Inbox when it found something if you had left the review page; now only a Sweep pressed away
  from the review moves you (`runSweep`). Checked with Chromium on a production build: a waiting tap opens Start the Day on a
  cold start and a task on wake, only once, and a tap over two minutes old is ignored. Not checked: a real iPhone.
- **Fixed 2026-12-09, newest (owner, after trying note types: "still a lot of notes that seem like other things"):** on his real
  notes (backup of 2026-12-09, 155 notes) the first rules matched none and the daily AI pass reads only a dozen records a day; the
  Review sweep also showed only 5 a day (now no daily limit for it, `noQuota`). Broader rules in `src/noteType.ts`, which now match
  56 of the 155: things that happened (walks, meals, flights, train rides, shows watched, "(with Alex)", office meetings) are events;
  "Installing…", "Emailing…", "Organizing…" are tasks, **done on that day** when logged in the past; "Waiting on…" goes on Waiting
  for; "Attachment: x.pdf" is a document; a short note (≤ 800 characters) linked to one event moves into that event's notes. Ideas,
  plans, news and topics stay notes. **Check with AI** (Notes line and the Review sheet) reads every note the rules leave alone now,
  30 per call, once per wording (`ntAiCheck`, `S.maint.ntAsked`), and can say task (done or not), event, document or "belongs in its
  event". Checked in demo mode with a stubbed AI and the real rules on his backup. Not checked: the real AI's answers.
- **Built 2026-12-09, newest (owner, on his Notes list: "I'd like to be able to change these things… most of these notes should
  probably be other things"; then he okayed the criteria: "yep this is good"):** changing a type was already possible but buried
  (row menu, Select › More). Now: the type word at the top of a note, document, task or event page ("Note ▾") opens a Type menu;
  Select has its own **Change To ▾** menu (Task, Event, Note, Document, Move into Event Notes); the row and … menus say "Change to
  …". **Move into Event Notes** puts a note's text at the end of its event's description (the latest event if several; a
  reflection is dated and loses its title), adds its people to the event, and archives the note, with Undo (`moveIntoEvents`).
  Suggestions (`src/noteType.ts`, `NTY`): a title that starts with something to do is a task ("Fix…", "Add…", "Rename…", not
  "Book ideas" or "Plan for…"); an occasion with nothing to do is an event; a reflection linked to an event ("What I like about…",
  or anything from Start/Close the Day) moves into it. Day notes, sources, journal entries and notes over 2,500 characters are left
  alone. The daily reading also returns `retype` (task or event) for notes the rules can't judge (PROC_LOG v4 re-reads older notes).
  All of it shows in Review as "Notes that look like something else" (Accept for all, one Undo per kind), in each note's Suggested
  box, and as a line at the top of Notes (Review / Not Now for 14 days). Assistant: `move_note_into_event`. Checked in demo mode at
  1280×900 and on an emulated iPhone 13. Not checked: the real AI's `retype` calls, Safari, his real notes.
- **Fixed 2026-12-09, newest (owner: "do reflections offered in the start or close end up as separate notes? they should go on
  the description for the event."):** a Reflect answer always goes into the event's (or finished task's) own description, with
  people named in it linked. The "keeps happening" prompt used to make a separate note "What I like about …"; it now adds to the
  latest of those events. Changed descriptions are re-read by the daily pass as before. Checked in demo mode (no note made, the
  latest Bagels with Sam got the text).
- **Built 2026-12-09, newest (owner said "yes to all" to the Month extras):** hold a Month day (or a Year in days square) on a phone,
  or right-click it, for Open Day / New Event… / New Task… / New Note… on that day (`openDayMenu`, `mqAdd`, which the day panel's ＋
  links now share); on a desktop a resting mouse shows a preview card (`#mcpeek`, `showDayPeek`; cells drop their hover text there);
  an open task dragged onto a Month day moves there with Undo (mouse or touch drag; sources on the page are today's panel, the
  month's parked Tasks and the Future log). Swiping between months already worked (`src/gestures.ts`) and was checked again.
  Checked in demo mode at 1280×1600 (preview, right-click menu, New Task lands on that day, mouse drag with Undo toast) and on an
  emulated iPhone 13 (hold menu, Open Day, swipe left to January, hold-and-drag a task onto the 28th). Not checked: Safari.
- **Fixed 2026-12-09, newest (owner: "clicking a day in the month calendar view doesn't do anything. it should take me to the
  day"):** a tap or click on a day in the Month grid, or a square in Year in days, opens that day (`#day:`). Before, it only
  selected the day and drew a panel under the grid (off screen on a phone); that panel now shows today only. Checked in demo mode
  at 1280×900 and on an emulated iPhone 13. Extra ideas offered to the owner, waiting for his pick.
- **Built 2026-12-09, newest (owner: "tracking places as objects that can be associated… with people and events and tasks… this
  restaurant I'm at could have a location of Danvers and Massachusetts… location should have types"; then "go with your
  recommendations": restaurants and shops become places, Google maps with OpenStreetMap until he adds a key):** a `places`
  collection (no migration; `src/places.ts`, `PL`). Kinds in `src/kinds.ts` (Restaurant, Café or bar, Church, Shop, School,
  Medical, Park, Venue, Lodging, Workplace, Home, Other; areas Town, State or region, Country). A place sits in an area
  (`parent`): Harbor Grill › Danvers › Massachusetts › United States; areas count everything inside them. Library › **Places**:
  List (grouped by town, filters Kind/Town/When/With, sort name/recent/visits) and Map (Leaflet + grey OSM tiles, `src/placeMap.ts`;
  a pin opens a card and lights its row). Each place's page: details (address, In, note), Connected (events, people linked or
  living in the town, organizations, tasks and notes, Mentioned), a map with Open in Maps and Directions (Apple Maps on Apple
  devices, else Google), photos taken within 150 m, nearby places. Where on events, tasks and notes (`it.places`, unmatched
  words kept in `whereText` with a "find it" token); organizations get a place. **Choose a place** sheet: Recent, You're near
  (GPS only while the sheet is open, kept 5 minutes in memory, never saved), search, add by name, drop a pin. Lookups go through
  the `places` Edge Function: Google Places (New) + Geocoding when the secret `GOOGLE_MAPS_KEY` is set, otherwise OpenStreetMap
  (Nominatim/Overpass, generic agent name). Quick add reads "at Bagel World"; AI capture finds places (`where`, new places on the
  card); calendar locations come in as places or words; PROC_LOG v3 makes the sweep re-read older things; the glossary knows place
  names. Places page offers a one-time **conversion**: Restaurant/Café orgs with no people become places (backup first, Undo),
  glossary Place words become places. Assistant: `list_places`, `get_place`, `add_place`, `set_item_place`. Checked in demo mode
  at 1280×900 and on an emulated iPhone 13 (list, map, pin pick, place and town pages, pick sheet near/search, link a found place,
  convert, quick add, assistant commands). The owner added `GOOGLE_MAPS_KEY` the same day; the search results header names the
  source ("Found on Google Maps" / "Found on OpenStreetMap"), which is also Google's required attribution. Phone fix (owner's
  screenshot): result rows overlapped, the search text was right-aligned and the keyboard hid Add without an address; now a plain
  search field, rows that grow (address up to two lines) and the Add row above the results. Not checked: a live
  search with his key (needs his sign-in; his iPhone screenshot showed "Found on Google Maps", so the key works), real GPS on a phone, Safari, his real data.
- **Built 2026-12-08, newest (owner: "the time picker is not very good either on desktop or mobile… I kinda like that I can type
  it… tap and slide something… round numbers"):** every event Time box (item edit view, Inbox card and row, Merge sheet) keeps
  typing and gets a picker (`src/timePick.ts`, `data-tpick`): the time large with its length, an hour grid (Morning 6–11,
  Afternoon 12–5, Evening 6–11) where a tap sets the start and a slide across hours sets the range, Minutes (:00 :15 :30 :45,
  keeps the length), Length (30m, 1h, 1h30, 2h, 3h; the lit one again takes the end off), All Day, Clear. Desktop: drops under the
  box, typing in the box moves it, Enter / Done / a click outside saves, Escape puts back. Phone: a tap opens a sheet (Cancel ·
  Time · Done) with its own text box; no keyboard until that is tapped. `normRange` now reads "noon-1:30" as 12–1:30 PM. Checked in
  demo mode at 1280×900 and on an emulated iPhone 13 (slide 2→4 PM, :30, Done saves; typed "7-8:30pm" + Enter; tap 9 + 1h + click
  outside; phone slide 6→8 PM by touch, :15, Done; typing in the sheet; Cancel keeps). Not checked: the Inbox card (demo has no
  event proposals), Safari on a real phone.
- **Built 2026-12-08, newest (owner: "the app should have a glossary… to recognize weird words like my company name or people's
  names that have weird spellings… part of the processing"; an event with no day "should assume today"; "if something that's
  processed goes to the inbox it should always say that"):** Settings › **Glossary…** (`src/glossary.ts`, `GL`, `meta/glossary`):
  his words with spelling, kind (Word, Organization, Place, Person), "also heard or typed as" and a note; words known from his data
  (people with their other names, organizations, spheres, tags) shown folded, a tap adds one. A quick line is respelled first
  ("VeraCross" → "Veracross", "Double Bull" → "Double Bowl"), the AI gets the glossary with the lessons in every reading (captures,
  documents, the daily scan), and a glossary organization, place or word is never a new person (quick parse, AI contacts, mining,
  Names I caught). Trivia, drinks, happy hour, cookout and similar now read as occasions; a quick line read as an event goes to the
  AI with that reading, and the AI is told an event with no day is on the entry's day (the app already dated it so). The From your
  note card says what waits in the Inbox in its subtitle and on any close; a quick capture whose reading found nothing or failed says
  "Saved to your Inbox for review". Assistant: `list_glossary`, `add_glossary_word`, `remove_glossary_word`. Checked in demo mode at
  1280×900 and on an emulated iPhone 13 (add Veracross, list, respell, a picked Event added at once as an event today with no new
  person, the close toast). Not checked: the real AI's reading (the demo AI always answers "task"), Safari. His glossary starts empty.
- **Fixed 2026-12-08, newest (owner: "I just added an event called dinner with veracross friends… it processed, but I don't see
  it"):** a quick add with Event picked went to the Inbox instead of straight in, because `unknownNames` read "with VeraCross" as
  a new person "Vera" (it matched part of a word). Names now have to be whole words, and a sphere, organization or collection name
  after "with" is not a person (`src/captureKind.ts`, tested). The "Saved to your Inbox" toast's Review button threw (`prop` was
  undefined) and now opens the item; when a picked type waits only because of a new name, the toast says so. No code hides
  Veracross items. Checked in demo mode: the same line is added at once as an event. His real one is still pending in the Inbox.
- **Built 2026-12-08, newest (owner: "for the morning and evening review, instead of showing me so many things to comment on,
  what if it could show me the list and then I picked the ones I want to say something about?"):** Reflect in Start the Day and
  Close the Day (and the Inbox, first 3) is now a list: up to 8 things picked once per day and mode, one line each (title, then
  "Yesterday · with Sam", "The last 3 Tuesdays"), with a checkbox. Ticking opens its text box (several at once; typing is kept
  across repaints in `S.mrDraft`), with Save and Don't Ask Again. **Skip the Rest** / **Skip All** in the header sets aside what
  wasn't ticked (30 days; a pattern 60), with Undo. Not Now is gone. `src/morning.ts`: `label`, `meta`, `ask`, `REFLECT_LIST`,
  `skipRest` (tested). The checkbox goes through a `change` listener, since the click handler ignores inputs. Checked in demo
  mode at 1280×900 and on an emulated iPhone 13 (7 things, tick two, draft kept, Save, Skip the Rest). Not checked: Safari.
  Today's list was already picked as 3 before this change, so the longer list starts tomorrow.
- **Built 2026-12-08, newest (owner: event suggestions "aren't taking into account my dismissals… it keeps asking me about Jen's
  events… err on the side of only including my own events and still show them all but with a 'no' icon"):** calendar events the
  sweep finds are still all shown, but some are marked **won't add** (`src/calSkip.ts`, `CS` / `skipOf` in `app.js`), worked out
  afresh from his past calls each time: his flip (`keep`) wins; an invitation he declined is never added and one he accepted always
  is; a title dismissed twice and never added, an organizer or a calendar he dismisses 3+ times at 75%+ are not added; a calendar
  he mostly adds from is his; otherwise an event on someone else's calendar (`whose: "other"`) is not added. Start the Day shows
  them last in Events, greyed, with the "no" mark first (tap = add it after all, with Undo) and a foot line; the Inbox card and row
  show a Won't Add chip that flips the same way. They don't count as new anywhere (`wantNew`); Confirm All passes over them and sets
  them aside (`dismissReason: "auto"`, not learned from), and the sweep sets aside past days' ones. New props keep the organizer's
  email (`org`). Assistant: `set_calendar_suggestion`; `list_inbox` shows `wont_add`. Checked in demo mode at 1280×900 and on an
  emulated iPhone 13 (Sam's calendar, a declined invite and a club calendar dismissed 3 times all marked; flip; Confirm All). Not
  checked on Ian's real calendars: whether Jen's calendar is matched to Jen's person record (`calOwner`, by name) decides the
  default; if not, it is learned after 3 dismissals.
- **Fixed 2026-12-08, newest (owner: "the 'reflect' says 3 but they just keep going"):** Reflect used to refill from every own
  event of the last week with nothing written, so "3" never ran out. Now each day Start the Day and Close the Day each pick up to
  3 prompts once (`MR.dayPrompts`, kept in `meta/morning` `days[d].ref`/`refE`, saved only after meta/morning has loaded); Save,
  Not Now and Don't Ask Again lower the count and it ends. The Inbox shows the first 2 of the morning's picks. Events with no
  Whose set now use the app's guess (`whoseOf`), so someone else's events aren't asked about. Checked in demo mode at 1280×900
  (7 events: Reflect 3 → 2 → 1 → gone). Not checked: on Ian's real data.
- **Built 2026-12-08, newest (owner: "give relative date quick picks when moving dates… drop down from the button, don't open a
  whole modal"):** Pick a Day… now drops a menu from its button (review capsules, selection bar) or from where the row menu, hold
  sheet or swipe was opened: Today, Tomorrow, the day after by name, This Weekend (when later), Next Week (Sunday), In 2 Weeks,
  Next Month (the 1st), each with its date in grey, then Pick a Date (`DT.quickDays`, tested in `src/quickDays.test.ts`). The old
  Move sheet is only a fallback. The missed-close card now reads "Yesterday (Monday) wasn't closed", "From yesterday (Monday)",
  "Rate yesterday (Monday)", "Close yesterday (Monday)" (`relDayName`). Checked in demo mode at 1300×900 and on an emulated
  iPhone 13 (menu opens, a pick moves the task). Not checked: Safari.
- **Built 2026-12-08, newest (owner: "just in principle anything can be attached to anything… the concept of connected items…
  add new linked or connected items"; "the nature of the link"; he picked **Key** over About):** every link, to a person or to
  another item, is **Key** or **Mentioned** (`src/about.ts`: `pairCall`, `setPair`, `BIG`, `WORD`; `iLinkKind`, `setLinkKind` in
  `app.js`). From (`parent`) is always Key. A person on an event with 9+ people is Mentioned by rule; the background AI judge now also
  asks about events and items a long note names only in its body. Story cards leave Mentioned links out (`weak` in `src/digest.ts`).
  All words renamed: Key or Mentioned…, Mentioned (Inbox list), Make It Key, Mark as Mentioned. Holding a person or event chip, or a
  row in Connected, flips it. Every task, event, note and document page ends with one **Connected** section (From, Made from this,
  Key, Mentioned folded) with **+ Add** (new task, note or event made from it, or Link Something I Have…). Assistant:
  `set_link_strength`. Checked in demo mode at 1280×900 and on an emulated iPhone 13: the section, the fold, + Add (a note made
  from the meeting, From and Key), Mark as Mentioned from the row menu, the sheet. Not checked: the real AI's calls on items,
  Safari, the task side panel (it still shows chips, not the section).
- **Built 2026-12-08, newest (owner: "Long press menu should animate smoothly coming up from the bottom"):** on a phone every menu
  sheet (long-press row menu, chip menu, … menu, swipe More) now slides up from the bottom edge with an iOS-like curve (.36 s) while
  its scrim fades in (`sheetup`, the scrim's strength is the registered `--sa`); the long-press menu (`#rowctx`) also slides back
  down when it closes (`closeRowCtx` adds `.out`, drops the id at once and removes it after the animation). Reduced motion: no
  animation. Checked in demo mode on an emulated iPhone 13 (sheet top sampled rising 664 → 279 px, scrim 0 → .32; closing sinks
  then removes). Not checked: Safari on a real phone.
- **Built 2026-12-08, newest (owner: "Sure" to ratings tinting the Year page):** Year in days has a **How Full | How It Went**
  switch in its header (kept per device, `bj_ydmode`). How It Went tints each day rated in Close the Day: Rough and Meh in two
  greys, Good and Great in two light accent shades; unrated days stay plain and lighter. A key (Rough, Meh, Good, Great) and "N days
  rated" sit under the grid, and a square's hover text ends with its rating. Ratings come from the Day note's `rating`, else the
  morning record's `rate` (`MR.yearRatings`, tested). Demo mode now has ~120 rated days (a rough patch five weeks back). Checked in
  demo mode at 1280×900 and on an emulated iPhone 13. Not checked: dark mode by eye, Safari.
- **Built 2026-12-08, newest (owner, from his phone: the event "Ian: Latin 1 (Final Class)" "kept trying to tag in Browne… no obvious
  way for me to remove it"):** the owner's own first name alone no longer tags another person with it (`NM.firstNameCounts`, tested);
  a person or collection taken off an item is remembered and `autoTag` never re-adds it (it ran on every text save, which is why
  the tag came back); holding (or right-clicking) a person, event or collection chip on an item opens Open / Remove from This …,
  with Undo. Checked in demo mode on an emulated iPhone 13 (title "Chris: Latin 1" tags nobody; hold → sheet → Remove; autoTag with
  the full name afterwards doesn't re-add). Not checked: Safari on a real phone. Ian Browne already on his event must be removed once.
- **Built 2026-12-07, newest (owner: "shouldn't this new document also provide an interface to upload a doc? And does it also accept
  drag and drop?"):** + New document opens a New Document sheet (Link box, drop box with Choose a File…, where files are kept)
  instead of the bare link prompt. Files dropped anywhere on the open sheet become documents (page drops on Documents already did).
  Checked in demo mode at 1300×900 (a dropped .txt and a typed link both added) and on an emulated iPhone 13. Not checked: Safari.
- **Built 2026-12-07, newest (owner: "anything that comes into the app… always is processed" and re-read regularly "because the
  app is changing", without extreme token cost):** `src/processing.ts` (`PX`). A new document now goes through full capture
  processing after it is named (`intakeDocs` → `autoProcess`, no card; tasks, events, people, organizations, relationships and
  record updates wait in the Inbox). Processing has a version log (`PROC_LOG`, now v2); the light daily pass (`bgMine`) keys what it
  read by record, text and version, reads new/changed records first, then up to 12 (or 36) records read at an older version, then
  `bgDeep` processes 1 (or 3) documents, sources or long notes in full (up to 36,000 characters), never-processed first. Settings ›
  Sweeps › **Read older things again** (Only new and changed / A little each day / More each day) with a progress line. A document
  processed automatically is a source only when it spans two or more spheres. Checked in demo mode with a stubbed AI: 12 stale
  records re-read, an unprocessed CV processed in full (task and organization in the Inbox, stamped v2, not marked a source),
  setting saved. Not checked: the real AI on Ian's data, how long his backlog takes.
- **Built 2026-12-07 (owner: "the review process should automatically flag something like a CV or any document that
  applies directly to me and offer to make updates in the regular review process"):** naming a document (`aiDocument`, on add
  and on Summarize) now also asks `aboutOwner`; when true, the document is read for Me once in the background
  (`meFromDocAuto`, `doc.meRead`), a toast offers Review, and the suggestions show in Me's Suggested box and in Review › Found in
  your data as "About you: …". Mined facts about any person now also show in that person's Suggested box. The Me button stays
  as the manual way. Already true before this: daily mining and capture processing can suggest updates to the owner. Checked
  in demo mode with a stubbed AI (CV → 2 suggestions, memo → none, second Summarize doesn't re-read). Not checked with the real AI.
- **Built 2026-12-07, newest (owner: "I want the auto save on all pages throughout the app"):** beyond people, organizations and
  collections (PR 175), the **Day note** saves as you write (1 s after typing, on leaving a field, and before the page changes),
  Save reads only what was added since Edit opened, and Cancel restores; an **item's** title, text and summary save 1.2 s after
  typing stops (they used to wait for leaving the field; the full save on leaving still runs autoTag). Dialogs that create or
  decide something keep Save on purpose. Checked in demo mode: note text saved without leaving the field; Day note autosave,
  Cancel and leave-the-page.
- **Built 2026-12-07, newest (owner: could uploading a CV update me?; "yes, please add the Me feature"):** the AI's Known people
  now include the owner (marked as "I/me" and the subject of a CV), so mining and Find More can suggest jobs, schools, dates and
  places for Me; the owner is never tagged from it. **Update from a Document…** on Me and **Update Me from This…** in a
  document's or note's menu read one document (up to 14,000 characters, up to 12 suggestions) and show them in the Find More
  sheet with Add All. Checked in demo mode with a stubbed AI answer (three organizations added; a self tag and a new person
  named like the owner dropped). Not checked with the real AI on a real CV.
- **Built 2026-12-07, newest (owner: "instead of 'done' should be 'save' -- also, can pretty much everything auto-save? some of
  the fields on the ME card don't make sense. Like relationship"):** edit mode on people, organizations and collections now
  **saves as you go** (`edAuto` → `edCommit(false)`, queued in `edQueue`), with a grey "Saved" beside **Cancel / Save** (top bar
  and a card's own Edit). Save closes; Cancel puts the record, ties and household back as they were when Edit opened and removes
  people the edit made for a new relationship. Leaving the page saves the rest. **Me** drops Relationship, Work or personal,
  Family tier and How I know them (edit and page); its Organizations explain what they decide. Checked in demo mode at 1300×900:
  email, a new organization row (one entry after two saves), a new relationship (one tie, one new person), Cancel, card Save.
  Open question to the owner: let processing a CV/document update Me (today the AI never sees the owner as a known person).
- **Built 2026-12-07, newest (owner: adding a profile photo "should offer option to use an existing image"):** a Profile Photo
  sheet with Upload New, photos already tagged with the person, and any other image (searchable); opened from the head photo,
  Edit's Add/Change Photo, and the crop sheet's Choose Another…. Picking tags them on the image, with Undo.
- **Built 2026-12-07, newest (owner feedback on the desktop redesign: per-field Edit, photos too prominent, layout choices,
  view options as quick icons, Events Images button and detail levels):** a person's page is **cards** (About, Contact, Home,
  Work, Key dates, Family, Household, Photos), each with its own pencil (edits just those fields in place) and, on a desktop, a
  grab handle to reorder them; a small photo in the head; a layout switch (cards beside the timeline, or on top). Every list page's
  layout seg (List / Cards / Table / Board…) is now **icon buttons with hover text** beside Filter, and the rest of View is a
  dropdown. Events got a **Cards** gallery with key images, small thumbnails in the list, and a single "Notes under titles" switch.
  Not done here: the same per-card Edit on organization and event pages; the Notes and Documents pages (another thread).
- **Built 2026-12-07 (owner: two people who "work at Hackett, no family" showed as friends; "Where are households
- **Built 2026-12-07, newest (owner: Notes "view options make no sense… notes don't seem to have titles… sweep them all and break
  out titles… just a big block of text"; Documents "boring, just lists"):** Notes and Documents pages redesigned (`src/library.ts`,
  `libView` in `app.js`). Each page's View has one layout row (Notes List · Cards · Timeline; Documents Cards · List · Table, ready
  for the quick view switch from PR 172) and only groupings, sorts and filter pills that fit. Notes list by month with a grey
  preview line; note cards; document cards with a small-page glimpse of the saved text, a type icon (Google Doc, Sheet, PDF, Word,
  Web page…), summary, where and words; a documents table. **Note title sweep** runs by itself after load: passage, empty, "Note" or
  import-cut titles get a local title then a better AI one (12 per call, 30 calls a session); the old title is kept in `retitled`;
  Undo on the toast and Notes › … › Undo Note Titles…; owner-typed titles are now marked `titleBy: "you"` and never touched. Checked
  in demo mode at 1300×900 (all five layouts, View panel, undo) and on an emulated iPhone 13. Not checked: Ian's real notes (how many
  get swept, and the real AI's titles), Safari.
- **Built 2026-12-07, newest (owner: two people who "work at Hackett, no family" showed as friends; "Where are households
  accessed?"):** new people from a note or meeting with a Personal or unknown sphere are now Unsorted (they were filed Friends +
  Personal); a one-time load repair undoes that default where nothing says personal and something says work (old values kept in
  `areaWas`/`tagsWas`). Job titles and "works at" in How I know them say Work; naming one of your own organizations there counts.
  **Households page** `#households` (People › Households, any Household panel's name, Me): every household, Edit (name, town,
  address), Add, Move Out, suggestions, Start one with…. Checked in demo mode at 1300×900 and iPhone 13. Not checked on real data:
  those two records weren't readable from the session, so the cause is the likeliest path in the code, not a confirmed one.
- **Built 2026-12-07 (owner: Work/Personal "should be derivative… depend on the context"; "yes please"):** Work or
  Personal is worked out per link (`src/workPersonal.ts`, `wpOf`): relationship and "How I know them", family, and organizations
  shared with the owner's own (self person's `orgs`; a job says Work, a church says Personal). Both is normal. The person page shows
  it with reasons; the Edit / New person / people review buttons are an override (both off = work it out); the review asks only
  when nothing says. People page filters, groups and sorts use it. Demo self person now works at Gordon College. Checked in demo
  mode at 1300×900. **Then a Me page**: `#me` (Settings menu, first entry) opens your own record titled Me with a line on what
  your organizations decide; you're out of People, the item person picker and the duplicate check; with no self record it asks
  who you are. Checked in demo mode at 1300×900 and on an emulated iPhone 13 (both states). Not checked: real data, where the
  owner's own record may not list his organizations yet, so Work comes mostly from relationships until he adds them on Me.
- **Built 2026-12-07, newest (owner: "a single 'event' type with subtypes… standardize how those are built"; "yes please"):**
  **types and kinds** (`src/kinds.ts`, `KN`). Events have one Kind (Event, Meeting, Call, Appointment, Trip, Gathering, Milestone,
  Visitor) instead of two fields; notes read as Note, Day note or Source note; organization types come from the same list. The kind
  shows in the tile (its own emoji and icon), the page title, a chip that opens a kind menu, Details, the Events page (filter, group,
  table) and list rules. Meeting and Call keep the transcript section; other kinds don't show it. Checked in demo mode at 1300×900
  (chip menu, edit row, Events grouped by kind) and on an emulated iPhone 13. Not checked: older events' `etype` on real data.
- **Built 2026-12-07, newest (owner: "continue with the desktop redesign"; mockups D and E):** People › View › **Cards**, a
  gallery of photo cards with two icon facts and a key-date badge, and a person's page as a **profile** on a desktop 1100+ wide
  (left column: ‹ N of M ›, head card with Email/Call, facts, family; right: photos, Suggested, timeline). Phone unchanged.
- **Built 2026-12-07 (owner: the app is "a lot of text, not a lot of visual distinction… more visual… cards to tap
  through… chips and cards and clear icons that are consistent", desktop first; mockups A–F in project files `visual-desktop/`,
  then "proceed" on building F + C, then A and B):** a desktop **visual language** (`src/visual.ts`, `VZ` in `app.js`): kind tiles
  draw an icon in the kind's colour instead of an emoji (the phone keeps emoji), due and duration are icon chips (accent today, red
  late), a row's Overdue / Moved / Waiting labels are chips, and a wide list page (1000+ wide, not Today) lines up quiet columns:
  duration, avatars, sphere, source icon, due. The item panel has a chip strip under the title (each chip opens that field's menu).
  The **Inbox** has a List · Cards · Review control: fields as chips and the source at the top right of every card; **Cards** is a
  board with a column per source; **Review** is one large card at a time with "N of M", Up next, and keys (Enter, X, E, ← →, Space).
  Checked in demo mode at 1440×900 and 1100×800 (Tasks, the task panel, Today, all three Inbox layouts, dismissing with X shows the
  next card) and on an emulated iPhone 13 (unchanged, no layout control). Not built from the mockups yet: People as cards (D) and
  the person profile layout (E). Not checked: Safari, real data.
- **Changed 2026-12-07, newest (owner: source notes "should still trigger mismatch flags BUT only internally… different Davids
  based on the internal evidence of the note"; "clear in the interface… it's obvious"):** a source's Suggested box now checks its
  people against the notes made from it only (`sourceChecks`): someone a part names but the source doesn't link (Add), and someone
  the source links whom no part names while a part means a namesake (Swap to …, with Undo). The reading is told that one first
  name can be two people in different parts and to decide each from its passage. A source's page has a grey line saying why it's
  treated differently, with Not a Source Note. Checked in demo mode (two Sams) on desktop and iPhone 13. Not checked: the real AI.
- **Built 2026-12-07, newest (owner, screenshot of a Dec 3 work-and-family note flagged "Alex usually appears in personal items":
  "treat this as a source note… with a link back to that source"; "Please switch and proceed"):** **source notes**
  (`src/sourceNotes.ts`, `isSrc`). Day notes are always sources; a long note whose made items sit in two or more spheres is one by a
  no-AI rule; the item menu's Mark as Source Note / Not a Source Note sets it by hand. A source is left out of the person × sphere
  check and Story recaps, its people links are mentions (timeline row reads "Source note"), the About AI skips it, and the
  assistant's search_items leaves it out unless `include_sources`. Its page has Made from this note; what was made from it shows
  From "title" (token, and Made from in Details). New assistant command `set_source`. Checked in demo mode (new demo note `n7`) at
  1300×900 and on an emulated iPhone 13: no flags while a source, Nora and Kate flagged once unmarked, search, timeline row.
  **Processing now does it itself** (second PR): a journal capture, a Day note and a document read with the item menu's new
  **Process as a Source** return `areas`; two or more on a long note (600+ characters), a Day note or a document mark it a source
  (`by: "ai"`), and the reading's notes per sphere (`part: true`, `parent` = the source) wait on the From your note card like any
  other note. A note that reads as one sphere keeps no sphere notes and isn't marked. A processed document is always a source.
  A source's page lists Made from this note, and those items no longer repeat under Linked here. Checked in demo mode with a
  stand-in AI answer (two spheres: marked, two sphere notes and a task; one sphere: not marked, sphere note dropped), desktop and
  iPhone 13. Not checked: the real AI's areas and sphere notes on Ian's notes, Safari.
- **Built 2026-12-07 (owner: a long note that names Jen in passing isn't *about* her; "sure, then proceed" to About /
  Mentions with an AI judgment and a review list):** each person link on an item is About or Just Mentions (`plink`, `src/about.ts`).
  A rule settles the plain cases; long notes naming someone only in the body go to the AI in the background (quick tier, two at a
  time, up to 40 a session, first pass 15 s after opening, then every 5 minutes), and the call is saved. Person timelines treat Just
  Mentions items as mentions (folded in Story, dimmed with It's About Them); item details show a fainter chip and About or
  Mentions…; the Inbox lists the AI's calls (Keep, It's About Them, Keep All). Checked in demo mode with a stand-in AI answer: the
  call is saved, the timeline row, the Inbox list and the sheet. Not checked: the real AI's calls on Ian's notes, Safari, phone.
- **Built 2026-12-07, newest (owner: Digest "as a simple filter isn't quite doing it… I like the idea of collapsing related items";
  mockups in project files `digest-rethink/` approved with "proceed"; he chose AI recaps written once a month):** **Story** replaces
  Digest on timelines (still stored as detail `"digest"`, so saved lenses keep working; Recent uses it). Each month is a chapter with
  a recap line, this month and last open; an event with what is linked to it, what one capture made, and repeats are story cards;
  finished tasks are one line per month. A finished month's recap is asked of the AI in the background (two at a time, quick tier),
  saved in the `st-recaps` views record, and redrawn in place; until then the line is counted. Checked in demo mode at 1300×1000 and
  on an emulated iPhone 13 with a stand-in AI answer: chapters, cards, opening in place, recaps landing. Not checked: the real AI's
  wording, Ian's real data, Safari.
- **Changed 2026-12-07, newest (owner: "yes" to removing the old Review link and to not counting review moves as slips):** the
  sidebar's Review link is gone (Plan the Week is in the box at its foot; the phone's More page keeps a Plan the Week row, since it
  has no box). A move chosen in Start the Day or Close the Day (Today, Tomorrow, Pick a Day, Someday, Move All) settles the task's
  carries (`carryAck`, `mrAck`), so it no longer counts toward Loose ends "moved 3+ times" or the Slipped sweep. Checked in demo
  mode: Move Them All to Today took "Call the plumber" out of Loose ends.
- **Built 2026-12-07, newest (owner: "proceed" on the three left from the day reviews):** **Yesterday not closed** leads Start the
  Day when yesterday was used (started, an intention, or tasks still open from it or before) and not closed: each open task with
  Today, Pick a Day…, Someday, Done, Drop (and Move Them All to Today), Rate and a line about it, then Close Sunday or Skip (with
  Undo); those tasks leave Due today meanwhile (`MR.carryDue`; a Settings › Planning switch). **Rate the day**: Rough, Meh, Good,
  Great in Close the Day (tap again to clear), kept on the Day note as `rating` and shown as "How it went · Great". **Plan the Week**:
  the weekly Review page (`#weekly`) is now titled Plan the Week: Last week first (the seven days with their ratings, tasks done,
  day notes, last week's goals), the existing clean-up steps, then This week (events by day, up to three goals that show on Today's
  Day note all week, `meta/morning.weeks`) and Finish Planning. It is the third row in the sidebar box (Now on Sunday, "Not yet"
  later in a week it was skipped, a tick once done) and leads Today's strip on Sunday when neither day review is due. Checked in
  demo mode at 1280×900 and on an emulated iPhone 13.
- **Built 2026-12-07, newest (owner: "need the review out into the open. Actually, look up Akiflow that does this… other ideas
  from Akiflow and Capacities"; mockups `day-reviews/mockups.png` in project files; he okayed the sidebar box, the Today strip and a
  Day note):** Start the Day and Close the Day now live in a small box at the foot of the sidebar (a tick and the time once done,
  "Now" when due, "5 PM" before the evening; Akiflow keeps its rituals there) and as a strip at the top of Today while one is due
  (what's waiting: events, tasks, new in Inbox, things to reflect on; Start / Close), shrinking to one quiet line otherwise
  ("Started 7:41 AM · Close the Day from 5 PM", "Closed 9:40 PM"). They are no longer repeated in the Review popover, and the
  attention row's "done" check was fixed (it compared a timestamp with a date, so Start the Day stayed offered after it was done).
  **Day note** (after Capacities' daily note): a block at the top of Today, one note per day (`dayNote: true`, titled
  "Sunday, Dec 6, 2026"): the morning intention, what he writes (read-first with Edit; Intention and Notes when editing), and
  Close the Day's "How it went" as its last part (`MR.splitDayNote`/`joinDayNote`, tested), which used to be a separate "How Sunday
  went" note (an old one becomes that day's Day note). Saving new lines processes the note like a capture, so tasks, events and
  people come back as suggestions. The Day summary's counts are one grey line under it. Not built (Ian hasn't decided): a missed
  Close the Day carried into the next morning, Rate the day, Plan the Week. Checked in demo mode at 1280×860 (morning, evening,
  writing and processing, closing the day) and on an emulated iPhone 13. Not checked: real data, Safari.
- **Fixed 2026-12-07, newest (owner, screenshot of Today's "Swept 9h ago · 12 new": "I have done a sweep very recently, why does
  it say last one 12 hours ago? I clicked the sweep button and it (correctly) came back zero"):** the sweep time and count could
  stay old in three ways: the start-up read of the sweep record could land after a sweep and put the older one back; a sweep on
  another device only reached this one when the tab was hidden and shown again (a Mac window behind another app never is); and a
  page left open never recounted "9h ago". Now a record read from the database only wins when newer (`ATN.newerSweep`, tested),
  the sweep record is watched live and re-read when the window gets focus, and every Sweeps line repaints in place (`paintSweep`)
  after a sweep and once a minute, even while render() waits for a text box. Checked in demo mode at 1300×900: a sweep while a
  text box had focus, an older record arriving later (ignored), a newer one from "another device" (shown). Not reproducible live
  from the cloud: which of the three Ian hit is a guess.
- **Built 2026-12-07, newest (owner: "what does 'start a household' do? does it override location… automatically connect with
  spouses/kids? should suggest but also have different households if needed, e.g. divorce, adult kids living elsewhere"; he chose
  "Build as proposed"):** Start a Household now lists who probably lives there as switches (spouse or partner, minor children and
  anyone at the same address on; grown children, exes and people who live elsewhere off), plus Someone else, Lives in and Address;
  the household gets a name like "The Hales". The owner's own household is suggested once (Make Your Household / Choose…). Each
  member's page has a Household panel with members, Add someone and Move Out…; Move Out asks who they live with now, where, and who
  goes too, and a divorce suggestion opens it. Nobody is moved automatically. Every step has Undo. Demo data has an owner record
  (Chris Hale). Checked in demo mode at 1440×900 and on an emulated iPhone 13: the suggestion, the sheet, Kate moving out with Nora,
  Theo moving in with Raj, Dan moving out and Undo, Add someone, and Start a Household from Edit.
- **Fixed 2026-12-07, newest (owner, screenshot of This week headed "Sunday, Nov 1", "Tuesday, Nov 17": "odd to have them sorted
  that way or group that way"):** This week and Next week grouped by the day a task was first logged. They now group by the day it
  is due (Yesterday, Today, Tomorrow, Wednesday…), then a "This week" / "December" group for week or month due dates (sorted after
  the days they cover, `DT.dueGroupOrder`, tested), then "Started, due later" for a task started earlier but due after the week.
  Other task lists checked: Next actions and Someday by sphere, Waiting by person, Due today, Priorities and Overdue ungrouped,
  all sorted by due day. Checked in demo mode on an emulated iPhone 13 with two added tasks like the screenshot's. A group the owner
  picked by hand in View still wins over the default.
- **Built 2026-12-07, newest (owner, with a screenshot of the person editor: "didn't let me add a new person here. make sure that all
  drop-downs are quick filtering and allow quick adds. no need to include add and edit"):** every text box that offers a list (a
  relationship's person, Add Relationship, Add to family, organizations and their relationship, organization type, key date labels,
  image source, merge names, "Someone else…" in a capture's name check, and the filters on lists and Events) now shows the app's own
  menu (`src/combo.ts`, tested): best matches first as you type, and where a new entry makes sense a last row "＋ Add new person
  “Dan Lassen”". Add to family and "Someone else…" now create the person when the name is new (relationships and organizations already
  did on Done). Pop-ups with five or more choices already filtered on a desktop; on a phone they now open the same filter menu instead
  of the iPhone wheel, kept on screen. The sphere pop-up's New and Edit links are gone: typing a new name offers "Add new sphere", which
  opens the new-sphere sheet with the name filled in. Checked in demo mode at 1440×1000 (a new spouse Dan Lassen saved as a person
  with the tie; an Events person filter; a new sphere from the pop-up) and on an emulated iPhone 13 (Add Relationship with a new name,
  the role pop-up, Add to family with a new name). Not checked: Safari on a real iPhone (taking the tap before the wheel opens).
- **Built 2026-12-07, newest (owner: "I really like the suggestions at the top of person records. Think about incorporating that
  throughout the app… Events, tasks, docs"; mockups shown, he chose "skipped ones plus a few new rules"):** a **Suggested box** at
  the top of every task, event, note and document (the side panel, the full page and the phone sheet), person and organization.
  It gathers what already waits about that record (Inbox proposals aimed at it: updates read from notes, a document's people and
  tags, event moves; and every review sweep row about it: slipped tasks, wrong person, links, possibly sensitive, things the daily
  scan found) and adds four rules with no AI call (`src/recSuggest.ts`, tested): a loose-end task (Someday, Next Week, Drop, or Do
  Today when only overdue), known people named in it but not linked, photos taken during an event that are attached to nothing
  (with thumbnails), and How did it go? on an event in the last two weeks with nothing written. Up to three show, the rest behind
  "N More". Answering runs the same code as the Inbox or Review, with Undo where those have it. Not Now hides one for 30 days,
  Not Right for good; a person taken off an item is never suggested back onto it. Assistant: `get_suggestions`,
  `answer_suggestion`. Checked in demo mode at 1440×1000 and on an emulated iPhone 13: Add a named person, Attach 4 photos, a line
  on a past event, Not Now on a loose end, Update It on an Inbox update (task done, proposal accepted), Remove Priya from a
  wrong-person row (not suggested back), both assistant commands through the real bridge. Not checked: real data, Safari.
- **Fixed 2026-12-07, newest (owner's notes on Jennifer's person timeline):** a folded line's chevron missed clicks (every button
  shrinks 3% when pressed, so on a full-width line the chevron slid out from under the pointer; folded lines no longer shrink);
  folded lines open at once (their rows are drawn hidden, no page redraw) and say what they hold ("3 tasks done" then the titles);
  the Digest gathers a month's finished tasks into one line, even across This week and Last week; a Someday task dated later sits
  under Coming up (it was filed under a second "Last week"); the same note or event saved twice shows once with "2 copies · Merge";
  a mention says "Mentioned, not linked · Link" instead of a bare chain icon; Back and Forward return to where each page was
  scrolled (per history entry, kept for the session). Checked in demo mode at 1400×1000 and on an emulated iPhone 13. Not checked:
  Safari, the owner's real data (the doubled Family Furniture note is two saved copies; what saved it twice is not traced).
- **Fixed 2026-12-06, newest (owner: "I moved this John Rodgers item to tomorrow but it stayed on the page"):** on Review's
  Loose ends, Tomorrow, This Week, Next Week, Pick a Date and Do Today left a task that had been moved 3+ times on the list,
  because re-dating adds one more carry. Any choice made on a Review row now settles the carries so far (`carryAck`, as the
  Migrated 3+ times triage already did); Undo puts it back. Checked in demo mode at 1440×1000: the row stayed before the fix
  and leaves after Tomorrow and Do Today, and Undo brings it back.
- **Fixed 2026-12-06, newest (owner's Database migrations run #9 failed after 12 s; the app's Send a Test said "push failed"):**
  the live workflow had never succeeded. Its access token is fine-grained, so reading the pooler settings returned 403; it now
  falls back to the project's region and tries the aws-0 and aws-1 pooler clusters with the database password. `apply` on a
  database with the app's tables but no migration history now records the three hand-pasted migrations first (what `baseline`
  does), so one `apply` run sets everything up. Not checked against the live project from here (no database password in a
  session); the owner's next `apply` run is the test. Until it succeeds, notifications can't be turned on (no `push_subs` table).
- **Built 2026-12-06, newest (owner: "could be used as a full-fledged Reminders app… notifications on mobile… badges… lock screen…
  and also on the web desktop version"; then a daily morning-review notification "and what time would you like to be notified",
  and an evening Close the Day one):** **push notifications.** Settings › **Notifications…** turns them on per device, sets the
  **Morning review** (default 7:30 AM) and **Close the Day** (default 8 PM) times (synced), the **count on the app icon** (open
  tasks overdue or due today), sends a test and lists every device. A task can have a **reminder** (`remindAt`, one moment in ms):
  Remind Me… in the row menu (and the phone's hold sheet), a Reminder row in the editor (In 1 Hour, This Evening, Tomorrow Morning,
  Due Day Morning, or any day and time), a quiet bell pill on the row, a Reminder line in the details, and `set_reminder` for the
  Assistant. A reminder notification has Done and Snooze 1 Hour on a Mac (iPhone shows no buttons); Done on a repeating task opens
  the app to complete it there. Morning and evening taps open `/?open=morning-review` and `/?open=close-the-day` (the morning review
  thread's pages, `window.tabulaMorning`). Server: `supabase/functions/push` (VAPID keys made on its first run and kept in
  `push_config`, no secrets to add), called every minute by pg_cron; tables `push_subs`, `push_sent`, `push_config` (migration
  `20261206200000_push.sql`). Checked: tests for the timing, badge, keys and signed buttons; the encryption decrypted by an
  independent library (http_ece) with the VAPID signature verified; the service worker's push and button handling run against
  stand-ins; demo mode at 1280×900 and on an emulated iPhone 13 (row menu, sheet, pill, details, editor, Settings). Not checked:
  real Apple or Google push delivery, a real iPhone. **Owner steps:** run Actions › Database migrations › `apply` once (functions
  deploy on merge); then on the iPhone open the app from the Home Screen and turn it on in Settings › Notifications.
- **Built 2026-12-06, newest (owner: a morning review that is "basically the sweep for the day… more curated… like the bullet
  journal set up for the day", with priorities, intentions and prompts to reflect on recent things; mockups approved; plan
  `docs/product/plan-morning-review.md`):** **Start the Day** (`#morning`, `src/morning.ts`): runs the sweep when opened (if over two
  hours old), then Today's events, tasks due, New to bring in (compact ✓ / ✕ rows grouped by kind, Confirm All), Top N for today
  (pick from suggestions or add one), an intention line, and up to three **reflection prompts** (a pattern like "Bagels with Sam,
  the last 3 Sundays", then recent events and finished priorities with nothing written; answers go into the item's notes or a new
  linked note, names of known people get linked). Settings › Planning… switches sections off and sets where prompts show (Start
  the Day, Inbox, both, off). Opens from Today's attention tile (mornings), Today's More menu, the assistant, and
  `/?open=morning-review` (the reminders thread's notification, `window.tabulaMorning.open()`). Checked in demo mode at 1440×1000
  and on an emulated iPhone 13: answering a pattern and an event prompt, Not Now, picking and adding priorities, intention,
  confirming a proposal, Start the Day, prompts in the Inbox, switching a section off. Not checked: real data, Safari, the real sweep.
  **Close the Day** (`#evening`, same page, Start · Close at the top; owner chose one page with two modes): how the intention went,
  done today, each open task with Done / Tomorrow / Pick a Day… / Someday / Drop and Move the Rest to Tomorrow, reflection on
  today, tomorrow after a fresh sweep (events, tasks, new proposals, Top N for tomorrow, the assistant for changes), then Close the
  Day saves "How Sunday went" as a note and opens tomorrow. Offered on Today from 5 PM; `/?open=close-the-day` for the evening
  notification. Checked in demo mode at 1440×1000 and on an emulated iPhone 13: rating the intention, a line, moving and finishing
  tasks, Close the Day and its note. Not checked: real data, Safari, the real sweep of tomorrow.
- **Built 2026-12-06, newest (coordinator, from the owner's go-ahead: "start on… more assistant commands"):** the Assistant can now
  pin and unpin anything to the sidebar (`pin_to_sidebar`: an item, person, organization, tag or collection, or a page such as
  Priorities), list the sidebar (`list_sidebar`), save a view from settings or from the open list (`save_view`), open and remove one
  (`open_view`, `remove_view`), run Find More on a person, organization, event or collection (`find_more`, says how many suggestions
  wait), read a meeting's summary and transcript (`get_meeting`), write or rewrite its summary in any of the six formats
  (`summarize_meeting`), and attach a transcript, pulling action items to the Inbox (`add_meeting_transcript`; the owner still checks
  the "Check this before I create anything" sheet). All undoable where they change data; still under the function's 80-tool limit.
  **Bug fixed on the way:** on that check sheet, picking a sphere or a person redrew it and left every button dead (Continue did
  nothing), so a transcript or import whose sphere was "not sure" could never be continued. Checked in demo mode (iPhone 13 and
  1440×900, through the real bridge): every new command, Undo, the view opening with 7 rows, the check sheet continuing after a sphere
  pick. Not checked: the real AI's summaries (demo echoes), Safari.
- **Built 2026-12-06, newest (owner: "the processing should always be looking for any kind of updates from notes to any kind
  of object in the data"):** processing a capture or note now also finds **updates to records already in the app**: a person's new
  job or title (the old one gets an end date), leaving a job, a new email, phone, address, name (the old name is kept as "also
  appears as") or preferred name, news worth keeping (a dated line in their notes); an organization's new name (people's rows
  follow), type or news; a task that is done, no longer needed or due another day, or news on it; news on an event. The reader gets
  the open tasks list (ids) beside the events, and `src/updates.ts` (tested) checks what it returns, drops anything that changes
  nothing, and words it. Each becomes a proposal (`kind: "upd"`): on the From your note card under **Updates to what you have**
  (✕ Skip / ✓ Update it, Undo, included in Accept All and Undo All) and in the Inbox under Suggested changes (Confirm with Undo,
  Dismiss). The daily background reading of notes finds them too and files them in the Inbox ("Found in a note …"). Every Yes and
  No goes into `aiLessons`, so later readings suggest less of what the owner turns down; a No is never suggested again.
  Relationships, births, deaths and where someone lives stay in Family and life; an event moving stays a move. Also fixed: a capture
  that held only relationships or life facts (no tasks or events) was treated as empty when processed again. Checked in demo mode
  on an emulated iPhone 13 and at 1280×900: a capture giving a new job, a new email and a done task, Accept All, Undo All; background
  updates in the Inbox, Confirm with Undo, Dismiss teaching the lessons, no repeat; a job change at a second organization, an org
  rename and a note line, each undone. Not checked: the real AI's readings (demo has a stand-in), Safari.
- **Built 2026-12-06, newest (owner: "birthdays, anniversaries, any kind of memorial date… key dates better part of person records"):**
  Today has a **Key dates** block after Events: birthdays (from Born), wedding anniversaries (a current spouse or partner tie's
  Married date, one line for the couple), anniversaries of a death, and each person's own **Key Dates** (a new section in a person's
  Edit: label with suggestions, calendar picker). A day looks two weeks ahead, a week shows its days; "Today" in the accent, other days
  grey; "turns 12", "14 years"; hidden when empty; month-only dates show as "This month". The picker for Born and key dates has
  **Year Unknown**, stored as `--MM-DD`, and the AI's readings of notes can return a birthday that way (merged into a stored year).
  The person page lists their key dates. Assistant: `upcoming_key_dates`, `set_key_date`; `get_person` includes key dates. Logic in
  `src/keyDates.ts` (tested). Checked in demo mode at 1440×1000 and an emulated iPhone 13: the block, clicking a name, adding a
  no-year Memorial and a no-year birthday and saving. Not checked: Safari, real data, the real AI returning `--MM-DD`.
- **Built 2026-12-06, newest (roadmap Phase 4, owner: "You can start on the off-line"):** the app now **works offline**. Every
  collection it loads is kept on the device (IndexedDB, per account, removed on sign-out); with no connection, or one that doesn't
  answer in 8 seconds, it opens that copy. Saves and deletes made offline wait in an outbox on the device and are sent when the
  connection is back (on the browser's online event, on start, and every 30 seconds while anything waits), through the same version
  check and merge as any save, so edits made on another device meanwhile are kept. A quiet pill says "Offline · 3 changes waiting",
  then "Syncing…", and a toast says "Back online. 3 changes synced." The app also opens offline after its sign-in token has run out
  (the stored session is used until it can be refreshed). The service worker now really keeps the app's files from the first visit
  (it missed module scripts because of `Vary: Origin`). Checked in a production build in Chromium (emulated iPhone 13) against a
  stand-in database: load online, cut the connection, reload (shell and data from the device), tick and rename tasks, reload again
  offline (edits kept), reconnect (both sent, toast shown). Not checked: Safari on a real iPhone in Airplane Mode, real data.
  Images and attachments, the AI, Google and Trash still need the connection.
- **Started 2026-12-06, newest (owner agreed to "splitting the giant file"):** `public/legacy/app.js` is being moved into typed,
  tested modules one slice at a time, with no change in behaviour. Done so far: clock times in titles and same-event matching
  (`src/eventTime.ts`, #132), day strings and basic helpers (`src/basics.ts`, #133), rough dates (`src/roughDates.ts`, #135),
  `parseWhen` (`src/when.ts`, #139), the "is this really a name" checks (`src/names.ts`, #140), a list's filters and rules
  (`src/rules.ts`, #142), and the local capture reading in `smartParse` (task, event or note and why; `src/captureKind.ts`). Each
  slice was compared with the old code on thousands of random inputs before the old copy was deleted; for `smartParse` the app's own
  results were also compared before and after (identical). Demo mode was opened on every page at desktop and phone size with no
  errors. Next candidates: `fieldVals` and `sortItems` (need tags, people and lists passed in), `findPeople` with its state passed in.
- **Changed 2026-12-06, newest (owner: "'how it ended' is not the right name… 'current status'? and make 'still together' just
  'married'… only makes sense for spousal relationships"):** the relationship sheet and edit rows say **Current status** with
  Married (Together for a partner), Divorced, Separated, Widowed, Ended, shown only for a spouse or partner; switching to another
  kind hides it and clears it on save. The sheet's Since and Until use the calendar date picker. Checked in demo mode at 1440×900
  and on an emulated iPhone 13.
- **Built 2026-12-06, newest (owner, from his phone: long press a task or event "should bring up options… reschedule it, especially
  if it's marked overdue"; "On this swipe menu, I clicked more and nothing happened"; "what does move on mean?"):** **More** in a row's
  swipe buttons opened the row menu, and the phone's "a tap outside closes menus" listener shut it in the same click; fixed (the swipe
  button's click stops there, that listener skips swipe trays, and on a phone a tap outside the row menu only closes it). **Hold** on
  a task, note or event row, or an event block on a calendar, now opens the row menu as an iOS action sheet: the item's name, Open,
  then for an open task Move to Today, Tomorrow, Next Week, Pick a Day…, Priority, lists, Tag, Pin, Convert, Done, Drop, Archive.
  A tag or Inbox row opens its … menu. The finger's lift is not taken as a tap. **Move On** is gone as a word: the swipe and hover
  button says where the task goes (Today when overdue, Tomorrow, Next Day, This/Next Week or Month), Settings lists it as Move
  Forward, and its toast says "Moved to". Checked in demo mode on an emulated iPhone 13: swipe More opens the sheet, a tap outside
  only closes it, hold on a task and on an event, Move to Tomorrow from the sheet. Not checked: Safari on a real iPhone (no WebKit
  here), hold on a calendar event block.
- **Fixed 2026-12-06 (owner, on a capture "Two tasks:\n- Send AC/DC photos to Lisa Crowell\n- Send AC/DC photos to the
- **Fixed 2026-12-06, newest (owner, on Inbox cards: the double arrow did nothing, Confirm a button but Dismiss a tiny icon, the
  clock unclear; "what's the date range for the sweeper?"; "Rich vacation" kept coming back after Never Suggest This Again):**
  - Card actions: **Confirm ✓ and Dismiss ✕** are a matching pair, one tap each (44 pt on a phone); **…** holds Already Done, Add to
    Something I Have… (was Merge Into), Dismiss with a reason and Never Suggest This Again. Snooze is gone from Inbox cards and
    from the Inbox swipe actions. Merge Into never worked: its action name `pmerge` was caught first by the people-merge case.
  - Never Suggest This Again was only checked by the AI reader; the calendar pull ignored it, and a plain Dismiss only blocked the
    same day, so a multi-day event came back each day. The pull now skips ignored titles (and, since PR 119, anything from the same
    Google event), and Never Suggest also dismisses other waiting cards with that title.
  - A sweep reads **today's and tomorrow's** calendars (unchanged); the Calendar group and the sweep button now say so.
  Checked in demo mode on an emulated iPhone 13 and at 1200×900: the pair is 44×44 each, … opens the menu, Add to Something I
  Have opens the merge sheet, Never Suggest then a sweep keeps the card away. Not checked: real data, Safari.
- **Fixed 2026-12-06, newest (owner: the Inbox offered "Ian: AC/DC Tribute Photography" from the Family calendar at 8 PM, "why did
  it pick up this event again? It was already on my events" as "Photograph AC/DC show at the Larcom"):** the calendar pull matched
  only titles, and those two share just "AC/DC". It now also skips an event when anything was ever made from the same Google event
  (its link, on any day, deleted or dismissed included), or when an event or proposal that day starts at the same time and shares a
  distinctive word ("photograph"/"photography" count as one; words like meeting, call, lunch don't count; all-day needs two). Logic in
  `src/calMatch.ts` (tested); demo mode now has a stand-in Family calendar. Checked in demo mode: a sweep skipped a retitled choir
  rehearsal and a retitled proposal and offered only the new event. Not checked: real Google data. The stray proposal already in his
  Inbox stays until dismissed.
- **Fixed 2026-12-06, newest (owner: "the sweep always says one day"):** the sweep saved its time only after every step
  finished, and a step that failed (an event save in Mine / others', duplicates) or a connector call that never answered stopped
  it first; a stalled calendar call also left the app busy for good. Now each step is guarded, calendars and mail give up after
  90 seconds, Set up day always clears busy, and the sweep's toast names what it skipped (and says if its time couldn't be saved).
  During a sweep the app no longer jumps to the Inbox after today's calendar; it goes there at the end if anything is new.
  Checked in demo mode, normally and with a calendar call that never answers (clock fast-forwarded). Not checked: the owner's
  real sweep; the cause on his phone was not confirmed from his data.
- **Built 2026-12-06, newest (owner: "add family as another filter at top of people… immediate family and extended… drag and
  drop"; "a lot of dead space. Add more info"; birthday "an actual calendar picker but allow quick move by year… just year or
  month/year"; date of death less prominent):** People has a **Family** filter (Immediate and Extended, worked out from
  relationships by `TI.familyTiers`; `fam` on a person overrides). Its list has an All · Immediate · Extended segment, an Add to
  family field and an Immediate | Extended | ✕ control per row; its board has Immediate, Extended and Not family columns to drag
  between. Edit › About has a Family select. Wide People rows show Lives in, Born, how they fit the family and an email or phone;
  the table gained Lives in. Every date in edit mode (born, died, organization and relationship spans) is now a calendar picker:
  « ‹ year › », months, then days, each optional. Date of Death moved behind a More menu. Checked in demo mode at 1440×900 and on
  an emulated iPhone 13: filter, segment, drag to another column, picker to a full date and back to month and year, saving.
  Not checked: Safari, a real phone's long-press drag.
- **Fixed 2026-12-06, newest (owner, on a capture "Two tasks:\n- Send AC/DC photos to Lisa Crowell\n- Send AC/DC photos to the
  band": "this should have been processed to two separate tasks"):** with the Task type picked, a capture skips the AI and was
  added as one task, titled "Two tasks:" with the list in its notes. Now a capture that is a list (bullets, numbers, check boxes,
  or short lines under a lead ending in a colon; `listItems` in `src/titles.ts`, tested) becomes one item per line in every path:
  Task or Event picked (each added at once, "Added 2 tasks…" with Undo), and Auto, where it no longer counts as a journal entry and
  the AI is told a list is one output per line; if the reading still folds lines together, the line-by-line reading stands in. A
  lead like "Two tasks:" is dropped; one that says something ("For the AC/DC show:") goes in each item's notes. A Note keeps its
  list. The New capture preview shows one line per item. An existing open task whose notes are such a list shows **Split into N
  Tasks** under its notes (and in its … menu): each keeps the sphere, due day, list and tags, names only the people its own line
  names, and the old task is archived (Undo). Checked in demo mode at 1280×900 and on an emulated iPhone 13: Task pill, Auto pill
  (From your note card shows two tasks), splitting an existing task and Undo. Not checked: the real AI's reading, Safari.
- **Built 2026-12-06, newest (owner: "provide context/rationale/additional info for merges. but nicely formatted."):** each entry under
  People › Possible duplicates now says why it matched (same full name, or a lone first name with one full-name match), which record
  is kept and why, shows both records side by side (only rows either has), flags a differing email, phone, birthday or organization
  in orange with a "Check first" line, and says what merging moves. Logic in `src/personDupes.ts` (tested); `dupHtml` in `app.js`
  draws it. Merging also now fills in organizations and type on the kept record. Demo has two duplicates (Dan, a second Priya Shah).
  Checked in demo mode at 1280×900 and an emulated iPhone 13. Not checked: Safari, real data.
- **Built 2026-12-06, newest (owner: "show editable information as nicely formatted text (with 'more' for long text fields) with
  an easy ability to switch into editing mode… throughout the app"):** an item's details (the task side panel, Details beside a
  note, event or document page, expanded rows) now read as text: dates written out, chips for tags, people and links, empty optional
  fields left out, notes rendered and clamped with More. Each section heading has an Edit pencil, and clicking the title edits it;
  edit mode is the old fields under an Editing · Done bar. Untitled items open in edit mode. A tag's settings and an image's page
  work the same way. People, organizations and collections already had read and Edit modes; the person page's new relationship
  rows are the relationships thread's work. Checked in demo mode at 1440×1000 (light and dark) and on an emulated iPhone 13: task
  panel read and edit, editing the title and notes then Done, More and Less on long notes, note and event Details, tag settings,
  image page. Not checked: Safari, a real phone.
- **Built 2026-12-06, newest (owner: "relationships among contacts, with suggestions… a full CRM"; dates for divorces, applied from
  what notes say; birth and death dates and a biography; mockups approved; plan `docs/product/plan-relationships.md`):**
  relationships between people are their own records (`ties`: spouse, partner, parent, sibling, grandparent, relative, friend,
  colleague, neighbor, other; start, end and how it ended), and **households** hold a shared town and address. A person page shows
  Born or Lived, Biography and Lives in (with the household), then **Family and relationships** grouped by role with dates and up to
  three suggestions. Edit has + Birthday, + Biography, Date of Death under More, a Family and Relationships section (rows like
  Organizations) and a Home section. Suggestions come from rules (`src/ties.ts`, tested): a spouse's children, siblings, a spouse's
  town, a child's home, who moved out after a divorce, widowed on a death, same last name. They show on the person page and in
  Review › **Suggested relationships**, which also lists what the background reading of notes found (relationships, birth and
  death dates). The From your note card has a **Family and life** group: "Lisa and Dan Moss finalized the divorce in March, she moved
  to Salem" ends their stored marriage (Mar 2026, divorced) and moves her out of their household. Merging people carries ties and
  households. Assistant: `set_relationship`, `remove_relationship`; `get_person` includes them. Checked in demo mode at 1440×900
  and on an emulated iPhone 13: Kate's page and a suggestion added with Undo, the Review sheet (six kinds), the divorce capture end
  to end, edit mode adding a relationship. Not checked: the real AI's readings of notes (demo has a stand-in), Safari, real data.
- **Built 2026-12-06, newest (owner: "Do for all!", after the From your note sheet was rebuilt the iOS way, PR 122):** every sheet now
  opens in the iOS layout: grouped grey background, a nav bar (Cancel · title · Save/Done, or a grey ×), forms as inset groups (label
  left, field right; text boxes under their label; check boxes as switches; radio choices with a ✓), lists as inset groups, help as
  footnotes, other actions in one bottom row. `src/sheet.ts` reshapes the markup when a sheet opens (`planNav` tested); Capture, Ask and
  From your note are left as they are. Checked in demo mode on an emulated iPhone 13 and at 1440×900 across 20 sheets (Planning, New
  person, New tag, Edit, Edit proposal, Migrate, Move tasks, Merge people, Merge pickers, Add to collection, Fields, View options, Go
  to, Drafts, Assistant, Shared photos…). Not checked: Safari on a real iPhone; sheets that only open with real data (sweeps, Find
  more, Look up in Google, transcripts), which use the same markup.
- **Redesigned 2026-12-06, newest (owner, on the From your note sheet: "I like the functionality but not the layout… not an Apple
  design"):** the sheet is now laid out like an iOS sheet: Undo All · From your note · Done as a navigation bar, the note and its
  status centred under it, one inset group per kind on the grouped grey background, rows with ✕ Skip and + Add round buttons (Undo once
  added), a Messages-style field to revise, Accept All as the one full-width button only while something waits, and a Settings-style
  group with Open Note, Process Again and For Next Time. Same functions; only `capCardHtml` and its CSS changed. Checked in demo mode
  on an emulated iPhone 13 and at 1440×900 (pending and added states). Not checked: Safari on a real iPhone, a card with people and
  event moves (built from the same row).
- **Built 2026-12-06, newest (owner: "images and docs and anything else need tags and spheres"):** documents already had a sphere
  and tags (they are items); **images** now have them too. Each image has exactly one sphere: its own once picked, otherwise the
  sphere of the item it's attached to (else the default), so it follows its item until the owner chooses. The image page and the
  image viewer have the same Tags row as an item (sphere chip, tags with ×, + Tag… with the same picker and rules); "Match the
  Attached Item" drops an own sphere. Library › Images filters and groups by Sphere and Tag, and search reads tag names. A tag,
  collection or sphere page shows its images as a quiet **Images** strip above the rows, run through the page's lens, search,
  filters and rules (Everything shows them, Notes doesn't; "images" is a lens kind, Describe a View knows it); the header counts
  them. After the AI describes an image it picks a sphere and existing tags from the description; a suggestion waits on the image
  ("Suggested Garden · Add · Not These"), never filed by itself, and Not These stops it suggesting those again for that image.
  "Suggest with AI" asks for an untagged image that has a description. Assistant: `search_images`, `tag_image`, `untag_image`.
  Logic in `src/imageTags.ts` (tested). Checked in demo mode at 1440×900 and on an emulated iPhone 13: Garden's page strip (2,
  hidden by the Notes lens), Images filters and Sphere grouping, a suggestion added, sphere changed and a tag removed, an attached
  image following its event. Captures are left out on purpose: they are raw input; what they become carries spheres and tags.
  Not checked: the real AI's picks on real descriptions, Safari.
- **Fixed and built 2026-12-06, newest (owner, from his iPhone: the More sheet "doesn't swipe down. Ensure all sheets do"; "I have
  to double tap items to open or complete them on mobile"; "add display option here and anywhere tasks are shown to keep completed
  tasks where they are, hide them, or move to bottom (of their section)"):** **Double tap**: each row has a hover bar that a `(hover:none)`
  rule was meant to hide on touch, but `.it:hover .ac` is more specific, so on iPhone the first tap showed the bar and Safari treated
  it as a hover, waiting for a second tap. Every hover reveal is now inside `@media (hover:hover)`, and mention hover cards start
  only for a mouse. **Sheets**: the drag-down code waited 8 px before claiming a downward drag, so Safari could hand the drag to the
  page behind (a menu sheet has no full-screen backdrop of its own); it now claims a downward move at once, sheets don't pass a
  drag on to the page (`overscroll-behavior: contain`), and a drag already past the line still closes if Safari cancels the touch.
  **Completed tasks**: More (…) on any page with tasks has Keep Completed Tasks in Place, Move Completed Tasks to Bottom (of each
  section) and Hide Completed Tasks, one choice synced to every device (`src/doneTasks.ts`, tested; also the
  `show_completed_tasks` command). It replaces Today's "Done at bottom" button. Checked in demo mode on an emulated iPhone 13: all
  three modes on Today, a person page and the Done tab (never hidden); single taps open and complete rows; the More sheet, the
  inspector and modal sheets close by dragging. Not checked: Safari on a real iPhone (no WebKit here), so the double-tap and
  sheet fixes rest on the cause found in the code.
- **Built 2026-12-06, newest (owner: "add an icon for 'sensitive' and make it easy to mark/unmark… not sure why this note was tagged
  sensitive"; then "the review process should tell me if it suggests marking something sensitive, with rationale and allow yes/no and
  even a response for why"):** the note was hidden because capture processing hid any note matching one word on a list ("laid off").
  That is gone: the app never hides an item by itself. Review › **Possibly sensitive** suggests instead, quoting the words and the
  sentence, with Yes, No and a Why? box; a No stops those words being suggested (kept in `meta/maint` as `sensLearn`). Notes hidden
  automatically before come back there as "hidden automatically, never asked" (No unhides). Sensitive now shows a lock icon (no
  emoji), a Sensitive token on the open page that unmarks with one click, and a Sensitive toggle in Details; all with Undo. Logic
  in `src/sensitive.ts` (tested). Checked in demo mode at 1440×900 and on an emulated iPhone 13: the auto-hidden note and a money
  note in Review, No with a reason unhid and taught "laid off", the Details toggle marked a note. Not checked: Safari, real data.
- **Fixed 2026-12-06, newest (owner: the "Sweep" alert in Needs your attention only opened the Sweeps page, and he had swept
  more recently):** the Sweep tile is gone from Needs your attention. Instead the refresh button on the Sweeps line turns orange
  when the last sweep is over a day old (or never ran); tapping it sweeps, as before (`sweepDue` in `src/attention.ts`). The last
  sweep time was read only when the app loaded, so a sweep on the phone didn't reach an open Mac tab: it is now re-read whenever
  the app comes back into view. Checked in demo mode: no tile, orange button, tap sweeps and it turns grey.
- **Built 2026-12-06, newest (owner: "drag and drop anything into the app to capture it… reject anything large, resize to small if an
  image, and upload to Google Docs for storage"; then yes to keeping Drive originals):** drop anything outside an item: a file becomes a
  document, a picture is shrunk to 1280 px, kept in the app and the Shared photos sheet asks where it goes, dragged words open New capture
  filled in, a link is a document as before. Dropped on an item, a picture joins its images and any other file attaches to it. With My
  Google Drive on, files go to Drive up to 500 MB (over 10 MB the browser sends them straight to Drive through a resumable upload the
  `google` function starts), and each picture added from the computer also sends its full-size original to Drive in the background
  (Original in Drive on the image). The app's storage stays at 25 MB; folders, empty files and pictures over 50 MB are refused in one
  toast. Logic in `src/drop.ts` (tested). Checked in demo mode at 1440×900 and on an emulated iPhone 13: a photo (sheet, 1280 px,
  original linked), a text file (a Drive document), a 30 MB file (kept without its text; refused with Store in the app), dragged words,
  a PDF on a task row. Not checked: the resumable upload against real Drive (CORS on Google's upload address), Safari's drag data.
- **Built 2026-12-06 (owner: "look at all my photos from the last month and pull in one shot per event or per day… ways
  to tell it what to do or review the photos… which events… which people"):** **Photos to sort**, a review sheet for a pile of
  photos. Two ways in: Data › **Import from Photos…** (the phone's photo picker; only kept photos are uploaded, at 1280 px), or a
  Shortcut that finds a month of photos and sends them to `capture-in` with `import: true` (they wait in the Inbox under Photos to
  sort). The sheet groups by day or by the event each was taken during, keeps One a Day, One per Event, Two a Day or All (best =
  most detailed non-screenshot, two spread an hour apart), Skip screenshots, Only days with events; tap a photo to keep or drop it;
  each group goes to its event or Just the day, with Find for any item or person to tag. Add keeps the picks and removes the rest
  (after a confirm). Logic in `src/photoPick.ts` (tested). Checked in demo mode on an emulated iPhone 13: a seeded Shortcut pile
  (7 photos, two days: grouped, rules, Find, a person tag, Add attached two to Coffee with Sam and removed four) and the picker with
  four real JPEGs with EXIF dates. Not checked: the iPhone picker's EXIF on a real phone (if Safari strips the date, photos group
  under the day picked), a real Shortcut run of hundreds of photos.
- **Built 2026-12-06 (owner: "share images directly to events and other objects… directly from photos… resize much
  smaller"):** a second Shortcut sends photos from the Photos app, resized to 1280 px JPEG, to `capture-in`, which stores them
  with `place: "ask"`. When the app opens, a **Shared photos** sheet shows them by the day they were taken, suggests that day's
  events, tasks and notes, and has Find for any item or person; a tap attaches them (or tags the person), with Undo; Keep in Images
  or × for later. Every image now keeps `taken` (and `lat`/`lng` when recorded) from its EXIF, read before shrinking
  (`src/exif.ts`, tested), so the calendar thread can place photos on the day taken. Checked in demo mode on an emulated
  iPhone 13 (two seeded shared photos: suggestions in time order, Find, attaching to an event set its key image). Not checked:
  the Shortcut on a real iPhone, the function's upload against the live bucket.
- **Built 2026-12-06 (owner: "long press action to the app icon… quick capture… share options… email forwarding"):**
  iPhone gives a Home Screen web app no long-press menu and no Share sheet entry, so on iPhone the `capture-in` Shortcut is the route
  (Share sheet, Control Center, Lock Screen, Action button, Home Screen); it now takes a shared title and link too. The manifest has a
  Quick Capture shortcut and a share target for the Mac, Android and Chrome; both open `/?capture`, which opens a capture (with
  `?capture=text`, or the shared title, text and link, filled in). **Email**: anything sent or forwarded to the owner's Gmail
  plus address (tag `capture`) becomes a capture when the app opens or comes back (at most every 10 minutes); Data › Capture from
  outside the app shows the address with Copy and links the Shortcut guide (`docs/product/guide-iphone-shortcut.md`). Logic in
  `src/inbound.ts` (tested). Checked in demo mode on an emulated iPhone 13: `/?capture=…` and a share-target link open a filled
  capture, a stand-in forwarded email was processed into the From your note card, the Data panel. Not checked: real Gmail (needs the
  Google functions deployed and Google connected), the Shortcut on a real iPhone, the Mac's Dock menu.
- **Built 2026-12-06, newest (owner: a calendar that shows each day's activity and Day One's photo calendar; chose all three
  proposals after calmer mockups; plan `docs/product/plan-day-calendar.md`):** **Month** opens as a grid: a day with photos shows its
  photo, other days one small grey mark for how full they were, the main event in grey on a desktop; choosing a day shows its photos
  and items under the grid; List | Grid in the header (List is the old log). **Year** leads with **Year in days**, one square per day
  in three light accent shades, opening that day in Month. A **person's timeline** shows their photos under each week and month
  heading. Logic in `src/dayActivity.ts` (tested); the demo now has stand-in photos. Checked in demo mode at 1440×1000 (light and
  dark) and on an emulated iPhone 13: Month grid, choosing a day, List still works, Year in days and a click into Month, Nora's
  timeline strips. Not checked: real photos and their taken dates (needs PR #112 for `taken`), Safari, a real phone, a year of real data.
- **Built 2026-12-06 (owner: "Go" on the Documents leftovers from the app review):** a document's AI summary now shows as
  the row's one metadata line in every list (one line, ellipsis). The AI reading that names and summarizes a document also picks the
  owner's known people, existing tags and a sphere; anything new becomes one Inbox card for that document (Document chip, People, Tags,
  Sphere; Confirm adds them with Undo; Snooze; Dismiss; Open Document). Never new people or tags, a sphere only while the document is in
  the default one, nothing already on it or dismissed before, and no card when nothing new was found (`docSuggestions` in
  `src/docAi.ts`, tested; `proposeDocTags` in `app.js`). The reading now also gets the `aiLessons` block, and Dismiss and pre-Confirm
  changes on these cards feed it. Checked in demo mode (1440×900 and emulated iPhone 13): pasting a page that names Sam Rivera and the
  garden made a card with Sam Rivera and Garden; Confirm put both on the document; the demo's seeded document shows its summary row.
  Not checked: the real AI's picks on real documents, Safari, a real phone.
- **Fixed 2026-12-05, newest (owner: "I typed [make it three tasks] into the box and clicked Revise but nothing happened"):** an Inbox
  entry's Revise box kept focus after its Revise button was clicked (Safari doesn't move focus to a button), and the Inbox doesn't
  repaint while you type, so neither the "Reading it again…" state nor the new reading ever showed. `reviseCapture` now lets go of
  the box first. Enter in the box also ran two readings at once (an older second key handler sent it again without the correction);
  that handler is gone and a capture already being read isn't read twice. Demo mode's stand-in AI now splits an entry when told "make
  that N tasks". Checked in demo mode (Chromium, clicking with focus left in the box, as Safari does): an entry like the owner's became
  three tasks. Not checked: Safari itself, the real AI's split.
- **Fixed 2026-12-05 (owner's first `check` run failed: "IPv6 is not supported"):** the Database migrations workflow now
  connects through Supabase's IPv4 connection pooler, fetching its address when `link` doesn't save it. Next: run `check` again.
- **Built 2026-12-05, newest (owner: "I like this plan… build the entire thing and check it yourself at each stage"; plan
  `docs/product/plan-connected-views.md`):** connected items on person, organization, tag and collection pages now have **lenses**
  and a **Digest**. The Show row is the page's lenses with counts (Recent, Between Us, Highlights, Notes, By Sphere, Everything,
  then saved ones) and a … menu; a line of suggested chips adds a rule in one tap; Span, Detail and Mentions sit in the View row.
  A person's page opens on Recent as a digest: routine folds into one line each ("Soccer practice · 6 times", "3 tasks done",
  trips with what happened during them, thin things that recur through the year, busy earlier years), each opening in place, with
  one counted summary line above. From the … menu: **Describe a View…** (the AI turns words into the ordinary settings, shown to
  check, nothing saved until Save as a Lens), **Save as a Lens…** (this page, pages a rule picks such as Relationship is Child, or
  every page of the kind; can be what those pages open on), and **Groupings…** (the AI proposes titles that are one thread, the
  owner ticks them; the Digest then counts them as one run). The assistant can do it too ("show Nora's page by sphere",
  `set_page_lens`). Logic in `src/lens.ts` and `src/digest.ts` (tested). Checked in demo mode (new person Nora Hale, about 410
  items) at 1440×900 and on an emulated iPhone 13: each lens, chips, folds opening, saving for a kind of page and as default,
  Describe a View, Groupings. Not checked: the real AI's answers for Describe a View and Groupings (demo has stand-ins), Safari, a
  real phone, real data.
- **Built 2026-12-05, newest (owner: "do one through three"):** (1) an open task with a start date now shows on each day from its
  start to its due in the **Month** calendar, and counts in every month of its span on the **Year** page (and in its open tasks),
  through `spanDaysIn` in `src/dates.ts`. (2) **People** (List and Board), **Library › Tags** and **Captures** rows swipe like
  tasks: a person Pin / Open, a tag Pin / More, Rename, a capture Process Again (Process Now when it failed) / Open; Settings ›
  Swipe Actions picks them from a **Rows** list (six kinds no longer fit a segmented control). (3) An Inbox card drops its Source
  chip when it only repeats the reason ("From your capture" · Capture); calendar and email chips stay. The demo now has two
  captures, one failed. Checked in demo mode on an emulated iPhone 13: Month days 4 to 7 Dec for the demo's spanning task, the
  Year page, the Inbox chips, each new swipe and its first action (Open went to the person, Pin pinned them, Rename opened its
  box, Process Now showed on the failed capture), the settings sheet fits. Not checked: a real iPhone, the trackpad on these rows.
- **Built 2026-12-05, newest (owner: "make the person page open on a timeline"; plan `docs/product/plan-person-timeline.md`, owner
  chose newest first):** a person's page opens on the Timeline layout: Coming up (future events, open tasks), a Today line, then the
  past by year and month, newest first. The rail also shows notes that name them without a link (Mentioned, one tap to link, Undo) and
  their organization changes as milestones; Show filters Everything, Events, Notes, Tasks, Mentions; 60 past entries, then Show
  Earlier. Ordering lives in `src/timeline.ts` (tested). Checked in demo mode (Sam Rivera now has a story) at 1440×1000 and on an
  emulated iPhone 13: the rail, linking a mention, the Events scope. Not checked: a real iPhone, a person with hundreds of items on real
  data, how noisy mentions are for common first names (only names unique among people are matched).
- **Built 2026-12-05, newest (owner: yes to "have the AI learn from my Dismiss reasons and corrections"):** every AI reading (quick and
  long captures, meetings, emails, imports) now gets a short block of lessons from the last 120 days (`src/lessons.ts`, `aiLessons` in
  `app.js`): Inbox Dismiss reasons from the same source (and a "be stricter" line when the owner dismisses most of a kind, e.g. tasks
  from emails), edits to what the AI made (kind, title, due, list, sphere, people; in the Inbox or later), the wrong person swapped on
  Names I caught, Not a Name words, and people's aliases. AI suggestions now keep what the AI proposed (`ai` on the proposal and the
  item). Checked in demo mode: a dismissal and a retitle show up in the next reading's prompt. Not checked: whether the real AI's
  suggestions get better; items made before today have no `ai` copy, so learning starts from now.
- **Built 2026-12-05, newest (owner: yes to tracking database changes as migrations):** database changes now go only in
  `supabase/migrations` and are applied by the **Database migrations** workflow (Actions › Run workflow: `check`, `baseline` once,
  `apply`, which saves an encrypted backup first); pull requests that touch migrations build a throwaway database from all of them.
  Workflow in `supabase/README.md`. Dependabot is on (weekly, grouped, npm and Actions). The three existing migrations built cleanly
  in a local Supabase database with CLI 3.5.0. Not run yet: anything against the live database (owner adds two secrets, then
  `check` and `baseline`; roadmap §1).
- **Built 2026-12-05, newest (owner: yes to syncing the device-only settings):** the priority cap, the Inbox "new since you looked"
  time, Today's block layout, Leave in Needs a look and Settings › Swipe Actions now follow the owner across devices, through one
  record `meta/prefs` (`src/prefs.ts`; the later change wins per setting). A change on one device arrives live on the other and
  redraws. Existing per-device values are offered once, and the first device to sync wins where two disagree. Checked: unit tests
  with two stand-in devices; demo mode loads and saves locally. Not checked: two real devices on the live app.
- **Built 2026-12-05, newest (owner: "every object should have a fairly short descriptive title… move the main content to the
  description field… I don't see a processed or not tag on captures"):** the AI now gives every task, event and note a 2 to 8 word
  title (tasks start with their verb; a note on several topics reads "Note about A, B and C") with the full wording in the body; a
  title still too long, or a long quick line typed with a chosen kind, is split locally (`src/titles.ts`). Quick captures are listed
  in Captures by that title. Every Captures row now says **Processed** or **Not processed**. The sweep **Titles that hold the whole
  text** (was "Notes that are only a title") covers tasks and events, for older items. Checked in demo mode (iPhone 13): a long
  quick task, the Captures row, the sweep on a long task. Not checked: the real AI's titles (demo has a stub).
- **Fixed 2026-12-05 (owner: edits lost when leaving a person or collection page while editing):** a changed draft is now kept when
  you leave by a link or Back, with a toast offering Go Back, and reopens in edit mode when you return; closing or reloading the tab
  asks first. Checked in demo mode (Chromium): person and collection, Go Back, switching between two drafts, Done after returning, an
  unchanged draft not kept. Not checked: Safari, a real phone.
- Product: see docs/PRODUCT.md. Version: read it from `package.json`. Details of every feature are in `docs/decisions.md`
  and `docs/DESIGN.md`; this file only says what is new and what is open.
- **Built 2026-12-05, newest (owner: yes to the leftovers of the denser phone pass):** on the phone an Inbox card's actions are one
  row (Confirm, four 44 pt icons for Already Done, Merge Into, Snooze, Dismiss, then Edit…), where they took two; a task row's due and
  Moved chips wrap as whole chips, so titles no longer break early. CSS only. Checked in demo mode on an emulated iPhone 13. Not
  checked: a real iPhone. The Source chip that repeated the reason went later the same day.
- **Built 2026-12-05, earlier (owner: "too spaced out… be more strategic in what is shown", phone first, then the desktop):** on the
  phone, Needs your attention is one row of tiles (count over name), each Today event is one line (time, title, whose, a sphere dot), and
  an Inbox card's quick fields run on as one paragraph; on every screen an Inbox card's reason is one line. Today's first screen now
  shows the attention tiles and all three events where it showed the tiles only. CSS only. Checked in demo mode on an emulated
  iPhone 13 and at 1440×900. Not checked: a real iPhone, Safari's line clamp. Left (roadmap §3): the Inbox action row, task row wrapping.
- **Built 2026-12-05, earlier (owner: "make the type clearer on From your note… when I tapped Accept all nothing happened, so I tapped it
  three or four times… every tap should show something is happening, disable the button, a little toast; a countdown or filling wheel
  for anything over a second"):** every tap app-wide dims at once; a tap that starts a save, delete or AI call locks its control with a
  small ring until the work ends (repeat taps are ignored); slow work shows a progress pill at the top with a filling ring, Saving… /
  Processing…, and a seconds countdown learned on the device; "Saved" toasts when the app said nothing (`src/busy.ts`). From your note:
  each kind is a block with a coloured edge and heading, details and Add · Skip · Edit share one line, Done replaces the greyed All
  decided, For next time is one pop-up. Checked in demo mode (iPhone 13 and 1440×900): the card before and after Accept all, Revise
  tapped four times (one AI call), a test button tapped three times during a 2.5 s AI call (one call, ring, countdown). The demo's AI
  reading now waits 2.5 s like the real one. Not checked: a real iPhone, the real AI's timings, Safari. Still to do (roadmap §3):
  denser Today and Inbox on the phone, then the desktop.
- **Built 2026-12-05, newest (owner: let me fix detected names before saving):** the Names I caught chips on the capture sheet are
  buttons. A "new?" name: Add as a New Person or Organization, pick a similar or any person (saved as their alias), Not a Name, Don't
  Track. A known person: Yes (✓) or someone else (the name is swapped in the text). Each acts at once with Undo; Not a Name is restorable
  in Data › Not tracked. Checked in demo mode on an emulated iPhone 13 and at 1440×900. Not checked: a real iPhone (datalist, keyboard
  over the menu), the real AI's use of a new alias.
- **Built 2026-12-05, newest (owner: "customize those swipe menus like Outlook and Mail… for anything where I get icons to edit"):**
  rows swipe the Mail way (`src/rowSwipe.ts`, choices in `src/swipeActions.ts`): a short swipe shows up to three buttons, a long one
  runs the first. **Settings › Swipe Actions…** picks them for tasks, notes and events, and Inbox suggestions, each direction, with a
  preview. A two-finger trackpad swipe on a row does the same on a desktop. Inbox cards swipe again (since the card redesign they
  had not). Checked in demo mode (emulated iPhone 13: open and tap Move On, long swipe Done, tap away closes; Inbox card Snooze and
  long-swipe Confirm; the settings sheet saves) and at 1440×900 (trackpad open, click Move On, click away closes). Not checked: a
  real iPhone, Safari. People, tags and captures rows got swipe actions later the same day.
- **Built 2026-12-05 (owner: "swipe down to dismiss from the little draggy bar… swipe to go back, to change days… follow Apple"):**
  `src/gestures.ts`: drag any sheet down to close it (the #modal sheet, From your note, Capture, the phone inspector, which now has a
  grab handle, menus shown as sheets); swipe in from the left edge to go back on pages with the back chevron; Today's day swipe moved
  here from `app.js`, follows the finger and now also steps Month and Year. Desktop: a two-finger trackpad swipe or ← → steps Today,
  Month and Year. Checked in demo mode on an emulated iPhone 13 with touch events (day, month, year, edge back from an event page,
  the day sheet, inspector, … menu, Capture; a drag in the Capture text stays open) and at 1440×900 (trackpad wheel, arrow keys).
  Not checked: a real iPhone, Safari's own edge swipe in browser mode, an iPad. Customizable swipe actions on rows are the next PR.
- **Built 2026-12-05, newest (owner: a note dictated on Cabot Street said processing failed; Captures showed no status and no way to process it again):** every capture records whether it was processed, when, and why not. Library › Captures lists failed and Save Only captures too ("Not processed · the connection dropped", counted under Waiting); the From your note card shows "Processed Sat, Dec 5 at 3:42 PM" with Process again and Open note, or Process now when it failed; a note's … menu has Process This Note; the failure toast has Try Again and names the reason (the AI call now reports offline, network, timeout or busy instead of a bare error). Older captures that never finished show as Not processed and find their note by its text. Checked in demo mode, phone and desktop, with the AI made to fail and then recover, and with an old-style failed capture. Not checked: real failures on the live app, a real iPhone.
- **Changed 2026-12-05 (owner: finish the rename):** exports no longer say Tabula: the backup file's label is `second-thoughts-backup` and Markdown headers use `second-thoughts:`. Older backups still import. No visible "Tabula" is left in the app; the deliberate internal leftovers are listed in `docs/decisions.md`.
- **Fixed 2026-12-05 (owner: clicking an event opened an empty page saying "Tag not found"):** since the tag pages went in
  (2026-12-02), a person's or an event's full page was sent to the tag page. Both open again. Checked in demo mode.
- **Landed 2026-12-05 (phone test fixes from 2026-12-03):** live-sync
  redraws (`bgRender`) wait while a finger is down or a dropdown is open; dictation keeps the screen awake, resumes after a lock and
  blocks Shake to Undo (`makeDictation` in `src/platform.ts`); People › Select › More › Merge… with Undo, and same-name records
  under Possible duplicates. When auto-confirm adds everything from a capture, an Added N items sheet lists it (`addedSheet`) instead of a toast. Checked in
  demo mode at phone size; not on a real phone.
- **Landed 2026-12-05 (from the 2026-12-02 editing overhaul):** organizations have the edit mode (Name, Type, Notes; replaces
  Set Type… and Rename…; a rename also updates people's organization history); New person and New collection are short sheets that
  open the new page; the People review form uses the stacked fields. Demo data has an organization (Gordon College).
- **Built 2026-12-05, newest (owner: "reapply the notion of apple app to the desktop version"):** a macOS layer for the desktop:
  Finder-style sidebar, quiet toolbar, list pages without the boxed panel (scope bar, filled search, inset hairlines), People as rows,
  flat boxes on hubs, macOS colours on Classic. Checked in Chromium at 1440×900, light and dark, on demo data: Today, Tasks, Events,
  People, Tags, Captures, Notes, Inbox, a row's hover bar; the phone is unchanged. Second pass: Month and Year read like Calendar (one
  line of totals, today's badge only, ▾ on hover). Third pass: Inbox cards like Mail (no labels or pills, one filled Confirm); Review,
  Data, Today's blocks and Tags as System Settings boxes (hairline, push buttons); Today's Show strip flat. Fourth pass: pop-up
  menus and segmented controls as macOS rounded rectangles everywhere on the desktop, Report totals as one line, sheets with a grey ×,
  the inspector's kind as plain text. Checked: Sweeps, Report, Tasks, Today, the inspector, the Capture sheet, Search, a tag page,
  a person's and an event's full page. Not checked: Safari.
- **Built 2026-12-05 (owner: no pull to refresh, stilted scrolling, no drag and drop on the phone):** the page itself scrolls
  again (native momentum, bounce, Safari's toolbar); pull down at the top of a page to fetch changes from other devices and check for a
  new version; hold anything draggable until it lifts, then move it: task onto task (Merge or Link), Views on the More page, tags,
  collections, month events. Hold and let go still opens the … menu. Checked in demo mode on an emulated iPhone 13 with touch events:
  pull and release, hold menu, tap, swipe to complete, scroll starting on a row, task-on-task merge sheet, reordering three pins on More,
  a tag drag; desktop drag markup unchanged. Not checked: a real iPhone (haptics, Safari's handling of the hold), live data refresh.
- **Built 2026-12-05 (owner: "still ugly on mobile; make it and the whole mobile app look like an Apple app"):** a phone layer
  restyles every screen the iOS way: iOS type sizes, Apple system colours on the Classic theme (black or white page, grouped grey,
  system blue), large titles that collapse into the bar on scroll, chevron back and accent bar buttons, inset hairlines, segmented
  controls (four or fewer choices) and capsules (more), a filled search field, a flat frosted tab bar with New in line, More as
  Settings-style groups, and Captures as Mail-style rows (also on the desktop). Checked in demo mode on an emulated iPhone 13, dark and
  light: Today (top and scrolled), Tasks, Inbox, Captures, Events, People, Tags, More, the … menu, the day sheet, the Capture sheet,
  the From your note card; Codex theme; desktop unchanged apart from the Captures rows. Not checked: a real iPhone, Safari's own
  rendering of the 0.5 px hairlines and frosted bars, Dusk.
- **Built 2026-12-05 (owner: the Captures page showed only quick tasks, not the older long entries):** Library › Captures also lists older long notes (Journal notes made by Capture with no capture record) with counts from the items made from them; read-only, a click opens the note. Checked in demo mode with a seeded old-style note. Not checked: the owner's real data, so how many old entries it finds is unknown.
- **Built 2026-12-05 (owner: the Captures page looked too big and chunky; follow the style guide with the standard views, sorting and filtering at the top):** Library › Captures now uses the same panel as Tasks and Events (Show views with counts, Filter, View with group and sort) and standard list rows instead of cards. Checked in demo mode on desktop and phone: each view, the Made filter, group by what it was, search, opening a card and closing back. Not checked: Safari, a real phone, a long real list.
- **Built 2026-12-05 (owner: Ask on New made no sense and stuck; history only from New; Recent was plain text):** Ask is gone from the Capture sheet; the stuck side drawer after Ask is fixed; capture history is **Library › Captures**, a page of cards with the kind tile, count chips, and "waiting". Checked in demo mode (desktop and phone, canned AI answers): the page, opening a card and closing back to it, Ask then New. Not checked: Safari, a real phone.
- **Built 2026-12-05 (owner: remove sphere from smart capture):** the capture sheet no longer has a Sphere choice; the From your note card shows each row's sphere as a dropdown. Checked in demo mode with a canned AI answer (no control on the sheet, dropdown present and saves). Not checked: the real AI's sphere guesses.
- **Built 2026-12-05 (owner: "build everything" for the rest of the dictation plan, D to G):** the From your note card has a correction box
  (typed or dictated); a note saying an event moved or was cancelled gives a **Move it / Cancel it** row that edits the existing event
  (Undo restores it; never automatic); quick-add task titles drop "tomorrow" / "by Friday"; the capture sheet shows **Names I caught**
  while you type or dictate. Checked in demo mode with canned AI answers (move, undo, correction, Inbox, titles, the name chips).
  Not checked: the real AI's reading of moves and corrections, real dictation into the correction box, Safari, a real phone.
- **Built 2026-12-04, last (owner: dictating a note about my day; plan `docs/product/plan-dictation-capture.md`, pieces A, B, C):** every capture the AI reads opens **From your note** (events, tasks, notes, new people and organizations; Add / Skip / Edit per row, Accept all, Undo all). The reader returns new people with their organization and relation, and new organizations; a person at a new organization is one row ("Add both"). The card's footer sets what happens next time: ask (default), add single items, add what is certain (98%+). **Recent** on the capture sheet lists past captures and what each became. Checked in demo mode with a canned AI answer (desktop and phone): add, skip, accept all, undo all, both auto modes, Recent. **Not checked:** the real AI's quality at finding people, organizations and relations, real dictation, Safari, a real phone. Still to build: spoken corrections on the card (D), title cleanup (E), Move proposals (F).
- **Built 2026-12-04, after round four (owner: improve the capture screen):** the Capture sheet is a capsule switch (with kind emoji), one
  text area and one toolbar (attach, link, Day, Sphere, … options menu, Save and Process, Save Only as a link); the parser no longer
  takes "Thursday" after a name as part of the person's name. Checked in demo mode (desktop and phone); the demo's AI is a stub, so
  Auto's reading quality was not judged. Dictation was not checked (demo has none).
- **Built 2026-12-04, last (owner: yes to the interface review list):** Today block heads use one … menu; the Inbox header is one card
  (progress, sweep, select all); the Data page's export and Evernote actions are text links. Checked in demo mode; tests and design
  check pass. Still open from that list: kind tiles in search, Week, Year and Timeline; the task row hover bar; the person and Images pages.
- **Built 2026-12-04, later (owner: clean up the task drawer and the other drawers, start-date quick links):** the item drawer is
  grouped cards with one field per line, quiet text-link quick picks (Start: Today, Tomorrow, Next Mon, Clear), optional fields behind
  **Add** and rare ones behind **More**; the person/collection edit panel and the tag drawer stack their labels. Checked in demo mode
  (task, event, phone sheet, person, tag, note); 211 tests and the design check pass. Not checked: Safari, a real phone, the event
  and note full pages in demo (their `#event:` and `#person:` routes show "Tag not found" in demo mode; looked pre-existing, not looked into).
- **Built 2026-12-04 (branch `claude/month-guesses-themes-179641823223357`; owner: Month today vs week splits, guesses not clearing, accent per theme, ugly buttons, kinds as emoji):**
  - **Month**: today is an accent badge with an accent-tinted column; week splits are a hairline. The header's two text buttons are icon toggles.
    Guess Main Events: Confirm or Not main clears leftover guesses on a day at the two-main cap and twins of the event acted on, so
    Clear is not needed (not reproduced exactly in demo data; fixed defensively, say if it still happens).
  - **Accent**: default preset is now Theme (Classic blue, Codex rubric red, Dusk plum/amber); explicit picks are kept; a saved Rubric
    moved to Theme once.
  - **Buttons**: capsules, no outline, accent-tinted fill; selects and segmented controls to match.
  - **Kinds as emoji tiles** (✅ 🗓️ 🤝 📝 📄, each tinted): rows, Inbox cards and groups, Today block heads, task panel, event and note titles.
  - 211 tests, design check, build, tsc pass; screenshots reviewed in demo mode. Not checked: Safari, a real phone, live data (roadmap §5).
- **Built 2026-12-03/04 (same branch, pull request #69; owner: "emoji on collections… spheres off the sidebar… complex searches you
  can save as a view… pin anything to the sidebar by drag or menu… no way to scroll between days on Today"):**
  - **Views** replace the sidebar's Spheres (and the saved lists in Lists): saved searches, pins, then tags and collections set to
    Show in the sidebar. Spheres are the second tab of Library › Tags. + on the header starts a search.
  - **Rules** (complex search) in every list's Filter panel: Field · condition · value, Match all/any, one level; **Save as a View…**;
    Library › All items searches every kind (`advHtml`, `advMatch`, `S.adv`). Saved views keep rules and open any list page.
  - **Pin anything** (`pinMany`): … menus (item, row right-click, selection bar, page), or drag a row, chip or link onto the sidebar;
    Undo everywhere. Tags and collections pin through Show in the sidebar.
  - **Today day stepper** (« ‹ [date picker] › »: a day or a week each way, beside the old history arrows) and **swipe the day** on a phone;
    **emoji on collections** (picker in menus and the tag details; shown in chips, lists, sidebar).
  - Checked in demo mode (desktop; the phone More page); 211 tests, design check, lint. Not checked: Safari, a real phone, live data
    (roadmap §5). Pull request #69 now holds the visual finish and all of this because of the one-branch rule; it is still a draft
    and was not merged (the merge was blocked, ask the owner to allow it or merge it).
- **Built 2026-12-03 (branch `claude/youthful-pascal-vg813e`): visual finish pass** (owner: "clunky and ugly, big buttons, no depth,
  no consistency; appearance options don't change much; make it look like Apple built this, without losing functionality"). Style
  and markup only, no behaviour: smaller buttons with one accent-tinted secondary fill, drawn selects, check boxes, radios and file
  choosers, cards on the canvas with layered shadows, frosted toolbar and menus, sidebar with quiet icons and an accent-tinted
  current page, line icons on the row hover bar, Sweeps as settings rows. Rules are in `docs/DESIGN.md` › Controls and Depth.
  Checked in demo mode on desktop and phone, light and dark, Classic, Codex and Dusk, all three surfaces; 211 tests, build, lint and
  the design check pass. **Not yet tried on Safari or the live app**; the owner's Safari screenshots were the reference, so look
  there first (selects, check boxes, the frosted toolbar, `:has()` canvas on Inbox, Data, Sweeps, Today).
  Left alone on purpose: emoji on the People filter chips, text links beside icons in Today's block heads, the three stacked cards
  at the top of the Inbox (progress, sweeps, select all).
- **Built 2026-12-02, last pull request of the day (ideas from the owner's work tracker app; the owner picked all four):**
  - **Needs your attention** block first on Today: tiles for Overdue, Inbox to sort (new since you last looked), Waiting to
    follow up, Too many priorities; each opens its list (the Sweep tile was removed 2026-12-06) (`src/attention.ts`, `window.tabulaAttention`).
  - **Priority cap:** default 3 starred a day, set in Settings › Planning… (stored on the device, `bj_prio_cap`); the Tasks head
    shows "0 of 3 priorities"; starring past the cap shows a short warning (it still stars).
  - **Waiting for follow-ups:** a Waiting task shows "Follow up" once its check-back day comes or nothing changed for 7 days
    ("untouched" = the record's `updated`); Chased sets the check-back a week out. A person's page splits "Waiting on them" from
    "On your list".
  - **Right-click a row** for the item menu (reuses the selection bar's actions); **search prefixes** `@` people, `#` tags, `>`
    pages, `/` to focus (`src/search.ts`); **Export This View** as Markdown or CSV (`src/exportView.ts`, `S.exView`).
  - **Due within a week or a month**, task **durations** and the day's **capacity** line, the **quick add preview** with date
    chips (`src/dates.ts`, `window.tabulaDates`). Weeks run Sunday to Saturday everywhere.
  - **Chip editing on rows:** the due chip opens Today, Tomorrow, This Week, Next Week, This Month, Pick a Date, Go to That Day,
    No Due Date; the Waiting or someday chip opens Next Action, Waiting For, Someday; Undo on each (`chipPop`, `dueMenu`,
    `listMenu` in `app.js`). The hover bar carries a copy of the due pill, since it covers the original.
  - Fixed: the empty thin bar under Today's header (the closed View panel).
  - **Weekly review rows redone** (owner: "gross… big buttons with no differentiation"; "Got it" read as "I understand"): one
    tinted main action, one quiet one, a … menu with an inline date picker, Undo on each (`wrApply`, `wrMore`). "Got it" is now
    Complete; "Back to Next" is Do It Myself; the typed YYYY-MM-DD prompt is gone. Done steps show a check icon, not an emoji.
  - **Follow up ▾ chip** (owner: "there's not a clear action to take"): on a Waiting for row it opens "Did they do it?" with
    the answers spelled out; the separate Chased link is gone. Drag to link or merge was already built (owner asked again; it
    works on Today and the lists, not on touch screens or on item, tag and person pages; offered press-and-hold and more pages).
  - Built by three subagents in parallel worktrees and merged here; checked in demo mode (desktop; phone for parts). 121 tests.
- **Built 2026-12-03 (pull request #65):** sidebar drag-to-reorder for spheres, tags and saved lists; Settings click no longer lost to a
  background re-render (the aria and tooltip part is a guess, unconfirmed); AI summarizing title in the merged-note sheet; a click on a
  tag opens its page (Details in the … menu shows the drawer); item tag chips link to the tag page. Merged. A tag page now groups its items
  by kind (Tasks, Notes, Events, Documents) by default; Kind is a new Group choice in every list. Plain (non-collection) tags now also show in an item's
  expanded chips and detail line, linked to their page (branch `claude/tag-chips`). Checked by CI only, not in demo mode.
- **Earlier the same day (all merged):** Inbox cards grouped by source (#58); tags redesign (spheres are a field with their own
  page `#tags:spheres`, tags have no fixed top level, every tag has a full page `#tag:<id>` with views and settings, icons and
  images on tags, row labels gone, 5-second Undo toasts); convert any item to another kind (`src/convert.ts`); two devices no
  longer overwrite each other (`src/merge.ts`, version-checked saves); assistant streams and has 40 commands; one More menu in
  every selection bar; Collections, select anything, start dates, merge or link by dragging; daily backup repo
  `ian-drummond/second-thoughts-data`; Supabase functions deploy from GitHub Actions.
- **2026-12-01 and before:** phone design language, capture drafts, iPhone Shortcut capture, soft delete, the assistant, install
  as an app, editing overhaul (people and collections edited on their page), smart capture and sweeps, Google connection. See
  `docs/decisions.md`.

## Waiting on the owner (manual)
See roadmap.md §1. The daily backup's two secrets are parked: the owner said not to worry about backups for now (2026-12-02),
so don't bring it up again unless they ask.

## Next, in order
1. Owner runs `docs/iphone-test.md` (15 minutes, iPhone then Safari, live data; written 2026-12-05 from roadmap §5). Fix what it finds.
2. Small leftovers from today (roadmap §3): cap and Inbox-seen sync across devices, Export on a phone, due periods in AI capture.
3. **Documents** (plan: `docs/product/plan-documents.md`). Built 2026-12-03; steps 1 to 4 are merged (#62, #63):
   - The `document` kind, Library › Documents, add by button, drop anywhere or paste, Convert both ways, `add_document`.
   - Text from web pages (`fetch-doc` function; stripping in `src/docText.ts`), dropped or picked Word, PDF, HTML and text files, and
     Google Drive links (`drive_read` in the `google` function); status line with Read Text Again; `refresh_document`.
   - Settings › Appearance › Attachments › My Google Drive keeps added files in a "Second Thoughts" Drive folder (`drive_upload`).
   - Step 5 in part (this branch): the AI adds a one-line summary and replaces a generic title (`src/docAi.ts`, `aiDocument`);
     **Summarize** button; `summarize_document` command; 211 tests; demo mode only.
   - Needs the owner: once the deploy of the `google` function has finished, Data › Google › Disconnect and Connect Google again
     (the old sign-in did not request `drive.readonly`). Then try, on real data: a Google Doc link, a PDF and a Sheet in Drive, a
     news article, a Word file, a file with My Google Drive selected (move it in Drive; the link should still open), and dragging
     from Drive's own file list (what that drag carries is unconfirmed). See roadmap §5. Nothing here has touched the real Drive.
   - Step 5 finished 2026-12-06: summaries on list rows and Inbox suggestions of people, tags and sphere (see the top).
   - Left: OCR for scans, a "changed in Drive since" hint.
   - Also done 2026-12-03: Data page › Not tracked folds until opened.
4. People as a story (roadmap §3), LinkedIn export import.

## Known issues
See docs/known-issues.md. Most important: the daily backup isn't running (parked by the owner); nothing built on
2026-12-01 or 12-02 has been tried on a real phone or against the live data.

## Working preferences (from the owner)
- Short replies; even terser in voice chats. Offer follow-up suggestions or clarifying questions where needed.
- At the start of a task, if a different model or effort level would clearly fit better, say so in one line with the
  principle behind it, then wait for approval. Say nothing if the current setup fits. No coaching for simple questions.
- Subagents: use them automatically, on a model suited to the sub-task, for clearly parallel low-risk work (research,
  bulk lookups, independent drafts), and say in one line what was delegated. For costly, destructive, hard-to-reverse
  or nuance-dependent work, recommend the split and wait for approval. Pass these preferences into every handoff.
- Never touch any Veracross accounts or material (for Claude's own work). In the app, the owner records Veracross matters like any
  other sphere; the only rule is that the app never connects to Veracross systems or apps.
- For quick, clear captures, add the item rather than asking; ask (Inbox) only when the AI had to work something out.
- Standing permission (2026-12-01): Claude opens its own pull requests and merges them itself once CI passes, without asking.
  Don't send the owner to GitHub to merge.
- The owner runs nothing on their Mac: browser steps only; deploys go through GitHub Actions.
- Nothing touches existing user data without a backup first.
- Interface changes follow `docs/DESIGN.md` (see AGENTS.md).
- Says "process" (not "sort") for the AI reading a capture. Things set aside (dismissed, ignored, done) show as a count to tap, not a list.
- Wants maximum flexibility: settings for pace, automation level and what counts as "reviewed"; the AI suggests, never applies silently.
- The owner's week runs Sunday to Saturday.
