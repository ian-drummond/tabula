# Plan: a phone design language, one assistant, and capture drafts

Status: **approved 2026-12-01 (all recommended answers) and built the same day**, pull request #25. Built: A1 to A5, B1 to B5,
C1 to C8, C10, C11 and part of C9 (People), D1 to D5, E1 to E6 and part of E7 (format, sweep). Streaming answers and the people,
organization and collection commands (E7, E8) were added 2026-12-02. Not yet: Find More and meeting-summary commands, the Inbox half sheet, the rest of C9. What is left is in `roadmap.md`; what is untested is in `docs/known-issues.md`. Written 2026-12-01 from the owner's
iPhone screenshots, the tasks the owner dictated that morning, and a read of the whole app
(`public/legacy/app.js`, `index.html`, `src/platform.ts`, `supabase/functions/ai`).

Mockups of the phone screens: https://claude.ai/artifact/5bisi9344BAVk4xPbrneWj (private to the owner).

## The short version

1. **The phone gets its own layout rules, not its own app.** Same data, same components, same tokens. What changes on
   a phone: bigger tap targets, one kind of pop-up (a sheet that rises from the bottom), a header that is one row
   instead of a card, swipes on rows, and a More page instead of a side drawer.
2. **One assistant, reached the same way everywhere.** You type or talk; it answers questions about your data and
   runs anything a button can run. Buttons stay. Underneath, buttons and the assistant call the same named commands.
3. **Capture becomes safe for long entries.** Autosave, several drafts that follow you between devices, Enter no
   longer submits by accident, and the button says Save and Process.
4. **Things you have set aside show as a count, not a list.** Dismissed, ignored, snoozed, done, dropped, archived.
5. **Safety comes before the assistant can change data.** Trash, failed-save handling and undo land first.

## What the review found

Facts from the code, so the plan fixes causes and not only what the screenshots show.

| Finding | Where | Why it matters |
|---|---|---|
| Tap targets are too small. The only floor is 36 px; task checkboxes are 19 px, chips 21 px, sidebar rows 33 px. Apple's minimum is 44. | `index.html` line 826 and the row, chip and checkbox rules | The main reason the phone feels fiddly. |
| There are two phone breakpoints (700 and 860) and about 25 separate layer numbers (`z-index`). | `index.html` | Pop-ups land under other things. See the next two rows. |
| **Capture… settings open behind the side panel.** The sheet sits at layer 20, the drawer at 50, and nothing closes the drawer first. | `capset` in `app.js`, `#modal` and `#side` in `index.html` | Your fourth screenshot. |
| The tab bar (layer 40) also covers the bottom of every ordinary sheet (layer 20). | same | Buttons at the bottom of a sheet can be hidden. |
| More opens the left drawer. | `paintBnav` in `app.js` | Your third screenshot. |
| New appears twice on a phone: top right and in the tab bar. | `#top .pri` and `#bnav` | Breaks the guide's "one primary button". |
| Row actions (edit, unlink, priority) only appear on hover. A phone has no hover. | `.it:hover .ac` | Some actions cannot be reached on a phone at all. |
| Three different sheets exist: `#modal` (sits at the top on a phone), `dialog.sheet` (bottom), the inspector (bottom). | `index.html` | Breaks "one way to do each thing". |
| Two header systems exist (`pbar` and `ctlp`); only one adapts to a phone. | `app.js` lines 839 and 386 | Today's header card takes a third of the screen. |
| **Dictation loses your words on iPhone.** The app keeps only text Safari marks "final". iPhone Safari often sends only "interim" text, and the app clears that when you press Stop. Every error except a declined microphone is hidden. | `makeDictation` in `src/platform.ts`, `wireDict` in `app.js` | Your dictation bug. Likely cause; it needs a test on your phone. |
| Capture has one draft, kept only on that device. A second capture overwrites it. | `CAPKEY` in `app.js` | The autosave you asked for half exists. |
| Enter submits a short single-line capture. | capture `keydown` in `app.js` | The accidental submit you described. |
| A "journal entry" is already just a note with a flag. An item can already be in several collections. | `captureJournal`, `colls[]` | Removing the type is cheap; collections already work like tags. |
| About 230 actions run through one large click handler. There is no layer of named commands, and no general undo (only an 8-second Undo on a few actions). | `app.js` lines 2746 to 2979 | The assistant needs commands and undo to exist first. |
| The AI function takes one prompt and returns text. No conversation, no tools, no streaming, no daily limit. Nothing in the app answers a question about your data. | `supabase/functions/ai/index.ts` | The assistant needs a second function. |
| All your data is already loaded in the browser. | `loadColl` in `src/platform.ts` | The assistant can look things up on the device and send the AI only what a question needs. |
| No service worker; `100vh` used throughout; the emoji microphone and ✕ in Capture break the no-emoji rule; "overdue · was due Nov 30" and "↪2" break the guide's Copy rule. | various | Small fixes folded into the steps below. |

