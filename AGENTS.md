# Second Thoughts: standing rules

Personal planner and journal (GTD + bullet journal + commonplace book). Vite + TypeScript shell in `src/`,
the original app in `public/legacy/app.js`, Supabase for data. See `README.md` for setup.
Rules only; status and dates of work belong in `docs/STATE.md`.

## Design guide is binding

`docs/DESIGN.md` is the style and design guide. Every interface change must follow it.

- Read `docs/DESIGN.md` before any change to markup, CSS or interface code.
- When a request would break the guide (another button on a page, a new kind of popup, a one-off color or size,
  emoji in the interface, a control that changes layout per theme), say so before building it. Name the rule,
  explain the cost, and propose a version that fits: a menu item, View options, Settings, or reusing an
  existing component. Build the off-guide version only if the user still wants it after hearing that, and then
  update `docs/DESIGN.md` in the same change so the guide stays true.
- Run the guide's "Checklist for any UI change" on your own changes before calling them done.
- Use only the tokens at the top of the stylesheet in `index.html`. Text on an accent fill uses `--on-accent`.

## Commands

- `npm ci` then `npm run build` (type-check and build). `npm run dev` for local work.
- `npm run lint` passes; the remaining warnings are in the legacy `public/legacy/app.js`.
- `npm run check:design` fails if a colour, font size or layer (z-index) bypasses the tokens. Run it after any interface
  change; it must pass before a change is done.
- `npm test` runs the tests (vitest). CI runs build, lint, the design check and the tests on every pull request.
- `npm run dev`, then open `/?demo`: the app on made-up data with no sign-in (`src/demo.ts`, dev only). Use it, at phone size,
  to look at any interface change before calling it done.

## Code

- Dropdowns: every text box that offers a list is `<input list="…">` plus a `<datalist>`; `src/combo.ts` turns it into the app's
  filter menu (never the browser's popup). Add `data-add="person"` (the noun) when a new entry is welcome, and make whatever reads the
  box create it (a person, an organization) when the name is new. A select gets the filter menu by itself (five or more options, or
  `data-addnew`). No New or Edit links inside a dropdown.
- Everything that comes into the app is processed, and read again when processing learns more (`src/processing.ts`, `PX` in
  `app.js`). A new way in (a new record type, an import, a connector) must send what arrives through processing: captures through
  smart capture, documents and long notes through `autoProcess` (same reading as a capture, no card, results in the Inbox). When a
  change lets processing find something new (a new kind of record, field or suggestion), add a step to `PROC_LOG`: that sends the
  daily background re-read (`bgMine`: light pass, then the deep pass `bgDeep`) back over older records, within the pace budget in
  `budget()`. Never re-read everything at once in one AI call or on page open.
- Places (`src/places.ts`, `PL`; records in `S.places`, collection `places`): an item's Where is `it.places` (ids; Key or
  Mentioned through `it.plink` like other links) plus `whereText` for words that match no place yet; an org's is `o.place`. Towns,
  states and countries are places of an area kind (`AREA_KINDS`) and others sit in them by `parent`; anything about an area counts
  the places inside it. Lookups only through the `places` Edge Function (Google when `GOOGLE_MAPS_KEY` is set, else OpenStreetMap
  with a generic agent name); never call a maps API from the page. The owner's location is read only while a sheet that needs it
  is open and never saved. A new way something learns where (a field, an import) resolves it with `PL.byName`/`PL.inText` and
  keeps unmatched words in `whereText`.
- Events inside events (`src/nest.ts`, `window.tabulaNest`, `NS` in `app.js`): an event's `within` is the one it is Part of; only events
  nest, any depth. Set it only through `setNest` (checks `canNest`, so no loops, and gives Undo). What counts as an umbrella, the best fit
  for an event (`umbrellaFor`) and the capture prompt's list of trips (`promptList`) live there, with tests. `AB.linked` and `pairCall`
  treat Part of as a Key link.
- Which trip or other multi-day event a text is about is decided only by `tripFor` in `src/nest.ts` (`tripOf` in `app.js`), never by the
  day alone; an event's last day is read with `NS.lastDay`, which also reads days given only in its title (`titleSpan`). A link the
  owner takes off is remembered (`rs|trip|` in `S.maint.ign`) and never put back.
- Days an event's words give (title, details, linked items) are read only by `src/eventDates.ts` (`window.tabulaEventDates`, `EDT`).
  On a saved event they are suggested, never set silently; a new way of making events goes through `addProp` or `smartParse`, or calls
  `EDT.ownSpan`, so its last day isn't lost.
- What a name nobody has most likely is (person, place, organization, event) is guessed in `src/heard.ts` (`window.tabulaHeard`, `HD`);
  the guess only sets the order. A menu for a new name always offers every kind.
