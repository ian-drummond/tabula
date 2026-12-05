# Plan: dictating a note about your day

Status: pieces A to G all built 2026-12-04/05 (see decisions); what remains is checking with the real AI and real dictation. Owner answers: show the card for every AI-sorted note, with auto-confirm choices on it (single items, what is certain); add a new organization with a new person; offer spouses and children, easy to skip. Owner asked: "imagine me dictating a note about my day, with
events, tasks, maybe a new person, maybe a new organization; what is the best experience?"

## The scene

Walking to the car, phone in hand, the owner says, in one breath:

> "Had coffee with Maria Chen from Brightwater Church this morning, she's new, her husband is Tom. She wants me to speak at
> their men's retreat in March, I need to send her dates by Friday. Dentist moved to Tuesday at 2. Pick up the Hartley
> invoice from Greenleaf Press. Note to self: Jen seemed tired, check in next week."

That is: 1 event (coffee), 2 new people (Maria, Tom), 1 new organization (Brightwater Church), 1 possible event (retreat, March),
2 tasks (send dates by Friday; pick up invoice), 1 event change (dentist), 1 organization already known maybe (Greenleaf Press),
1 note with a follow-up (Jen).

## What happens today

- A note this long goes to `captureJournal`: the whole text is saved in the Journal, then `engineRun` returns outputs of kind
  task / event / note plus a `people` list; `engineFile` turns each into an Inbox proposal, or adds it directly when confidence is
  above the learned bar **and no new people are involved**.
- So this note would land as ~6 separate Inbox cards, new people block auto-add (right call), and the toast says
  "6 in your Inbox for review". Gaps:
  1. **Organizations are never proposed.** The engine only returns `people`. "Brightwater Church" is lost unless it happens to
     match an existing organization name.
  2. **No sense of one note.** The cards are separate; there is no "here is what I heard from your note".
  3. **New people are a dead end in the flow.** The card is held back, but creating the person is a separate trip
     (Inbox people section / sweep).
  4. **No live feedback while talking.** You do not know the app heard you until you press Save.
  5. **Corrections are per card**, not spoken ("the dentist is Tuesday, not Thursday").
  6. **No trail.** After the toast, nothing says "this note became these 6 things" and nothing lets you undo the whole note.
  7. **Event changes** (dentist moved) are only handled when the AI links an existing event with `match`; the result is a new
     event card, not "move this one".

## Principles

1. **Talk first, tidy later.** Never ask a question or show a form while the owner is still talking. Capture is one big
   button and a transcript.
2. **One note, one receipt.** However many things come out, they are shown together as "From this note" and can be accepted
   together.
3. **Sure things just happen; unsure things wait in one place.** Reuse the learned trust bars; do not invent a second system.
4. **New people and organizations are first-class results**, shown inline with the thing that mentioned them, one tap to
   "Add Maria Chen at Brightwater Church".
5. **Fix by talking.** A correction box (typed or dictated) re-reads the note with the correction applied.
6. **Always reversible as a unit.** Undo the whole note, or any single piece.

## The proposed flow

### 1. While dictating (Capture sheet)
- Big mic state: "Listening…", live transcript in the text area (already works via `wireDict`).
- Optional, cheap, no AI: as text arrives, highlight recognised names (known people in the accent colour, unknown capitalised
  names with a dotted underline). It tells the owner what the app caught without a round trip. Not required for v1.
- Save and Process stays the single action. Long notes route to the journal path automatically (as now).

### 2. Right after: the "From this note" card
Instead of a toast with a count, open a short sheet (dismissable, also reachable later from Recent captures):

```
From your note · today 8:41            [Undo all]
 ─ Events
   ☕ Coffee with Maria Chen · today am                [added]
   📅 Men's retreat talk? · March (date not set)       [Add] [Skip]
   🦷 Dentist → Tuesday 2:00 pm   (moves "Dentist")    [Move] [Skip]
 ─ Tasks
   ✅ Send Maria the retreat dates · due Fri           [added]
   ✅ Pick up Hartley invoice · Greenleaf Press        [added]
 ─ New people and organizations
   👤 Maria Chen · Brightwater Church                  [Add both]
   👤 Tom (Maria's husband)                            [Add] [Skip]
   🏢 Brightwater Church · church                      (added with Maria)
 ─ Notes
   📝 Jen seemed tired; check in next week             [added] · follow-up task? [Yes]
 [Accept all]            Tell me what to change…
```