---

## Part 1: the phone design language

Written as rules that are true on any phone, so they carry over to a native app later. Each maps to a standard iOS
piece (tab bar, sheet with stops, swipe actions, context menu), which is what makes a later native build a
translation and not a redesign.

### Principles (added to the five in `docs/DESIGN.md`, not replacing them)

1. **One thumb.** Anything you do often sits in the bottom half of the screen. The top is for reading.
2. **One question per screen.** A phone screen shows a title, at most one row of controls, then content.
3. **One pop-up: the sheet.** Menus, pickers, filters, the inspector, settings and Capture all rise from the bottom.
4. **Every gesture has a visible twin.** A swipe or long-press is a shortcut for something also in the … menu.
5. **Set aside means out of sight.** See Part 2.

### Sizes and tokens

No new colours or type sizes. The phone assigns existing tokens to roles and adds a few layout tokens.

| Role on a phone | Token | Value |
|---|---|---|
| Screen title | `--t-title` | 22, weight 700 |
| Row title | `--t-head` at weight 400 | 17 |
| Row metadata, section headers | `--t-small` | 13, `--ink2` |
| Tab labels | `--t-foot` | 11.5 |
| Side gutter | `--s4` | 16 |
| **New:** minimum tap target | `--tap` | 44 |
| **New:** list row height (minimum) | `--row` | 52 |
| **New:** tab bar height | `--tabbar` | 56 plus the safe area |
| **New:** layers, replacing every literal number | `--z-bar --z-sheet --z-menu --z-toast` | in that order, bottom to top |

- `--ink3` (the palest grey) fails contrast for text. On a phone it is for placeholders and decoration only.
- One phone breakpoint (700 px). The same tap sizes also apply to any touch screen (`pointer: coarse`), so an iPad
  gets big targets with the desktop layout.
- `100dvh` replaces `100vh` so sheets fit when Safari's bars show. Motion respects "reduce motion" everywhere.

### Navigation

- **Tab bar:** Today, Tasks, the centre button, Inbox, More. Same five as now.
- **More is a page, not a drawer.** It lists what the sidebar lists (search, Review, Lists, Library, Spheres,
  Settings) as full-width rows. A tab that opens a page is what every phone app does; a drawer from the opposite
  edge is what confused you. The drawer no longer exists on a phone, which removes the "sheet behind the panel" bug
  at the root.
- **Top bar:** back (on sub-pages), the title, an Ask button, and …. No New button up here; New lives in the tab bar.
- **The centre button:** tap opens Capture. Press and hold opens the assistant, already listening.
- On Today the title is the date. Tap it for a sheet with the date picker, Today, This Week, Next Week, and
  Day, Week, Month, Year. Swipe left or right on the page to change day.

### The sheet

One component with three stops, used for everything that is a popover, menu or modal on desktop.

| Stop | Height | Used for |
|---|---|---|
| Menu | fits its rows | … menus, pickers, snooze choices |
| Half | about half the screen, drag up for full | Filter and View, a task's details, Ask |
| Full | whole screen, with Done or Close at the top | Capture, Review, Appearance, a note |

A grab handle at the top; swipe down or tap outside to close; only one sheet at a time (opening a second replaces
the first, with a back arrow). Sheets sit above the tab bar, always.

### Page header

On a phone the header card (Show, Sweeps, Filter, View) becomes:

- one row of chips that scrolls sideways: the two or three views you use most, with counts
  (Tasks: Open, Today, This Week, Overdue);
- one **Filter** button at the right end of that row, opening a half sheet with everything else: the other views,
  search, Mine or Others, spheres, sort, grouping, density. Active filters show as a removable chip in the row.

Sweep status ("Swept 17h ago · 14 new") moves to the Inbox page, where it is acted on. Explainer sentences such as
"Every task. A migrated task lives only on its latest day." are removed from the page.

### Rows and gestures

