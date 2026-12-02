# Proposal: one tag object for spheres, collections and more

Status: **approved 2026-12-02** (all decisions below); not built yet. Revised the same day: any depth, rules on any tag,
shortcuts, the tag manager. Nothing here is built. Answers to the questions at the end decide the
design; then it ships in the small steps under "Rollout".

## The idea in one paragraph

Spheres and collections are both tags: a name that many tasks, notes and events point to. Today they are two different things
in the code. Spheres are a list of strings with the emoji inside, one per item, with no id. Collections are records with ids,
many per item. Make them one object, a **tag**. Tags nest **as deep as you like** (Spheres › Work › Gordon College › Latin 101).
There is no separate "kind": **any tag can carry rules** for the tags under it (one per item or many, shown in the sidebar or
not, colored dot or chip), so "Spheres" and "Collections" are just tags with rules. Each tag has **one home** in the tree and can
have **shortcuts** elsewhere. Items keep a single list of tag ids. Every AI step reads one tag catalog and answers with tag names, which the app checks
against that catalog. Nothing else in the app needs to know what a "sphere" is.

## What other apps do (research, 2026-12-02)

| App | Groupings | One or many | Nesting | Tags as pages with fields | Smart / rule groupings |
|---|---|---|---|---|---|
| Evernote | notebook, stack, tag, space | 1 notebook, many tags | tags nest; stacks one level | no | saved searches |
| Obsidian | folder, tag, properties | 1 folder, many tags | `#a/b` | no (plugins) | Bases, search |
| Notion | databases, relations | many (relation) | page nesting, sub-items | yes: a tag is a row in a database | database views |
| Capacities | object types, tags, collections | 1 type, many tags | tags nest | yes | queries |
| Tana | supertags | many | supertags extend others | yes, with fields | live searches |
| Logseq | pages, tags | many | namespaces, now tag "extends" | DB version: yes | queries |
| Apple Notes | folder, tag, smart folder | 1 folder, many tags | folders only | no | smart folders |
| Todoist | project, section, label, filter | 1 project, many labels | sub-projects | no | filters (`##Work` includes children) |
| TickTick | folder, list, tag, smart list | 1 list, many tags | tags nest | no | smart lists |
| Things 3 | area, project, heading, tag | 1 area, 1 project, many tags | tags nest | no | none (tag filter on lists) |
| OmniFocus | folder, project, tag, perspective | 1 project, many tags | tags and folders nest | no | perspectives |
| Amazing Marvin | category, label, smart list | 1 category, many labels | categories, 3 levels | no | smart lists |

What they teach:
- **Every task app splits "one per item" (area, project, category) from "many per item" (labels).** Users then hit the limits:
  a task in one project only, and labels that can't nest. A single tag object with a **"one or many" rule on any branch** keeps the
  one-sphere behavior and drops the second model.
- **Filtering a parent should include its children by default** (Todoist `##`, Things areas). OmniFocus perspectives that ignore
  child tags are the warning.
- **Tags as pages** (Notion, Capacities, Tana) work. Your collections already have a page, a note and an AI definition. Spheres
  would get the same.
- **Avoid:** Evernote's notebook-vs-tag confusion (two ways to file), Obsidian's tag-vs-property tangle, Tana's deep inheritance
  (too much for one person), tag sprawl from AI creating tags silently, and renames that break because items stored the name.
- **Dynamic groups are a tag with a rule**, not a separate type (Apple smart folders, TickTick smart lists). Your dynamic collections
  already work that way.

Some details came from search summaries because the vendors' help sites were outside this session's network allowlist. The
claims above are the well-established ones.

## How it works today (inventory, 2026-12-02)

- **Spheres:** `SPHERES` is a list of strings like "🎓 Gordon College", saved in `meta/spheres`. Five are built in and the most
  allowed is 12. The item field `sphere` stores the whole string, so renaming means rewriting every item. Colors live in
  `meta/colors` under `sphere:<name>`. A generated `records.sphere` column copies the field.
- **Collections:** `colls` records (id, name, dynamic, definition, note, lastRun, archivedAt). The item field `colls` is a list
  of ids. Filters and Inbox proposals (`tagColls`) refer to collections by **name**.
- **Hard-coded sphere knowledge (the risky part):**
  - Capture keywords map to sphere positions 0 to 3. For example, "latin", "syllabus" or "quiz" mean Gordon College.
  - `sphType` decides Work or Personal with a name regex.
  - A person's `area` maps to a sphere through `AREA_OF_SPH`.
  - The `analyzeContext` AI prompt has the five sphere names and their descriptions typed into it.
  - `engineRun` sends `SPHERES` and the collection names, and checks the answer with `SPHERES.includes`.
