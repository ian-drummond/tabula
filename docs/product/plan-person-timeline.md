# Plan: a person's page opens on their timeline

Status: **built 2026-12-05** (owner chose newest first). Differences from the proposal: year headings are not sticky (the top bar
already is, and they would slide under it); the capture link is the row's usual one. Leftovers are in `roadmap.md`. Roadmap §"People as a story over time" ("make the person page lead
with a timeline by default"); idea in `smart-capture-and-sweeps.md` §8 (Person timeline).

## The idea

Open a person and read them as a story: what you did together, what you wrote about them, what you owe each other and where
they worked, in date order, on one rail. This is **not a new feature or page**. Per `docs/decisions.md` (2026-11-30) the
timeline is a layout of the one related-items view (List, Cards, Board, Timeline). The work is: make Timeline the default on a
person's page, make the Timeline layout good enough to lead with, and feed it a few more sources.

## What the page looks like

Top to bottom, on both phone and desktop:

1. The person's head (name, photo, role and organization, tags), as today.
2. **Waiting on them**, as today, when there is any.
3. The standard `.ctlp` panel. Its **Show** row gains the timeline's scopes with counts: **Everything · Events · Notes · Tasks ·
   Mentions**. Filter and View are unchanged (the layout control still offers List, Cards, Board, Timeline).
4. The timeline:
   - **Coming up** first: future events and open tasks with a date, soonest first. Then a thin **Today** marker.
   - Then the past, **newest first**, under **year** headings and quiet **month** labels. The Sort direction button
     flips it to oldest first ("read from the start"), and the choice is kept per device like every other View choice.
   - Each entry is a standard `.it` row (swipe, select, right-click and drag all work as anywhere else) hanging from one rail with
     a dot. Dots use the kind colour already used by the kind tiles; no new colours.
   - Fuzzy dates ("summer 2004", "c. 2011") sit at their approximate place and show their label.
   - **Milestones** from the person's organization history ("Started at Gordon College · teacher", "Left Acme") are quiet one-line
     entries on the rail with no row actions. They are not items.
   - **Mentions**: notes, events and tasks that name them (name, preferred name, nicknames, "also appears as") but are not linked to
     them. Shown in the dimmer meta colour with a small "Mentioned" label and a **Link** icon that adds the person to the item (Undo
     as usual). They are in Everything; Mentions shows only them.
   - Items made from a capture show the existing "from your note" link, so the story keeps its source.
   - A long history shows the newest 60 entries (plus everything coming up) and a **Show Earlier (N)** link at the end.

**Phone (iOS layer):** one column. The rail runs down the left inset; the date is a small mute line above each row's title. Swipe actions are the row's usual ones.

**Desktop (macOS layer):** the date sits in a fixed left gutter beside the rail (about 7 em), so the eye can scan dates down the
page, with the row to its right; the inspector opens beside it as now. No cards or shadows.

## Data

All local, from what is already loaded; nothing new is stored and there is no migration.

| Source | How it is found |
|---|---|
| Events, notes, tasks, documents | `people` contains the person (today's list) |
| Mentions | one regex from the person's name terms (`nameTerms()`) over the text and detail of visible items, minus the linked ones |
| Organization changes | `orgsOf(person)` start and end dates (year or full date) |
| Capture source | the item's `capture` id, shown as a link |

Not in this step: photos on the rail, email mentions (Find More About This… already searches those), and the relationship
interview.

## Speed

- Linked items come from one pass over the items, as now.
- Mentions are computed only on a person's page, once per person per data version (cached on the item count and the last
  change time), and only words of 3 letters or more are matched, so "Al" doesn't light up every note.
- The rail renders the first 60 entries; Show Earlier adds 200 at a time. Sorting is one pass on the date (fuzzy dates sort by
  their midpoint).

## Where it lives in the code

- `src/timeline.ts` (new, typed and tested): build the entries for a person (linked, mentions, milestones), split coming up and
  past, sort, group by year and month, and page them. Handed to the legacy app as `window.tabulaTimeline`.
- `app.js`: `pageEntity` sets the person page's default layout to Timeline and passes the Show scopes; `itemsBody`'s timeline
  branch draws the entries `src/timeline.ts` returns (so organization and collection pages get the better layout too, without
  mentions or milestones).
- Stylesheet: the rail, gutter and milestone line in the shared part, then the phone and desktop layers.
- Tests: ordering with fuzzy dates, coming up vs past, mention matching (whole words, aliases, no linked duplicates), milestones,
  paging.

## Open choice for the owner

- **Order:** newest first with Coming up on top (recommended: you usually open a person to see what's recent or next), or oldest
  first like a biography. Either way the sort button flips it.
