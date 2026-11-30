# Smart capture and living reviews: design draft
Status: ideas for discussion, nothing built. Owner wants to spend time ideating before building.

## Principle
Throw anything at capture; the system decides what it is, files it, and asks only when it is unsure. Nothing is lost,
and the owner can always see and correct what the system thought.

## 1. Capture (input)
- One box: type or dictate. Attach images and files (reuse image shrink and storage; files need a new asset type).
- No kind pills by default. "Auto" is the only mode; an override stays under a small menu.
- Submitting never blocks. The raw entry is saved first (as a capture record, kept verbatim), then sorted.
- A toast links straight to the new Inbox card ("Review it").

## 2. Sorting (AI pass, runs after submit)
Output is a **proposal bundle** for one capture, not loose items. Each piece has a kind, text, date/time, people,
sphere, confidence and a one-line "why". A piece can be:
- note, task (with suggested due date), event, journal entry
- link to an existing item, or merge into one ("this looks like your existing task X")
- append to a person's notes or an item's description, then drop the capture
- new person / organization / sphere / collection proposal
- **ignore** (see section 5)
A long dictation can yield: 2 notes, 1 task, 3 events, with proposed links among them. Default is "no task unless
there is an action"; descriptive statements (the tablecloth measurement) become notes.
Cheap rules run first (current `smartParse`); the AI pass runs when rules are unsure, text is long, or an attachment
is present. Everything proposed carries confidence; high-confidence, low-risk pieces can later be auto-accepted.

## 3. Guided review (Inbox)
Mirrors the Needs-your-attention flow: one capture at a time, big and calm.
1. Top: the original entry (and attachments), always visible.
2. Below: "I read this as…" with each proposed piece as an editable card and a plain-language why.
3. Per piece: Accept, Edit, Change kind, Split, Merge with existing, Drop.
4. A "Tell me what to change" box: type or dictate a correction ("make that two tasks, the second due Friday") and the
   AI revises the bundle. This is the AI conversation, scoped to this capture.
5. "Accept all" for the trusting case; "Next" moves on. Skipped captures stay in the Inbox, never vanish.
Suggested extras appear as optional chips, never pre-applied: due date, people, link to existing, new organization.

## 4. Learning
Each correction is stored (what was proposed, what the owner chose). Over time it tunes: kind guessing, which words
mean "task", which people are always ignored. Keep it inspectable: a "What I've learned" list in Settings that can be
edited or cleared.

## 5. Ignored things
New state `ignored` on people, organizations, events, tasks, topics: tracked as a minimal record
(name + kind + date ignored + count of mentions) so the system stops suggesting it, but excluded from lists,
search, counts and backlinks by default. Entry points: "Don't track" on any suggestion; a Settings page "Ignored"
to review and un-ignore. Guess helper: colleagues named only in meeting context, one-off mentions, and names the
owner dismissed twice are proposed as "probably ignore" instead of "new person".

## 6. Sweeps (regular reviews)
Today: fixed list (people cleanup, duplicates, stale migrated tasks, collections to refresh, weekly review).
Make sweeps data, not code: each sweep has a query ("items of kind X matching Y"), a cadence, an action set, and a
state (active, snoozed, retired). The AI can:
- **Propose a new sweep** when a data type goes stale ("27 someday tasks untouched 6 months: sweep them monthly?").
- **Propose retiring a sweep** when the owner skips or dismisses its items repeatedly ("You haven't reviewed X in 3
  rounds. Still care?"). Yes/no; no stays off the list but can be restored.
- **Make an educated guess** in bulk ("I'd file these 12 under Home; confirm?") with one-tap confirm or per-item fix.
- **Offer organization**: move items into or out of a collection, create a collection, or create a collection type
  (for example "Project": a collection with status, owner, next action).
- **Fold notes in**: add a note into a person's notes or an item's description, then remove the standalone note.
Customize: a Sweeps page lists every sweep with cadence, last run, items waiting, and toggles.
Counts must be one number: the badge, the headline and the destination page all use the same query (see the
people-review mismatch fix).

## 7. Build order (proposed)
1. Raw capture record + Inbox card showing original and a single proposal (rules only). Fix kind guess.
2. AI bundle proposals (split/link/merge) and the correction box.
3. Attachments in capture.
4. Ignored state and Settings page.
5. Sweeps as data; AI-proposed and AI-retired sweeps; collection types.
Open questions: how aggressive auto-accept should be; whether files are stored in Supabase storage or only linked;
cost cap for the AI pass.

## 8. People as a story over time (ideas, not built)
Goal: the app is a long record of relationships, not just a contact list.
- **Organization history** (built): a person has several organizations, each with start and end (a full date or just a year),
  role and notes; the current one mirrors `company`, `role` and `org`.
- **Mining notes** (built): the AI reads notes and events for other names, preferred names, organizations over time and where
  people live, and only suggests.
- **Fuzzy dates** (next): events and notes need approximate dates ("summer 2004", "around 2011") so a 20-year friendship can be
  logged without inventing exact days.
- **Relationship interview** (next): sit down and talk (typed or dictated) about someone; the AI splits it into dated events,
  notes and org or place facts, links them to the person, and each lands in the Inbox as one reviewable bundle.
- **Person timeline** (next): one page that merges events, notes, organization changes and moves, in date order.