- **Learned sphere signals:** calendar name → sphere and email domain → sphere, in `meta/maint`. Accepting a proposal updates
  them.
- **Special collections:**
  - Journal is found by its name.
  - "c-shows" is found by its id and the words "watched", "episode" and "movie".
  - Mentions are stored as `@[Name](coll:id)`, and collection names in text are linked automatically.
- **Elsewhere:** sweeps, the daily scan, Find More, the Collections page, select and merge, saved views, the backup and the
  Markdown export, the assistant's commands (`brief`, `search_items`, create and update), the demo and the tests.

## Proposed model

### Tag (new collection `tags`)

```
{ id, name, parent: tagId|null,                   // its one home in the tree; any depth
  shortcuts?: [tagId],                              // other places it also appears (see below)
  rules?: { … },                                    // optional; applies to this tag's branch (see below)
  icon?: "🎓", color?: "#…", note?, order?,
  definition?: "plain-language rule for the AI",   // was a collection's definition
  auto?: "suggest" | "off",                         // may the AI propose this tag (default suggest)
  signals?: { calendars:[], domains:[], keywords:[], people:[] },   // was calSphere, domSphere, the keyword regexes, person area
  aliases?: [], archivedAt?, created, system?: "journal" }
```

### Any depth; rules on any tag (no separate "kinds")

The owner's instinct is that everything is a tag, including the "kind". So there is no kind object. **Any tag may carry rules**,
and they apply to every tag below it until a lower tag sets its own (the nearest tag above with rules wins). "Spheres",
"Collections", "Projects" and "Reading lists" are simply tags with rules, at whatever level you put them.

```
rules: { perItem:"one"|"many", required:false, default?: tagId,
         show: { sidebar:true, rowDot:true, chips:false, todayGroup:true },
         ai: "pick-one" | "suggest-many" | "off" }
```

"One per item" means one tag from that branch per item: picking Gordon College replaces Personal. There is no depth limit. The
sidebar still shows only the first level or two of branches set to "sidebar", so it doesn't grow with your data; deeper levels
open on the tag's page.

### One home, plus shortcuts (not several parents)

A tag has **one home** (`parent`), which gives its path and its rules. It may also have **shortcuts** in other branches, like an
alias in Finder: Latin can live under Gordon College and show as a shortcut under Homeschool. A shortcut lists the tag and its
items there, but it **brings no rules and is never counted twice** in rollups. True multiple parents were considered and
rejected:
- **Conflicting rules:** a tag under both a one-per-item branch and a many branch would follow two rules at once.
- **Double counting:** the same items would be counted in both branches.
- **Ambiguous paths:** the picker and the AI couldn't tell which "Latin" was meant.
- **Loops:** a tag could end up inside itself.

Research backs this up: almost every app uses a single tree, and Tana, which allows more, warns against overusing it. An item can
already carry several tags, which covers most of what a second parent would add.

The tree the owner chose:

```
Spheres            (one per item, default Personal, colored dot, in the sidebar)
  Work
    Veracross
    Gordon College
  Personal
    Asbury Grove
    Core Homeschool Learning
    Family
    Friends
    Church
Collections        (many per item, chips)
  Journal          (system: long captures land here)
  Shows & Movies
  Second Thoughts App Ideas
  Christmas 2026
  Lingua Latina Plus
```

With Work and Personal as parents, the `sphType` regex and the person "Work/Personal" type are no longer needed. "Is this
work?" becomes "is it under Work?".

### Items, people and organizations

- Items get one field, `tags: [tagId…]`. It replaces `sphere` and `colls`. The branch's "one per item" rule is enforced when a
  tag is set: picking Gordon College removes Personal.
- People and organizations can carry `tags` too. That replaces a person's `area` and their Work/Personal type, so "Priya →
  Gordon College" is a plain tag and sphere guessing reads it directly.
- **Why a tag was added** is kept only when it wasn't you: `tagBy: { tagId: "ai" | "rule" | "calendar" }`. Rows can then say
  "added by AI", and Undo or a correction teaches the right rule. A tag can also keep `excluded: [itemId]` so a dynamic tag
  never re-adds an item you removed.
- **What stays a field, not a tag:** status, list (Next/Waiting/Someday), priority, mine-or-others, item type, dates, people links,
  linked events, related items. They change how things behave (completion, carrying forward, review), and the AI already
  handles them. Making them tags would add choices without adding power. They can become system tags later if you want.

### Filtering, grouping, rows

- One **Tag** filter replaces the separate Sphere and Collection filters. Picking a parent includes its children; "exactly this
  tag" is an option. Group by any branch ("Group: Spheres") or by tag.
