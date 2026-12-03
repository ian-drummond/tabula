# Current state
The one living status file. Rewrite at the end of every session that changes code or decisions. Last updated: 2026-12-03.

## Where we are
- Product: see docs/PRODUCT.md. Version: read it from `package.json`. Details of every feature are in `docs/decisions.md`
  and `docs/DESIGN.md`; this file only says what is new and what is open.
- **Built 2026-12-02, last pull request of the day (ideas from the owner's work tracker app; the owner picked all four):**
  - **Needs your attention** block first on Today: tiles for Overdue, Inbox to sort (new since you last looked), Waiting to
    follow up, Too many priorities, Sweep; each opens its list (`src/attention.ts`, `window.tabulaAttention`).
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
  tag opens its page (Details in the … menu shows the drawer); item tag chips link to the tag page. Not built: related items grouped by
  kind on the tag page; non-collection tags still don't show in row chips or the detail line. Checked by CI only, not in demo mode.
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
1. Owner tries today's work on the live app and the iPhone (roadmap §5). Fix what testing finds.
2. Small leftovers from today (roadmap §3): cap and Inbox-seen sync across devices, Export on a phone, due periods in AI capture.
3. Migrations tracked (2.3), Dependabot (2.4); assistant commands for Find More and meeting summaries.
4. **Documents** (plan: `docs/product/plan-documents.md`). Built 2026-12-03 (both in pull request #62, still a draft):
   - Step 1: the `document` kind, Library › Documents, add by button, drop anywhere or paste, Convert both ways, `add_document`.
   - Step 2: text from web pages (`fetch-doc` Edge Function, which only fetches; stripping in `src/docText.ts`) and from dropped
     or picked Word, PDF, HTML and text files (browser); text saved in Details; the status line with Read Text Again;
     `refresh_document` command; More › Add Document From File…; 179 tests; checked in demo mode (link read, file drop).
   - Step 2 merged (#62); `fetch-doc` deployed. Not yet tried by the owner on a real article, PDF or Word file (roadmap §5).
   - Step 3 (this branch): Drive links read through the `google` function's new `drive_read` action (Docs, Slides, Sheets as CSV,
     PDF, Word, text; folders and forms give a name only); the Drive name becomes the title; the sign-in now requests
     `drive.readonly`; 196 tests; checked in demo mode against stand-ins only.
   - Step 4 (same branch and pull request #63): Settings › Appearance › Attachments › **My Google Drive** keeps added files in a
     "Second Thoughts" Drive folder (`drive_upload` action, up to 10 MB, link built from the file id); documents made from such a
     file are Drive documents; falls back to the app's storage with a toast; 201 tests; demo mode only.
   - Needs the owner: merge, wait for the deploy, then Data › Google › Disconnect and Connect Google again (the earlier
     reconnect did not grant `drive.readonly` because the code did not ask for it). Then try dropping a real Google Doc link,
     and dragging from Drive's own file list (what that drag carries is unconfirmed).
   - Next: 4 (upload to a "Second Thoughts" folder), 5 (AI title and summary). Also done: Data page › Not tracked folds.
5. People as a story (roadmap §3), LinkedIn export import.
6. Offered, not asked for yet: have the AI learn from the owner's Dismiss reasons in the Inbox.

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
