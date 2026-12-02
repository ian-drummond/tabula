# Current state
The one living status file. Rewrite at the end of every session that changes code or decisions. Last updated: 2026-12-02.

## Where we are
- Product: see docs/PRODUCT.md. Version: read it from `package.json`.
- Shipped and merged (PRs 11 to 14): smart capture (every quick add is read by the AI, kept raw, filed as an Inbox proposal;
  split, linked events, corrections learned, auto-file rules); attachments (in app or links only); ignored people, organizations,
  tasks and events; sweeps as data (Sweeps page, custom sweeps, pace of 5 a day, retire and restore, AI suggestions); collection
  types (a label); Google sign-in plus Calendar, Gmail and Contacts feeding Review Today and people details; first, last and
  preferred names with "Other names"; organizations over time (relationship, title, start and end as a date or year) and
  organization types; approximate dates; a daily scan that suggests names, organizations, new people, links and collections;
  Find More About This; one related-items view (List, Cards, Board, Timeline). Details of each are in `docs/decisions.md`.
- Inbox redesign (2026-11-30): proposals show as Today-style rows with quick fields, Mine or Others (also guessed for calendars named for a person), Confirm and Dismiss, and a … menu; sticky bulk bar. Open pull request: #23 (Today rearranging, priority icon, dropdown padding, and the sweep "Tasks that fit now, or have slipped"), keeps the sidebar Settings menu open across redraws (background tasks redraw the sidebar).
- Style guide: `docs/DESIGN.md` now covers object pages, the Sweeps page and suggestion panels. New work follows it (AGENTS.md).
- Working rule added: fix the general logic, not the instance; examples go in `docs/product/capture-examples.md`.

## In progress
- **Waiting on the owner (2026-12-02):** the daily backup in the private repo `ian-drummond/second-thoughts-data` (records as
  one JSON file each, plus Storage files; restore script; dry run unless `--apply`) runs once two secrets are added there
  (roadmap §1). The `ai_usage` migration is run and all five Supabase functions deploy from GitHub Actions on merge (the
  owner added `SUPABASE_ACCESS_TOKEN`, scoped to the second-thoughts project); first deploy succeeded 2026-12-02.
- **Tags redesigned (2026-12-02, after the owner tried per-branch settings):** spheres are a field with their own page
  (`#tags:spheres`) and sidebar section; tags have no fixed top level and carry their own settings (sidebar, AI, one per item
  for the tags inside, emoji, color, image); every tag and sphere has a full page (`#tag:<id>`, collections at `#coll:<id>`)
  with the standard list views, the people and organizations that carry it, the tags inside it, and its settings. Row labels
  are gone. Undo toasts last 5 seconds and close on the next click. Not tried on the owner's real data yet.