- Rows: the **colored dot comes from the first branch set to show a dot** (Spheres by default), as today. Other tags show as chips.
  Nothing new is added to rows.
- The sidebar's **Spheres** section lists the branches set to "sidebar", with their first level indented. It still doesn't grow
  with your data: deeper levels open on the tag's page.
- Library › **Tags** replaces Library › Collections. It is the tag manager below. Every tag also has its own page, like a
  collection page today (Edit, items, Merge With…, Archive).
- **One tag picker** everywhere: type to search, with paths shown ("Work › Gordon College"). "+ New tag" asks where it goes. In
  any text, **`#` opens the tag picker** the way `@` opens the people and item picker. It is stored as an id, so renames never
  break.
- Merge, rename and move (change parent) work for every tag. Items always point at ids.

### The tag manager (Library › Tags)

A full page for shaping the tree, not just the sidebar. It is highly visual, works by drag and drop and multi-select, and is
built from the app's existing pieces: the header bar, standard rows, Select and the sticky bar, the drop sheet and Undo.

- **Header bar:** search tags, Select, Filter (has rules, AI-defined, empty, archived) and View. View offers four layouts:
  - **Tree:** an outline with expand and collapse.
  - **Columns:** Finder-style, one column per level, good for deep trees.
  - **Map:** nested tiles sized by item count, each in its color, to see at a glance where your life's items sit.
  - **Table:** name, path, items, rule, color, last used.
- **Each row or tile:** color dot or icon, name, item count, a small rule badge ("one per item", "AI"), and a shortcut arrow on
  shortcuts. Hover shows the … menu.
- **Drag and drop:**
  - Dropping on the **top or bottom edge** of a tag reorders.
  - Dropping on its **middle** opens the drop sheet: **Move Inside** (the primary button), **Merge…** (the proposal sheet, as for
    collections now) and **Add Shortcut Here**.
  - Several selected tags drag together.
  - Dragging **tasks, notes or events** onto a tag (here or in the sidebar) tags them.

  Each drop ends with Undo. On a phone, the twins are Move To…, Merge With… and Add Shortcut… in the … menu and the select bar.
- **Multi-select:** Select (or Shift-click and ⌘-click) shows the sticky bar: **Move To…** (the primary button), Merge…, Color,
  Set Rules…, Archive and Delete.
- **Details beside the tree:** choosing a tag opens its details in the right-hand panel: name, icon, color, home, shortcuts,
  rules, AI definition, signals (calendars, email domains, keywords, people), and counts of tasks, notes and events with Open. Edits save
  as you go, with Undo. This is a guide change: today the panel is for tasks only, so `docs/DESIGN.md` › Where things open gains
  "tags (in the tag manager)".
- **Keyboard:** arrow keys move through the tree; Tab and Shift-Tab indent and outdent (move under the tag above, or out one
  level); Enter renames; ⌘↑ and ⌘↓ reorder; Delete archives, with Undo.
- **Quick checks:** a "Needs a look" chip lists empty tags, near-duplicate names (with Merge suggested), tags the AI proposed and
  you haven't confirmed, and tags not used in 6 months.

### AI workflows

- **One catalog, built from the tags,** goes into every prompt (`engineRun`, `analyzeContext`, the daily scan, Suggest Collections,
  dynamic refresh). It lists each branch with its rules, each tag's path and shortcuts, its definition and its signals. The descriptions typed into
  `analyzeContext` go away, because the catalog carries them, and a rename or a new sphere updates every prompt at once.
- **The answer is a list of tag names or paths**, checked against the catalog. "One per item" is enforced; in one-per-item branches,
  a name the AI made up is dropped. A new name in a many-per-item branch becomes an Inbox proposal "New tag: …", never created
  silently. This replaces `SPHERES.includes` and `tagColls`.