- The Suggested box on a record (`recSugs` in `app.js`, rules in `src/recSuggest.ts`, `window.tabulaRecSuggest`, `RS`) shows what
  already waits about that record: pending Inbox proposals with its `targetId`, and any sweep row whose `go` or `itemId` points at
  it. A new sweep or proposal kind about one record therefore shows there by itself; keep its row's `go`/`itemId` and its `acts`.
  A new suggestion worked out from the record alone is a rule in `ownRules`, with a test, never an AI call when a page opens.
  A suggestion made of parts (people, tags, photos) lets each part be taken off and people or tags be added before it is accepted:
  `recSugEd` draws the chips, `ppChips`/`ppAddBox` (the `pprop` picker, which never adds to the page's item) for a proposal's
  `tagPeople`/`tagColls`, and `sugEdited(pid)` repaints the page, the capture card and an open sheet. A part taken off a rule's
  suggestion is remembered for that record (`rs|nl|`, `rs|phx|` in `S.maint.ign`); people added wait in `S.rsAdd` until accepted.
- What a suggestion's row says in Start the Day and Close the Day (and a folded Inbox row for a change) comes from `propHead` in
  `src/reviewPeek.ts` (`window.tabulaPeek`, `RPK` in `app.js`): a title naming the record and the change, a line in words, never a
  bare kind or source word. A new proposal kind gets its wording there, with a test. Its rows open `mrPeek` on a tap or hold.
- Which calendar suggestions are marked "won't add" is decided only in `src/calSkip.ts` (`window.tabulaCalSkip`, `CS`; `skipOf` in
  `app.js`), from the owner's past calls; a new rule goes there with a test. Marked ones are shown until the owner has decided the rest (`setAside`), and never counted as
  new: count waiting proposals with `wantNew()`, list them with `inboxNew()`. Setting one aside for him uses `dismissReason: "auto"`,
  which learning ignores. A marked one never shows the blue ✓ or a primary Confirm: rows use `rowActs`/`skipLine` ("Add anyway"
  + ✕), lists put them last under `skipHead`, and Select all / Confirm All leave them out.

- Anything that reads calendars or mail for new suggestions goes through `runSweep` (asked for) or `sweepBg` (by itself, paced by
  `bgSweepDue`), which run one at a time; the time shown is saved only by `noteSweep`. Never use a once-per-load flag for something that should
  happen daily: a phone keeps the app loaded for days, so compare a time or a day.

- Connected items on object pages: what a lens is and how it filters lives in `src/lens.ts`; what Story (the Digest detail level) folds, its month chapters and the
  recap prompt live in `src/digest.ts` (both tested; `app.js` only draws). A page gets lenses by registering itself in `S.lensPg`. Saved lenses and
  the groupings record (`dg-groups`) are `views` records and stay out of the sidebar's Views. The AI may only return lens
  settings or title groups, passed through `cleanSpec` / `parseGroups`; it never writes what the page shows.
- The desktop's visual language (docs/DESIGN.md › Visual language) lives in `src/visual.ts` (`window.tabulaVisual`, `VZ` in `app.js`):
  the icon set (merged into `ICON`), which icon a kind takes (`kindIcon`, drawn by `kindTile`), where an item came from (`sourceOf`),
  the Inbox layout setting and Review mode's stepping and keys. A new kind or source gets its icon there, with a test; a new field
  on a row or the item panel is a chip in `rowCols` / `xChips`, never a new label style.
- A Today block's width is read and written only through `src/blockSize.ts` (`BSZ` in `app.js`: `spanOf`, `withSpan`), which keeps the
  older `w` in step. A row that must change shape when its block is narrow does it with the block's container query in `index.html`
  (blocks are `container-type:inline-size`), never by measuring in script.
- A list page gets quick view switches by putting its layout seg (button labels List, Cards, Table, Board, Gallery, Grid,
  Calendar or Timeline) first in its control panel's View row; never build a separate layout control. A new layout name needs
  an icon in `VIEW_ICONS` (`src/visual.ts`). A new field group on a person page is a card in `personHead` with its edit-form
  section names (and its key in `PCD_ONLY`), so a click on its text edits just that group; never add a second edit form.
- Appearance settings (theme, mode, accent, font, text size, surface, density) live in `src/appearance.ts`,
  with a small inline script in `index.html` that applies them before first paint.
- Sign-in, password reset and the Account panel live in `src/auth.ts`. Messages there must never reveal whether
  an email has an account.
- Over time, parts of `public/legacy/app.js` move into typed modules in `src/`. A moved piece keeps its old names in `app.js` as a
  one-line `const {…}=window.tabulaX` so callers don't change, and gets tests in `src/`; change it only in `src/`. That line must
  sit above any code that runs on load and uses the names (a `function` was hoisted; a `const` is not), and no other top-level
  `function` or `const` in `app.js` may reuse a moved name.
- Clock times in titles (`normTime`, `normRange`, `cleanTitle`, `timeMin`, `fmtMin`, `TPAT`) and spotting the same task or event
  entered twice (`evKey`, `sameEv`, `dupGroups`) live in `src/eventTime.ts` (`window.tabulaTime`, `TM` in `app.js`).
  `lookAlikes` there is looser: only ever offer its groups to the owner, never merge from it.
- Any page that lets things be added to a record opens `openAddTo(t, record)`; don't write another add sheet. An item's own
  organizations are `it.orgs` (ids), read through `itOrgs`. Merging items goes through `src/mergeItems.ts` (`carryOver`,
  `repoint`): a new field that links an item to something must be added there.
- An event's time box is a text input with `data-tpick` (and `autocomplete="off"`); `src/timePick.ts` gives it the tap-and-slide
  picker and hands picks over as input and change events in the `normRange` form. A new place that edits an event's time uses
  that attribute, never `type="time"` or its own picker.
- A day shown as text in an item's read view that may be changed in place is an element with `data-dpick`, `data-f` (the field) and
  `value` ("YYYY-MM-DD"); `src/datePick.ts` gives it the tap-for-wheel and press-hold-slide gestures and hands the pick over as a
  `change` event, saved by the same handler as the edit view's date boxes. `data-dpick="hold"` keeps only the hold, so a tap runs the
  element's own `data-act`. Never build another date wheel or scrub.
- Day strings and the basic helpers (`today`, `ymd`, `pd`, `addDays`, `weekStart`, `shortDate`, `longDate`, `rel`, `esc`, `uid`,
  `slug`, `hue`, `initials`) live in `src/basics.ts` (`window.tabulaBasics`, `BX` in `app.js`); new `src/` code imports them from there.
- Rough dates (an item in a week, month, season or year: `datePrec`, `dateApprox`) are read, labelled and parsed only through
  `src/roughDates.ts` (`window.tabulaRough`, `RD` in `app.js`: `isFuzzy`, `dateLabel`, `fuzzyNorm`, `parseFuzzy`, `fuzzyFromOutput`).
- Reading a day and a time of day out of typed words is `parseWhen` in `src/when.ts` (`window.tabulaWhen`, `WH` in `app.js`); quick add,
  capture and the AI's fallbacks all go through it. Add a new phrasing there, with a test.
- Whether a word in text is really someone's name (`nameHit`, `nameClash`, `NAMEWORDS`, `NAMESKIP`) lives in `src/names.ts`
  (`window.tabulaNames`, `NM` in `app.js`); `findPeople` in `app.js` uses it. A wrong name match is fixed there, with a test.
  Which words in an item's text link to the people tagged on it is `tagTerms` there (`linkTerms` in `app.js` draws them).
- An item's long text (`noteEditor`) is the note editor `div.rte` (`src/liveText.ts` draws, `src/liveEditor.ts` edits; `LT` in
  `app.js`): its drawn text is exactly the stored Markdown (markers in hidden `.mk` spans, widgets by `data-md`), so reading and
  typing look the same. The read view of the same text (`rteRead`) uses the same drawing; never draw an item's notes another way.
  The box stands in for a textarea (`value`, `selectionStart/End`, `setSelectionRange`, `setRangeText`, `input`/`change`): test for
  a text box with `isTA(el)`, never `tagName==="TEXTAREA"`, and select it with `:is(textarea,.rte)`. Its tinted links come from
  `linkTerms` through `rteCb` (`data-rgo`, followed only when the box isn't being typed in); `hlRanges`/`caretXY` ask `el._rte`.
  A new formatting command is a pure function in `src/liveText.ts`, with a test. The raw Markdown setting keeps the old
  textarea path (`.ta-hlw` / `.ta-hl` tint copy, `hlPaint`, `mdToggle`), which anything inserted next to a box must still respect.
- Text boxes never show link markup: a box for an item's text is filled through `mnPlain`, and the @ / # pickers and the selection
  Tag button insert plain words and tag the item (`mnAssoc`, `tagFile`), so links come from the item's tags (`linkTerms`). A link's
  kind icon comes only from `refIc`. Words the owner linked or unlinked by hand in one item's text are `it.refs` (lower-cased words →
  "kind:id", "" = not a link), set only through `refSet`, the link bar's Unlink and the shortening rule (`shortRef` in `src/names.ts`);
  `linkTerms` applies them first and never second-guesses them; a new kind of thing that can be linked gets its icon there and a prefix in `linkTerms`.
