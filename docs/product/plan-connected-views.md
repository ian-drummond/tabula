# Plan: connected items that tell a story

Status: **built 2026-12-05** (all five steps; what was and was not checked is in `docs/STATE.md`). Approved 2026-12-05 (owner: "I like this plan, start building it in whatever phases you think are appropriate").
Research and the full proposal are in the Claude doc "Connected items that tell a story: design proposal".

## The problem

A page for someone close is linked to thousands of things, most of them routine. A filtered list of them is still a list. Three
things were missing: the page did not know what kind of page it is, repetition was shown at full size, and every time span got
the same detail. Other apps (Capacities, Evernote, Obsidian, Notion, CRMs) stop at filtered queries or AI prose.

## The design: one thing, three layers

All of it lives on the one related-items view that person, organization, tag and collection pages share.

1. **Lenses** (`src/lens.ts`). A lens is a named way to look at a page's connections: which kinds, the list's rules, group and
   layout, plus a **span** (30 days, 90 days, this year, all time) and a **detail** level. Built in: Recent, Between Us (people
   only), Highlights, Notes, By Sphere, Everything. Under the lenses the page suggests **chips**: the collections, spheres, other
   people and kinds that most often appear on what is shown, with counts; a tap adds one as a rule.
2. **Digest** (`src/digest.ts`). A detail level of the Timeline layout that folds routine into single lines, by rule:
   highlights never fold; three or more of the same thing in a month are a run ("Soccer practice · 9 times"); finished tasks and
   mentions fold to a count; a trip takes what happened during it; this week and last week show by week, the rest of the year by
   month, and a busy earlier year is one line under its highlights. Every folded line opens in place. A counted summary line sits
   on top (since, next, open tasks, where most of it sits). No AI.
3. **Taught views.** A lens can be saved for one page, for the pages a rule picks (people whose relationship is family), or for
   every page of a kind, and can be the one the page opens on. **Describe a View** takes plain words and the AI answers with a
   lens, shown in the ordinary controls to check and save. The AI runs once, when the view is described; opening a page never
   waits on it. The AI may also propose that differently named things are one thread ("Ortho appt", "Braces check"); confirmed
   groupings are saved and read by the Digest's runs.

## Decisions taken while building

- The working name **lens** is kept in the interface, since Views already means the sidebar's saved searches.
- A person's page opens on **Recent** (the last 90 days and what is coming up, as a digest). Tag, collection and organization
  pages keep their own layout until a lens is picked.
- **Highlights** are main events, starred notes and events, anything marked as a highlight, and milestones.
- Saved lenses are `views` records with a `lens` field, so they sync like saved searches and need no database change. The
  sidebar leaves them out.
- Spheres are a field and tags are separate, so a lens can filter or group by either.