- Every row is at least 52 px tall with a 44 px checkbox area, a title, and one line of metadata.
- Copy follows the guide: "Overdue · Nov 30" in red, "Moved 2×".
- **Swipe right** does the main thing: complete a task, confirm an Inbox proposal.
- **Swipe left** shows two buttons: Later (tomorrow; tap and hold for other days) and …. In the Inbox: Snooze, Dismiss.
- **Long-press** opens the … menu as a sheet. This replaces hover actions.
- Linked names in text (`@Jen`) open their card as a menu sheet on tap.

### Screens

| Screen | On a phone |
|---|---|
| **Today** | Title row. One attention line of chips (priorities, Review, Inbox). Then three plain sections, Events, Tasks, Notes, each a header with a count and Add. Past events are dimmed and a thin line marks now. No blocks, no dragging, no tray; the order follows your desktop block order. |
| **Tasks** (and every list) | Chip row and Filter. Rows. At the bottom, the set-aside line (Part 2). |
| **Inbox** | New proposals only, grouped by day. Each row: time, title, type and sphere on the metadata line. Swipe to confirm or dismiss; tap opens a half sheet with the quick fields (type, day, time, sphere) and Confirm. A bar appears at the bottom when rows are selected. |
| **Capture** | Full sheet. See Part 4. |
| **Ask** | Half sheet that grows. See Part 3. |
| **Notes, People, Events, Collections, Images** | The same header and rows. Their old filter bars and labelled buttons go (the "icons over buttons" pass on the roadmap). |
| **A person** | Leads with the timeline of that person's items (roadmap "People as a story"), details under a Details row. |
| **More** | A page of rows. Settings items open as full sheets. |

### Desktop changes that come from the same rules

- An **assistant panel** on the right, in the place the Inspector uses (no new kind of container).
- The sidebar search box becomes **Search or ask**, also opened with ⌘K.
- Quiet counts replace the Inbox's Snoozed, Dismissed, Confirmed and Filed tabs and the Tasks page's Done and
  Dropped tabs.
- Every page uses the one header (`pbar`); the older `ctlp` rows are moved onto it.
- Blocks on Today stay as they are.

### Install as an app (roadmap "Option A")

- A service worker that keeps the app's own files on the phone, so it opens instantly and with no signal.
- Manifest and icon fixes; a light and dark `theme-color`.
- A one-time "Add to Home Screen" hint on iPhone Safari. Installed, the app loses Safari's bars and gains about 15%
  of the screen.
- Because an installed app has no browser back button, every sub-page shows a back arrow.

---

## Part 2: quiet counts for what you set aside

**Rule:** anything you have dismissed, ignored, snoozed, finished, dropped or archived never gets a tab, a section
or a sidebar row. The list it would have been in ends with one quiet line of counts. Tap a count to see those items,
with Restore.

| Page | Line at the bottom |
|---|---|
| Inbox | Snoozed 3 · Dismissed 41 · Confirmed 55 · Filed for you 0 |
| Tasks and lists | Done 57 · Dropped 5 |
| People, Organizations | Not tracked 12 · Archived 3 |
| Events, Notes, Collections | Not tracked · Archived |

- One shared piece of code produces every count, so they cannot disagree.
- A count of zero is not shown.
- Ignored people also disappear from pickers (today they still appear there; see `docs/known-issues.md`).
- "Not tracked" on the Data page and the Archived page stay as the place to manage everything at once.

---

## Part 3: the assistant

### What you get

- **Ask** anything about your data: "What's due today?", "When did I last see Ken?", "What did I write about the
  budget in November?"
- **Tell it to do** anything a button does: "Start a capture and listen.", "Move the bookshop task to Saturday.",
  "Process my inbox.", "Clean up this note."
- By typing or by voice, on the phone and on the web, from any page. It knows which page and item you are looking at,
  so "this note" works.
- **Buttons stay.** Format and Light Edit, Confirm, Dismiss and the rest remain one tap. The assistant is a second
  way in, not a replacement.

### How it works

1. **Commands.** Each thing the app can do becomes a small named command with a plain description and typed inputs:
   `task.complete`, `task.move`, `capture.start`, `inbox.confirm`, `note.format`, `go.day`. A button calls the
   command; so does the assistant. Anything with a button is automatically something you can say.
2. **Lookups.** A few read-only commands search what is already in your browser: find items by words, type, date,
   sphere, person or status; open one item; list a day; count.