- How a list's filters, words box and rules match an item (`matches`, `advTest`, `advMatch`, `advLive`, `advOps`) lives in `src/rules.ts`
  (`window.tabulaRules`, `RU` in `app.js`), which takes `fieldVals` and `tday` from `app.js` as its context. A new field goes in `fieldVals`
  and `FIELDS`; a new condition goes in `src/rules.ts` with a test.
- The ✨ AI edit on text boxes is one block in `app.js` ("AI quick edit"); Light edit's prompt, reading of the reply, answer swaps and word diff live in `src/lightEdit.ts` (`window.tabulaLight`, `LE`), with tests. On a phone nothing about it may float with `position:fixed` while a box is focused (iOS moves fixed things with the keyboard): buttons sit in the box's corners through `.aiq-anc` holders, its menu is the bottom sheet, and its review is in the page under the box.
- The owner's glossary (his spellings of a company, places, odd names, and the ways they are misheard) lives in `src/glossary.ts`
  (`window.tabulaGloss`, `GL` in `app.js`; stored one field per word in `meta/glossary`, `S.gloss`). Words known from the data are
  worked out by `fromData`, never copied into it. Every reading of text uses it: `smartParse` respells first, `aiLessons` carries
  `promptText` into every AI reading, and a glossary word that isn't a person is never a new person (`notPeople`). A new reader of
  text (a prompt, a name finder) uses it the same way.