Rules:
- Rows already added show a quiet "added" with an Undo link; rows needing a decision show a text-link pair, not capsule buttons.
- **Accept all** takes every undecided row in one tap (new people and organizations included).
- Order by importance to the owner: what changed on the calendar, what is owed, who is new, then notes.
- Everything is also in the Inbox as before; the sheet is a better first view of the same proposals, not a new store.

### 3. New person and organization handling
- Extend the engine output with `orgs: [{name, type?, people: []}]` and on each person `org`, `rel` (spouse, colleague…), `how`
  ("met over coffee"). Filing creates, in order: organization (if not matched by name or alias), person linked to it, then
  the items that mention them (`tagPeople`).
- Matching first: fuzzy match against `S.people` and `S.orgs` (aliases, first-name only when unambiguous) and say
  "Jen → Jen Alvarez?" before creating anything. A bare first name with several matches is asked, never guessed.
- A person found with an organization offers **Add both** by default; the relationship interview (smart-capture §8) is offered
  afterwards as "Tell me more about Maria", never forced.

### 4. Spoken corrections
- "Tell me what to change…" takes typed or dictated text, re-runs `engineRun` with the original note, the current proposals and
  the correction, and replaces the unaccepted proposals (accepted ones are only touched when named). Examples that must work:
  "dentist is Tuesday", "make that two tasks", "Tom is Maria's husband not a colleague", "skip the retreat".
- Corrections feed the existing `noteCorrection` / trust learning.

### 5. The trail
- **Recent captures** (Library, and a link from the Capture sheet): newest first, each line shows the first words, time, and
  "→ 3 events, 2 tasks, 2 people, 1 org", opens the same "From this note" card. Undo all lives there.
- Captures already store `result {n, auto, dup}` (`finishCapture`); extend with the ids created so Undo all and the card can be
  rebuilt later.

### 6. Event changes
- When the note says an existing event moved or was cancelled, propose **Move** / **Cancel** against the matched event instead
  of a new event. Needs a new proposal type; start with Move (date/time) only.

## What to build, in order

| # | Piece | Why first | Size |
|---|---|---|---|
| A | Engine returns organizations and person details; filing creates org + person together | closes the biggest gap; new people stop being dead ends | medium |
| B | "From this note" card (grouped, Accept all, per-row actions) shown after Save and Process | turns 6 cards into one moment | medium |
| C | Recent captures list with Undo all | the trail; also answers "what happened to that note?" | small |
| D | Spoken correction box re-reading the note | makes bad reads cheap to fix | medium |
| E | Date words stripped from titles ("lunch Thursday" → "Lunch") and "Add and create person" on unknown-name cards | small polish already offered | small |
| F | Move/cancel proposals for existing events | rarer; needs a new proposal type | medium |
| G | Live name highlighting while dictating | nice, not needed | small |

Suggested first slice: **A + B + C** together (one real flow end to end), then D, then E.

## Open questions for the owner
- Should the "From this note" card appear every time, or only for notes that produce 3 or more things (short captures keep the
  current quiet toast)? Recommendation: only 3 or more, or whenever anything needs a decision.
- Add a new organization automatically when a new person is added with it, or ask separately? Recommendation: together, with
  one Skip for the organization.
- Should "Tom (Maria's husband)" create a person at all, or just a mention in Maria's record? Recommendation: offer, default
  to not adding spouses and children unless they are mentioned twice.

## How to check it once built
- Demo mode has a stub AI and no dictation, so the filing, grouping and Undo can be tested with a canned engine result; the
  real quality of the read (organizations, relationships, corrections) can only be judged on the live app with real dictation
  on a phone. Record that honestly in STATE.md.
