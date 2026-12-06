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
- Desktop: two columns (Today, Due, Priorities, Intention | New, Reflect). Phone: one column in the order see, bring in, choose,
  reflect.
- Settings › Planning…: which sections show (`bj_review`, synced; New to bring in always shows) and where reflection prompts show
  (`bj_reflect`: Start the Day, Inbox, Both, Off).
- State: `meta/morning` `{days:{date:{intention,done}}, skip:{promptKey:askAgainOn}}`, trimmed to 60 days.

## Reflection prompts (`src/morning.ts › reflectPrompts`)
- At most one "keeps happening" prompt: the same title on three or more days in five weeks, the latest within eight days
  ("…, the last 3 Sundays. What do you like most about it?"). The answer becomes a note "What I like about …" linked to those
  events and their people; asked again after 60 days.
- Then recent things (last 7 days, before today) with no linked note and almost nothing written: the owner's own events, and
  finished priority tasks. With nobody tagged it also asks who was there; names of known people in the answer are linked.
- Never: someone else's events (`whose: other`) or sensitive items. Work items are asked about like any other (AGENTS.md: a
  sphere is ordinary data); Don't Ask Again covers any the owner doesn't want.
- Not Now asks again in two days; Don't Ask Again never. Save and both skips have Undo.
- Questions are templates for now. Later: the AI rewording them in the owner's voice (cached per day).

## Close the Day (`#evening`, mockup only; waiting on the owner's look)
- The notification opens `/?open=close-the-day` (`openClose()`); the route is reserved.
- Sections: your intention (Went well / Partly / Not really, plus a note), done today, still open (one tap each: Done, Tomorrow,
  Pick a Day, Someday, Drop; "Move the rest to tomorrow"), reflect on today, then **Set up tomorrow** (a fresh sweep, tomorrow's
  events and tasks, priorities for tomorrow, "Change something…" to the assistant), and Close the Day.
- Structure question put to the owner: one review page with Start · Close, or views of Today.