- The local reading of a capture (a priority "!", task / event / note and the reason shown, Waiting or Someday, names nobody has) lives
  in `src/captureKind.ts` (`window.tabulaKind`, `CK` in `app.js`); `smartParse` only calls it. Change a cue word or a rule there, with a
  test and a line in `docs/product/capture-examples.md`.
- `render()` in `app.js` does nothing while a text box in the page has focus (it waits for focusout). A button beside a text box
  that starts work must blur the box first: Safari leaves focus in the box when a button is clicked.
- Search everywhere (the panel from the phone's Search button, the toolbar field, ⌘K, `/` and the sidebar box) is `openFind` in
  `app.js`; how words are read, matched and ranked, and the AI search's prompt and checks, live only in `src/find.ts`
  (`window.tabulaFind`, `FD`), with tests. A new record type that should be findable gets entries in `findEntries`. The AI may
  only return search settings, passed through `cleanAi` (names the owner has); it never sees records. Sensitive items are
  found by their safe title only.
- Anything a person can do with a button should also be a command in `src/commands.ts` (name, plain description, input
  schema, kind, and `touches` for Undo), so the assistant can do it too. The legacy app hands its functions over as
  `window.tabulaBridge`.
- A task's due can be a day, a week or a month (`due` plus `dueKind`; the older `monthly` flag means month). Read it only through
  `src/dates.ts` (`window.tabulaDates`): in `app.js`, `tday()` (the last day it covers), `tstart()`, `dueOn()`, `dueText()` and
  `setDue()`, never by comparing `it.due` directly.
- Whether a note is really a task, an event, or a reflection that belongs in its event (`guessNote`, `intoEvent`, `aiRetype`) lives in
  `src/noteType.ts` (`window.tabulaNoteType`, `NTY` in `app.js`; `NT` there is notifications). A new rule goes there with a test; the
  Review sweep `MAINT.nt` lists both the rules and the daily reading's `retype` finds, so the Notes page line and each note's Suggested
  box follow by themselves. Changing type goes through `convertItems`, moving a note into its event through `moveIntoEvents`.
- A new action on one item or many goes through the selection bar's bulk actions (`bulkOn` in `app.js`); the row's right-click
  menu calls the same code. Never write a second copy for single items.
- A row's swipe actions are listed in `src/swipeActions.ts` (`ACTIONS`, which rows each fits, `DEFAULTS`) and run through
  `window.tabulaRows.run` in `app.js`, which clicks the row's own button or calls `rowAct` (the right-click menu's code). A new swipe
  action is added there, never as its own copy. Gestures for pages and sheets live in `src/gestures.ts`.
- How strongly two records are linked (**Key** or **Mentioned**, stored as `about` / `mention` in `plink`) is read only through
  `src/about.ts`: `linkKind` for a person (`pLinkKind` in `app.js`), `pairCall` / `pairKind` for two items (`iLinkKind` in `app.js`,
  which adds the source-note rule); the rules, the prompt and when to ask again live there, with tests. An owner's call (`by: "you"`)
  is never overwritten; set one with `setLinkKind` in `app.js`. Something made from another record (`parent`) is always Key. A new
  view that gathers linked things (a story, a highlight, a count) leaves Mentioned links out or folds them. Interface words are Key and
  Mentioned (`WORD`), never About.
- A task, event, note or document page ends with one Connected section (`connBuckets` / `connSection` in `app.js`); never add a
  second list of linked items to an item page.
- Every database change is a new file in `supabase/migrations` (see `supabase/README.md`); never edit one that has been
  applied, and never tell the owner to paste SQL into the dashboard. It reaches the live database only through the Database
  migrations workflow's `apply` run, which the owner starts.
