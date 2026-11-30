# Current state
The one living status file. Rewrite at the end of every session that changes code or decisions. Last updated: 2026-11-30.

## Where we are
- Product: see docs/PRODUCT.md. Version: read it from `package.json`.
- Most recent work: app renamed to Second Thoughts; design system phases 1 to 5 and brand pieces done
  (`docs/DESIGN.md`); safety, quality and phone-app plan written (`docs/product/plan-safety-quality-phone.md`).
- This session: small fixes (people-review count, weekly review reschedule buttons, monthly log header and day details, density into More, quick add no longer defaults to task) and a smart-capture/sweeps design draft (`docs/product/smart-capture-and-sweeps.md`). Smart capture step 1 built: auto-mode quick add saves the raw entry as a capture and files a proposal in the Inbox (shows what you wrote, what it thinks and why, with a Review link); new `quick:` auto-file rules learn from accepts. Step 2 built: longer entries get an AI re-read that can split them into pieces, shown together under "From your entries" in the Inbox with the original, a "tell me what to change" box and Confirm all; the small add boxes and monthly-log quick adds now also go through the Inbox. Also built: similar-item suggestions on Inbox cards (merge into it, keep both and link, not the same); kind corrections are remembered and change the guess after two like corrections; dictate a correction; attachments (files stored in the app, or links only, chosen in Appearance) on captures and items. Ignored people built: "Don't track" on a new person in an Inbox card and in people review; ignored names are not suggested again (stored in `meta/ignored`), listed with Restore on the Data page under Not tracked. Ignore now covers people, organizations, tasks and events (Dismiss and ignore on Inbox cards, Don't track on an organization page; all restorable under Data, Not tracked); guesses flag people only named in meetings. Sweeps are now data: new Sweeps page (#sweeps, linked from the weekly review and an attention chip) with cadence, retire and restore, your own sweeps, rule-based suggestions for new sweeps and for retiring ones you ignore, and an AI Suggest collections button inside a sweep. Collection types built: each collection has a Type (starter types Project, Reading list, Reference, plus your own) as a plain label (no fields) chosen on its page; the collections list filters by type and shows it. Types live in `meta/ctypes`. Google sign-in works (deployed by the owner). Calendar and Gmail now feed Review Today: `google` function actions `calendar` and `gmail`, `S.mcp` in `src/platform.ts` wraps them for the app's connector hooks, `pullMail` turns recent mail into Inbox proposals. Needs the `google` function redeployed. Earlier note: Edge Functions `google` and `google-callback`, table `google_tokens`, and a Google panel on the Data page (Connect, Disconnect, status). Drive reading is not built (needs one more Google permission). Setup and deploy steps: `docs/product/guide-google-setup.md`. Drive upload is planned only (`docs/product/plan-google-and-attachments.md`).
- Branches: sessions work on their assigned `claude/…` branch; one small change per pull request; no PR unless asked.

## In progress
- Nothing mid-flight; all work committed once the docs-standard change is pushed.

## Waiting on the owner (manual)
See roadmap.md §1.

## Next, in order
1. Phase 0 housekeeping (roadmap §1 and §2).
2. CI (2.1), then test setup (2.2).
3. Failed saves (1.3), soft delete (1.2), then automatic backup (1.1).
Full order and sizes: `docs/product/plan-safety-quality-phone.md`.

## Known issues
See docs/known-issues.md. Most important: no soft delete or backup yet, failed saves are not undone, no CI or tests.

## Working preferences (from the owner)
- Short replies; even terser in voice chats. Offer follow-up suggestions or clarifying questions where needed.
- At the start of a task, if a different model or effort level would clearly fit better, say so in one line with the
  principle behind it, then wait for approval. Say nothing if the current setup fits. No coaching for simple questions.
- Subagents: use them automatically, on a model suited to the sub-task, for clearly parallel low-risk work (research,
  bulk lookups, independent drafts), and say in one line what was delegated. For costly, destructive, hard-to-reverse
  or nuance-dependent work, recommend the split and wait for approval. Pass these preferences into every handoff.
- Never touch any Veracross accounts or material.
- Interface changes follow `docs/DESIGN.md` (see AGENTS.md).

- Sweep fixes (2026-11-30): counts are no longer capped at 40; related-items sweep proposes moving a note into its event, compares both items, and the "mentions an event" sweep is gone; new sweep for notes that are only a title with a bulk retitle; people-review double-counting removed; migrated 3+ items leave the list once triaged (`carryAck`).
- People enrichment built (needs People API enabled, the contacts scope, a `google` redeploy and a reconnect; see the guide): sweep `pg` offers details from Google Contacts (exact single name matches only, empty fields only), and people review has Look up in Google (Contacts plus Gmail search, AI reads the email signature). Work or personal is guessed from the email domain and left as a guess to confirm. LinkedIn export import is next.
- Names and review load (2026-11-30): people now have first, last and preferred name (preferred shows in place of the first name via `dispName`; `pfull` is the legal name for data flows and matching); "nickname" is now "Other names", only to help the AI recognise someone. Existing names were split automatically (`migratePeopleNames`). People review needs only a first name by default (last name, relationship, how you know them and work/personal are opt-in); relationship, how you know them and work/personal are opt-in checkboxes on the Sweeps page. Maintenance sweeps are paced (default 5 a day, per-sweep override, Show 5 more, Skip for 30 days); time-sensitive sweeps (`tier: "time"`) always show. Background enrichment runs once a day (Off / Suggest / Automatic with Undo), settings in `meta/maint`.
- Organizations over time and note mining (2026-11-30): `person.orgs` holds several organizations with start and end (full date or year), role and notes; `company`, `role` and `org` mirror the current one (`syncCurrentOrg`, `reconcileCurrent`). Existing single organizations were turned into one entry each on load. New `place` ("Lives in"). A daily background scan (`mineNotes`, setting on the Sweeps page) suggests other names, preferred names, organizations and places from notes; the sweep `mn` lists them to confirm.
- Mining widened (2026-11-30): the daily scan (`mineNotes`) now reads tasks, notes, events, people, organizations and collections (changed records are re-read) and suggests other and preferred names, places, organizations over time, new people, new organizations, tagging a mentioned person on a record, and collections. Sweep `mn` lists them; Apply never happens without a click.
- Fuzzy dates, org relationships and capture (2026-11-30): events and notes can have an approximate date (`datePrec` month, season or year; `dateApprox`; `dateText`), stored as the middle of the period; pills, the item editor, the Inbox card, and approximate-date panels on the month and year logs show them; quick add reads phrases like "summer of 2004" and "around 2011", and the AI is asked for YYYY or YYYY-MM when a date is vague. Person organization entries gained `rel` (student, employee, teacher…) and `role` is now labelled Title. Organizations have a `type` (editable on the org page; the sweep `ty` has a Guess types with AI button; mining also fills it). The org page has Add a group of people… (describe a group, paste names or add a yearbook photo; the AI reads it, matches existing people, and adds start, end, relationship to each after you confirm). Quick add: more action verbs count as tasks, and a task that mentions an event links to it or offers to create it.
