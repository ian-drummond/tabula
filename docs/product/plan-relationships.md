# Relationships between people, households, and suggestions

Owner, 2026-12-06: "add relationships among contacts, with suggestions… who's married, who has which kids… a full CRM
essentially. The key is for the system to suggest them and then make the links… assume spouses live in the same town… same last
name means married or a child/parent… extend the relationship concept already there… consider whether we need 'household'."
Then: "incorporate years/dates into the relationships too to account for things like divorce, and throw that into the reviews, so
it can automatically update a relationship if I say that someone is divorced", and "add birth and death dates… and a spot for
biographical information separate from 'how I know them'". Mockups (phone and desktop) were approved before the build:
`/mnt/project-files/relationships/`.

## Data (no SQL change: new collections in the one `records` table)

- **Tie** (`ties`): `{id, a, b, type, label?, start?, end?, endWhy?, src?}`. Types: spouse, partner, parent (a is the parent of b),
  sibling, grandparent (a of b), relative, friend, colleague, neighbor, other (with `label`). Dates are a year, month or day.
  A marriage that ends gets `end` and `endWhy` (divorced, separated, widowed, ended): it is never deleted, so the history stays
  ("Former spouse · Jun 2009 – Mar 2026 · divorced"). One record per pair, so both pages always agree.
- **Household** (`households`): `{id, members[], place, address?, name?}`. The CRM pattern (Salesforce's household accounts):
  a home's town and address belong to the household, not to each person, so a move is edited once. A person is in at most one.
  Where someone lives is read only through `placeOf` (household first, then their own `place`).
- **The owner's own relationship** stays on the person (`rels`: Spouse, Child, Friend…), as before. For the rules its family words
  count as ties with "me" (`meTies`), so "my spouse is probably my children's parent" works without new data.
- **Person fields added:** `born`, `died` (year, month or day) and `bio` (Biography: who they are, apart from How I know them).

## Suggestions (rules, `suggest` in `src/ties.ts`, tested)

1. A spouse's children are probably theirs too.
2. Two children of one parent are probably siblings.
3. A spouse lives where the other one does: Make One Household (or join theirs).
4. A child with no home of their own lives with a parent (only under 18, or age unknown).
5. A marriage ended while both share a household: who moved out?
6. A death ends a marriage: widowed, on the date of death.
7. Same last name: family? With a guess when the rest says so (same home and both unmarried: spouses; a generation apart in
   age: parent and child), else Spouses, Siblings or Other…. Common surnames count for less. Only one suggestion per pair.

Each has a stable key; Not Right (or Not Related) is remembered like any review dismissal. Every Add has Undo.

## From notes and captures (AI)

- **Capture reading** (`entSpec`): `ties` (person, other, relation as the other is to the person, ended, start, end) and `facts`
  (born, died, lives). The From your note card shows them in **Family and life**; `changeFrom` + `resolveChange` read them against
  what is stored: a divorce ends the stored marriage, a known tie with a new start date gets the date, anything already known is
  not shown. "Maria's husband" on a new person becomes a relationship row too. A move out of a shared household says so.
- **Background reading of notes** (`mineNotes`): kinds `relationship`, `born`, `died`, listed under Review › Suggested
  relationships with the rule-based ones.

## Where it shows

- Person page: Born (or Lived), Biography, Lives in (with the household and who shares it) in the details; a **Family and
  relationships** panel grouped by what each person is to them, with dates; up to three suggestions under it.
- Edit: About gets + Birthday, + Biography, + Date of Death; a **Family and Relationships** section of repeating rows like
  Organizations (dates only for couples, friends and the like, or when set); a **Home** section (Household, Lives in, + Address).
- Review › Suggested relationships (a sweep). Assistant: `set_relationship`, `remove_relationship`; `get_person` returns them.
- Merging people moves their ties and household.

## Later (not built)

- Marriages and divorces as milestones on the person timeline.
- Gender-specific words (wife, son) need a pronoun or gender field; the app says Spouse and Child for now.
- A household page of its own (members, address history), and mailing labels.
- Anniversaries and birthdays on Today.