- Deletes are soft (`deleted_at`); never erase a row directly except the 30-day clean-up of deleted rows.
- Stored values show as formatted text, and a click on that text edits it in place: no Edit buttons on item or person pages
  (`docs/DESIGN.md` › Reading and editing). An item's details have a read view and an edit view per section in `expHtml` (`ED`); a new
  field needs a line in both, in the same section. `S.xedit[id]` is `true` (every field, a new untitled item) or the open section's
  name; the click, Esc and click-outside handling is `ceTap` / `xceOpen` / `xceClose` in `app.js`, read on the press (mouse) or a
  short touch, because a field saving on blur can redraw the page before a click lands. Opening a section never shows redacted text.
- The app never connects to Veracross systems or apps. Veracross as a sphere is ordinary data: no special rules for it.
- A task's reminder is `remindAt`, one moment in milliseconds (never a local time string); the app reads and writes it through
  `src/reminders.ts`. What the server sends and when (task reminders, a lost Google connection, the badge count, the signed
  Done / Snooze buttons) is decided in `supabase/functions/_shared/remind.ts`, which has no I/O so vitest tests it; the push
  function (`supabase/functions/push`) only reads, claims a `push_sent` key, and sends. Every message is claimed before it is sent,
  so nothing goes out twice. Notification text never shows a sensitive item's title.
  Never send a notification that only prompts him to plan, review or reflect; the day reviews are offered inside the app only.
- Spheres and collections are read through the tags layer (`src/tags.ts`, handed to the legacy app as `window.tabulaTags`):
  in `app.js` use `tagCat()`, `tagsOfIt(it)`, `sphereOfIt(it)` and `collsOfIt(it)`, not `it.sphere` or `it.colls`, in new code. The
  plan is `docs/product/plan-tags.md`.
- The AI learns from the owner's corrections only through `aiLessons` (`src/lessons.ts`, `window.tabulaLessons`, `TL` in `app.js`),
  which every AI reading of text puts in its prompt. A new place where the AI proposes items keeps what it proposed as `ai`
  (`TL.snapOf`) on the proposal, and a new way to dismiss one sets `dismissReason`, so the owner's choice there teaches it too.
- Anything the owner puts in the sidebar lives in **Views** (docs/DESIGN.md): saved searches and pins are `views` records, pinned
  through `pinMany` (menu items and drag-to-sidebar call it); tags and collections pin through their Show in the sidebar setting.
  Don't add a new sidebar section for user items. A list's search (text, filters, rules in `S.adv`) is read only through
  `applyFilters`, so Select, Export and saved views all agree.
- The owner runs nothing on their Mac. Anything they must do is a browser step (Supabase dashboard, GitHub settings or Actions);
  deploys go through GitHub Actions.
- A setting that should follow the owner to every device is listed in `SYNCED_KEYS` in `src/prefs.ts` and changed only through
  `PREF.set` in `app.js` (`setPref` in `src/`); it is still read from localStorage. Appearance and layout choices stay per device.
- Records are written only through `save()` (`db.doc().set` in `src/platform.ts`), which checks the version and merges edits
  from another device. Never write to the `records` table another way from the app.
- Offline (`src/offline.ts`): the db adapter keeps each loaded collection on the device and queues saves and deletes in an outbox
  when the database can't be reached; `set` and `delete` then resolve without error. Any new way of reading or writing records must
  go through the adapter so it works offline too, and a failure must be told apart with `isNetErr` (no connection: queue it) from a
  refusal (throw). The local copy is per account and removed on sign-out (`forgetAll`).
- Items are written only through `save("items", …)`: it stores them without `colls` (the collections live in `tags`), and
  `colls` is rebuilt on load. Never write an item record to the database any other way.
- Documents are items with `kind: "document"` and a `doc` object (link, provider, file id). Read and build them only through
  `src/documents.ts` (`window.tabulaDocuments`): `parseLink`, `linkFromDrop`, `newDocument`, `docUrl`. A Drive link is built from the
  file id, never a folder path. Where code means "a task or an event", write `kind==="task"||kind==="event"`; never `kind!=="note"`,
  which now also matches documents. A document's text goes in `detail` and only through `applyRead`, which never replaces text the
  owner edited; reading and stripping live in `src/docText.ts`, never in an Edge Function (`fetch-doc` only fetches, behind its
  address checks in `guard.ts`). What the AI says about a document goes through `parseAi` and `applyAi` in `src/docAi.ts`: it may add a
  summary and replace a generic title, nothing else, and the document's text is sent as data, never as instructions. People, tags and
  a sphere it finds never go on the document directly: `docSuggestions` keeps only people and tags the owner already has and nothing
  the document carries or the owner dismissed, and what is left becomes one Inbox proposal (`kind: "docTags"`, `proposeDocTags`).
- Text in pictures (scanned PDF pages, photos of a page) is read only through `src/readPictures.ts` (prompts, which pages, limits, the
  daily pick), reached by `readOpts()` in `app.js`. A new image goes through `describeImage`, whose one call also says whether it is a page
  of text; only then does `photoDoc` make a document (`doc.photo`, the image linked to it). Never read every photo in full, never put its
  text on the image record, and change an image after an AI call only through `imgMut`. A new way in for images ends in `describeImage` or `lookSoon`.