3. **The conversation.** The app sends your words, a short description of where you are, and the list of commands to
   a new `assistant` function. The AI replies with either an answer or a command to run. The app runs the command on
   your device and sends back the result, and so on until it is done. Only the lookups a question needs leave your
   device, never your whole journal.
4. **Existing AI features fold in.** Smart capture, the ✨ menu actions, sweeps, Find More About This and meeting
   summaries each become commands. Their buttons keep working and the assistant can call them.

### What it may do without asking

Your standing rule is that the AI suggests and never applies silently. The assistant follows it this way:

| Kind of command | Behaviour | Examples |
|---|---|---|
| Look up, navigate | Does it | "Show next week", "What's overdue?" |
| One reversible change that you asked for by name | Does it, shows what changed, offers Undo | "Mark the 990s task done" |
| Anything it worked out for itself, anything touching several items, anything hard to reverse | Shows a preview card; nothing changes until you tap Confirm | "Process my inbox", "Drop everything older than a month", merges, deletes |

- A setting (Settings, Assistant…) moves the line: Always Ask, Ask for Bulk and Risky (default), or the middle row
  also asks.
- The existing guard stays: nothing in the Veracross sphere is ever changed without a confirm. See question 6.
- "Undo that" works for anything the assistant did in the session.

### Where it lives

- **Phone:** the Ask button in the top bar, or press and hold the centre button. A half sheet: your words at the
  bottom, answers above, a large microphone. Results that are items appear as normal rows you can tap or swipe.
- **Web:** ⌘K or the Search or Ask box. Typing shows instant matches from your data as you type; Enter on a question
  opens the right-hand panel.
- Capture and Ask share one composer with a two-way switch at the top. If you dictate a journal entry into Ask, it
  offers to save it as a capture instead of treating it as a command.

### Voice

- **Step 1, free:** fix the Safari dictation path. Keep the interim text when you stop; show a message when Safari
  reports an error; stop relying on "continuous" mode, which iPhone handles badly. Replace the emoji microphone with
  an icon.
- **Step 2, only if step 1 is still unreliable on your phone:** record the audio and transcribe it on the server.
  The Claude API does not transcribe audio, so this needs a separate speech-to-text service, a key for it, and a
  small cost per minute. See question 4.
- The keyboard's own microphone always works in any text box, and the composer says so.
- iPhone only lets a web app start listening after a tap, so there is no wake word. Press and hold, then talk, is
  the closest thing.
- Spoken replies are possible later. Off by default.

### Cost and limits

- The `assistant` function gets what the roadmap already plans for the `ai` function: sign-in required, input
  checks, and a daily cap you choose, with a clear "limit reached" message.
- It streams, so words appear as they are written, and it reuses the unchanged part of each request (prompt
  caching) to keep cost down.
- Rough cost of one question with a couple of lookups (an estimate, to be measured in the first build step):
  a few cents on Claude Opus 5.5, about half that on Sonnet 5.5, a fraction of a cent on Haiku 5.5. See question 3.

### Notes for whoever builds it

- Commands live in typed modules under `src/commands/`, each with a test, and are exposed to `app.js` on `window`.
  Each case in the big click handler shrinks to one line that calls its command. This is also the first real step of
  the roadmap item "move `app.js` into typed modules".
- A command is `{id, title, description, input schema, kind: read | navigate | change | risky, run(args, ctx)}` and
  returns `{summary, undo?}`. `kind` drives the confirmation table above.
- The `assistant` function uses the Claude Messages API with tool use; tools are the commands, and they run in the
  browser because the data and the screen are there. The default model is `claude-opus-5-5`: thinking cannot be
  turned off, so set `effort` (start at `low` for commands); `tool_choice` must stay `auto`; handle the `refusal`
  stop reason and send `fallbacks`; stream. Read the `claude-api` skill before writing it.
- Anthropic's hosted Managed Agents is the alternative. Not recommended here: the tools must run in the browser
  anyway, it bills session time on top of tokens, and it keeps conversation history on Anthropic's side until
  deleted, which is a poor fit for a private journal. See question 10.
- Text read from your records (an email, a pasted document) is data. The system prompt says so, and risky commands
  always need your tap, so a sentence hidden in an email cannot make the assistant delete things.

---

## Part 4: capture