- **Inbox cards (2026-12-02, modelled on the owner's other app):** sticky "Sorting the inbox" progress, groups by source,
  cards with kind and sureness, Why it's here, source, quote, a read-only summary with Edit details, and one bottom row of
  actions (Confirm, Already Done, Merge Into…, Snooze, Dismiss with reasons, Edit…). Entry cards keep the owner's words once
  with Revise… on demand. Checked in demo mode on a desktop and phone width.
- **Built 2026-12-02 (this session, after tags step 6):** convert any item to another kind (`src/convert.ts`; … menu,
  selection bar, editor's Type switch, `convert_item`); every selection bar holds its actions in one More menu (text link) that
  scrolls when long; two devices no longer overwrite each other (version-checked saves, field-by-field merge in
  `src/merge.ts`, catch-up on wake); tags finished (filing under groups, "one per item" rules in Collections, Needs a look);
  assistant streams answers and has commands for people, organizations and collections (40 tools); tests 38 → 80 (firstJson,
  importZip, db conflicts, stream parser, commands); README names the new backup repo.
- **Tags proposal (2026-12-02, owner's request):** `docs/product/plan-tags.md` merges spheres and collections into one tag object
  (nesting, many-to-many, AI reads one catalog). Based on an inventory of every use in the code and a
  survey of 12 apps. Revised: any depth, rules on any tag, one home plus shortcuts, a full tag manager (Tree, Columns, Map,
  Table; drag and drop; multi-select). All seven decisions settled (owner chose the recommendations). Step 1 built: `src/tags.ts` (catalog, tagsOf, branches,
  one-per-item, find by name or path, catalog text for prompts) with tests; the app's filters, grouping and collection chips and
  the assistant's search (`tag`, children included) read through it. Checked on demo data: identical results for every item.
  Step 2 (first part) built: Library › Tags (Tree, Table, drag to move or reorder, Select › Move To…, New Tag, Rename, Delete
  Group, one-click Work/Personal arrangement); `tags` records hold placement and group tags; items untouched. Step 2b built: details
  panel beside the tree, shortcuts, Columns and Map, keyboard (Tab and Shift-Tab indent and outdent). `#` in text opens the tag picker
  and files the item (sphere replaces, collection adds; a new name makes a collection). The item editor has one Tags row
  (sphere chip, collection chips, + Tag…). Step 3 built: the AI prompts read
  spheres and collections (with meanings and definitions) from the tags and answers are matched by name or path; keywords,
  calendars and email domains are editable tag signals, seeded from the old code rules (same results on test phrases) and learned
  on confirm. Step 4 (reshaped) built: people carry
  tags (person page; one-time "tag people from their area" with a backup download first and Undo; Family, Friends, Church as
  groups under Personal); a person's tags decide their sphere. Items keep sphere and colls as the record; their own `tags` only
  adds groups. Organizations carry tags too (org page; they set the sphere of their people who have no tags). Step 5a built:
  every item save also stores its full tag list (`storedTags`), so the old fields can go later with nothing lost. Next: step 5b
  done the same day, reshaped: items are stored without `colls` (collections live in `tags`, read back on load); `sphere` stays
  stored. No backfill; each item converts when saved. Step 6 done: the guide is current and the sidebar's Spheres section follows the tree (Work › Veracross,
  Gordon College; Personal › Asbury Grove, Core Homeschool Learning).
- **Collections, select anything, start dates (2026-12-02, owner's request from two screenshots).** One pull request, one commit per
  change so each can be reverted (Claude could not merge #37 itself: the permission check refused; see roadmap §1):
  1. Group-and-sort icon is three sliders (the arrow read as a sort-direction button).
  2. Collection types removed (owner: collections are the tags). The Collections page now follows the task-list pattern: header
     bar (search, Filter: holds, sphere, dynamic; View: List or Cards, Group, Sort), standard rows (no folder emoji, no second New),
     Archived as a quiet count. More › Select Collections (Merge…, Archive, Delete, Undo); drag a collection onto another; Merge
     With… in row and page menus. Merge offers One collection (others archived) or Keep them all (items also filed in one named
     collection). Command `merge_collections`. People's search now shows in its header bar.
  3. Select mode for any item: Select Items on Notes, collection and person pages; Add to Collection… (pick or start one), Remove
     from this collection, Delete (soft), Merge for several notes or events. Task-only actions appear only for all-task selections.
  4. Optional task start date: "+ Start Date" in the task's When section; the task shows each day from start to due, labelled
     "Due Fri, Dec 4" (orange on the due day). Command `set_start_date`.
  All checked on `/?demo` (desktop; Collections also at phone width), with Undo. Not tried on the live data. Merged as #37.
- **Follow-up (PR #38):** Collections Table layout; a visible Select button in every list's header bar (the owner couldn't find
  it in the … menu); on a phone Select, Filter and View are icons.
- **Merge or link tasks (2026-12-02, owner's request).** Drag a task onto another: sheet with Link Them or Merge…; Merge shows the proposed task to edit, then archives the other (Undo restores both). Twin: Merge or Link With… in a task's … menu. Commands `link_items` and `merge_tasks`. Checked on `/?demo` on the Tasks list and the Timeline layout (middle drops merge, edges reorder). Not tried with a real mouse on live data. **Select mode on task lists (same request):** More (…) › Select Tasks; sticky bar with Done, Move, More (priority, list, sphere, link, merge, drop, archive); every action has Undo; Merge Selected opens the same proposal sheet for any number of tasks. Select mode also works on Today (Select all takes the day's open tasks); checked on `/?demo`. **Drag works for notes and events too** (owner's "proceed with all"): any two tasks, notes or events can be linked; two notes or two events can be merged (proposal form, command `merge_items`); a note dropped on an event offers Move Note into Event; Merge or Link With… is in every task, note and event menu. Checked on `/?demo` (event on event, task on event, note on event, note on note, with Undo).
- **Inbox on a phone (2026-12-02, owner's request from a screenshot).** Rows are compact: title with time and Mine/Others icon on one line, one line saying where it came from, then always-visible Confirm, Edit and Dismiss (and …). The "Sphere: calendar name, wording like your other items" text is gone. The Edit sheet and other sheet forms stack to one column (they ran off the right edge). Demo data has an event and an email task like the owner's. Editing overhaul PR #31 is merged; next there is organizations, events and the people-review form (roadmap §3).
- **Editing overhaul (2026-12-01, PR #31, merged).** Owner approved a mockup: people and collections are now edited on their own page
  (Edit → form in place, Cancel and Done in the top bar, Esc cancels), one column with labels above fields, sections Name, About,
  Organizations, Contact, Notes; optional fields behind "+" links (email and phone always show); organizations as two-line entries with
  a Day/Month/Year "How exact" select (organization dates may now be `YYYY-MM`). Merge Into…, This Is Me and Archive… moved to the …
  menu; no emoji on Archive; relationship chips sit inside one field box. Guide updated (`docs/DESIGN.md` › Editing objects). Checked on
  `/?demo` at desktop and phone width. The owner merged it. Next: organizations, events and the people-review form on the same pattern (roadmap §3).
- **Phone, assistant and capture plan (`docs/product/plan-mobile-and-assistant.md`) is built and live** (pull requests #25 to #28,
  all merged by Claude on 2026-12-01). One commit per step, so any one can be reverted:
  - Quick fixes: dictation keeps what was said at Stop and reports errors; sheets above the drawer and tab bar; Enter makes a new line
    in Capture (⌘↩ saves, "Enter to Submit"); "Save and Process"; one New on a phone; "Overdue · Nov 30", "Moved 2×".
  - Phone design language (Phone chapter in `docs/DESIGN.md`): layer tokens (the design check rejects a literal z-index), 44 px touch
    targets, bottom sheets with a grab handle, menus as sheets, a More page instead of the drawer, a "Go to" day sheet, Today as plain
    sections with one row of chips, one-row list headers, swipe and hold on rows, compact Inbox rows, back arrows, quiet counts
    (Inbox New only; Tasks Open only; People not tracked).
  - Capture drafts: autosave, several drafts synced as a `drafts` collection, "waiting to send" offline; no "Journal entry" type
    (long entries join a built-in Journal collection); capture from an iPhone Shortcut (`capture-in` function).
  - Safety: soft delete with Archived › Deleted and Restore; failed saves retried, then reverted with a message; CI workflow.
  - Assistant: 20 commands with Undo (`src/commands.ts`), the `assistant` Edge Function (Opus 5.5, daily cap 200), the Ask sheet
    (speech-bubble button, ⌘K, Enter in Search, hold + on a phone), preview cards for bulk changes, Settings › Assistant….
  - After #25 (2026-12-01, owner's request): confident captures are added directly with Undo; the rest go to the Inbox; the
    confidence bar is learned from what the owner does (Settings › Capture… shows it and has "Add directly" and Start Learning
    Again). The auto-file switch list is gone. No "journal" wording outside the Journal collection. No Veracross special cases.
  - Names (#28): a word counts as a person only when written as a name (capitalized; not in a contraction like "don't";
    everyday-word names such as Will or Mark not at the start of a sentence). Fixes "I don't…" tagging Don Humpton.
  - Dates read naturally with the weekday everywhere ("Mon, Nov 9", "Today · Tuesday, Dec 1", "November 2026"; year only when
    not this year). A person's Photos are one quiet line when empty, else a foldable panel with small or large thumbnails.
  - Install as an app: service worker for the app's own files, theme colours, one-time install tip, Reduce Motion.
  - Dev: `/?demo` opens the app on made-up data (with a scripted assistant) for screenshots; `npm test` runs 12 tests.
  Checked in a phone-sized browser on demo data (screens, drafts, offline send, swipes, Ask, Restore). Not run on a real iPhone or
  against the live database or the real assistant function.
- Waiting for the owner to test PR 14's features on the live app.

## Waiting on the owner (manual)
See roadmap.md §1. New: apply the `ai_usage` migration, deploy `assistant`, `ai` and `capture-in`, set the capture secrets, and
add the merge permission rule to `.claude/settings.json` (Claude is not allowed to edit its own permissions).

## Next, in order
1. Owner does roadmap §1 and tests on the iPhone (list in roadmap §5). Fix what testing finds.
2. Automatic backup (roadmap 1.1), two devices overwriting each other (1.4), migrations tracked (2.3), Dependabot (2.4).
3. Assistant: stream answers word by word; more commands (people and organization edits, collections, Find More, meeting summaries);
   server-side transcription if Safari dictation is still unreliable.
4. People as a story (roadmap §3), LinkedIn export import, Drive upload.

## Known issues
See docs/known-issues.md. Most important: no automatic backup yet; two devices can overwrite each other; everything built on
2026-12-01 is untested on a real phone and against the live data; the assistant answers in one piece, not word by word.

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
- Interface changes follow `docs/DESIGN.md` (see AGENTS.md).
- Says "process" (not "sort") for the AI reading a capture. Things set aside (dismissed, ignored, done) show as a count to tap, not a list.
- Wants maximum flexibility: settings for pace, automation level and what counts as "reviewed"; the AI suggests, never applies silently.
- Fit and slip sweep (2026-12-01): `sf` in the Sweeps page. Once a day (and via Review with AI) the AI checks up to 25 Someday, month-parked, later-dated or undated tasks against the next 14 days of events and suggests Today, This Week (calendar week, Sunday to Saturday as in the rest of the app) or a month; tasks moved 3+ times are offered next month, or Someday after 6. Nothing moves without a click. Suggestions are in `meta/maint` (`fitSugs`).
- Today blocks (2026-12-01): `dash()` holds the block list (events, tasks, notes, review, summary, collections) with on, width and minimized per block, plus smaller text and more detail; stored in localStorage `bj_dash`. Blocks drag, resize (half or full), minimize to a bottom tray, and are switched on and off in the View panel. Only the Columns layout uses blocks.
- Shared header (2026-12-01): `pbar()` and the restyled `ctlp` give Today, Inbox, lists and the Sweeps page one card of labelled rows (Show, Sweeps, Filter, View). Today's day bar became the Show row (Today, This Week, Next Week) plus a Sweeps row; Review Today lives in the More menu and the sweep icon.
- Unlink (2026-12-01): rows in a page's linked list (notes, tasks, events) have an unlink icon on hover; it asks first and removes the link both ways. The AI's rule for linking an existing event is now stricter (same occasion only).
- Notes, mentions and capture (2026-12-01): derived events and tasks now carry the relevant information from their source note (AI guide change; a note's menu has Update Linked Items from This Note, and the sweep `rs` fills items that have no description). Every capture is formatted and lightly edited by default (setting under Settings, Capture…; the original is kept on the capture record and as `original` on the note); the ✨ menu leads with Format and light edit and formats more aggressively. Note text boxes never shrink. `@` mentions: `@[Name](kind:id)` renders as a link with a hover card (Open, Change, Remove link), an `@` picker prefers recents, and the search covers everything (`public/legacy/app.js`, section mentions).