- Every item has a short descriptive title (`text`, at most 60 characters) and its full wording in `detail`. Anything that makes
  items from text (AI prompts, quick add, imports) follows that; the local rule and fallback are `needsTitle`, `localTitle` and
  `splitTitle` in `src/titles.ts` (`window.tabulaTitles`, `TT` in `app.js`). Never cut a long title without moving the full text to the body. A title the owner typed is marked `titleBy: "you"` and no sweep or AI may replace it; the note title sweep keeps what it replaced in `retitled` so it can be undone.
- Capture from outside the app arrives three ways, all as captures: the `capture-in` function (iPhone Shortcut, token), mail to the
  owner's Gmail plus address (`pullForwarded`), and `/?capture` links (manifest shortcut and share target, `launchCapture`). Parsing
  lives in `src/inbound.ts` (`window.tabulaInbound`). iPhone has no long-press menu or Share sheet for Home Screen web apps; don't
  build for them there. Photos from `capture-in` arrive as images with `place: "ask"` and are placed only through `placePhotos`; an import
  (`imp`) is sorted only through `photoReview`, whose grouping and picks live in `src/photoPick.ts`.
- Gmail is read only as whole threads through `src/mailSweep.ts` (`window.tabulaMail`, `MS` in `app.js`: `mailFind`, `mailRead`,
  `mailThread`): reviewed days are `ranges` in `meta/mailsweep`, and a range is added only once every thread in it was read. Never read
  only the inbox, never re-read a thread whose history id hasn't changed, and never start reading past mail without the owner asking
  (Review Email… or `review_email`); the automatic sweep reads only from the end of what is reviewed, at most a week back. A run the
  owner starts passes a `batch`: its suggestions are `held` (never counted by `isNew`, never in the Inbox) until he keeps or skips them
  on the run's list (`mailApply`); a skip sets `dismissReason`. Senders in `MAILST.ignore` are never sent to the AI.
- Anything dragged in from outside the app is sorted only by `src/drop.ts` (`window.tabulaDrop`: `sortDrop` for files and their size
  limits, `dropIntent` for a link or words); `captureDrop` in `app.js` adds it. Change a limit there, never with a new check elsewhere. A
  file over 10 MB reaches Drive by the resumable route (`drive_upload_start`), never through the function's body.
- Every new image keeps `taken` (and `lat`/`lng`) from its EXIF, read with `readExif` (`src/exif.ts`) before shrinking. Place a photo
  on a day with `photoDay`, never by `at` alone.
- Sensitive is set only by the owner (`setSensitive` in `app.js`: the item menu, the Details toggle, the page's Sensitive token, Yes in
  Review). Finding what may be sensitive lives in `src/sensitive.ts` (`window.tabulaSensitive`, `TS` in `app.js`), which learns from the
  owner's Yes and No. Never hide an item automatically.
  What a sensitive item hides is worked out only by `redactPlan`, `titleSafe` and `vagueTitle` there (`sxPlan`, `sxRead`, `safeTitle` in
  `app.js`): the sentences with sensitive words, the owner's `sensParts`, or everything (`sensWhole`). A new place that shows an item's
  title uses `safeTitle`; a new place that shows its text draws it through `sxRead` (or `TS.blackOut` for a preview), never `detail` as is.
- An image's sphere and tags are read and changed only through `src/imageTags.ts` (via `TG`): in `app.js` `imgSph`, `imgTagIds`,
  `imgHasTag`, `imgTagFile`, `imgTagUnfile`, never `m.sphere` or `m.tags` directly. An image stores `sphere` only once it is its own;
  otherwise it follows the item it's attached to. A page that shows images beside its items runs them through `applyFilters` as
  `imgRow` rows (`S.photoBase[key]`, drawn by `photoStrip`), so lenses and filters apply to both.
- Relationships between people are `ties` records and homes are `households` records (`src/ties.ts`, `window.tabulaTies`, `TI` in
  `app.js`). Read where someone lives only through `placeOfP` (household first), and a person's relationships through `tiesOfP`; write
  them only through `tieSave`, `tieDrop`, `hhJoin`, `hhLeave` and `hhStart`, with `relSnap`/`relRestore` for Undo. Ending a relationship
  sets `end` and `endWhy`; never delete a tie because it ended. A change read from text goes through `changeFrom` and `resolveChange`.
  The owner's own relationship to someone stays in `rels`. Any code that merges or removes people must carry their ties and household.
  Who probably lives with someone comes only from `TI.householdCandidates`; never move anyone between households without the owner's
  tap (no automatic move at 18, on a divorce, or from a note).