- **Signals replace hard-coded rules:** the capture keywords, calendar names, email domains and people's areas become each tag's
  `signals`. They are editable on the tag page and learned from what you confirm (accepting a calendar event filed under Gordon
  adds that calendar to Gordon's signals). This is the "fix the logic, not the instance" rule from `AGENTS.md`. The voting in
  `guessSphere` stays; it reads from tags.
- **Dynamic tags:** any tag with a `definition` can be refreshed by the AI, as dynamic collections are today. Spheres can have
  definitions too, which makes guessing better.
- **The assistant's commands** keep taking names: `create_item` and `update_item` take `tags: [...]`, and `search_items` takes
  `tag` and includes children. A shim still accepts `sphere` and `collection`, so old prompts keep working.

## Rollout (one pull request each; nothing changes your data until step 4)

1. **Done 2026-12-02. Read layer, no data change.** Add `tagsOf(item)`, which builds tags from today's `sphere` and `colls`, and route
   `fieldVals`, filters, chips, grouping and the commands through it. Tests cover it. This is the large refactor, and it can't
   lose anything.
2. **Done 2026-12-02 (first part). Tag store and the tag manager.** Built: `tags` records (placement and group tags), Library ›
   Tags with Tree and Table, drag to move or reorder, Select › Move To… and Merge…, New Tag, Rename, Delete Group, a one-time
   offer to arrange spheres into Work and Personal, commands `move_tag` and `create_tag`. Left for 2b: the picker, `#`, rules
   editing and shortcuts. Original plan: Add the `tags` records, rules, shortcuts, the picker and `#`, and Library › Tags (Tree
   and Table first; Columns and Map next). Make spheres and collections editable there. It writes to the old fields through an
   adapter until step 4.
2b. **Tag manager, the rest.** Done 2026-12-02: shortcuts, Columns and Map layouts, the details panel, keyboard. `#` in text done the same day. The item editor's
   single Tags row done too. Left: Needs a look. Rules editing waits for the migration (a branch's rule can't change while items
   still store one sphere).
3. **Done 2026-12-02 (most of it). AI on the catalog.** Built: prompts list spheres (exact value, place, the owner's meaning)
   and collections (with definitions) from the tags; answers are read back by value, name or path; capture keywords, calendar
   names and email domains are tag signals (seeded from the old rules, learned on confirm, editable); the Shows special case is
   keywords on that collection. Left for step 4: a person's area and Work/Personal type (they become people's tags), and the
   `sphType` name rule. Original plan: Prompts use the catalog; answers are checked against it; signals replace the keyword regexes, the
   calendar and domain maps, and the person areas.
4. **Done 2026-12-02, reshaped. People carry tags; items keep their fields.** Writing a copy of every item's sphere and collections
   into a `tags` field would go stale, because dozens of places still write `sphere` and `colls` directly. So those two fields stay
   the record (`tagsOf` always reads them) and an item's own `tags` holds only what they can't (a group, another branch). People
   got real tags: Library › Tags offers once to tag people from their area (a full JSON backup downloads first and nothing changes
   if it doesn't; Family, Friends and Church become groups under Personal; Undo; the old area stays). A person's tags now decide
   their sphere in capture and calendar guessing, and the AI's roster shows them. Left: organizations' tags; moving the last
   direct `sphere`/`colls` writers behind one function, after which items can store tags alone. Original plan:
 Export a full backup automatically, then:
   - write `tags` on items, proposals, saved views, drafts and people;
   - keep collection ids as tag ids, so `@[…](coll:id)` mentions still work;
   - move `meta/colors` and `meta/maint` signals onto the tags.

   The old fields stay, kept in step for a week, so rollback is a switch. Add a database index on `data->'tags'`.
5. **Split in two.** 5a, done 2026-12-02: organizations carry tags, and every item save stores the full tag list (`storedTags`)
   beside `sphere` and `colls`. One writer happens at `save()`, not by rewriting the ~90 places that set those fields. 5b, done the same day
   (owner: one user, no wait): saves stop writing `colls`; on load, items get `colls` back from `tags`. `sphere` stays stored (the
   sphere tag id comes from its name, so the name keeps renames lossless) and there is no backfill: each item converts when saved.
   Planned then: Original plan: **Cleanup.** Remove the old fields, `SPHERES`, the `records.sphere` column, the c-shows special case (it becomes a tag with
   keywords), and the old `ctype`. Old backups still import through a shim.
6. **Done 2026-12-02. Guide.** Also built: the sidebar's Spheres section follows the tree. Original plan: Update `docs/DESIGN.md` (the tag manager, the details panel for tags, picker, `#`, the tree in the sidebar) and the decisions log.

Roughly: steps 1, 2b and 3 are the large ones; 2 is medium; 4 to 6 are small but need care.

## Decisions (all settled 2026-12-02)

1. **No kinds.** Any depth; rules on any tag; one home per tag plus shortcuts (not several parents); a full tag manager with
   drag and drop and multi-select.
2. **Spheres stay one per item** by default, changeable on the Spheres tag.
3. **The tree:** Work › Veracross, Gordon College; Personal › Asbury Grove, Core Homeschool Learning, Family, Friends, Church.
4. **People and organizations get tags**, replacing a person's area and Work/Personal type.
5. **`#` in text opens the tag picker**; `@` stays for people and items.
6. **Library › Tags** is the page's name.
7. **Status, list, priority and mine-or-others stay fields.**

All steps are built (5b reshaped: `sphere` stays stored, `colls` is gone from storage). Left: Needs a look, rules editing, filing items under groups.
