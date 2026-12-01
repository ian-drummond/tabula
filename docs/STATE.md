# Current state
The one living status file. Rewrite at the end of every session that changes code or decisions. Last updated: 2026-12-01.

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
- **Phone, assistant and capture plan: `docs/product/plan-mobile-and-assistant.md`, approved 2026-12-01 with all recommended answers.**
  Step A (five quick fixes) is built as separate commits on `claude/fervent-keller-2n0zpd`, no pull request yet: A1 dictation keeps what
  was said at Stop and shows errors (6 tests, `npm test`); A2 sheets sit above the drawer and tab bar and opening one closes the
  drawer; A3 Enter makes a new line, ⌘↩ or Ctrl+↩ saves, "Enter to Submit" checkbox; A4 "Save and Process" / "Save Only" and "process"
  instead of "sort"; A5 one New on a phone, "Overdue · Nov 30" (red) and "Moved 2×". None of it has been run on a phone or in a browser.
  Phone mockups: https://claude.ai/artifact/5bisi9344BAVk4xPbrneWj (the More screen is written but its publish was denied, so it is empty).
- Waiting for the owner to test PR 14's features on the live app. Nothing has been run in a browser by Claude.

## Waiting on the owner (manual)
See roadmap.md §1 (Google contacts steps, Supabase function redeploy, reconnect).

## Next, in order
0. Owner tests step A on an iPhone (dictation, Capture settings no longer behind the panel, Enter, the buttons) and opens a pull request when happy.
   Then, from the plan: C1 to C3 (phone tokens, one sheet, tab bar and More page) and D1 (capture drafts), with B (safety) alongside.
1. Fix what testing finds.
2. Phase 0 housekeeping, CI (2.1), tests (2.2), failed saves (1.3), soft delete (1.2), automatic backup (1.1): see roadmap §2.
3. People as a story (roadmap §3), LinkedIn export import, Drive upload.

## Known issues
See docs/known-issues.md. Most important: no soft delete or backup yet; failed saves are not undone; no CI or tests;
most of the 2026-11-30 work is untested in a browser; other pop-ups may close on a redraw. Phone: tap targets under 44 px, hover-only row actions, More opens the left drawer
(plan above); step A's fixes are untested on a phone.

## Working preferences (from the owner)
- Short replies; even terser in voice chats. Offer follow-up suggestions or clarifying questions where needed.
- At the start of a task, if a different model or effort level would clearly fit better, say so in one line with the
  principle behind it, then wait for approval. Say nothing if the current setup fits. No coaching for simple questions.
- Subagents: use them automatically, on a model suited to the sub-task, for clearly parallel low-risk work (research,
  bulk lookups, independent drafts), and say in one line what was delegated. For costly, destructive, hard-to-reverse
  or nuance-dependent work, recommend the split and wait for approval. Pass these preferences into every handoff.
- Never touch any Veracross accounts or material.
- Interface changes follow `docs/DESIGN.md` (see AGENTS.md).
- Says "process" (not "sort") for the AI reading a capture. Things set aside (dismissed, ignored, done) show as a count to tap, not a list.
- Wants maximum flexibility: settings for pace, automation level and what counts as "reviewed"; the AI suggests, never applies silently.
- Fit and slip sweep (2026-12-01): `sf` in the Sweeps page. Once a day (and via Review with AI) the AI checks up to 25 Someday, month-parked, later-dated or undated tasks against the next 14 days of events and suggests Today, This Week (calendar week, Sunday to Saturday as in the rest of the app) or a month; tasks moved 3+ times are offered next month, or Someday after 6. Nothing moves without a click. Suggestions are in `meta/maint` (`fitSugs`).
- Today blocks (2026-12-01): `dash()` holds the block list (events, tasks, notes, review, summary, collections) with on, width and minimized per block, plus smaller text and more detail; stored in localStorage `bj_dash`. Blocks drag, resize (half or full), minimize to a bottom tray, and are switched on and off in the View panel. Only the Columns layout uses blocks.
- Shared header (2026-12-01): `pbar()` and the restyled `ctlp` give Today, Inbox, lists and the Sweeps page one card of labelled rows (Show, Sweeps, Filter, View). Today's day bar became the Show row (Today, This Week, Next Week) plus a Sweeps row; Review Today lives in the More menu and the sweep icon.
- Unlink (2026-12-01): rows in a page's linked list (notes, tasks, events) have an unlink icon on hover; it asks first and removes the link both ways. The AI's rule for linking an existing event is now stricter (same occasion only).
- Notes, mentions and capture (2026-12-01): derived events and tasks now carry the relevant information from their source note (AI guide change; a note's menu has Update Linked Items from This Note, and the sweep `rs` fills items that have no description). Every capture is formatted and lightly edited by default (setting under Settings, Capture…; the original is kept on the capture record and as `original` on the note); the ✨ menu leads with Format and light edit and formats more aggressively. Note text boxes never shrink. `@` mentions: `@[Name](kind:id)` renders as a link with a hover card (Open, Change, Remove link), an `@` picker prefers recents, and the search covers everything (`public/legacy/app.js`, section mentions).