| Change | Detail |
|---|---|
| **Autosave** | Every pause in typing and every dictated phrase is saved within a second, and again when the app goes to the background. Nothing depends on pressing a button. |
| **Drafts** | Closing Capture keeps the text as a draft. A Drafts row at the top of Capture shows the count; tap it for the list (first line, time, word count), swipe to delete. New Draft starts another without losing the current one. Drafts are stored in your account so they follow you from phone to laptop, with a copy on the device in case there is no signal. |
| **Never lose a submit** | A capture is removed from Drafts only after it has saved. With no connection it stays in Drafts marked "Waiting to send" and goes when the connection returns. |
| **Enter key** | Enter always makes a new line. ⌘↩ or Ctrl+↩ submits. Under the box, a checkbox "Enter to Submit" for anyone who prefers the old way, remembered in your account. The one-line quick-add boxes on pages keep Enter. |
| **Words** | The button is **Save and Process**; the second button is **Save Only**. "Process" is the app's word for the AI reading a capture and proposing tasks, events and notes. Every "sort", "sorting" and "sorted" in this sense changes, in the interface and in the assistant ("process my inbox"). |
| **Journal entry** | The type is removed; the choices are Auto, Task, Event, Note. A long entry is a note, as it already is underneath. A built-in **Journal** collection is added, and Process suggests it when an entry reads like a journal (about your day, in the first person). Collections are the app's tags: one item, many collections. No separate tag system. |
| **Layout on a phone** | Full sheet. The text box takes the screen. Type, day and sphere collapse into one line under it ("Auto · Today · Sphere picked automatically") that opens a sheet. A large microphone and Save and Process sit at the bottom, above the keyboard. |
| **From outside the app** | An iPhone Shortcut ("Capture to Second Thoughts") that sends text or a shared link to a small `capture-in` function, protected by a personal token. It lands in Drafts or goes straight to Process, your choice. iPhone does not let a home-screen web app appear in the share sheet by itself, as far as I know, so a Shortcut is the route. |

---

## Part 5: order of work

One small pull request per line, as the repo rules require. Sizes: S is under an hour of Claude's work, M a session,
L several sessions. Model advice follows the owner's coaching rule: the strongest model for decisions that are hard
to undo, a lighter one for well-specified work.

### A. Quick fixes (can ship before anything else)

| # | Change | Size | Model |
|---|---|---|---|
| A1 | Dictation: keep interim text on Stop, show errors, icon instead of emoji. Owner tests on iPhone. | S | Sonnet, medium |
| A2 | Sheets always above the drawer and the tab bar; opening one closes the drawer. | S | Sonnet, medium |
| A3 | Capture: Enter makes a new line, ⌘↩ submits, "Enter to Submit" checkbox. | S | Sonnet, medium |
| A4 | "Save and Process" and "Save Only"; replace sort with process everywhere. | S | Sonnet, low |
| A5 | Remove the second New on phones; fix "Overdue · Nov 30" and "Moved 2×". | S | Sonnet, low |

### B. Safety (already on the roadmap; must land before step E4)

| # | Change | Size | Model |
|---|---|---|---|
| B1 | CI on every pull request, and `npm test` (roadmap 2.1, 2.2). | M | Sonnet, medium |
| B2 | Soft delete and Trash (roadmap 1.2). | M | Opus, medium |
| B3 | Failed saves are reported and undone (roadmap 1.3). | M | Opus, medium |
| B4 | A session undo list that commands write to. | M | Opus, high |
| B5 | Harden the AI function: daily cap, input checks (roadmap Phase 3). | M | Opus, medium |

### C. Phone design language

| # | Change | Size | Model |
|---|---|---|---|
| C1 | Tokens (`--tap`, `--row`, layers), one breakpoint, `dvh`, touch sizes; the Phone chapter in `docs/DESIGN.md`. | M | Opus, high |
| C2 | One sheet component; `#modal`, `dialog.sheet`, the inspector and menus all use it on a phone. | L | Opus, high |
| C3 | Tab bar, More page, top bar with Ask and back. | M | Opus, medium |
| C4 | Phone header: chip row and Filter sheet, on every list. Move `ctlp` pages onto `pbar`. | L | Opus, medium |
| C5 | Rows at 52 px, swipe actions, long-press menu. | M | Opus, medium |
| C6 | Today on a phone. | M | Opus, medium |
| C7 | Inbox on a phone. | M | Opus, medium |
| C8 | Quiet counts (Part 2) on phone and desktop. | M | Sonnet, medium |
| C9 | Notes, People, Events, Collections, Images: header, rows, icons over buttons. | L | Sonnet, medium, one page per pull request |
| C10 | Install as an app: service worker, manifest, hint, back arrows. | M | Opus, medium |
| C11 | Accessibility pass: contrast, focus, labels, reduced motion. | S | Sonnet, medium |

