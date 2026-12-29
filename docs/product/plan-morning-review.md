# Start the Day and Close the Day

Owner, 2026-12-06: a morning review that "basically be the sweep for the day", curated and grouped rather than the Inbox list,
"kind of like the bullet journal set up for the day: events, tasks, anything new to bring in", with intentions and top priorities
picked from existing tasks or added, and prompts to reflect on recent things that have nothing written ("How was the DC show?",
"Who joined you at Starbucks on Friday?", "Honeycomb with Jen the last three Sundays: what do you like most?"). Answers about one
event go into its notes; others become notes. A daily notification at a chosen time opens it. Then: the sweep and Inbox part is the
minimum and every other section can be switched off; an evening **Close the Day** review follows (mockup
`/mnt/project-files/morning-review/close-the-day-phone.png`).

## Start the Day (`#morning`, built)
- Opens from the notification (`/?open=morning-review`, `window.tabulaMorning.open()`; the reminders work owns the notification
  and its time, Settings › Notifications…), from Today's attention row ("Start the day", 4 AM to 2 PM until done), Today's More
  menu, and the assistant (`open_page` morning).
- Runs the sweep when it opens if the last one is over two hours old, and stays on the page.
- Sections: Today (events), Due today (open tasks due or overdue, six then "N more"), **New to bring in** (what the sweep found for
  today and tomorrow, grouped Events, Tasks, Notes, Other; one row each with ✓ and ✕; Confirm All; editing stays in the Inbox),
  **Top N for today** (the priority cap; numbered; Add a priority makes a starred task today; suggestions from `prioAdvice`, a
  pick moves the task to today and stars it), **Intention** (one line), **Reflect**, then Start the Day (marks the day done and
  opens Today).
- Since 2026-12-29: New to bring in is open first, the rest is folded and optional, and Start the Day is the one pinned button
  throughout. Pressing it keeps what was typed (intention, a reflection, how yesterday went) and leaves undecided things in the Inbox.
- Settings › Planning…: which sections show (`bj_review`, synced; New to bring in always shows) and where reflection prompts show
  (`bj_reflect`: Start the Day, Inbox, Both, Off).
- State: `meta/morning` `{days:{date:{intention,done}}, skip:{promptKey:askAgainOn}}`, trimmed to 60 days.

## Reflection prompts (`src/morning.ts › reflectPrompts`)
- At most one "keeps happening" prompt: the same title on three or more days in five weeks, the latest within eight days
  ("…, the last 3 Sundays. What do you like most about it?"). The answer goes into the latest of those events' description
  (owner, 2026-12-09: reflections go on the event, never a separate note); asked again after 60 days.
- Then recent things (last 7 days, before today) with no linked note and almost nothing written: the owner's own events, and
  finished priority tasks. With nobody tagged it also asks who was there; names of known people in the answer are linked.
- Never: someone else's events (`whose: other`) or sensitive items. Work items are asked about like any other (AGENTS.md: a
  sphere is ordinary data); Don't Ask Again covers any the owner doesn't want.
- Shown as a list to pick from (owner, 2026-12-08: "show me the list and then I picked the ones I want to say something about"):
  each day and mode picks up to 8 once (`REFLECT_LIST`), one line each (`label`, `meta`); ticking one opens its text box
  (`ask` as placeholder). Skip the Rest sets aside what wasn't ticked (`skipRest`: 30 days, a pattern 60). Don't Ask Again
  never asks again. Save and both skips have Undo. The Inbox shows the first 3 of the morning's list.
- Questions are templates for now. Later: the AI rewording them in the owner's voice (cached per day).

## Close the Day (`#evening`, built)
- Same page as Start the Day, the other half of a Start the Day · Close the Day segmented control (owner chose one review page with
  two modes over views of Today). Opens from the evening notification (`/?open=close-the-day`, `openClose()`), Today's attention
  tile from 5 PM until closed, Today's More menu and the assistant (`open_page` evening).
- Sections (each can be switched off but the button): **How it went** (the morning's intention with Went well · Partly · Not
  really, and one line), **Done today**, **Still open** (today's and overdue tasks, one tap each: Done, Tomorrow, Pick a Day…,
  Someday, Drop, through the row menu's own code; Move the Rest to Tomorrow), **Reflect** (today's events included), **Tomorrow**
  (a fresh sweep of tomorrow on opening, tomorrow's events and tasks, new proposals for tomorrow with ✓ ✕, Top N for tomorrow,
  "Change something with the assistant…"), then Close the Day: saves "How Sunday went" as a note on the day when anything was
  written, marks the day closed, and opens tomorrow.

- Since 2026-12-29, laid out like Start the Day: Still open first, How today went (with Done today), Reflect and Set up tomorrow folded
  and optional, one pinned Close the Day button.

## Out in the open, and the Day note (built 2026-12-07)
- Both reviews also open from the sidebar's foot (a box with Start the Day and Close the Day, done time or "Now") and from a strip at
  the top of Today while one is due (`ritualBox`, `ritualStrip`; `MR.rituals` gives due, done, later or missed by the hour).
- **Day note**: one note per day (`dayNote: true`), a block on Today: intention (from `meta/morning`), what the owner writes, and
  Close the Day's "How it went" as the last part (`MR.splitDayNote`, `joinDayNote`, `howText`). Close the Day writes there instead
  of its own "How Sunday went" note; an old one is adopted. Saving new lines runs `processNote` (suggestions only).
- Built after (owner: "proceed"): yesterday not closed shows in Start the Day (first until 2026-12-29, now folded and optional; `MR.carryDue`, section `carry`); Rate the day in
  Close the Day (`m.rate`, the Day note's `rating`); Plan the Week = `#weekly` with Last week, This week and goals
  (`meta/morning.weeks[sunday].goals`), in the sidebar box and Today's strip on Sundays (`MR.rituals` › week).
