# Second Thoughts design guide

This is the standard every interface change is checked against. It comes from the November 2026 design review
(the "Tabula, refined" artifact, from before the app was renamed). If a change and this guide disagree, either the change adapts or the guide is
updated on purpose, in the same pull request, with a reason. Never quietly.

## Principles

1. **Show the next thing, hide the rest.** Each screen answers one question. Summaries come before detail.
   Rarely used controls live in one More (…) menu, not on the page.
2. **One way to do each thing.** One editor for items, one picker style, one button hierarchy, one list row.
3. **Content over chrome.** White or paper surfaces, hairline separators, no tinted panels. The data is the
   loudest thing on screen.
4. **Color means something.** Accent = you can act or this is selected. Red = overdue or destructive.
   Orange = needs attention. Sphere colors appear only as small dots. Kind colours appear only on kind tiles (Visual
   language). Nothing is colored to decorate.
5. **A system, not a set of choices.** Every size, gap, radius, shadow and color comes from a token in
   `index.html`. If a value isn't a token, it doesn't ship.

## Layout and navigation

- **Looks like a Mac app** (owner, 2026-12-05: "reapply the notion of apple app to the desktop version"). A desktop layer at the
  end of the stylesheet (`@media (min-width:701px)`, next to the phone's iOS layer) gives the same markup a Mac app's manners:
  - **Sidebar** like Finder's: a filled search field with a magnifier, 28-point rows at 13 points, accent-coloured icons, the
    selected row a grey rounded fill (not accent), small bold grey section heads.
  - **Toolbar**: back and forward as plain icons (no capsule), borderless Ask and …, New as a rounded rectangle (`--r1`), and a
    hairline under the bar only once the page scrolls.
  - **List pages** (any `.ctlp` with a search row) sit on the plain window colour: the standard views as a scope bar (plain text,
    the chosen one on a grey fill, counts in grey), then a filled search field and borderless Select, Filter and View, then one
    hairline. Rows have no box: a hairline that starts where the text does (`--lead`), none under the last. People are
    Contacts-style rows by default; View › Cards shows them as a gallery (see Visual language).
  - **Month and Year** read like Calendar: totals as one quiet line (a number, then its word in grey), plain ‹ › beside the
    month, today marked only by the accent badge on its number (no row fill or bar), a day's ▾ toggle and quick add shown on hover.
  - **Hubs** (Today, Inbox, Review, Data, Month) keep the grouped grey background; their boxes are flat (one hairline, no drop
    shadow, `--r2`) like System Settings, headings at body size. Today's Show / Sweeps panel is a toolbar strip over one hairline.
    Secondary actions in a box (Complete, Chased, Without Images, Not Now) are bordered push buttons; the main one is tinted or filled.
  - **Inbox** cards: no "Why it's here:" or "Source:" labels; the kind is its tile and word, the fields are chips (Visual
    language, below; this replaced the earlier "no pills, plain text" rule on 2026-12-07), where it came from a small grey icon
    and word at the top right, and Confirm the one filled button. **Inbox layouts**, a List · Cards · Review control at the left of
    the Sorting bar (desktop only, kept on the device; a phone always lists): **List** is the suggestions one under another, grouped by
    source, each **folded to one row** (owner, 2026-12-09: "most of the time I know from the first line what I wanna do"), the same
    row as Start the Day's: select box, kind tile, title (two lines at most), one quiet line (day or due, time, where from, "Not sure"
    when the AI is), round ✓ and ✕. A group's rows sit in one box with hairlines. A tap on the title unfolds the full card in place
    (below); the chevron at its top right folds it again. **Cards** is a board, one column per source (Your entries, Calendar, Email, Sweeps and other, Suggested changes), each
    card folded to the same one row; **Review** is one card at a time, always unfolded, large, with "N of M" and a segmented progress line over it, the next two as small cards under "Up next",
    and keys: Enter confirm, X dismiss, E edit, ← → (or J K) step, Space details. Confirming or dismissing shows the next one.
  - **Visual language** (owner, 2026-12-07, after Akiflow and Capacities: "a lot of text, not a lot of visual distinction…
    chips and cards and clear icons that are consistent"; mockups in project files `visual-desktop/`; `src/visual.ts`). One drawn
    icon per kind and per field, the same everywhere on a desktop:
    - **Kind tiles**: a rounded tile tinted 13% in the kind's colour with the kind's icon in that colour (task check circle, event
      calendar, meeting two people, note page, document paper clip, person, organization). The only place kind colours appear.
      The phone keeps its emoji tiles (the markup carries both; CSS picks).
    - **Types and kinds** (owner, 2026-12-07: "a single 'event' type with subtypes… standardize how those are built";
      `src/kinds.ts`). Every record has a fixed type and may have one kind from that type's short list; nobody invents types. An
      event is an Event, Meeting, Call, Appointment, Trip, Gathering, Milestone or Visitor; a note is a Note, Day note or Source
      note; an organization's Type box offers its kinds. A kind swaps its own emoji and icon into the type's tile (the tint stays
      the type's), names the page ("Trip"), and is picked the same way everywhere: a chip first in the item's chip strip opens the
      kind menu, and Details shows a Kind row (one segmented row in edit mode). A guessed kind says "(guess)" or "guessed" until a
      tap confirms it; a plain Event is never shown as a guess. A kind may add fields: a Meeting or a Call has the transcript and
      summary, other events don't show that section. The Events page filters and groups by Kind, and lists' rules have a Kind field.
    - **Work or personal** is not a type of person (owner, 2026-12-07: "work friends… at several different orgs, and some of them
      are also personal friends"). A person's page says what their links say, with the reasons: "Work (Colleague, also at Gordon
      College) · Personal (Friend)". The Work / Personal buttons in Edit, New person and the people review are an override only:
      both off means "work it out", and the help line under them shows what was worked out. The people review asks only when no
      link says anything. How you know someone counts as a link: a job title or "works at" says Work ("Partner at Hackett" is a business partner),
      and naming one of your own organizations there counts like sharing it. A person made from a note or meeting whose sphere is
      Personal or unknown is filed Unsorted, never Friends.
    - **Me** (owner, 2026-12-07: "it feels weird to have me as a person card… a 'me' section… my personal relationships, my org
      relationships, key dates"). Your own record stays a person underneath (relationships and households need you at one end),
      but it is shown as **Me**: the first entry in the Settings menu (like the account card at the top of System Settings), page
      title "Me", and a line saying what the app uses it for (your current organizations decide who counts as Work or Personal).
      It is the person page otherwise, edited the same way. You are left out of People, the item person picker (not the photo one)
      and are never merged into someone else. With no record of you, `#me` asks who you are (pick a person or start your page).
    - **Field chips**: icon and value on a grey capsule with a hairline: due (calendar), time (clock), duration (hourglass),
      list (arrow, clock, cloud), reminder (bell), sphere (its dot), people (avatar), tag (tag). The accent fill only for today, a
      light red for late, a dashed outline when missing, "(guess)" in grey for an AI guess. A chip that can change opens that one
      field's menu. A row's inline labels (Overdue · date, Moved 2×, Waiting) are chips too, never split.
    - **Where it came from**: a small grey icon (pen for your capture, envelope for email, calendar, two people for a meeting,
      spark for a sweep), with its word on cards; `VZ.sourceOf`. Nothing for things made by hand.
    - **List rows** on a desktop list page at least 1000 wide line up quiet columns at the right: duration chip, up to three
      avatars (Key, not Mentioned), the sphere (dot and name; dot only under 1280 wide), the source icon, then the due chip.
      Not on Today's blocks, which are narrow.
    - **The item panel** has a chip strip under the title (due, duration, list, reminder; or day and time; sphere, people,
      source). The read-first sections below still hold every field.
    - **People as cards** (People › View › Cards, any screen): a gallery of centred cards, photo (88 px) first, then the name,
      how they fit (family role, else relationship or role) and at most two facts with icons: where they live, then the next event
      with them, else an open task, else when you last met, else born or lived years (`VZ.personFacts`). A key date in the next
      week (birthday, anniversary) is an accent badge at the top right. Grouping still works (headings over each gallery).
    - **A person's page** (owner, 2026-12-07: "edit options around all fields or field areas", photos "weirdly prominent",
      "cards that can be moved around… with grab handle icons", "an option to put their info at the top"): a head (a 64 px photo
      beside the name, how they fit, round Email and Call buttons), then **cards**, one per group of fields:
      About, Contact, Home, Organizations, Key dates, Family and relationships, Household, Photos. A click on a field card's text (or the name)
      opens only its own fields in place, with Cancel and Save (`S.ed.only`); no pencils (2026-12-12, Reading and editing). An empty group is
      an "Add Contact · Home · Organizations…" line under the cards, not an empty card. On a desktop a card shows a grab handle on hover
      at its top; dragging moves it, and the order is kept per device (`VZ.cardOrder`, `bj_pcards`). Above the page: ‹ N of M ›
      (the people list as last shown, `VZ.personNav`) and a two-icon layout switch, kept per device (`bj_play`): **beside** (a
      320 px column of cards, labels above values, with Suggested and the timeline on the right, 1100+ wide) or **on top** (the
      cards in a grid across the top, the timeline below). The phone keeps one column, with no handles or switch.
    - **Choosing a profile photo** (owner, 2026-12-07: "offer option to use an existing image… photos tagged with the person or
      choose others… can upload a new one"): the head's photo with none yet, Add/Change Photo in Edit, and Choose Another… in
      the crop sheet open one sheet (`photoPick`): Upload New…, Photos with them, then Other images (newest first, searchable by
      description, source, place and people). Picking one sets it, tags them on it if they weren't, and offers Undo.
    - **Quick view switches** (owner, 2026-12-07: view options as "beautiful icons, clearly showing their function, with
      hover-text"; not "a gazillion separate buttons"): on a desktop, any list page whose View row starts with a layout seg (List,
      Cards, Table, Board, Gallery, Grid, Calendar, Timeline) shows it as a small icon segmented control beside Filter, with the
      name as hover text (`VZ.viewSwitch`, mirrored by the control-panel fixer; the page needs no code of its own). Everything
      else in View (Group, Sort, switches) is a **dropdown** under the View button that closes on a click outside or Escape. The
      phone keeps its View row.
    - **Events**: List, Cards, Table, Board. Cards is a gallery with each event's key image (else its kind tile), when, the
      title and avatars. List rows show a 36 px key image when there is one (no Images toggle), and View has one switch, Notes
      under titles (Less / Normal / More dropped: the owner found them unhelpful).
  - **Controls**: pop-up menus (`select`) are white rounded rectangles with a hairline, segmented controls rounded rectangles
    (`--r1`), sheets have a `--r3` corner and a grey ×; the inspector names the kind in plain grey text. Report totals are one quiet
    line of numbers, like Month's.
  - The Classic theme takes macOS colours (system blue, label greys, 10% separators); Codex and Dusk keep theirs.

- **Sidebar** has four sections: Today, Inbox and Review at the top; Lists (Tasks, Next actions, Waiting for, Someday);
  Library (All items, Notes, Documents, People, Events, Tags, Images); **Views**, the one place that is yours (see Views below).
  The first three don't grow with your data; Views holds only what you put there. Spheres are not in the sidebar (owner,
  2026-12-03): they are the second tab on Library › Tags (`#tags:spheres`), and any list filters by sphere. A Settings menu at the
  foot holds Appearance, Capture, Planning (working hours), Assistant, Account, Data & export, Archived and Task report.
- **Views** (the sidebar section, `views` records): **saved searches**, **pins**, then the tags and collections set to Show in the
  sidebar. Each row is a link with × on hover (Undo toast); saved views and pins drag to reorder (top half of a row drops before
  it, bottom half after). The header has + (New view: opens Library › All items with the Filter panel and a first rule open) and
  folds. Empty, it shows one hint line. A saved view stores search text, one-value filters, **rules**, group, layout and sort, and
  opens its list with all of them restored (`#view:<id>`, any list page: Tasks, Notes, Documents, All items…).
- **Rules** (complex search): in a list's Filter panel, under the filter chips, a Rules row: **Field · condition · value**, one
  per line, ✕ to remove, **Add a rule**, and **Match all / any** once there are two. Fields: Text, Tag, Due date, People,
  Collection, Event, Sphere, Kind, List, Status, Priority, Migrated, Source. Conditions: is, is not, contains, is empty, is set
  (Text: contains, doesn't contain; Due date: is before, is after, is on, has none, has a date). One level, no nesting (owner
  asked for "complex searches"; nested groups wait until someone needs them). Rules and the one-value filters both apply (AND).
  The Filter button counts both; each rule also shows as a chip with ×. **Save as a View…** (beside Add a rule, and in the …
  options) names it and adds it to Views. Library › All items is the list of every kind, grouped by Kind, for searches across
  tasks, notes, events and documents. Rules live in `S.adv[listKey]`, are applied in `applyFilters`, and so also drive Select
  and Export This View.
- **Pins:** anything with a page or a row can be pinned: a task, note, event or document (`#item:`), a person, an organization,
  a tag or collection, or a list page (People, Tags, Next actions…). Three ways, all the same function (`pinMany`): **Pin to
  Sidebar** in the item's … menu, the row's right-click menu and the selection bar's More (several at once), and the page's …
  menu (Unpin from Sidebar when pinned); or **drag** a row, a person, tag or collection chip or a link onto the sidebar (a ring
  shows it takes the drop; on a row in Views it lands there, elsewhere at the end). A pin's name is read live from the thing, so a
  rename shows; a pin whose thing is gone keeps its saved name. Tags and collections pin through their existing setting (Show in
  the sidebar), so there is one switch. Pin and Unpin have Undo. Sensitive items can't be pinned.
- **Toolbar**, in this order: back/forward, page title, Day/Week/Month/Year control on calendar pages,
  View options (lists), More (…), one primary New button. Nothing else. The More menu holds
  view toggles (density, key images, details in every row, raw Markdown, page width), where completed tasks go
  (Keep Completed Tasks in Place, Move Completed Tasks to Bottom, Hide Completed Tasks; on any page that shows tasks; one choice
  that follows the owner to every device, `src/doneTasks.ts`; bottom means the bottom of each section; Hide never hides the Done
  tab or a Status filter, and a task just ticked stays a moment first) and Export.
- **Calendar**: Day, Week, Month and Year are one control, not separate pages in the sidebar.
- **A day at a glance** (2026-12-06; `src/dayActivity.ts`, plan `docs/product/plan-day-calendar.md`). Month opens as a **Grid**
  (a List | Grid control in its header; List is the bullet-journal log, kept per device). A day with photos shows its photo (the main
  event's own photo first); any other day one small grey mark whose length says how full it was (three sizes, relative to the month);
  on a desktop the main event's short title in grey. No sphere or kind colours and no counts in a cell: the owner found colours
  overpowering. Today is the accent badge on its number; today's panel sits under the grid (its date, photos, items by kind). A tap or
  click on a day opens that day. Hold a day (phone) or right-click it (desktop) for a menu: Open Day, New Event…, New Task…, New
  Note… on that day. On a desktop a mouse resting on a Month day shows a small preview card beside it (date, up to four photos, up to
  six lines of events with times, tasks and notes, "Click to open · right-click to add"); it never takes the pointer. An open task
  dragged onto a Month day (mouse, or hold-then-move by touch) moves there with Undo; the day shows a dashed accent outline while it
  is the target. Swiping across the page, a trackpad swipe or ← → steps the month. The **Year** page leads with **Year in days**:
  one square per day, the accent in three light shades (plus empty grey), a square opens that day (hold or right-click: the same menu). A How Full | How It Went switch in its header shows instead how each
  day was rated in Close the Day: two greys for Rough and Meh, two light accent shades for Good and Great, unrated days plain. On a person's timeline a strip of their photos sits under each week and
  month heading. Photos belong to the day they were taken, else their item's day, else the day they were added.
- **Today's day bar carries two small buttons, Review (with a count) and View.** Each opens its panel under the bar; both
  start closed so nothing sits above the content. Review Today is also in the More menu.
- **Today** has, from top to bottom:
  - a day bar: previous, Today and next, then a date picker
  - one attention banner: counts you can click, plus a secondary Review Today button (New is the screen's
    primary button)
  - a View button for layout, grouping and sorting
  - the content: first the **Needs your attention** block (tiles with a count: Overdue, Inbox to sort, Waiting to follow up,
    Too many priorities, Sweep; a tile appears only when it has something; it is a block like the others, so it can be moved,
    minimized or switched off), then Events, **Key dates** (birthdays, anniversaries and people's own dates, two weeks ahead or the
    range's days; the day in quiet grey, the accent only for today; hidden when there are none), Tasks, Notes. The Tasks block's head shows the priorities meter ("0 of 3
    priorities"; the cap is in Settings › Planning…).
  Never add panels above the content; new kinds of attention become chips in the banner. The one exception is a broken
  connection that stops data coming in: while Google is disconnected or expired, a light orange **Reconnect Google** strip
  (icon, bold name, one grey line, a filled Reconnect button; `calOffHtml(true)`) sits above the content on Today, on every
  range and in Log mode, with no close; it goes once a calendar read works again (owner, 2026-12-21: "should be a persistent
  banner on the today view, not just on a toast").
  - **Block sizes** (owner, 2026-12-11): on a wide screen the blocks sit on six columns and each is a third, a half (the default), two
    thirds or the full width. Drag a block's right edge (an accent line on hover); an outline with the size's name shows where it
    lands (← → on the focused edge step through the sizes; there is no width icon). Narrow screens and an open side panel stack the blocks.
  - **Narrow blocks reflow their rows** (container query, under about 540 px, wide screens only): an event's time, whose and sphere
    share a quiet first line and its title takes the full width below; a task's chips follow its title closely (the hidden "+ time"
    waits at the end) and its due chip wraps under the row instead of holding a column. Phones keep the one-line event row.
- **Start the Day** (`#morning`, the morning review; plan `docs/product/plan-morning-review.md`) is a hub, not a part of Today:
  a quiet line (date, the day in one line, the sweep), then grouped boxes: Today, Due today, **New to bring in** (always shown;
  one row per proposal, title over one quiet line, ✓ and ✕ as a matching pair, grouped Events, Tasks, Notes, Other; the title
  always names the record and the change ("Move “Dentist” to Tue", "Add to Sam’s notes: …") and the line says where it came from in
  words (the capture's first words, a calendar, an email), never a bare kind or source word (`src/reviewPeek.ts`); a tap on the
  words, or a hold on a phone, opens the suggestion in a sheet (what changes, before, why, the quote, the whole capture scrolling in
  its own box, Edit… for an Add, Dismiss and Confirm) that closes back to the review; a task row in Yesterday wasn't closed, Still open
  or Done today opens in the inspector the same way (on these rows a hold opens the item, not the actions sheet); editing stays
  in the Inbox; a calendar event that won't be added sits last in Events, greyed, led by the quiet "no" mark (`ban` icon) that flips
  it, and in the Inbox shows a Won't Add chip), Top N for today (numbered accent circles, suggestions as outlined chips), Intention (one borderless line), Reflect
  (a list to pick from: up to 8 things, one line each with a checkbox, title and a quiet when · with whom at the right, under
  the phone's title; ticking one opens its text box with a short question as placeholder, a secondary Save and Don't Ask Again;
  Skip the Rest (Skip All) in the header sets aside what wasn't ticked). **One button** (owner, 2026-12-29: "There should be a single
  click to start the day once I've chosen or confirmed the things I wanna bring in"): what's new is open; Close yesterday, Plan today
  and Reflect are folded lines marked Optional; the filled Start the Day button is pinned at the foot the whole time, with a grey line
  saying what happens to anything undecided (it waits in the Inbox). Never a Next button or step numbers; a toast sits above the bar. Which sections show is in Settings › Planning…. Today offers it
  as an attention tile in the morning. **Close the Day** (`#evening`) is the same page's evening mode, switched by a Start the Day ·
  Close the Day segmented control at the top (owner chose one review page, two modes): how it went (a segmented Went well · Partly ·
  Not really), done today as one quiet line of ticks, each open task with one-tap tinted capsules (Done, Tomorrow, Pick a Day…,
  Someday; Drop in red text), Reflect, Tomorrow. Laid out like Start the Day (owner, 2026-12-29): Still open first, the rest folded and
  Optional, Close the Day pinned throughout; with nothing left open, How today went opens.
- **Pick a Day… is a dropdown, not a sheet** (owner, 2026-12-08: "just have it drop down from the button, don't open a whole
  modal"). Wherever a task is moved to a day (the review capsules, the row menu and hold sheet, a swipe, the selection bar) a small
  menu drops from the button, or from where the menu was opened: Today, Tomorrow, the day after by name, This Weekend, Next Week,
  In 2 Weeks, Next Month, each with its short date on the right in grey, then Pick a Date (`quickDays` in `src/dates.ts`).
- **An event's time is typed or tapped** (owner, 2026-12-08: "I kinda like that I can type it… tap and slide something… in round
  numbers"). Every event Time box (`data-tpick`, `src/timePick.ts`) stays a text box and gets one picker: the time in large type and
  its length, an hour grid in three segmented rows (Morning 6–11, Afternoon 12–5, Evening 6–11; the start hour in accent, the rest
  of the range in light accent), Minutes (:00 :15 :30 :45) and Length (30m to 3h) as segmented rows, then All Day and Clear.
  A tap on an hour sets the start; pressing an hour and sliding to another sets the range across them. On a desktop it drops under
  the box while typing still goes in the box; on a phone a tap opens it as a sheet (Cancel · Time · Done) with a text box on top,
  so the keyboard only comes up when that is tapped. No native time input, no wheels.
- **Days near today are named relative first, weekday in brackets** (owner, 2026-12-08): "Yesterday (Monday) wasn't closed",
  "Rate yesterday (Monday)", "Close yesterday (Monday)" (`relDayName` in `app.js`).
- **The day reviews in the open** (owner, 2026-12-07, after Akiflow): a small white box at the foot of the sidebar, inside the sticky
  Settings footer, with two rows (sun Start the Day, moon Close the Day); the right side is a grey tick and the time once done,
  accent "Now" on a light accent fill when due, "5 PM" before the evening. On Today (day range, today only) a light accent strip
  sits above the attention banner while one is due: icon, the name in bold, one grey line of what's waiting, and one filled button
  (Start or Close). Otherwise one quiet grey line with links. Neither is repeated in the Review popover. A third row, Plan the Week
  (calendar icon, #weekly), is due on Sunday and leads the strip only when neither day review is due. Rate the day is a segmented
  control of four words (Rough, Meh, Good, Great) beside a grey "Rate today"; Plan the Week's Last week is seven equal grey cells,
  a Good or Great day in the light accent. Yesterday not closed is a folded, optional line under what's new in Start the Day.
- **Day note** on Today (owner, 2026-12-07, after Capacities' daily note): a full-width block right after Needs your attention, one
  note per day. Read-first: "Intention" in grey before the intention, the writing formatted (long text clamped with More), "How it
  went" under a hairline, the day's counts as one grey line at the foot; an Edit link switches to Intention and Notes fields with
  Cancel and Save. What you write saves as you go (a second after typing stops, or on leaving the field or the page) with a grey
  "Saved"; Save closes and reads what was added since Edit opened; Cancel puts back what was there. Empty, it is one grey line that opens editing. Not shown on a week, or in the Timeline and By Sphere layouts
  (the note is then listed with the other notes).
- **A day as a log** (owner, 2026-12-09, mockups in project files day-log/): a single day has a small **Log | Plan** segmented
  control at the top right of its content, on one line with the log's header (the rating as an accent chip, "Started … · Closed …").
  Past days open in Log, today and later in Plan (Today's blocks). Log is a column of flat boxes: Day note (the same card), Events,
  Tasks (Done, Added, Left open, Moved to another day as quiet sub-heads), Notes & ideas, Photos (only when there are some), In the
  app; on a desktop a 240-pixel column beside it holds the month (small squares shaded like Year in days › How It Went, the day
  outlined in the accent) and A year ago; on a phone these follow the log. **In the app** is grey chips, one per group ("Added 2
  people · Rachel Tam, Mark Kim", "Updated Jen · birthday"), names as links, then one grey line of counts (confirmed, dismissed,
  archived). A Day note opened from anywhere opens its day in Log; it has no page of its own and its type can't be changed.
  Events, Tasks and Notes & ideas have Add in their heading (New … on that day). On a past day the Day note never asks for an
  intention (it shows one that was set); empty, its line reads "Write about this day…"; when Close the Day's words are all there is,
  they are the card's text with no "How it went" head; Edit shows "About this day" and "How it went" as two fields.
- **Day notes on Notes and in Library** (owner: "displayed differently… a separate section… enabled by default"): Notes › View has a
  Day notes select (Apart, Mixed In, Hidden; Apart by default, per device). Apart shows a "Day log" strip of the latest six days above
  the notes (small cards: weekday and date, rating chip, two grey lines) with All Days. Library › **Day log** lists every day with a
  Day note, rating or review as standard rows grouped by month: the day number over the weekday, the rating chip and the first words,
  a grey line of counts.
- **Phone**: see the Phone chapter below.

## Phone

The phone gets its own layout rules, not its own design: same data, components and tokens. Written so a native app
later is a translation, not a redesign. Full reasoning: `docs/product/plan-mobile-and-assistant.md`.

- **One thumb.** What you do often sits in the bottom half. **One question per screen.** **One pop-up: the sheet.**
  **Every gesture has a visible twin** (a swipe or long-press also exists in the … menu). **Set aside means out of sight**
  (Quiet counts, below).
- **Sizes.** Every control is at least `--tap` (44) tall on a touch screen; small checkboxes get an invisible 44 hit area.
  Rows are at least `--row` (52). The tab bar is `--tabbar` plus the safe area. One phone breakpoint: 700 px.
- **Layers** come from tokens, bottom to top: `--z-in --z-bulk --z-sticky --z-pop --z-float --z-bar --z-drawer --z-scrim
  --z-panel --z-sheet --z-toast --z-card --z-over --z-top`. A literal `z-index` is a bug (`npm run check:design` fails).
  Sheets and menus are always above the tab bar and the side panel; opening one closes the side panel.
- **Looks like an iPhone app** (owner, 2026-12-05: "make it and the whole mobile app look like an Apple app"). The phone layer at the
  end of the stylesheet restyles the same markup the iOS way:
  - **Type** follows iOS: 17 body, 15 secondary, 13 labels, 12 footnote, 34 large title (the `--t-*` tokens take these values under
    700 px). Tab-bar labels use `--t-micro`.
  - **Colour:** the Classic theme takes Apple's system colours on a phone: grouped background `#f2f2f7` / black, cells white /
    `#1c1c1e`, labels black or white with 60% and 30% secondary and tertiary, hairline separators, system blue. List pages sit on the
    plain background (`--plain`: white or black). Codex and Dusk keep their own colours and take only the layout.
  - **Navigation bar:** 44 tall, a chevron back button and accent icon buttons, a page-specific New as accent text, no fill. List and
    hub pages (Today, Tasks, Inbox, Captures, More, People, Events, Tags…) open with a **large title** at the top of the content; when
    it scrolls under the bar, the bar's small title fades in and the bar gets its hairline. On Today the large title is also the button
    that opens the day sheet. Detail pages (an item, a person, a tag) keep the small centred title.
  - **Rows:** at least 44 high, a 0.5 px hairline that starts where the text starts (`--lead`), none under the last row. Group headings
    are 17 semibold with a grey count.
  - **Choices:** four or fewer options are one **segmented control** (grey track, raised white or grey thumb), full width; five or more
    are small capsules that scroll sideways, the chosen one filled with the accent. Today's chip row is ‹ › as one capsule (the week
    jumps and date picker are in the day sheet), then Review and View.
  - **Search** is a filled, rounded field with a magnifier, as wide as the row allows; Filter, View and Select are accent icons beside it.
  - **Tab bar:** frosted glass with one hairline; New is an accent circle in line with the other tabs, not raised; badges are red.
  - **More** looks like Settings: rounded groups of rows on the grouped background, each with a coloured icon tile, a grey count and a
    chevron.
- **Dense by choice, not by squeezing** (owner, 2026-12-05: "too spaced out… be more strategic in what is shown"). Type sizes and tap
  targets stay; fewer lines show. Needs your attention is a row of tiles, count over name (the detail line is what the tile opens); an
  event row on Today is one line: time, title, whose (no sphere dot on a phone: owner, 2026-12-12, it read as "new or needs attention"); an Inbox card's reason is one line on every screen and
  its quick fields run on as one paragraph, and its actions are one row (on a phone, Confirm ✓ and Dismiss ✕ as a matching pair of 44 pt buttons, then …, then Edit… in words). A task row's chips wrap as whole chips, never mid-date. A new screen asks the same: what here can be a dot, a count or one line?
- **Tab bar:** Today, Tasks, New (centre), Inbox, More, and **Search** as its own round grey button at the trailing end (as in
  iOS 26; owner, 2026-12-12: "a persistent search button… one of the buttons at the bottom bar"). **More opens a panel that grows out of the More tab**, its corner pinned above the tab (owner, 2026-12-12: a page with everything on the left felt "jarring"; `#more` is still a page for links), listing what the sidebar lists (search, Review,
  Lists, Library, Views, Settings) as full-width rows. Pinning is by the … menus on a phone; Views on the More page reorder by
  hold-and-drag, like the sidebar. There is no side drawer on a phone.
- **Scrolling:** the page itself scrolls (never `body` or a wrapper as its own scroll box), so it keeps iOS momentum, the bounce
  at the bottom and Safari's collapsing toolbar. Clip sideways overflow with `overflow-x:clip`, not `hidden`.
- **Pull to refresh:** at the top of any page, pull down and let go: a spinner shows under the bar while the app fetches what
  changed on your other devices and checks for a new version. Not while a sheet, menu or editor is open.
- **Drag by touch:** anything a mouse can drag, a finger can: hold until it lifts (a short buzz), then move. The page scrolls when
  the finger nears the top bar or the tab bar. Hold and let go without moving does the row's hold action (its actions sheet, below).
  Mark draggable things with `DRAGA` in `app.js` (never `draggable="true"` by hand): it gives a mouse the browser's drag and a
  touch screen the hold-then-move drag, which sends the same drag events, so one set of drop code serves both.
- **Top bar:** back (a chevron) or nothing, title (small; the large title sits in the content, see above), then Ask and …. The generic New is hidden: the tab bar's New does the same. Page-specific
  ones (New person, New collection, Add images) stay.
- **The sheet:** every dialog rises from the bottom with a grab handle (the task inspector too); Capture fills the screen. Menus (…, item menus) are
  sheets too: full width at the bottom over a scrim, rows at least 44 tall; a tap outside only closes them. **Drag a sheet down to
  close it** (owner, 2026-12-05): from the grab handle, or from anywhere once its content is scrolled to the top; a short drag springs
  back, a long one or a flick closes it. It does what the sheet's × does (or a tap outside when there is no ×), so a draft is kept and
  the From your note card still says what is waiting. A drag that starts in a text field types, it never closes the sheet.
  The sheet claims a downward drag from its first move (Safari otherwise hands it to the page), and a drag inside a sheet never
  scrolls the page behind it (`overscroll-behavior: contain`).
- **Every sheet is laid out like an iOS sheet** (owner, 2026-12-06: "Do for all!"), on every screen size: the grouped grey background;
  a navigation bar with **Cancel** at the left, the title in the middle and the one main action (Save, Move, Done) at the right as bold
  accent text, or a grey round × when the sheet has one; forms as inset groups of rows (label left, field right; a text box under its
  label; a check box as a switch; radio choices as rows with a ✓); loose lists (`.mlr`, pickers) as inset groups; grey help as a
  footnote; any other actions as one row at the bottom, the primary full width. `src/sheet.ts` does this to the plain markup every
  sheet already writes (h3, `.f`, last `.row` of buttons), so a new sheet gets it by writing that markup. Capture, Ask and From your
  note keep layouts of their own built the same way.
- Use `100dvh`, not `100vh`, so sheets fit while Safari's bars show.
- **Gestures** (each has a visible twin): **rows swipe the Mail way** (owner, 2026-12-05: "customize those swipe menus like Outlook
  and Mail"). A short swipe slides the row and shows up to three coloured buttons on the side it uncovers, the first at the edge; let
  go past half of them and the row stays open on them (a tap elsewhere, a scroll or Esc closes it). A long swipe, past half the row
  and past the buttons, runs the first one: its button fills the gap as you cross the line. **Settings › Swipe Actions…** chooses,
  for tasks, for notes and events, for Inbox suggestions, and for People, Tags and Captures rows (a Rows list, since six won't fit
  a segmented control on a phone), the actions for swipe right and swipe left (Long swipe, Second, Third, or None), with a preview row; follows the owner to every device (the on/off switch stays per device). Defaults keep the old behaviour: a task swipes right to Done (and Priority) and
  left to Move Forward (and More); an Inbox suggestion right to Confirm, left to Dismiss, Snooze, Edit; a note or event right to Pin,
  left to Move On (and More); an Inbox suggestion right to Confirm, left to Dismiss, Edit; a note or event right to Pin,
  left to Archive and More; a person right to Pin, left to Open; a tag right to Pin, left to More and Rename; a capture right to
  Process Again (Process Now when it failed; left out when the AI isn't available), left to Open. Actions that don't fit a row are left out (Done on a done task is Reopen, Priority on a starred one is
  Not Priority, Move Forward only on open tasks; its button names where the task goes: Today for an overdue one, Tomorrow, Next Day, or This/Next Week or Month for a week or month due. Never the bare words "Move On" or "Migrate" on a button). Every action is also a button, the row's right-click menu (More opens it) or its …
  menu, and runs the same code (`window.tabulaRows.run` in `app.js`). **Hold shows the item's actions** (owner, 2026-12-06: "long pressing a task or an event or anything should bring up options"): on a task, note or event row, or an event block on a calendar, the right-click menu opens as a sheet titled with the item's name, starting with Open, then (on an open task) Move to Today, Tomorrow, Next Week, Pick a Day…; a tag row and an Inbox row open their … menu. A person, event or collection chip on an item (its page's tokens, a row's chips) opens its own sheet when held, or right-clicked: Open, then Remove from This Event / Task / Note (the edit view's × is its visible twin). The lift that ends the hold is not a tap. On an Inbox row, a tap shows the quick fields
  (type, day, time, sphere) and the quote, which are hidden otherwise. Confirm, Edit and Dismiss are always visible buttons under
  the row (the swipes are their twins); Already Done, Add to Something I Have, the Dismiss reasons and Never Suggest This Again are in the … menu. **On Today, a swipe across the page that does not start
  on a row steps one day** (a week in the week views): right for earlier, left for later; its twin is the day stepper, which has its
  own copy at the start of the phone's chip row because the Show row is folded into the day sheet. **Month and Year swipe the same
  way** (a month, a year). The page follows the finger and the next one slides in from the side it came from. Rows keep their swipes; a swipe
  on a scrolling strip scrolls it. **Swipe in from the left edge to go back** on any page with the back chevron: the page follows the
  finger, and letting go past a third of the way (or a flick) does what the chevron does. The edge belongs to Back, so a row swipe
  never starts there. All of these live in `src/gestures.ts`. A row explains itself in one short line
  (where it came from); the guesswork behind a sphere is never printed. More (…) › Swipe Actions on Rows turns row and page swipes off on
  that device; closing a sheet and going back by the edge always work.
- **On a desktop, the same moves** (like Calendar and Mail on a Mac): a two-finger trackpad swipe on a row shows its swipe actions
  and a click runs one; across Today, Month or Year it steps the day, month or year, and so do ← and → when no field, menu or sheet has the keys. Esc closes a sheet; the toolbar's ‹ › and the
  browser's own Back cover going back.

## Assistant (Ask)

- One assistant, reached the same way everywhere: the speech-bubble button in the top bar, the Ask the Assistant row (or ⌘↵) in
  Search, or holding the + in the phone's tab bar (which starts listening). Capture and Ask share one sheet with a
  Capture | Ask switch at the top.
- A right-hand panel on a desktop (where the Inspector sits); a tall sheet on a phone. Your words in a grey bubble on the right,
  answers as plain text that appears as it is written, items as normal tappable rows.
- Buttons stay. Every button's action is a command (`src/commands.ts`); the assistant calls the same commands.
- Changes: one you asked for by name runs and shows a line with Undo; several items and hard-to-undo changes show a preview card
  (a plain panel, never tinted) with Confirm (primary) and Not Now. Settings › Assistant… can make every change ask first.

## Captures: added directly or to the Inbox

- **When the owner picks the type** (Task, Event or Note) and names no one new, it is added at once with a toast "Added a task to
  Today: …" and Undo and Edit (Settings › Capture… "When I choose the type myself" turns this off). Email, meetings and imports go to the
  Inbox until confirmed unchanged a few times (learned per kind and source; edit, dismiss or Undo raises the bar).
- **When the AI chooses the type** (Auto, and every long note), the result opens **From your note** (2026-12-04): events, tasks and
  notes grouped, then **New people and organizations**. It is laid out like an iOS sheet (owner, 2026-12-06: "looks clobbered
  together, not an Apple design"): a navigation bar (**Undo All** at the left once anything was added, the title, **Done** at the
  right; Done and dragging down both close it and say what still waits), the note's title and its processing status as a centred
  subtitle, then one inset group per kind on the grouped background under a small grey heading with its count (the kind tiles carry
  the colour; no coloured edges). A row is the kind tile, the title over one grey line (Added or Skipped, the details, the sphere as
  a quiet pop-up), and at its trailing edge two round buttons, ✕ Skip and + Add (a ✓ for Move it or Cancel it; "Add both" for a person
  at a new organization); once decided, Undo is the one trailing link. Tapping a pending title opens it in the Inbox to edit; a row that was added
  has a chevron, and a tap opens what it made. The navigation bar stays pinned while the list scrolls. **Accept All closes the sheet at
  once** and the pill says "Added N from your note · See Them", which opens the card again (owner, 2026-12-24). Under
  the groups: a Messages-style field to revise (mic inside, an accent ↑ to send), **Accept All** as the one full-width primary only
  while something waits (**Process Now** when it isn't processed; **Done** once the last row was decided here), then a Settings-style group: **Open Note**, **Process Again** and
  **For Next Time** (a pop-up that sets how the AI is trusted, S.maint.capReview): **Ask me every time** (default),
  **Add single items for me** (a capture that gave exactly one thing and no new person), **Add what's certain for me** (confidence
  98% or more, no guessed due date, no new person). The card opens only when something is left to decide; otherwise the usual
  Undo toast shows. After five Accept alls in a row without a Skip a footnote under that group asks "Tired of confirming?"
- The card also has **Tell me what to change…** (typed or dictated; Revise): the AI re-reads the note with the correction, replacing
  what is not yet added and leaving what you added alone. "The dentist moved to Tuesday" becomes a row **Move “Dentist” to Tue ·
  2:00 PM, was Thu** (Move it · Skip; cancellation reads Cancel it) that edits the existing event, keeps its old day in its history
  and is undone by Undo; a move never adds itself, in any mode. A task's title never repeats its due day ("Call the plumber", due
  tomorrow). While typing or dictating a long note, the sheet shows **Names I caught**: the trip it is about, people, organizations and places you have as solid
  chips, other capitalised names as dashed "new?" chips (local guess, no AI). Every chip opens the row-chip popover (owner, 2026-12-05:
  fix names in the moment): a "new?" chip (or "new place?", "new event?" when the words say so) offers Add as a New Person, Place,
  Organization, Event and Tag, the likely one first (owner, 2026-12-27: "offer all options"), people with a similar name, a
  Someone else… field, Not a Name and Don’t Track; the trip offers Yes and Not About This; a known person offers Yes (a ✓ on the chip), similar people and
  Someone else… (which swaps the name in the text); a known organization or place offers Yes. Each choice acts at once, with Undo.
- **Sphere** is not asked on the capture sheet. The AI reads it for each thing (and a quick line is guessed by the parser); each row on
  the card shows it as a quiet dropdown beside the day and people, changeable there (it also changes the item once added). Changing it marks
  it as chosen, so later guesses leave it alone.
- **Library › Captures** (sidebar, under Images; also on the phone's More page; `#captures`) is a standard list page, built like Tasks, Events
  and Collections (on a phone: a segmented control for the four views, a search field, Mail-style rows): a subtitle line, then the standard panel with **Show** (All, Waiting, Today, This week, each with a count), **Filter**
  (search, Made: event, task, note, change, person, organization; Length: quick line or long note) and **View** (Group by day, month or
  what it was; Sort newest, oldest or most items; reverse), with Filter and View opening from the panel's buttons and active filters
  as chips. Rows are standard list rows, not cards, read like Mail: a kind tile (a long note is 📝, a quick line is the kind it was read
  as), the first words with the time at the right (the date when not grouped by day), then one line in words: "N waiting" in the
  accent, then what it became ("2 events, 2 tasks, 1 note, 3 people") and "long note". A click opens the From your note card over the page; closing it
  returns to the list. Long notes captured before captures had their own record appear too, read-only, found from the Journal note
  and the items whose `parent` is that note; a click opens the note, and the counts cover events, tasks and notes only. The capture sheet's **History** link goes to this page.
- **Processing status** (2026-12-05): every capture is listed, processed or not. A capture whose processing failed reads **Not processed** (in `--bad`) and the reason in words ("no connection", "the connection dropped", "it took too long", "the AI service was busy"), and counts under Waiting; one kept with Save Only reads "Not processed · saved only"; every other row starts **Processed** (in `--ok`), so each row says at a glance whether it was processed (owner, 2026-12-05). Rows show the capture's short descriptive title (the AI's, or the first short sentence until it has one), never a long first line. The From your note card has a status line under the source: "Processed Sat, Dec 5 at 3:42 PM" (Process Again and Open Note are rows in its last group), or "Not processed. Processing didn't work (…) on … Your note is safe." with **Process now** as the primary button. Processing again reads the note as it is now and replaces only what isn't added yet. Any note's … menu has **Process This Note** (Process Again once processed). A failed capture's toast has **Try Again**. People and organizations found are kept on the capture record (`cap.found`) until decided.
- **Titles** (2026-12-05): every task, event and note made from a capture has a short descriptive title (2 to 8 words, at most 60 characters) and its full wording in the body; a long note on several topics is titled "Note about A, B and C". The sweep **Titles that hold the whole text** offers the same for older items.
- "Journal" exists only as a collection. Never call a capture, entry, note or source a journal in the interface.

- **Anything processed that goes to the Inbox says so** (owner, 2026-12-08). The From your note card's subtitle ends "N things wait in
  your Inbox until you add or skip them" while something waits, and closing the card any way (Done, the scrim, a drag) toasts "N things
  are waiting in your Inbox" with Review. A quick capture whose reading found nothing new, or failed, toasts "Saved to your Inbox for
  review". Only the silent background re-read doesn't (the Inbox count shows what it found).
- **Glossary** (Settings › Glossary…, a sheet): the owner's own words as rows (spelling, then kind · also heard as · note in grey; a tap
  edits), a Find a word field and Add a Word…, then **Known from your data** folded (people, organizations, spheres, tags; a tap adds one
  to his words). Editing a word is a small sheet with Spelling, What it is, Also heard or typed as, Note, and Cancel / Save (Remove for
  an existing word, with Undo).
- **When everything was added without asking** (auto-confirm), the From your note card has nothing to ask, so an **Added N items**
  sheet lists what was made (kind and day under each title; a tap opens it). Done is the one primary button; Undo All is a text link.

## Quiet counts

Anything set aside (done, dropped, dismissed, snoozed, confirmed, filed for you, ignored, archived) never gets a tab, a section or
a sidebar row. The list it came from ends with one quiet line of counts (`quietLine()`); zero counts are left out. Tapping a count
shows those items, with a back link to the list. Inbox shows New only; Tasks shows Open only. On the Data page, **Not tracked** is
a folded panel (heading, count and a chevron; closed by default, the choice kept on the device); the list shows only when opened.

## Object pages, sweeps and suggestions

Added with the people, organization and sweep work. Same components, no new containers.

- **Related items** on any object page (person, organization, collection, event) use the one standard item view, with one
  segmented control for layout: List, Cards, Board, Timeline (four, never more). Cards and Timeline are layouts of the
  same rows, not new components.
- **The Suggested box** (2026-12-07; `src/recSuggest.ts`, `.rsg`) sits at the top of a task, event, note, document, person and
  organization: a light accent wash, a small SUGGESTED label, up to three rows (the rest behind "N More"). Each row is one line
  saying what, one grey line saying why, the buttons (the first is primary) and a quiet link at the end: Not Now (30 days) or
  Not Right / Not These (for good). Photos to attach show as small thumbnails. No counts, no colour per kind. Nothing shows on a
  hidden sensitive item, or when there is nothing to suggest. Relationship suggestions stay under Family on a person's page.
- **A suggestion made of parts can be changed before it is accepted** (2026-12-19; owner: "add or remove suggestions for anything on
  the fly before accepting them"). Its people and tags are chips with a small round × (`.sug-x`) followed by a dashed "＋ person"
  (or "＋ collection") box; a photo has the × on its corner. A group's title stops listing the names ("Add these people?"), since
  the chips say them. The same line shows on a capture card's waiting row (only when it tags people), in a suggestion's sheet
  from Start the Day (People and Tags rows), on a document's People and tags suggestion, and in an Inbox card's details. × says
  "Leave out"; never a checkbox list.
- **Source notes** (2026-12-07; `src/sourceNotes.ts`). A Day note, a long reflection across spheres or a source document shows one
  plain token after its date ("Day note", "Source note", "Source document"); its people tokens stay as they are. Under the tokens, one grey line says why it is treated differently ("Covers several parts of
  your life, so it is kept whole as a source. Checked only against itself and the notes made from it, never against your other
  notes.") with a **Not a Source Note** text button. Its Suggested box checks it only against its parts (add someone a part names;
  swap a namesake no part names for the one a part means). Its page ends with
  **Made from this note** in its Connected section (standard rows, the notes per sphere first). Anything made from a note
  shows a **From "title"** token and a Made from line in Details. On a person's timeline a source is a dimmed mention reading
  "Source note" with Make It Key. The item menu's **Mark as Source Note / Not a Source Note** sets it by hand, with Undo. A
  document's menu has **Process as a Source**. Notes per sphere wait on the From your note card like any note. No new colour,
  badge or container.
- **A person's page opens on Timeline** (2026-12-05; `src/timeline.ts`). One rail on the left with a dot per entry in its kind colour
  (`--k-*`; a hollow dot for a milestone): **Coming up** (future events and open tasks, soonest first), a **Today** line in the accent,
  then the past under year headings and quiet month labels, newest first (the sort button flips it). Entries are standard `.it` rows. On
  the desktop the date sits in a left gutter; on the phone it is a small line above the row. Mentions (named, not linked) are dimmed
  with "Mentioned, not linked" and a **Link** text button that links them. The same note or event saved twice (same kind, title, day
  and time) shows once, with "2 copies" and a **Merge** text button (the ordinary Merge sheet). Organization changes are one-line milestones with no actions. Long histories
  show 60 past entries and **Show Earlier (N)**.
- **Lenses** (2026-12-05; `src/lens.ts`, `docs/product/plan-connected-views.md`). On a person, organization, tag or collection page
  the Show row is the page's lenses, with counts: **Recent, Between Us** (people only)**, Highlights, Notes, By Sphere, Everything**,
  with the owner's saved ones first. A lens is a saved setting of the ordinary controls (kinds, rules, group, layout) plus a
  **Span** (Last 30 Days, Last 90 Days, This Year, All Time), a **Detail** level and how mentions show; choosing one sets those
  controls, so Filter and View always say what the page is doing, and they can be changed from there. Span, Detail and Mentions are
  pop-ups in the View row. What is coming up is kept whatever the span. A person's page opens on Recent; the other pages keep their
  own layout until a lens is picked. Under the lenses one line of small quiet **suggested chips** (`.lfc`) lists what most often
  appears on the items shown (collections, spheres, other people, kinds) with counts; a tap adds it as a rule, which then shows as
  a removable filter chip like any other. Never add a second row of scopes or a page-specific filter bar; a new way to look at a
  page is a lens.
- **Key or Mentioned** (2026-12-07 for people as About / Just Mentions; one model for every link and renamed 2026-12-08;
  `src/about.ts`). Every link from an item, to a person or to another item, is **Key** (a main subject: it is about them or it,
  or exists because of it) or **Mentioned** (named in passing). **From** is not a strength: something made from another record
  (`parent`) is always Key to it. With no call a link is Key, except a person on an event with more than 8 people (they were
  there), and a source note's links (Mentioned). A long note that names a person or a linked item only in its body is asked of the
  AI once, in the background, and the call is saved on the item (`plink`, keyed by the other side's id: kind, set by AI or you);
  the owner's call on an item link is written on both items. A Mentioned link is a fainter chip; on a person's timeline the item
  joins the mentions ("Mentions Jen · Make It Key"); in Story it never joins an event's story card; it is left out of Highlights
  and Between Us. **Key or Mentioned…** under People in an item's details opens a sheet with Key / Mentioned per person and per
  linked item. Holding (or right-clicking) a person or event chip, or a row in a page's Connected section, offers **Mark as
  Mentioned** or **Make It Key**. The Inbox lists the AI's Mentioned calls under **Mentioned** (Keep, Make It Key, Keep All). The
  words are always Key and Mentioned; never "About".
- **Connected** (2026-12-08). Every task, event, note and document page ends with one **Connected** section (it replaced Linked
  here, Notes and items for this event, and Made from this note): quiet group labels **From**, **Made from this …**, **Key**, then
  the Mentioned ones folded into one line ("› Mentioned 2", fainter rows when open). **+ Add** in its heading opens the one
  Add sheet (`openAddTo`): link something already in the app, or a new task, note or event made from this record (same sphere,
  people and collections, `parent` set, Key). Holding a row (or right-clicking it) adds Mark as Mentioned / Make It Key and Unlink
  from This … at the top of its menu; something made from the page can't be unlinked or weakened.
- **Story** (2026-12-07, was Digest; stored as detail `"digest"`; `src/digest.ts`) is a Detail level of the Timeline layout:
  **Story**, **Highlights** or **Everything** (every row). In Story each month is a **chapter**: the month's name (with a chevron;
  this month and last open, older ones closed) and one **recap line**. A finished month's recap is one sentence written once by the
  AI from the month's titles and saved (`st-recaps` views record; written again only if the month's count changes); the month still
  running, and any month before its recap arrives, gets a counted line instead: its biggest story in bold, then how many of each
  kind and tasks done. Under it, what belongs together is a **story card** (a thin border, a hollow accent dot on the rail): an
  event with what is linked to it (notes that name the event, related items, what the same capture made), what one capture made
  (named for its event, or its first titles), or the same thing three or more times in the month ("Soccer game · 4 times"). A
  card shows its name, dates and what is inside, then the first titles; it opens in place. Finished tasks are one quiet line per
  month ("5 tasks done" and their titles), and mentions fold the same way. Everything else is an ordinary row. Clicking a chapter,
  card or folded line opens it in place without redrawing the page (the rows are already drawn, hidden); clicking a row inside
  opens the item. Folded lines and chapter headings never shrink when pressed. Highlights (main events, starred notes and events,
  milestones) keeps the year view: highlights only, with one line per year for the rest. A busy earlier year is one line ("122
  other things · mostly Soccer practice") under its highlights. One counted summary line sits above the rail (since when, what
  is next, open tasks, where most of it sits). Nothing is ever hidden without a line that says how much and opens it.
- **The lens menu** (… at the end of the Show row; on a phone it stays in reach while the lenses scroll under it) holds
  **Describe a View…**, **Save as a Lens…** (with Save Changes, Rename or Move and Delete for a saved lens) and **Groupings…**.
  Each opens the standard sheet. Save as a Lens asks for a name, where to use it (only this page, pages a rule picks, every page
  of the kind) and whether those pages open on it. Describe a View is one text box; the result is applied as a temporary lens
  named for what was asked, to check before saving. Groupings lists saved and suggested groups with a tick each. The AI answers
  with settings or groups only, never with text shown on the page, and never runs when a page opens.
- **Rare actions for an object live in the More (…) menu**, not on the page: Find More About This… on person,
  organization, event and collection pages; Set Type…, Add a Group of People…, Rename… and Don't Track on organization
  pages. A type shows as a chip next to the name. In people review, Merge, Look Up in Google, Don't Track and Archive are in
  that row's … menu.
- **Sweeps** is a full page (not in the sidebar), reached from the attention banner's "sweep suggestions" chip, the To
  review chip's list and the weekly review. It holds the review settings (pace, background enrichment, what people review
  asks for) because they only matter to reviews. Settings that apply everywhere stay in Settings.
- **Inbox cards** (New only; the rest are quiet counts; 2026-12-02, modelled on the owner's other app after they found the
  Inbox ugly and its buttons oddly placed). A sticky **"Sorting the inbox · N left"** bar with a line that fills as they go,
  then the bulk bar, then **groups by source** (Your entries, Calendar, Email, Sweeps and other, Suggested changes), each a
  small sentence-case heading with a count that folds and unfolds (remembered on the device). Every suggestion starts as one row
  (Inbox layouts, above: tile, title, one quiet line, ✓ ✕); a tap on its title unfolds it into the card below, with a fold chevron at
  the top right. Each unfolded card, top to bottom:
  1. A checkbox, the kind (Task, Event, Note), the title (bold, wraps; a click opens the details), and how sure the AI is (High
     in green, Medium, Low in orange) at the right.
  2. **Why it's here:** the reason in one sentence (left out inside an entry's card, where it would only say "read from your
     entry").
  3. **Source:** a chip ("Calendar: Gordon", "Email: Re: …", linking to it when there's a link) and "Found 2h ago". The chip is left
     out when it would only repeat the reason ("From your capture" beside "Capture" or "Your entry"); a link or a name the reason
     doesn't give keeps it (owner, 2026-12-05).
  4. The quote, in a tinted block.
  5. A **read-only summary** on a tinted strip: Due (with "guess", red when late, "Needs a date" when a task has none) or Day,
     Time, List, Sphere, People, Tags, Attached. **Edit details ▾** at its right opens the details under it: Title, Due or Day
     (date, Today, Tomorrow, Next week, No due date), Time, Type, List, Sphere, People (chips with ×, add, Don't track), Tags,
     Notes. Reading and editing are kept apart: nothing in the summary is a control.
  6. **One row of actions along the bottom** (owner, 2026-12-06: "some kind of a checkmark… and some kind of an X… easy to press on
     Mobile"): **Confirm** and **Dismiss** as a matching pair, one tap each (same shape and size; Confirm in the accent, Dismiss in
     grey; icon and word on a computer, 44 pt icons on a phone), then **…** holding Already Done (tasks), Add to Something I Have…
     (merges it into an item, with Undo), Dismiss with a reason (Not mine to do, Already handled, Not something to act on, Wrong
     details) and Never Suggest This Again, and **Edit…** (the full editor) at the far right. No Snooze in the Inbox: a suggestion
     comes in or it doesn't. No emoji.
  The Calendar group says under its heading that each sweep reads today's and tomorrow's events.
  Rows marked "won't be added" sit last under their own heading with **Clear All** (Undo in the pill). They are never counted as left
  to decide, and go when everything else is confirmed or dismissed in one press, or once their day has passed (2026-12-24).
- **From your entries:** one card per thing the owner wrote: "You wrote · typed · 6:41 PM", attachments as chips beside it, and
  **Revise…** (a text link that opens the correction box with Dictate, Revise, Cancel, Attach File and Add Link; Enter sends,
  Esc closes). Their words appear once, plainly, and what the AI made of them is listed inside the same card as Inbox cards
  (without the quote or the source). Confirm All N sits at the bottom when there is more than one.
- **Suggestions** (similar item, mentioned event, found in your data, probable new person) are plain panels inside a
  card or sheet, never tinted. Their buttons are secondary; the card's Confirm stays the single primary action.
- **Family and relationships** (2026-12-06; `src/ties.ts`) is one plain panel under a person's details, laid out like the details
  grid: the label is what each person is to this one (Spouse, Children, Parents, Former spouse…), the value is their name chips with
  dates in grey (married Jun 2009; 2009 – 2026 · divorced; an age for children). Under a hairline, at most three **Suggested** rows:
  one sentence, why in grey, then secondary buttons (Add, Other…) and a text Not Right. On a phone the Suggested label is dropped.
  The details show Born (or Lived, with the dates), Biography, and Lives in (the household's town and address). Relationships are
  edited in Edit as repeating rows like Organizations (dates only for couples, friends and the like, or once set). Only a spouse or
  partner has a **Current status** (Married, or Together for a partner, then Divorced, Separated, Widowed, Ended); any other kind hides
  it and drops a stored one. Suggestions that
  need a kind picked open a short sheet. Review › Suggested relationships uses the standard review sheet; the From your note card
  lists them under Family and life.
- **Households** (2026-12-07; `TI.householdCandidates`): a person is in at most one household, and joining one replaces their own
  Lives in. A Household panel follows Family and relationships: the household's name (The Hales) with town and address in grey, member
  chips (✕ on another member opens Move Out for them), Move Out… at the right, and an Add someone field. The owner and immediate family
  with no household get "not in a household yet" and Start a Household…. **Start a Household** lists likely members as switches, the
  likely ones on (current spouse or partner, children under 18 or of unknown age, parents of a minor, anyone at the same address), the
  rest off (grown children, former spouses, anyone who lives elsewhere, with who they live with), then Someone else, Lives in, Address.
  **Move Out** asks Lives with now, Lives in now, Address, and who moves too (everyone else in the household, children first, all off);
  a divorce suggestion asks who moved out, then opens it. Nobody is ever moved automatically (a child turning 18 stays). The owner's own
  household (you, spouse, minor children) is suggested once on Review and the person pages, with Make Your Household and Choose….
  **The Households page** (`#households`; owner, 2026-12-07: "Where are households accessed/managed/viewed?") lists every household
  (yours first, marked Yours) with the same panel, plus Edit… (its own name, Lives in, Address; an empty name uses The Hales), the
  household suggestions, and Start one with… (any person). It opens from Households beside Review People on People, from the
  household's name on any Household panel, and from the line on Me.
- **Family** (2026-12-06; `TI.familyTiers`): People has a Family filter beside Work and Personal. Immediate family is a spouse or
  partner, a child, a parent or a sibling of the owner; extended family is anyone reached through family ties within three steps, or
  marked with a family word (Extended family, Cousin…). The owner's choice (`fam` on the person: immediate, extended or none) wins.
  The filter's list is grouped Immediate / Extended with an All · Immediate · Extended segment and an Add to family field; each row
  has an Immediate | Extended | ✕ segment (on hover on desktop, under the name on a phone). Its board has Immediate, Extended and
  Not family columns to drag between (a long press on a phone). Edit › About has a Family select (Automatic, or set by hand).
- **People rows** on a wide screen carry four quiet facts at the right in two fixed columns: Lives in and Born (or Lived), then how
  they fit the family ("Your child", "Kate's parent") and an email or phone. Under 980 wide the facts go and the town joins the last
  line. The table has a Lives in column.
- **Approximate dates** show as text ("Summer 2004", "c. 2011") wherever a date shows; the item editor has one "How exact"
  select next to the date.

## Page header bar

One header for pages, modelled on the owner's work dashboard. It is a single card of labelled rows; the label is quiet text at the
left (Show, Sweeps, Filter, View), controls follow it, and extras sit at the far right.

- **Monthly log:** one row per day under a quiet "Week N" label and hairline (a week split is never colored). **Today's row is the
  strong mark**: tinted, an accent edge, and the date number in a filled accent circle. Guessing main events: ✨ marks a guess; a
  guess leaves the page's guess controls (Confirm n guessed, Clear guesses) as soon as it is confirmed, dismissed, or can no longer
  be confirmed (a day with its two main events drops its other guesses, `bulkMain`).
- **Today:** Show (Today, This Week, Next Week; the **day stepper** `« ‹ [date picker] › »`: earlier or later by a day (‹ ›) or a week (« »), in
  the week views one step is a week, « » are left out and the range shows where the picker is; the priorities chip; Review; View) and Sweeps (the sweep
  icon, "Swept 4h ago", and an Inbox link with its count).
- **Inbox:** Show (the five tabs with counts) and Sweeps (the same icon and status).
- **Lists, People, Collections, Sweeps page:** the same card, with the search field, Select (where rows can be selected), Filter
  and View in it.
- A new page with filters uses this bar (`pbar()` in the code, or the existing `ctlp` rows, which look the same). Do not invent
  another arrangement.

## Where things open

| Container (on a phone, every one is a sheet) | Used for | Nothing else |
|---|---|---|
| Full page | Notes, people, events, meetings. ⌘I shows every property beside the page. Esc goes back. Editing a person or collection happens here too, in edit mode (see Editing objects). | |
| Inspector (right panel; sheet on phone) | Tasks, so the list stays in view. ⌘↩ opens a task full page. Also: the Details beside a full page, and a tag's details in the tag manager. | |
| Popover | Picking one value: date, person, sphere, collection, related item, filters. | |
| Sheet (dimmed, titled, ends with Done) | Focused flows with an end: Review, Import, New item. | |
| Menu | Rare or destructive actions: Migrate, Drop, Archive, Export, Convert. | |

Rows never expand inline into editors, and there are no pop-out tabs. Never add a new kind of container.

Keyboard: Esc closes the side panel (or goes back from a full page), ⌘↩ opens the selected task full page,
⌘I shows or hides Details on a full page. The item menu (…) holds Open Full Page, Migrate, Drop, Mark as
Sensitive and Archive.

Sensitive is shown with the lock icon (`ic("lock")`), never an emoji: in a row, on the open page as a Sensitive token (a click
unmarks, with Undo), and in Details as a toggle under Priority. The app never marks an item sensitive by itself; it suggests in
Review (Possibly sensitive), quoting the words and sentence that suggested it.

A sensitive item is redacted, not hidden (owner, 2026-12-12: "more like redacting a document"). It keeps its own descriptive
title with the lock beside it everywhere (rows, cards, search, the page); only while the title itself holds sensitive words is a
meaningful but vague one shown instead ("Note about Matthew"), worked out by `vagueTitle`, never saved. On the page, in the task
panel and in a card's preview, only the sentences with sensitive words (or the parts he picked) are redacted: blurred on a quiet
fill in place, and a click on one shows that passage. When he chose Whole Text, or no sentence can be told apart, the whole text is
one redaction block ("Text hidden as sensitive. Click to show."). Card previews black the hidden parts out (▇). Under the text,
"Show All and Edit" shows everything and the editor; images and a meeting's transcript stay hidden until then. Details › Sensitive
says how many parts are hidden and why, with Hide Whole Text / Hide Only Sensitive Parts and **Choose Parts…** (a sheet with a tick
per sentence; none ticked keeps the whole text hidden), all with Undo. Each hidden passage starts with the struck-through eye icon (`eyeOff`) and its hover says "Hidden because it may
be sensitive. Click to show."; a click asks first (Show / Cancel), and whatever was shown hides again after 3 minutes (a minute later
while he is typing in the page) or when he leaves the page. The item carries a **Sensitive** tag (lock, quiet fill) in rows, cards,
the page's tokens and Details › Tags; in rows it replaces the separate lock.

## Reading and editing

Owner, 2026-12-06: "most of the time I am just looking at info … looking at info in dropdowns or text fields is harder than nicely
formatted text." So **anything a person can edit is shown first as formatted text, and editing is one tap away.** Applies everywhere.

- **Read view:** a label at the left, the value as plain ink text at the right; dates written out ("Sunday, Dec 6" with a quiet "today"),
  chips for people, tags and links (no ×, a tap opens them), and an empty optional value is left out rather than shown as an empty
  field. Required values that are empty say so quietly ("No due date", "None yet").
- **Long text** (notes, descriptions, definitions) is rendered Markdown clamped to about six lines with a soft fade and a **More** link
  (Less once open). Never a text box just to show text.
- **Changed where read** (owner, 2026-12-10: "Don't make me click edit first"): in an item's details the date, time, kind, a task's
  due and the sphere stay plain text but are themselves the control. A tap on a date opens the date wheel (a sheet on a phone:
  Cancel · Date · Done, one column of days that snaps to the middle, Today, Tomorrow, Calendar…); press, hold and slide up (later) or
  down (earlier) runs through the days with a bubble over the finger; the time is a borderless box that opens the time picker
  ("Add a Time" in the accent when empty); Kind, Due and the sphere chip open their menus; "+ Tag" sits after the tags. A faint fill
  on hover is the only hint.
- **Tagged words while typing** (owner, 2026-12-12: "when I'm in edit mode, names… don't seem to be tagged… how can I tell if they
  are tagged correctly?"): in an item's text, the words that are links in its read view stay links while you type, drawn the same
  way (the note editor, 2026-12-17; see Writing). A name typed just now is plain until you click out and it is tagged. While
  typing, a click on a link puts the caret in it; ⌘-click (or a click when not typing) follows it.
- **What a reference points at** (owner, 2026-12-12: "an icon/subtle emoji for different types of references, e.g. people or tasks
  or other notes"): a link in text carries the sidebar's icon for its kind (person, task, note, document, event, place, collection,
  tag) in `--ink3` before the words; while typing it sits as a small badge on the tint's top-left corner. Never emoji. The text box
  shows plain words, never link markup ("@[Name](person:…)"): picking from @ or # inserts the name and tags the item.
- **See and change a link while typing** (owner, 2026-12-12: "when someone is highlighted, it's not clear how to change the link…
  make it easy to both see and change… remove text from the link like… mentioning people on Facebook"): putting the cursor in a
  tinted word shows a small bar under it: the icon, the name it links to and its kind, then **Change** (the @ picker with the words
  filled in), **Open** and **Unlink**. The bar never takes the keyboard, so typing goes on. Backspace right after a linked person's
  name steps it down one press at a time: full name → first (or preferred) name → nickname → gone (owner, 2026-12-12), and the link
  follows; other linked words lose their last word. Deleting letters from the end of a linked name by selecting them keeps the link
  on what's left. Words linked by hand are this item's own (`it.refs`) and win over the name rules;
  Unlink leaves the person tagged on the item (its chips are where a tag is removed).
- **Tag from a selection** (owner: "highlighting anything should show an icon… that it can be tagged"): selecting a few words in an
  item's text shows a small **Tag** button by them (above on a desktop, below on a phone, inside the box so it scrolls with it). It
  opens the @ picker with the words filled in; picking tags the item, and the words become the name only if they wouldn't link to it.
- **Click into it to edit** (owner, 2026-12-12: "I'd like to just be able to start editing anything by clicking into it. I don't
  like having to click 'edit'"): there are no Edit buttons or pencils on item and person pages. A click (or tap) on the plain text of
  a section of an item's details (a row's label or value, the notes, the space around them) swaps just that section into its fields,
  in place, with the row clicked in focus; chips, links, dates, the time and buttons inside keep doing what they do. The title opens on
  its own. The open section shows **Done** at the right of its heading; a click anywhere else, Esc, or leaving the page also puts it
  back to reading. A text cursor and a faint fill on hover are the only hints. A section with nothing in it yet says so quietly ("No
  notes yet. Click to write some."). Fields save as they always did, and the title, text and summary also save a moment after typing
  stops (owner, 2026-12-07: "auto save on all pages throughout the app"). On a sensitive item, a click on the text around
  the hidden parts (or its hidden title) asks once to show it (Show / Cancel), then opens it for typing; a click on a hidden part
  shows only that part. On a full page the title and body are typed into directly. An untitled new item still opens with every field, under an **Editing · Done** bar.
- **Person pages** work the same way: a click on a card's text (About, Contact, Home, Organizations, Key dates, Family) or on the name opens
  that card's fields with Save and Cancel; a click outside or Esc saves and closes. Their notes open the same way; an empty group is
  an Add link under the cards. Organizations with none yet opens on an empty row, ready to type in.
- **Adding from a person's page** (2026-12-21; owner: "I don't see obvious ways to add info from her person record"). Beside the item
  count, **+ Add…** (not on Me) opens one sheet with one box, using the search everywhere's matching: rows
  **Already in the app** put the person on that item as Key (or give them that organization), rows under **New** make a note, event,
  task or organization from the typed words. Empty, it lists recent events. An organization picked there opens its row for
  the relationship and years. A toast shows only when the changed row isn't in view.
- **Pages with one set of fields** (2026-12-19) click to edit too, with no Edit button: an image's page and a tag's details swap
  into their fields in place with the clicked row's field in focus (Done, Esc or a click elsewhere reads again); a place's detail
  rows open the Edit Place sheet; an organization's name or note and a collection's definition, dates or note open the edit form;
  what is written in a Day note opens its boxes (Save and Cancel kept). An empty value says "Click to…" or is an Add link.
- **One + Add sheet everywhere** (owner, 2026-12-21: "from anywhere, pretty much anything related can be added"): person,
  organization, tag, collection, place and item pages, the task side panel and the phone's task sheet all open `openAddTo`, "Add to
  …": one box, results already in the app, then New rows. It sits beside the count at the top, or in the Connected heading. An item's
  row must tell it from its look-alikes: kind, day, time, place, people, Part of; then how its details start and which log it came
  from (never for a sensitive item). Same-day look-alike events add one first row, "3 look like the same event", which opens a
  tick list and then the usual merge sheet.
- **Pickers make what you type** (owner, 2026-12-19: "this should let me create a new event (or anything really)"): once something is
  typed, a picker that links things ends with "＋ Add new event “…”" (the kind of the open tab), first when nothing matches so Enter
  makes it. The new thing takes the day, sphere and people of what it is made from and is linked at once.
- Where: an item's details (side panel for tasks, Details beside a full page; `expHtml` in `app.js`) and person pages click to edit.
  A tag's settings (`tgDetails`), an image's page (`pageImg`), a place's details, the Day note, organizations and collections still use
  an Edit link until they move over. Inbox cards keep their read-only summary with Edit details ▾.
- **Not changed on purpose:** the body of a note or event's full page is a writing surface, and Settings, sheets and filters are
  controls, not information.
- A new page that shows stored values follows this pattern; never show stored values in inputs by default.

## Editing objects

Added after the owner found the person editor in the side panel too busy (labels beside fields in a narrow panel, nine
controls per organization). Applies to people, organizations and collections. Tasks, notes and events keep their own editing
(a side panel for tasks, inline properties on a full page for notes and events), so they have no edit mode.

- **Edit happens on the object's own page.** Edit turns the page's details into a form in the same place; the related items
  stay below it. The top bar swaps New for **Cancel** and **Save** (Save is the one primary button; a card's own Edit has the
  same pair under it). Changes **save as you go** (owner, 2026-12-07: "instead of 'done' should be 'save' -- also, can pretty much
  everything auto-save?"): a moment after a field changes or a button in the form is used, quietly, with a small grey "Saved"
  beside the buttons; edit mode stays open. Save saves what's left and closes. **Cancel** (and Esc) puts the record, its
  relationships and its household back as they were when Edit opened. Nothing typed is lost to a redraw (the draft lives in
  `S.ed`). Leaving the page by a link or Back saves the rest; a draft that can't be saved yet (no first name) is kept (toast:
  "Your unsaved edits to … are kept." with Go Back). Closing or reloading the tab asks first while a field still being typed in
  hasn't saved. On a phone it is the same page.
- **Dialogs keep Save.** A sheet that creates or decides something (New person, Start a Household, Edit Household, a
  relationship, a reminder, a proposal, Save as a View) still saves only on Save; pages and cards save as you go.
- **Me** leaves out what only makes sense about someone else: Relationship, Work or personal, Family (the tier) and How I know
  them, in Edit and on the page. Its Organizations say what they decide ("A job here makes the people there Work"), and the
  relationship field there asks "Job, member, student…". **Update from a Document…** on Me (and **Update Me from This…** in a
  document's or note's … menu) reads one CV, résumé or saved LinkedIn profile and lists what it found about you (jobs, schools,
  dates, places, names) in the Find More sheet, with Add This, Not Right and Add All. Nothing changes until you add.
  A document the AI judges to be **about you** when it is added (or summarized again) is read the same way on its own, once:
  a toast says "“…” is about you: N updates for Me to review", and the suggestions wait in Me's Suggested box and in Review,
  where they start "About you:". A fact found about any person also shows in that person's Suggested box.
- **One column, labels above fields.** Two short fields may share a row (first and last name, email and phone); on a phone
  they stack.
- **Quiet sections**, each a small heading over a hairline: for a person Name, About, Family and Relationships, Home, Organizations, Contact, Notes. No boxes,
  no tinted panels, no nested cards.
- **Empty optional fields stay hidden** behind small plain links at the end of their section ("+ Preferred Name",
  "+ Lives In", "+ Links"). Fields used often (first and last name, type, relationship, how I know them, email, phone) always show.
- **Help text** is one short line under the field it explains, never a paragraph.
- **Repeating entries** (a person's organizations) are two lines each with a hairline between: organization, relationship,
  title; then start and end, each with one "How exact" select (Day, Month, Year), an empty end meaning current, and "+ Note".
  A remove icon (×, with a tooltip) sits at the right. "+ Add Organization" ends the list.
- **Rare and destructive actions stay in the More (…) menu**, never in the form: Merge Into…, This Is Me, Archive… (red).
- The photo is changed from the avatar at the top of the form (Add Photo or Change Photo under it).
- **An organization** has Name, Type (free text with suggestions) and Notes. Edit replaces the old Set Type… and Rename… menu items.
  Renaming updates the name wherever a person lists the organization, including their history.
- **New person** and **New collection** are short sheets with the few fields you always know (a person: first and last name, type,
  relationship, how I know them, email, phone). They open the new page, where Edit adds the rest.
- **People review** uses the same stacked fields, with Preferred and Other Names folded behind one link; highlighted fields are the
  ones that need a look.

## Merging and linking

- **Drag a task onto another** (a mouse, or on a phone hold the row until it lifts and then move; the whole row is the target) and a sheet asks: **Link Them** (both stay, each
  shows on the other's page) or **Merge…**. In the Timeline layout only the middle half of a row is a target; the top and bottom
  quarters still reorder. The target row gets an accent outline while you hover.
- **The twin** is **Merge or Link With…** in a task's … menu (a search sheet, with the most similar open tasks first).
- **Merge shows the result first**: a plain form with the proposed title, details (both, kept apart), day (the soonest of the open
  ones), sphere and priority. Confirm with **Merge Tasks** (the one primary button). The task dropped on is kept; the other is
  archived, so Undo brings both back. People, events, collections, links and history from both are kept.
- **Notes and events work the same way.** Any two tasks, notes or events can be linked (a task dropped on an event just links; the
  sheet then offers Link Them only). Two notes, or two events, can also be merged, with the same proposal form (title, time for
  events, details from both, day, sphere). A note dropped on an event offers **Move Note into Event**, which adds the note's text to
  the event's details and archives the note. Merge or Link With… is in every task, note and event's … menu.
- All of it is available as commands (`link_items`, `merge_tasks`, `merge_items`), so the assistant can do the same.
- **People** has Select too (header bar and More › Select People). The sticky bar holds Select all, a count, More ▾ (Merge N
  People…, once two are picked) and Cancel. Merge opens a sheet listing them with the most-mentioned one chosen to keep; Merge
  People is the one primary button, and Undo restores every person and every item they were on. Two records with the same full
  name also appear under Possible duplicates with a one-tap Merge (with Undo).
  Each pair explains itself in quiet text: why it matched and which one is kept, a small Merged in / Kept table of what each
  record holds (empty rows left out), an orange "Check first" line when the email, phone, birthday or organization differ, and what
  merging moves (`src/personDupes.ts`).

## Tags (Library › Tags) and Spheres

Owner, 2026-12-02: tags are just tags, and spheres are a field. An item can have any number of **tags**; a tag can hold tags inside
it, to any depth, and nothing sits above them (what used to be the Collections branch and the owner's own branches are ordinary
top-level tags). **Spheres** are not tags: every item has exactly one, like status. Both are managed with the same tools on two
pages: Library › Tags (`#tags`) and Spheres (`#tags:spheres`), one page with a **Tags | Spheres** switch at the top. Under the hood both are
one catalog (`src/tags.ts`); collections are stored as tags.

- **Every tag has its own page** (`#tag:<id>`, and `#coll:<id>` for one stored as a collection; spheres too): its image or icon
  large, what it is and where it sits (a link to the tag above), counts, its description, then **Settings** (a text link that
  opens the settings in a panel on the page), the tags inside it as chips, the people and organizations that carry it, and every
  task, note and event in it (and in the tags inside it), grouped by kind (Tasks, Notes, Events, Documents; Group changes it), in the standard list with Search, Select, Filter and View (List, Cards,
  Board, Timeline; sort and group). Select › More includes Remove from this tag. A collection keeps Edit Notes and, with a
  definition, Refresh with AI. Opening a tag anywhere (sidebar, tree, chips, `#` links, the details panel's open icon) goes here.
- **A tag's settings** (on its page, and in the details panel beside the tree): name, where it sits (Move To…), shortcuts, **icon
  and color** (an emoji, a color, or an **Image…** cropped square, which takes the place of the emoji; Remove Image), **Show in
  the sidebar** (under Views, with the tags inside it; also **Pin to Sidebar** in the … menu), **The AI may suggest it** (on by default; off keeps the AI from suggesting
  it or the tags inside it), and **Tags inside it** (As above, One per item, Any number per item: one per item means filing an
  item under one of them takes it out of the others, e.g. To Read, Reading, Read). A collection also has its AI definition and
  signal words. Each change is a toast with Undo.
- **A sphere's settings** (Spheres page or its page): name (Rename… opens the sphere editor), color, what it means (the AI reads
  it), and signals (words, calendars, email domains, learned on confirm). A group of spheres such as Work gathers them; the
  Spheres page follows that arrangement, two levels deep.
- **The header bar** on both pages: Search, Select, Filter, View (Tree, Columns, Map or Table). Columns is Finder-style; Map
  shows tiles sized by how many items a tag holds; Table lists name, place, type, items and rule.
- **Tree:** tags indented under their parent, with an arrow to fold one that holds tags. Each row: the tag's mark (image, emoji,
  color dot or the tag icon; a sphere's color), the name, its item count (including everything inside it), and a second line
  (Tag or Sphere, One per item inside, In the sidebar, AI leaves it alone, AI definition). The … menu (hover) holds Move To…, New
  Tag Inside…, Rename…, Merge With… (tags stored as collections), and Delete or Archive in red. Clicking a row (or a Map tile, or a
  Table name) opens the tag's page; Details in the … menu, or Enter on a focused row, shows its details beside the tree instead
  (Esc closes them). Only the top-level branches have no page, so clicking one shows its details.
- **Shortcuts:** a tag can also show in another place, like an alias in Finder: an arrow icon, "Shortcut · lives in …", and a …
  menu with Show the Tag and Remove Shortcut. A shortcut brings no rules and is never counted twice.
- **Keyboard** in the tree: ↑ ↓ move, → ← open and fold, Enter shows details, Tab moves a tag into the one above it, Shift-Tab
  moves it out one level, ⌘↑ ⌘↓ (Ctrl on Windows) reorder. Each move has Undo.
- **Drag and drop:** drop on the middle of a tag to move inside it, on its top or bottom edge to reorder. Dropping a collection on
  another asks first: Move Inside (primary) or Merge…. Every move ends with Undo. Tags and spheres don't mix.
- **Select** gives the sticky bar; its More menu holds Move To… and Merge….
- **New Tag** (the top bar's New) asks for a name and where it goes (Top level, or inside any tag). On the Spheres page it asks
  for a sphere or a group of spheres; spheres are capped at 12.
- **Filing:** the picker, `#` and the editor's Tags row go through one function (`src/tags.ts` › fileTag): a sphere replaces the
  item's sphere; a tag under a "one per item" rule replaces its siblings; anything else is added. A group of spheres (Work) can't
  be filed. Filters and counts include everything inside a tag. People and organizations carry tags the same way.
- **Needs a look** (a text link with a count, only when there's something): tags stored as collections that are empty a week or
  more (Archive), names that differ only in case, spacing or a plural (Merge…), and tags with nothing in or inside them (Delete…).
  Leave is remembered on every device.
- **"How tags work"** is a short box at the top of Library › Tags until Got It; the subtitle then offers it again.
- **Sidebar:** each tag set to Show in the sidebar sits in **Views** (after saved views and pins), with the tags inside it one
  step in. Lists don't show tag labels on rows (owner, 2026-12-02). An item's expanded chips and its panel's detail line list
  every tag (collections and plain tags, with the tag icon, never an emoji) and each links to the tag's page.
- **Images** carry one sphere and tags too (owner, 2026-12-06): the image page and viewer have the item's Tags row; the sphere
  follows the attached item until picked. Tag, collection and sphere pages show their images as an Images strip above the rows,
  following the lens, search and filters. The AI's picks wait on the image as one quiet "Suggested … Add · Not These" line.
- Commands: `move_tag`, `create_tag`, `merge_collections`, `search_images`, `tag_image`, `untag_image`.

## Notes and Documents pages (`#list:notes`, `#list:documents`)

Owner, 2026-12-07: "Notes page bad: view options make no sense… Notes don't seem to have titles… the notes page as a list just a big
block of text, gross. No differentiation"; "Documents page also bad. Boring, just lists." Both keep the standard header bar (Search,
Select, Filter, View); what each offers is decided in `src/library.ts`.

- **View offers only what fits the page.** One layout row, first in View, so the quick view switch shows it as icons: Notes List ·
  Cards · Timeline; Documents Cards · List · Table. Group, sort and the Filter pills are the page's own short lists (no Due, Status,
  List, Priority or Migrated for a note). Sort direction reads in words: Newest First, Oldest First, A to Z.
- **Notes, List** (the default): grouped by month, newest first. Each row is the standard row with a grey preview under the title:
  the body's opening words, two lines at most, without the title repeated. A title that stops mid-sentence keeps the body whole.
- **Notes, Cards**: a card per note, by month: the kind tile and date (and "Source note" for a source), the title, up to five lines
  of the body, then who it is about, the sphere and collections. A key image becomes the card's top. A sensitive note's card keeps its title with the lock and blacks out the hidden parts of the preview.
- **Documents, Cards** (the default): the top of each card is a glimpse of the saved text drawn as a small page (its title, then the
  first lines, fading out), or the document's image, or a large type icon when nothing was read. Below: the type (Google Doc, Sheet,
  Slides, PDF, Word, Web page, File) with its icon in the document tint, an open-in-new-tab icon, the title, the summary, then where
  it lives, the day added and how many words were saved. On a phone, two cards a row with the title and where it lives only.
- **Documents, Table**: Title, Type, Where (the link), Added, Words, Sphere, People. **Documents, List**: the standard rows.
- **Note titles** (owner, "sweep them all and break out titles"): a note whose title is its whole text, is empty, only says "Note",
  or was cut from the body's first characters by an import gets a short title. The sweep runs by itself once the data has loaded:
  first the local title (first short sentence or words), then the AI names them better in the background, a dozen per call. The
  full text always stays in the body. Never touched: a title the owner typed (`titleBy: "you"`), a Day note; a sensitive note is never
  sent to the AI. A toast says how many with Undo, and Notes › More (…) › **Undo Note Titles…** puts every old title back (a title the
  owner changed since is kept, and an undone note is left alone after that).

## Documents (Library › Documents, `#list:documents`)

Owner, 2026-12-03: a document is an item kind that keeps a link to a file or page held elsewhere (Google Drive or anything else) and,
later, its stripped-down text. Plan: `docs/product/plan-documents.md`.

- **The page** has the standard header bar (Search, Select, Filter and View) and opens on Cards (see Notes and Documents pages). The
  top bar's New says **+ New document** and opens the **New Document** sheet (owner, 2026-12-07: "shouldn't this new document also provide an interface to upload a doc?"): a Link
  box, a dashed drop box with **Choose a File…** (on a phone only the button shows), and a line saying where files are kept. A file
  dropped anywhere on the open sheet, even on the Link box, is added as a document, and so is a link dropped on it. In List, a row's lead is the document icon;
  after the title a small chip names the source ("Google Doc", "Drive file", the site's name) and opens the link in a new tab.
- **Drag anything into the app** (owner, 2026-12-06) and it is captured; the page shows an accent outline while it is over it. Outside
  an item: a **link** becomes a document; **dragged words** (a selection from another app, even one holding a link) open New capture
  with them filled in; a **file** becomes a document; a **picture** is shrunk to 1280 px and kept in the app, and the Shared photos sheet
  (titled Dropped photos when all are dropped) asks where it goes. On the Documents page a picture is a document too. Dropped **on an
  item**, a picture joins its images and any other file is attached to it (toast with Undo). Too-large files and folders are refused in
  one toast that names them (`src/drop.ts`). **Paste** a link on the Documents page. A dragged link brings its own text, which becomes
  the title; otherwise the title is made from the address. A file already saved is never added twice (a Drive file is the same file by
  any address). A drag that started inside the app is never read.
- **A dropped file** (Word, PDF, web page or text): the text is read in the browser (files up to 25 MB; a bigger one is kept without
  its text) and saved in the item's Details (so search finds it); the original is kept as Settings says. The More (…) menu on Documents
  has **Add Document From File…**. If nothing can be read and the original is not kept, nothing is added and a toast says why.
- **Saved text:** a link's page is read when the document is added (a short "Reading…" toast, then "N words saved" with Undo). A
  document's page has a quiet line under its tokens: how many words were saved and when, or why none were, with **Read Text Again**.
  Text the owner has edited is never replaced.
- **Summary and a clear title:** when a document is added and its text is read, the AI adds a one-line summary (shown in plain text
  above the status line) and, if the title says nothing ("Untitled document", "IMG_1234", an address), a clear one. A title that
  says something is never replaced. Where it didn't run, the status line has **Summarize**; the assistant has `summarize_document`.
  The summary is also the row's one line of metadata in every list, cut to one line with an ellipsis (the whole of it on hover).
- **People, tags and sphere** (2026-12-06): the same reading picks the owner's known people, existing tags and a sphere the text is
  clearly about. When it finds any the document doesn't already have, the Inbox gets one card for it under Suggested changes: the
  Document kind chip, the document's title, "Why it's here", then People, Tags and Sphere (Sphere only while the document is still
  in the default one). Edit details opens only those three fields. Actions: **Confirm** (adds them to the document, with Undo),
  Dismiss (… holds Dismiss: Wrong details), and **Open Document** at the right; no Already Done, Merge Into or full editor. A
  suggestion the owner dismissed is not made again for that document. Nothing is suggested when the AI found nothing new, and new
  people are never proposed from a document.
- **Where an added file is kept** is Settings › Appearance › Attachments: Store in the app, **My Google Drive** (a "Second Thoughts"
  folder in the owner's Drive, files up to 500 MB; the link is made from the file id, so the file can be moved anywhere in Drive) or
  Links only. The app's own storage takes files up to 25 MB. The same choice applies to files attached to tasks, notes and events. If
  Drive can't take a file, it is kept in the app (when under 25 MB) and a toast says why. With My Google Drive, every picture added from
  the computer also keeps its full-size original in Drive (in the background); the app keeps only the small copy it shows, and the
  image's page and viewer link **Original in Drive**.
- **Google Drive links** are read through the connected Google account (a Doc or Slides file as text, a Sheet as its first sheet,
  PDF and Word files as their text). The Drive file's name becomes the title when none was given. If Google is not connected or
  needs reconnecting, the status line says so in plain words and points at Data › Google; the document is still saved.
- **A document's page** shows the link first among the property tokens; Details has Type (Task, Event, Note, Document), the link
  with Change Link…, and "Added" for its day. Convert to and from the other kinds is in the … menu and the selection bar; the link
  is put aside and comes back.
- Documents are not part of Today, the day pages or the task-and-event reviews (duplicate and "mentioned event" sweeps look at tasks
  and events only).

## Collections

A collection is a tag (shown as "Tag" since 2026-12-02; its page is the tag page above): any task, note or event can be in several collections, and a collection can hold all three. Collections
have no types (removed at the owner's request, 2026-12-02); the collections themselves are the grouping.

- **The Collections page** (reached from Tags › Collections) is built like a task list: the header bar with Search collections, **Filter** (Holds tasks, notes or
  events; Sphere; Dynamic or fixed) and **View** (List, Cards or Table; Group by what it holds, month of latest item, or dynamic or
  fixed; Sort by most items, name, latest item or newest). Rows are standard list rows: the collections icon, the name and count,
  one metadata line ("2 tasks, 1 note · latest Fri, Dec 4 · Dynamic"). No emoji, no second New button (the top bar has New
  Collection). Archived collections are a quiet count at the end.
- **More (…) › Select Collections** works like Select Tasks: a tap toggles a row; the sticky bar holds Select all, a count,
  More (Merge…, once two are picked; Archive and Delete, in red) and Cancel. Each ends with Undo.
- **Drag a collection onto another** (mouse or trackpad) to merge them; the one dropped on keeps its name by default. The twin is
  **Merge With…** in a row's … menu and in a collection page's More menu.
- **Merging shows the choice first:** the collections, a Name field (any of their names, or a new one) and How: **One
  collection** (every item moves into it, notes combine, the others go to Archived) or **Keep them all** (every item is also filed
  in the named collection, made if new). Items keep their other collections. Command: `merge_collections`.
- Archiving or deleting a collection never touches its items.
- **A collection has an emoji** (the tag's icon; owner, 2026-12-03). It is set from **Set Emoji…** in the collection's … menu (a grid of
  common emoji in the row-chip popover, **No Emoji** to clear, Undo on each) or typed in Details, and shows in place of the collections
  icon on the Collections page (list, cards, table), on item chips and page tokens, and in Today's Collections block. A picture still
  wins over an emoji. Tags get the same menu item; spheres keep their color.

## Selecting items

- **Select** sits in the header bar beside Filter and View on every list with selectable rows (task lists, Notes, Collections,
  collection and person pages): a checkbox icon with the word Select (icon only on a phone, where Filter and View are icons
  too). The owner could not find selection in the … menu alone (2026-12-02). Its twin stays in the menu:
- **More (…) › Select Tasks** on a task list or on Today (Select all takes the day's open tasks), and **Select Items** on Notes
  ("Select Notes"), collection pages and person pages, turns each row's lead into a checkbox; a tap anywhere on the row toggles it.
  Nothing is added to the page until you ask for it. Collections have their own Select Collections (see Collections).
- A **sticky bar** (the Inbox's bulk bar, same component) holds Select all and a count, then **More ▾** and **Cancel**, both as
  text links, not buttons. Every action is in the More menu, which appears once something is selected (owner, 2026-12-02: a few
  action buttons beside a More menu looked random). This holds on every selection bar: tasks, items, collections and tags.
- **All tasks selected:** More holds Done; Move to Today, Tomorrow, Next Week, a Day…; Make or Remove Priority; Next Action,
  Waiting For, Someday; Add to Collection…; Remove from this collection, on a collection page; a sphere; Link Selected; Merge
  Selected…; and Drop, Archive and Delete in red.
- **Convert to Task, Note or Event** is in the selection bar's More (the kinds not every selected item already is), in an
  item's … menu, and is what the editor's Type switch does. Fields only the old kind uses are put aside and come back if it's
  converted back; a task becomes a note or event on its due day; a past note or event becomes a task on today. One Undo.
- **Notes, events or a mix selected:** More holds Add to Collection… (pick one, or type a name to start one), Remove from this
  collection, a sphere, Link Selected, Merge Selected… (one kind at a time: tasks, notes or events; the proposal sheet first),
  Archive and Delete.
- An action whose items leave the view ends with a toast and **Undo**; a change that shows in place has no toast (2026-12-15).
  Delete is soft: Archived › Deleted restores for 30 days.
- Task actions are already commands (`complete_task`, `move_task`, `set_priority`, `set_task_list`, `drop_task`, `archive_item`,
  `link_items`, `merge_tasks`, `merge_items`), so the assistant can do the same to many items through `apply_changes`.

## Start and due

- A task can have an optional **start date** (the task's When section: "+ Start Date" next to Due; empty, it stays hidden). An open
  task with a start shows on every day from its start to its due day, on Today and in the week and list ranges, in the Month
  calendar's days, and in the Year page's month counts and open tasks (`spanDaysIn` in `src/dates.ts`).
- So the days don't look alike, the row says **"Due Fri, Dec 11"** on the days before; on the due day the same words are orange
  (needs attention), and "Due today" when that day is today. After the due day it is Overdue, as any task.
- Command: `set_start_date`.
- **Due within a week or a month** (owner, 2026-12-02, after another app they use). The editor's Due row starts with a Day | Week |
  Month segmented control; Week takes any day of the week (stored as the Sunday it starts; weeks run Sunday to Saturday), Month a month (stored as the 1st), and the quick
  picks follow the choice (This Week, Next Week; This Month, Next Month). Such a task shows on every day of its period (Today, the
  week lists), the way a start date works, and is overdue only once the period ends. Its pill reads "This week", "Next week", "Last
  week", "Week of Dec 7", "This month", "December" (the year only when it isn't this year). ↪ moves it to the next week or month (or
  this one, once it has ended). Quick add reads "this week", "by end of week", "eow", "next week", "this month", "eom", "next month".
  One helper decides all of it (`src/dates.ts`; in `app.js`, `tday()` is the period's last day and `tstart()` its first). The older
  "parked on a month" flag (`monthly`) means the same as Month. Command: `set_due_period`.
- **How long a task takes:** an optional duration. Rows show it as a small quiet pill after the title ("30m", "1h30"); an open task
  without one shows "+ time" only while the row is hovered (never on a touch screen). Either opens a small menu of lengths (15m to
  2h, No Duration), with Undo. The editor has a Duration row (15, 30, 60, 90 min, or type "45" or "1h30"). Quick add reads "30m",
  "1h", "1h30", "half an hour", "90 min". Command: `set_duration`.
- **Reminders** (owner, 2026-12-06: "could be used as a full-fledged Reminders app"). A task can have one reminder, a day and time.
  One sheet sets it (Reminder: a Remind me list of quick picks, In 1 Hour, This Evening, Tomorrow Morning, Due Day Morning, and a
  Day and time field; Save, No Reminder, Cancel), opened from the row menu's Remind Me… (Change Reminder… once set) and from the
  bell pill. While a reminder is still to come, the row shows a quiet bell pill after the duration ("3:00 PM", "Tomorrow",
  "Wed, Dec 9"); the details read "Reminder · Tomorrow at 9:00 AM" (Sent once passed); the editor has an optional Reminder row
  (+ Reminder) with the same quick picks as links. Notifications themselves are set in Settings › Notifications… (this device,
  Morning review, Close the Day, Count on the app icon, devices, Send a Test). Command: `set_reminder`.
- **The day's capacity** is one quiet line at the top of Today's Tasks block, only when the day's tasks have durations: "2h free
  between events · 3h30 of tasks planned" (orange when more is planned than there is room for). Free time is the working day minus
  the day's timed events (someone else's events don't count). Working hours (default 9:00 to 17:00) are in Settings › Planning….

## Quick add preview

- Under every quick-add box (a block's Add on Today, and Capture when a type is picked or no AI reads it), one quiet line of chips
  shows what will be created, read by the same parser the add uses (`smartParse`), a moment after typing stops: the kind, the
  title, the day or period, the time, the length, the sphere, #tags and @people (a new person marked as such).
- A task with no date gets one-tap chips: Today, Tomorrow, This Week, Next Week, Someday. The day it would land on shows as
  picked; tapping another sends it with the add, tapping it again clears it. The title keeps the words; the chip only sets the date.
- Nothing in the line is a control except those chips; it is never a panel and never tinted.

## Controls

- **Buttons** are capsules with no outline, in every surface (owner, 2026-12-04: "I don't like the look of buttons… ugly"): Primary
  (solid accent, a soft shadow, no gloss; at most one per screen), Secondary (`--btn`, a very light gray with a touch of the accent, so
  every theme and accent shows in it), Plain (accent text), Destructive (red text, usually inside a menu). A control that only toggles
  or opens something is an icon button (`.tbi`, 30 px, `aria-pressed` tints it with the accent), never a pair of wide gray buttons
  side by side: the monthly log's Expand all events and Show day details are two such icons.
  Same height everywhere (13 px text, 5 px above and below); 44 on a touch screen. Title Case labels. A button pressed sinks a hair.
- **Pop-up menus on the page** (`select`) look like secondary buttons with a chevron, never the browser's own control. **Fields**
  (text, date, search) are white with a hairline and a faint inner shadow; focus adds an accent ring. **Check boxes and radios** are
  drawn (`input[type=checkbox]`): a rounded square or circle that fills with the accent when on. **File choosers** use the secondary
  button for their Choose File.
- **A settings row** (`.setrow`): what it does in medium weight with one line of help under it at the left, its control (a pop-up,
  a switch of checkboxes) at the right, a hairline between rows. Use it for any page of options (Sweeps uses it); never a label,
  a control and a paragraph stacked loose in a panel. The sweeps list is the same idea (`.swr`): the name and its counts at the
  left; two pop-ups, Review (secondary) and Retire (plain) at the right.
- **A row's hover bar** is icon buttons of one size and one ink (priority, open full page, move on, open), each with a tooltip and an
  `aria-label`. Never text glyphs such as ⧉ ✎ ↪.
- **Icons:** one 16-pt line icon set. No emoji in the interface, with two exceptions the owner asked for: the mark on a collection or
  tag (see Collections) and **what kind an item is** (below). Emoji in the user's own content are fine.
- **Kinds are emoji on a tinted tile** (owner, 2026-12-04: "make tasks and events and what not emoji, and more clearly differentiate
  them"): ✅ Task (green), 🗓️ Event (red), 🤝 Meeting (purple), 📝 Note (orange), 📄 Document (teal). One function draws it
  (`kindTile`, `kindKey` in `app.js`) and these places read it: the lead mark of an event, note or document row (a task's lead stays
  its check circle, which also completes it; a main event's tile has a gold ring), the kind chip on an Inbox card and the headings
  of its groups, the Events, Tasks and Notes blocks on Today, the kind chip at the top of a task's panel, and the tile beside the
  title of an event or note's own page. The sidebar keeps its line icons.
  An icon-only button always has a tooltip and an `aria-label`.
- **Drawers and expanded items** (owner, 2026-12-04: "too many cluttered options, too tightly packed, not enough differentiation"):
  each section (Notes, When, Details, Connections, More) is a quiet grouped card under its heading; inside, rows are `.xr` (label left,
  value right, hairline between rows, built by `row()` in `expHtml`). A field and its quick picks never share a line: the field, then a
  line of quiet text links (`.xq`: accent text, no fill; "Clear" in grey and only when there is a value). Quick picks for Start are
  Today, Tomorrow, Next Mon (none past the due day); for Due they follow Day, Week or Month. Rarely used fields wait behind a quiet
  **Add** line (Start date, Duration, Repeat; shown once set) or **More** (Type, how exact the date is, log times, migrations). Segmented
  choices use `.segq`. The edit panel (person, organization, collection) stacks each label above its field; the tag drawer does the same.
  No filled capsule sits beside an input; use a text link.
- **Block heads on Today** (2026-12-04): kind tile, title, count, then one quiet status (the priorities meter, no outline), an **Add**
  link and one … menu holding the block's own extras (Group and Sort, All Tasks) then Make Wider and Minimize (those two stay off
  phones). **Inbox header**: one card with the progress line and sweep status on the first row and Select all, with the bulk actions
  once something is picked, on the second. **Data page**: a field is never followed on its line by a filled button; the button goes
  below it as a text link (`.stk`), and secondary export actions are text links beside the one primary.
- **Segmented control:** one style (capsule track, raised capsule for the selected segment). Use for 2–4 mutually exclusive views.
- **Chips:** one style, for people, collections, filters and related items. Removable chips show ×.
- **Filters:** a search field plus a Filter button. Active filters show as removable chips. Never a wall of
  dropdowns on the page.
- **Review sheet** rows show the title, a line of metadata, then Done, Today and a … menu for the rest
  (Tomorrow, a date, priority, open, drop).
- **Weekly review rows** use the Inbox card's action row: one main action (tinted), one quiet one, and a … menu with the rest and
  an inline date picker; Undo on each. Loose ends: Do Today, Complete. Waiting for: Complete (they did it), Chased (check back in
  a week); the menu has Check Back Tomorrow, Check Back Next Week, Check Back On (a date), Do It Myself, Drop. Someday: Make Next
  Action. Never a row of big gray buttons, and never vague labels like "Got it": say what happens ("Complete").
- **Every list row** is the same component: checkbox or type icon, title, one line of metadata, optional
  trailing date or thumbnail. Hover actions appear on hover only.
- **Chips on a row edit their own field.** Clicking a task's due chip (the pill, "Overdue · …", "This week") opens a small
  popover: Today, Tomorrow, This Week, Next Week, This Month, Pick a Date, Go to That Day, No Due Date. Clicking the Waiting or
  someday chip offers Next Action, Waiting For, Someday. The orange **Follow up ▾** chip on a Waiting for task asks "Did they do
  it?" and answers with Yes: Complete; Not yet, I nudged them: Chased; Not yet: Check Back Tomorrow; Check Back On; I'll Do It
  Myself; No Longer Needed: Drop (the same actions as the weekly review). The duration pill works the same way. Each change has Undo. Clicking the
  title still opens the full editor. The hover bar covers the right-hand pill, so it carries a copy of it at its start.
- **Right-click a row** (or the … menu) for the item menu: the same actions as the selection bar, applied to that one item (the
  code reuses the bulk actions; see AGENTS.md).
- **Search everywhere** (owner, 2026-12-12: "a really good search… instantly filter things as I type… a beautiful interface, not
  clicky and chunky… understand what I'm typing, not just straight keyword searches"). One panel (`openFind` in `app.js`, rules in
  `src/find.ts`): the phone's Search button, the desktop toolbar's Search field (with ⌘K), the sidebar's box, ⌘K or Ctrl+K and `/`
  all open it. A desktop gets a Spotlight-style panel near the top with a footer of keys; a phone gets a full-height sheet with
  the iOS search field and Cancel. Empty, it shows recent searches and recently opened things. Typing filters at once, with no AI:
  one ranked list of rows (kind tile or face, the title with the typed words in bold, a grey line with the kind, the day and why it
  was found: "with Ryan Lee", "#Hackett", an organization; a snippet when the word is only in the text). Capsule scopes above
  (All, Notes, Tasks… with counts) show only the kinds that have results. It reads the words: kind words prefer that kind, time
  words keep that span ("last week", "december"), open/done for tasks, filler ("find me all my… about") only ranks, close
  misspellings count, quotes find a phrase, `@` people, `#` tags, `>` pages. **Search with AI** is a row (first for a sentence or
  a question, which also runs it by itself once typing pauses): the AI only turns the words into a search, shown as grey chips
  over the results with Plain Search to go back. Last rows: Ask the Assistant (answers, sums up, changes things).
- **Export This View** (More menu on a list): what is on screen, with its filters, grouping and sort, as Markdown or CSV.
  Sensitive items are left out; a CSV cell starting with `=`, `+` or `@` is defused.

## Mentions and hover cards

- A thing linked in text shows as `@Name` with a dotted underline (people, events, collections, notes and tasks). Typing `@` in a
  note opens a picker at the cursor: what you opened lately and what fits the item first, and a search that covers everything.
  Picking one inserts `@[Name](kind:id)` and links it to the item.
- **One Tags row in the item editor** (Details) replaces the Sphere select and the Collections row: the sphere as a chip with its
  dot (a click changes it, from spheres only), collection chips with ×, and "+ Tag…", which opens the same picker as `#` with a
  search field.
- **`#` in a note or description opens the tag picker** at the cursor, like `@`: spheres and collections that match (with where they
  live), then "New collection" for a name that matches nothing. A Markdown heading ("# " with a space) doesn't open it. Picking
  inserts `#[Name](tag:id)` and files the item there: a sphere replaces the item's sphere (one per item), a collection is added.
  The link shows the tag's current name with a #, so a rename never breaks it; a click opens the tag. Groups aren't offered
  until the tags migration.
- Hovering any such link (including names in titles) shows one small card after a short pause: enough to tell what it is (a person's
  role and where they are, an event's date, time and first lines, a collection's size and latest item), never bigger than a few
  lines. It has Open, Change (search and swap) and Remove link icons with tooltips.
- Text boxes for notes and descriptions stay big: they grow with the text and never shrink.
- **Capture autosaves.** Closing it (Close, ×, Escape or a tap outside) keeps the text as a draft; Drafts in Capture's header lists
  them. Enter adds a new line; ⌘↩ or Ctrl+↩ saves ("Enter to Submit" in the options menu switches this).
- **The Capture sheet** (2026-12-04): a plain “New capture” title (History link beside the ×; there is no Capture | Ask switch, Ask is the header's chat icon or the search box), then a capsule switch for what it is (✨ Auto, ✅ Task, 🗓️ Event, 📝 Note), one
  soft text area, one quiet hint line (the quick-add preview chips replace it when they apply), then a single toolbar: dictate (when
  available), attach, link, Day and a … menu (Format and Light Edit, Enter to Submit) on the left, **Save and Process** (the one
  primary) with **Save Only** as a text link on the right. No Close button: × keeps the text as a draft. Attached files show as chips above the toolbar.
- The ✨ menu starts with **Light edit** (grammar, punctuation, filler words, paragraphs; asks about anything unclear), then
  Structure (Format with headings and lists, Formatting only) and Edit (Grammar only, Rewrite for clarity, Shorter, Longer); the
  Settings menu has **Capture…**, where formatting every capture is on by default.
- **Where the ✨ sits** (owner, 2026-12-12): on a desktop, in the box's lower-right corner while you type, with a dropdown beside it.
  On a phone it never floats: it sits inside the box's top-right corner (long boxes) and bottom-right corner, scrolling with the
  text, and its menu is the bottom sheet (the keyboard goes away).
- **Light edit's review** sits under the box, in the page: one grey card with what changed ("N words changed · N to check"), Show
  changes (struck words grey, new words on the accent tint), Undo and Done, and one question per unsure spot with its guess already in
  the text and quick answers as small bordered buttons (the chosen one on the accent tint), As I wrote it, and Other… to type.

## Voice notes
- The record button is the wave icon (`ic("wave")`), a quiet round button just left of ✨ on any long text box (`.aiq-v`); in the
  capture sheet it sits in the toolbar beside dictate. Never a red button in the box.
- While recording, one glass pill at the bottom centre (`#vrec`, above the tab bar on a phone): a small red pulsing dot, the
  time, the state ("Recording", "Paused while locked"), × to discard, and Stop (plus Continue when paused). Working on the words:
  a spinner and a plain step. The toast rises above it.
- The words land in the box with an Undo toast; nothing asks first.
- A recording on an item is a bordered block (`.vn`) after the item's text: wave, title, date and length in grey, Download as a
  text link and a … menu (Rename…, Regenerate Cleaned-Up Text, Copy Transcript, Try Transcribing Again on a failure, Delete Voice Note…); the native audio player; "In" with its links; two folded rows,
  **Transcript** ("as heard", never editable) and **Cleaned-up text** (Light edit and structure, Regenerate). Rows with audio
  show the wave in the source column. Library › Audio lists the same blocks, filter and sort in the `.ctlp` panel.
- Bringing audio in looks like any other file: drop it anywhere (or on an item to put it there), the header's **+ Add audio** on
  the Audio page, or an item's … › Add Audio File…. Progress and the result are toasts ("Transcribing the voice note…", "Voice
  note added to “…”"); imported recordings say "Imported" or "From Evernote" in their grey line. An Evernote export asks once with what it holds
  ("Import 40 notes from Evernote (6 recordings, 12 pictures, 3 files)?"), then one closing message with Undo.

## Places and maps
- A place's colour is the brown kind tile (`.k-place`); the kind's emoji sits in the tile. Map tiles are greyscale (`.pmap`), pins
  are grey with the selected one in the accent, so the map stays calm beside the page.
- Where reads as plain text with links ("Harbor Grill, Danvers"); words that match no place show a dashed token to find it.
- The Places page follows the `.ctlp` pattern: List and Map are icon switches in the panel head. In Map, the list sits beside the
  map on wide screens and under it on a phone; a pin and its row light together.
- Choosing a place is a native-style sheet (`.plpick`): section headers, inset grouped rows (`.mpk`), distance on the right.

## Dropdowns, menus and pickers

One set of paddings everywhere. Added after a review found closed dropdowns cramped and menus inconsistent.

- Controls and menu rows use `--s2` (8) above and below and `--s3` (12) at the sides. A menu has `--s1` (4) inside it. Rows round with
  `--r2`, the menu with `--r3`. A native select gets the same padding and a hairline border.
- **Every dropdown filters as you type and adds in place** (owner, 2026-12-07). A pop-up with five or more choices (or one that can
  grow, such as spheres or organizations) opens the filter menu, on a phone too; a text box that offers a list (`list=` on an input)
  shows the same menu (`src/combo.ts`), best matches first. When what is typed matches nothing and the list can take a new entry
  (`data-add="person"` on the box, `data-addnew` on a select), the last row is "＋ Add new person “Dan Lassen”". No New or Edit
  links in a dropdown: an added entry becomes a link to its own page, where it is edited. Filters only filter (no add row).
- A menu's footer actions, where a menu that is not a dropdown needs them, are small plain links at the right, never wide buttons.
- A picker (people, collections, related items) is never wider than the screen. It opens at least 360 wide and shifts left to fit.
- Any new popup must reuse these classes; a one-off padding is a bug.
- **Dates in edit mode** (born, died, organization and relationship spans) are a button showing the date as text that opens a small
  calendar: « ‹ year › » (ten years, one year, or type it), a month grid, then a day grid once a month is picked. Month and day are
  optional and tapping one again clears it, so a date holds only as much as is known (1985, Mar 1985, Mar 22, 1985). How exact it
  is follows from the value; there is no separate "How exact" select. On a phone the calendar opens inline under the button.
- Fields that are rarely filled in (Date of Death) sit behind a More menu next to the + links, not as their own + link.

## Icons over buttons

- A control that is set once or used rarely (sort, group, done at the bottom, sweep, rearrange) is an icon button with a
  tooltip and an `aria-label`, or sits in a small popover that an icon opens. It is never a wide labelled button on the page.
  Text stays on primary actions and on the few buttons that carry a count (Review).
- **Priority on a task is an exclamation-mark icon**, never a star and never the word "Priority". Stars mean main events.
- Sorting and grouping tasks belong to the Tasks panel (its group-and-sort icon: three sliders, not an arrow, so it doesn't read as
  a sort-direction button), not to the View panel.
- Today is a set of **blocks** (Events, Tasks, Notes, plus optional Needs review, Day summary and Collections). Drag the grip in a
  block's title (or focus it and press an arrow key) to move it; the resize icon switches half and full width; the minimize icon
  sends it to a tray of pills at the bottom, and a click on a pill brings it back. The View panel turns blocks on and off, sets
  smaller text and more detail, and resets the layout. Everything is remembered on the device.

## Writing

- One Markdown editor for all text: notes, descriptions, meeting summaries, About sections, event write-ups.
  Formatting shows as you type; the stored text stays plain Markdown so export never changes.
- **Reading and typing look the same** (owner, 2026-12-17: "I don't like how the note displays differently when editing vs not.
  Should be the same… more beautiful, like Slack or Evernote or Confluence"). An item's notes are one drawing in both: no box,
  no border, the writing font, a blank line is a paragraph's small gap. Clicking in only adds the caret; Markdown markers (`**`,
  `*`, `~~`, a link's address) show faintly only around the word being typed; `#`, list and quote markers never show. Built for
  item notes (task, event, note, document pages and the side panel); meeting summaries, the Day note and person notes still use
  the plain box.
- `/` at the start of a line or after a space opens the blocks menu (Heading, Subheading, Small heading, Bulleted list, Numbered list,
  Checklist, Quote, Divider, Image, Current time, Plain text); typing filters it. `@` links people, events, collections and items.
  Markdown typed at a line's start becomes its block (`# `, `- `, `1. `, `> `, `[] ` for a checklist). Enter continues a list and
  ends it on an empty item; Tab and ⇧Tab nest; Backspace at an item's start takes its marker off. ⌘B, ⌘I, ⇧⌘X, ⇧⌘7, ⇧⌘8, ⇧⌘9 as in
  Slack. A link pasted over selected words links them. A checklist box ticks with a click, also in the read view.
- No permanent toolbar. While typing, a small frosted bar of icons (bold, italic, strike, code · heading, bullets, numbers, checklist,
  quote · outdent, indent · image, time) floats at the bottom of a note's page, or under the box in a side panel; on a phone it sits
  under the box (not over the keyboard: iOS moves fixed things with it). Selected words get a bar over them with the inline
  formats and Tag.
- Properties sit in one quiet line under the title, not in a form.

## Tokens

All defined at the top of the stylesheet in `index.html`. Components use tokens only.

- **Color:** `--canvas --surface --surface2 --sidebar --ink --ink2 --ink3 --sep --fill --fill2 --accent
  --accent-bg --on-accent --red --orange --green --purple --teal --brown --star`, plus `--shade --shade2` (shadow
  tints), `--scrim --scrim-strong` (backdrops) and `--on-color` (text on avatar colours). Text on an accent fill
  uses `--on-accent`, never `#fff`. A literal colour may only appear as the value of a token. The exceptions are
  colours computed from data: sphere colours and avatar colours.
- **Type:** UI font is the system font. Sizes: 30 display (full-page titles), 22 title, 17 heading, 15 body,
  13 secondary, 12 label, 11.5 footnote, 10 micro (avatar initials and the phone's tab-bar labels only): `--t-display --t-title --t-head --t-body
  --t-small --t-label --t-foot --t-micro`, plus `--t-brand` (28, the logo wordmark only). On a phone the same tokens take iOS
  values: 34, 22, 17, 17, 15, 13, 12 (see Phone › Looks like an iPhone app). Phone and desktop layer tokens: `--plain` (the plain list
  background), `--lead` (where a row's hairline starts), `--seg-on --seg-sh` (the segmented control's thumb), `--mag` and `--chevr`
  (the search magnifier and the row chevron, drawn marks like `--chev`). Classes `.t-title
  .t-head .t-body .t-small .t-foot` apply them in markup.
  The only literal size is 16px on phone form fields, which stops iOS zooming in. Weights 400, 500, 600, 700
  only. No all-caps labels.
- **Writing font:** `--font-write`, `--font-title`, `--write-size` apply only to writing (editors, page titles).
  The interface never changes font. The one exception is the logo wordmark and tagline, which use `--font-title`.
- **Space:** 4, 8, 12, 16, 24, 32, 48 (`--s1` to `--s7`).
- **Shape and depth:** `--r1` chips, `--r2` controls, `--r3` cards and rows, `--r4` sheets; `--sh1` raised,
  `--sh2` popovers and sheets; `--edge` for outlines; `--card-bd` for a card's outline (none on Soft, where a hairline in the
  shadow does it). These come from the Surface setting.
- **Finish:** `--btn --btn-hover` (button and pop-up fills, tinted by the accent), `--gloss` (the top highlight on a primary
  button), `--glass --blur` (frosted menus and the toolbar), `--ease` (the one easing curve), `--chev --tick` (drawn marks).

## Feedback on every tap

(Owner, 2026-12-05: "as soon as the tap happens on any interface element in the entire app, it should immediately update … and
disable the button so it can't be repeatedly clicked, and a little message is always helpful; … if anything is going to take more
than about a second, a little countdown or a spinning wheel that fills in.") One module does this for the whole app (`src/busy.ts`);
nothing on a page adds its own.

- **Pressed at once.** Any button, link or tappable row dims for a moment the instant it is touched, before the app has done anything.
- **Locked while it works.** If the tap starts work (a save, a delete, the AI), that control shows a small ring in place of its first
  glyph and is disabled until the work ends; a repeat tap does nothing except nudge the progress pill. Work is counted where it
  happens (the database and AI handed to the legacy app), never guessed.
- **Progress for anything slow.** Work that lasts past about a third of a second shows the **progress pill** at the top centre: a ring
  that fills toward the expected time, the word for the work (Saving…, Deleting…, Processing…) and a countdown in seconds ("3s").
  The expected time is learned on the device from how long the same kind of work took before. Past it, the ring spins and says
  "Almost done". The AI always gets the countdown.
- **No word when it's done** (2026-12-15, owner: toasts felt "large and intrusive and unnecessary"). The change shows where it was
  made, so no "Saved" toast follows a tap. Ticking a task fills the circle with a pop, greys the title and draws a line through it
  left to right, like Reminders; tapping the circle again undoes it.
- **The toast** is a small glass pill above the tab bar (bottom centre on a computer), in `--ink2` at `--t-small`, with Undo or a
  Go word as plain accent text. It is only for what the screen doesn't show: an item that left the page, an error, a result
  somewhere else, slow work in progress. Undo pills last 4 seconds and close at the next tap elsewhere; others last at most 8.
- **Offline** (2026-12-06): with no connection the app keeps working from the copy on the device. A quiet glass pill in the progress
  pill's place says **Offline**, **Offline · 3 changes waiting**, then **Syncing 3 changes…** (`src/netStatus.ts`); it steps aside
  while the progress pill shows and is gone when there's nothing to say. When the waiting changes are sent, a toast says "Back
  online. 3 changes synced." No banner, no dialog, and nothing is disabled for being offline except work that needs the connection.
- Motion here follows Depth › Motion; reduced motion keeps the ring and the countdown but stops the spinning.

## Depth

- **Pages made of cards** (Today, the Inbox, Data, Sweeps, Notes: anything whose content is panels or cards) sit on the canvas, a
  step darker than the cards, so the cards read as raised. Pages that are a list (Tasks, People) stay on the white surface.
  `#main` decides, with `:has()`, through `--page`. The toolbar is frosted glass over whatever scrolls under it.
- **Menus, pickers and the toast** are frosted glass (a menu inside the toolbar is solid, since glass in glass shows nothing).
- **One shadow per height:** `--sh1` for a card, `--sh2` for something that floats. Never a one-off shadow.
- **Motion** (owner, 2026-12-15: "all things should animate/move smoothly"): nothing pops in or vanishes. Things enter and leave
  the way they sit, short and quiet (~150–360 ms, `--ease`), and `prefers-reduced-motion` turns all of it off. Enter and leave
  motion lives in `src/motion.ts` (`window.tabulaMotion`); a new sheet, panel or drawer goes through it rather than its own keyframes.
  - A press, a hover, a menu opening: ~150 ms. On a phone a menu rises like a sheet. A menu closes the same way back: when `.open`
    comes off, a copy (`.mghost`, no id, no clicks) fades or sinks where it was, so menu code only ever toggles `.open`.
  - The toast pill fades out as it faded in; a `<details>` section eases its content in when it opens.
  - The sheet (`#modal`) pops in (fade + slight grow) on a desktop, rises from the bottom on a phone, slides in from the right when it
    is a side panel (Ask), and leaves the same way while its scrim fades; a closing sheet wears `.closing` (still drawn, no clicks)
    and `on` already means closed. A `<dialog>` sheet pops in or rises the same way.
  - The desktop side panel (`#insp`: an item, Edit, tag details, a page's Details) slides in from the right edge (~260 ms) and back
    out (~200 ms) while the page beside it narrows in step (`inspShow`/`inspHide` in `app.js`); on a phone it is a sheet and rises
    and sinks, its scrim fading.
  - Going to another page fades it in (opacity only, so fixed bars inside it don't move); rows new since the last paint of the same
    page fade in, unless more than a few arrive at once (a sync). Rows and Inbox cards that move because one above unfolded,
    arrived or left glide to their new place (~240 ms).
  - Ticking a task (as in Reminders): the circle fills the moment it is tapped with a ~300 ms pop, the row stays a moment, then
    slides closed (~250 ms).
  Hover-only extras (the "Mark complete" tip, hover borders) sit inside `@media (hover:hover)` so a phone tap never leaves them stuck
  on the next row.

## Appearance settings

Settings › Appearance holds exactly these: Theme, Light/Dark/Automatic, Accent, Writing font, Text size,
Surface, Default density.

- **Accent** presets: Theme, Rubric, Blue, Purple, Pink, Red, Orange, Yellow, Green, Graphite. **Each theme has its own default
  accent**, shown by the Theme preset (the default): Classic blue, Codex rubric (light `#a8322d`, dark `#e27a70`), Dusk plum by day and
  amber by night. Choosing any other preset overrides it on every theme; choosing Theme goes back. (The old default was Rubric for
  all themes; a device that had it saved, never having chosen, is moved to Theme once: `tabula-accent-v2`.) The logo caret follows the
  accent, so the brand never adds a colour of its own.
- **Themes** (`data-palette`): Classic, Codex, Dusk ship first. Harbor, Sage and Highlighter are designed and can
  be added as one token block each. A theme changes color only, plus a suggested font and surface.
- **Fonts** (`data-font`): System, New York, Literata, Newsreader, Rounded, Plex Mono, Hyperlegible.
  Default comes from the theme until the user picks one.
- **Surface** (`data-surface`): Soft, Paper, Crisp. Changes corner rounding, shadows and line weight only.
  Default comes from the theme.
- **Density:** Comfortable or Compact, switched from the toolbar, remembered per list. Changes row padding and
  whether metadata sits beside the title. Never text size, icons or control positions.
- **Theme and Accent show in the controls.** Secondary buttons, pop-ups, the current page in the sidebar and tinted chips all take a
  little of the accent (`--btn`), so changing either is visible everywhere, not only on the one primary button. Surface decides
  whether cards have a shadow (Soft), a hairline (Paper) or a firm outline (Crisp).
- **No appearance setting may change layout, spacing, control size, icon shapes or where controls sit.**

## Brand

- **One source for the name.** `src/brand.ts` exports `APP_NAME` and `TAGLINE`. Interface code, the manifest and
  the logo read them; nothing else hard-codes the name.
- **One logo component.** `src/components/Logo.tsx` (React) and `src/components/logo.ts` (markup for code that
  builds HTML strings) draw the same mark: a baseline and a caret. Variants are `mark` and `lockup` (mark plus
  wordmark). The stroke gets thicker as the mark gets smaller so it holds at 16 px. A mark that stands alone has a
  label; a mark beside the name is hidden from screen readers.
- **Colour comes from the app.** The baseline follows the text colour and the caret follows the accent, so the
  logo recolours when the accent changes. There is no brand colour. Rubric is an ordinary accent preset. Do not
  add brand colours or brand tokens. The wordmark and tagline use the writing font at `--t-brand`.
- **Where it may appear:** the sign-in screen (lockup and tagline), the Account panel (mark, name and version),
  and the sidebar header (mark only). Not in the toolbar, not in the phone tab bar, no About sheet. The sidebar
  mark must not compete with New or add a section.
- **Icons.** The favicon, touch icon and manifest icons are image files with fixed colours, which is allowed
  because they live outside the stylesheet. `theme-color` in `index.html` is a literal by necessity.
- **Microcopy** is limited to three places: the empty Today (the tagline, with the Events, Tasks and Notes
  sections collapsed to one line each so new items are one click away), the migration confirmation
  ("Carried forward.") and the Review page title ("Read it again."). Add more only when asked.

## Copy

Plain words from the user's side: "Overdue · Nov 24", not "overdue · was due Nov 24"; "Moved 5×", not "↪5".
Buttons say exactly what happens. Errors say what went wrong and how to fix it.

**Dates** read naturally and always carry the day of the week: "Mon, Nov 9" (`shortDate`), "Monday, Nov 9" (`longDate`),
"Today · Tuesday, Dec 1" for day headings (`natDay`), "November 2026" for month headings (`groupLabel`). The year appears only when it
isn't this year. Never show a raw 2026-11-09 or 2026-11 in the interface (the date picker excepted).

**Process** is the word for the AI reading something you captured and proposing tasks, events and notes ("Save and Process",
"process my Inbox"). **Sort** only ever means putting a list in order. Never say "sort" for the AI step.

## Checklist for any UI change

Before adding or changing interface, answer these. If an answer is "no", change the design or update this guide
deliberately.

- Does it reuse an existing component and container from this guide?
- Does it add a control to a page? If so, does it replace one, or does it belong in a menu, View options or Settings?
- Does it use only tokens (no new hex colors, font sizes, radii, shadows)? `npm run check:design` must pass.
- Does it work in every theme, light and dark, every surface, both densities, and at phone width?
- Does stored information read as formatted text until Edit (see Reading and editing)?
- Is there still at most one primary button on the screen?
- Would someone who learned the rest of the app find it where they expect?