- Whether someone is family comes only from `TI.familyTiers` (people, ties, today): never test `rels` for family words yourself. A
  person's `fam` (immediate, extended, none) is the owner's override. Dates in edit mode use `odInput` (the calendar picker), never a
  bare date, month or number input.
- The day reviews (Start the Day `#morning`, Close the Day `#evening`) work out what to show and ask only in `src/morning.ts`
  (`window.tabulaMorning`, `MR` in `app.js`); `pageMorning` draws it. Their state is `meta/morning`; which sections show is the synced
  `bj_review`, where reflection prompts show `bj_reflect`. New to bring in always shows. The links
  `/?open=morning-review` and `/?open=close-the-day` open them.
- A change that text says about a record the owner already has (a new job, email or name, a task done or due another day, news) is
  an update: the AI returns it in `updates`, checked and worded only by `src/updates.ts` (`window.tabulaUpdates`, `TU` in `app.js`),
  filed by `fileUpdates` as an `upd` proposal and applied by `applyUpd` (with `undoUpd`). Never change a record from text without a
  Yes; a new field the AI may update needs a line in `FIELDS`, `UPD_KEYS` and `applyUpd`.
- Birthdays, anniversaries and other key dates are read only through `src/keyDates.ts` (`window.tabulaKeyDates`, `KD` in `app.js`):
  `keyDatesOf` and `upcoming`. A birthday, anniversary of death or wedding anniversary is derived from `born`, `died` and a couple
  tie's start, never copied into a person's `dates` list. A date may be `--MM-DD` (year unknown): show stored dates with `fmtOD`, and
  fill in a birthday from new text with `KD.mergeOD`, never by overwriting a known year with a no-year date.
- Whether a note or document is a **source note** (a Day note, a long reflection across spheres, a source document) is read only
  through `isSrc` in `app.js` (`src/sourceNotes.ts`, `window.tabulaSources`, `SN`). A new check that judges an item as one record
  about one thing (a person in the wrong sphere, who it is about, a recap, anything the assistant searches) leaves sources out or
  treats their people as mentions. Items made from a note keep `parent` = its id; never drop it. The owner's mark (`by: "you"`) wins.
  A source is checked only against itself and its parts (`sourceChecks`), never against the owner's other notes; anywhere a source
  is treated differently, the interface says so in words (`sourceExplain`, the "Source note" label).
- **Types and kinds** (`src/kinds.ts`, `window.tabulaKinds`, `KN` in `app.js`): every record has a fixed type (task, event, note,
  document, person, organization) and may have one kind from that type's short list (an event is a Meeting, Call, Trip…; a note is a
  Day note or a Source). The lists, their emoji and drawn icons, and any field a kind adds (`fields`, such as a meeting's transcript)
  live only there. Read an event's kind only through `KN.eventKind` (or `subKindOf`, `kindWordOf`, `kindKey` in `app.js`), never
  `it.sub` or the older `it.etype`, and set it only through `KN.setEventKind`, which folds `etype` away. A new kind is a line in
  `KINDS` with a test, never a new type of record or a one-off flag. Tiles show it through `kindTileOf(it)`.
- Whether someone is Work, Personal or both is worked out per link in `src/workPersonal.ts` (`window.tabulaWP`, `WP` in `app.js`):
  read it only through `wpOf(p)` / `personTypes(p)`, never `p.ptype`. Their relationship, family, and organizations they share with
  the owner's own (the self person's `orgs`) decide; a stored `ptype` the owner chose (`ptypeAuto` false, non-empty) wins; the older
  stored guess counts only when no link says anything. Never ask the owner to type Work or Personal when a link already says it.
  Never default a new person's area, tag or Work/Personal to Friends or Personal because the note or meeting they came from has no
  named sphere: unknown stays Unsorted and empty.
- The owner's own record (`isSelf`) is shown as **Me** (`#me`), never as a card in People. A new list of people, a person picker
  or a merge suggestion leaves it out (photos may still tag it); a new fact about the owner goes on that record and shows on Me.