### D. Capture

| # | Change | Size | Model |
|---|---|---|---|
| D1 | Drafts: autosave, several drafts, synced. | M | Opus, medium |
| D2 | "Waiting to send" when offline. | S | Opus, medium |
| D3 | Journal type removed; Journal collection; existing journal notes added to it (a data change: backup first). | M | Opus, medium |
| D4 | Capture as a full sheet on phones, shared composer with Ask. | M | Opus, medium |
| D5 | iPhone Shortcut and the `capture-in` function. | M | Opus, medium |

### E. Assistant

| # | Change | Size | Model |
|---|---|---|---|
| E1 | Command registry and the first 15 commands (navigation, task basics, capture, lookups), with tests; the click handler calls them. | L | Fable or Opus, high |
| E2 | The `assistant` function: tools, streaming, caching, cap. | M | Opus, high |
| E3 | Ask on phone and web, read-only: questions about your data. **This is the first step you can use.** | M | Opus, medium |
| E4 | Commands that change data, with preview cards and Undo. Needs B2 to B4. | L | Opus, high |
| E5 | Voice in Ask; press and hold on the centre button. | M | Opus, medium |
| E6 | Search or Ask box and ⌘K. | M | Sonnet, medium |
| E7 | Existing AI features as commands (✨ actions, Process, sweeps, Find More, summaries). | L | Opus, medium |
| E8 | The remaining commands, a group per pull request. | L | Sonnet, medium, in parallel |

### F. Later

People as a story (person page leads with the timeline), reminders and notifications, spoken replies, full offline
editing, a native app.

### Suggested sequence

A (all five) → C1 to C3 and D1 (the changes you will feel daily) → B alongside the rest of C → E1 to E3 → D2 to D5
→ E4 onward. Steps in different letters rarely touch the same code, so two can run at once.

---

## Proposed changes to `docs/DESIGN.md`

Made in the same pull request as the step that needs them, not before.

- New chapter **Phone** (Part 1 above), replacing the one-line Phone bullet. The line "More opens the sidebar" goes.
- **Where things open:** a column for the phone, where every container is a sheet at one of three stops.
- **Tokens:** `--tap`, `--row`, `--tabbar` and the layer tokens; "a literal `z-index` is a bug".
- **Quiet counts** as a rule under Layout and navigation; the Inbox line about five tabs is rewritten.
- **Assistant:** the panel uses the Inspector's place; the composer; preview cards are the existing suggestion panel.
- **Copy:** "Process" defined; "sort" reserved for ordering a list.
- **Icons over buttons:** the microphone and close icons in Capture.
- `scripts/check-design.mjs` also fails on a literal `z-index` and on a tap target under `--tap` where it can tell.

---

## Questions for you

Each has my recommendation first. The plan above assumes the recommendation.

1. **More:** a page (recommended) or a sheet from the bottom?
2. **Centre button:** tap for Capture and hold for Ask (recommended), or keep it Capture only and reach Ask from the
   top bar alone?
3. **Assistant model and daily cap.** Opus 5.5 (recommended to start, best at choosing the right command), Sonnet 5.5
   at about half the cost, or Haiku 5.5 for almost nothing. And a daily cap: 200 requests a day suggested.
4. **Speech-to-text service**, only if Safari stays unreliable after A1: are you willing to add a second provider and
   key?
5. **Spoken replies:** wanted at some point, or never?
6. **Veracross sphere:** should the assistant read it and change it only with a confirm (recommended, matches the
   existing rule), or not read it at all?
7. **How much the assistant does without asking:** the middle setting in the table (recommended), or always ask?
8. **Journal:** remove the type, add the Journal collection and move existing journal notes into it (recommended)?
9. **Assistant conversations:** forgotten when you close the panel, with a Save as Note button (recommended), or kept
   as history?
10. **Assistant plumbing:** the Messages API through your own function (recommended), or Anthropic's hosted Managed
    Agents?
11. **Reminders on the phone** (possible once the app is installed to the home screen): wanted?
12. **Swipes:** the defaults above, and should there be a setting to turn them off?

## What Claude cannot check

- Anything on a real iPhone: dictation, the installed app, swipes, the keyboard covering a sheet. Each phone step
  ends with a short test list for you.
- The live app with your data. Claude sessions cannot sign in.