- What the owner did in the app each day (the Day page's "In the app") is recorded only in `save()` through `actRec` and worked out
  only by `src/activity.ts` (`window.tabulaActivity`, `ACTV` in `app.js`; stored as `meta/act-<day>`). A new collection that should
  show there goes in `ACT_COLS` and gets its noun in `NOUN`; a new field gets a word in `FIELD`; a field that changes by itself goes in
  `QUIET`. Never write records around `save()`, or the log misses them. A Day note is its day: it opens as `#day:<date>` in Log and is
  never converted to another type.
- Voice notes: pure rules live in `src/voice.ts`, recording in `src/recorder.ts` (`window.tabulaVoice`, `VO` in `app.js`), the
  speech service only in the `transcribe` Edge Function (`_shared/transcribe.ts`, `transcribeRun.ts`); the key never reaches the
  browser. A recording's `transcript` is written once and never changed; only `clean` is regenerated. Change an `audio` record only
  through `vMut` (snapshots replace objects, so two awaits writing the same record otherwise lose one). A new long text box gets the
  voice button through `voiceOk` and `voiceHost`, not its own recorder. Audio lives in the private `images` bucket under the
  owner's folder (`okPath` refuses any other path). Audio arriving from outside (dropped, picked, an Evernote export) goes
  through `voiceImport` (an Evernote export through `enexImport`, parsed only by `src/enex.ts`), never `addDocumentFiles`: a new way in for files sorts them with `sortDrop` and handles its `audio`.
- "Journal" is only a collection name. Interface text never calls a capture, note or source a journal.
- No toast for a change the screen already shows in place (a tick, a chip, a name, a field, a link, a photo). A toast is only
  for what the screen doesn't show: the item left the page (moved, archived, deleted, merged), an error, a result somewhere
  else, or work still running. Use `toast`, `toastUndo` or `toastGo` (the small glass pill); never a new kind of banner.
  Completing a task has no toast: tapping the circle again is its undo.
- A connection that stops feeding the app (Google ended, a connector off) is never told only in a toast: say it where the
  missing data would be (for calendars, `calOffHtml` on Today, Start the Day, Close the Day) with the button that fixes it, and
  by push when the server finds it (`googleEnded` in the push function).

## Process

- **Fix the logic, not the instance.** When the owner reports a wrong result (a task filed as an event, a bad guess),
  the example is only evidence. Change the general behaviour: the AI prompt or guide, the rules, or the learning from
  corrections. Add the example to `docs/product/capture-examples.md` so it stays covered, and say in the reply which general
  rule changed. Never fix one record or one phrase and stop.

- One small change per pull request, so each is easy to check and to undo.
- **Claude merges its own pull requests.** For every change, Claude opens a pull request itself (no need to be asked), waits
  for the CI check to pass, and merges it (`gh api -X PUT repos/ian-drummond/tabula/pulls/<n>/merge`). Never ask the owner to
  merge or to go to GitHub. If CI fails, fix it first; if a merge is refused, say so once and what is needed.
  (`.claude/settings.json` allows these commands.)
- Nothing touches existing user data without a backup first.
- On a phone the app follows iOS (docs/DESIGN.md › Phone › Looks like an iPhone app). Phone styling goes in the iOS layer at the end of the stylesheet, reuses its patterns (large title, segmented control, search field, inset hairlines, grouped rows), and never adds a raised or Android-style control. A new list or hub page is added to `LT_VIEWS` so it gets the large title.
- On a desktop the app follows macOS (docs/DESIGN.md › Layout and navigation › Looks like a Mac app). Desktop styling goes in the macOS layer at the end of the stylesheet and reuses its patterns (scope bar, filled search field, inset hairlines, flat grouped boxes, Finder-style sidebar); no capsule buttons or drop-shadowed cards on a list page.
- Anything draggable is marked with `DRAGA` in `app.js`, never `draggable="true"` by hand, and its drop code listens for the ordinary
  drag events, so it works by mouse and by touch (hold, then move) with one copy. On a phone the page itself scrolls: never make
  `body` or a wrapper its own scroll box, and never turn off overscroll (it kills pull to refresh).
- The Timeline layout decides what goes on the rail and its order only in `src/timeline.ts` (`window.tabulaTimeline`, `TLN` in
  `app.js`); `tlBody` in `app.js` only draws it.
- Every list page (Tasks, Events, Collections, Captures, and any new one) uses the shared `.ctlp` panel: Show (the standard views, with counts), Filter (search and pills), View (group, sort, reverse), and standard `.it` rows. No card rows or one-off list styles for a list page; a gallery is a Cards layout chosen in View (People, Notes, Documents). What Notes and Documents offer in View and Filter, a note's preview line, a document's type, and the note title sweep live in `src/library.ts` (`window.tabulaLibrary`, `LB` in `app.js`; `libView` draws); a new layout there needs a name the quick view switch knows.
- Anything shown only on hover (a row's hover bar, a × or ▾ that fades in) goes inside `@media (hover:hover)`, and a hover card is
  started only by a mouse pointer. On iPhone a tap that reveals something counts as a hover, and Safari waits for a second tap before
  it clicks; a `(hover:none)` rule after it does not help, because the `:hover` selector is more specific.
- A new sheet (`openModal`) is written as plain markup: an `h3` title first, help as `p.mute`, fields as a `.f` (label, then its field),
  and the buttons as the last `.row`, with Cancel worded "Cancel". `src/sheet.ts` turns that into the iOS layout (docs/DESIGN.md › Phone ›
  The sheet). Never hand-build a nav bar, a footer or a one-off form layout in a sheet.
- Words: "process" is the AI reading a capture and proposing items ("Save and Process"); "sort" is only for ordering a list. See `docs/DESIGN.md` Copy.
