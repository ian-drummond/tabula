# Proposal: one tag object for spheres, collections and more

Status: **proposal, waiting on the owner** (2026-12-02). Nothing here is built. Answers to the questions at the end decide the
design; then it ships in the small steps under "Rollout".

## The idea in one paragraph

Spheres and collections are both tags: a name that many tasks, notes and events point to. Today they are two different things
in the code. Spheres are a list of strings with the emoji inside, one per item, with no id. Collections are records with ids,
many per item. Make them one object, a **tag**. Tags can **nest** (Work › Gordon College). They group into **kinds** (Spheres,
Collections, Projects, Reading lists…), and a kind holds the rules: one per item or many, shown in the sidebar or not, colored dot
or chip. Items keep a single list of tag ids. Every AI step reads one tag catalog and answers with tag names, which the app checks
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
  a task in one project only, and labels that can't nest. A single tag object with a **per-kind "one or many" rule** keeps the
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
{ id, name, parent: tagId|null, kind: tagId,      // kind = the top-level tag this one sits under (see below)
  icon?: "🎓", color?: "#…", note?, order?,
  definition?: "plain-language rule for the AI",   // was a collection's definition
  auto?: "suggest" | "off",                         // may the AI propose this tag (default suggest)
  signals?: { calendars:[], domains:[], keywords:[], people:[] },   // was calSphere, domSphere, the keyword regexes, person area
  aliases?: [], archivedAt?, created, system?: "journal" }
```

### Kinds are just top-level tags

The owner's instinct is that everything is a tag. So the **kinds are the roots of the tree**: "Spheres", "Collections",
and later anything you add, such as "Projects" or "Reading lists". A root carries the rules for everything under it:

```
{ id, name:"Spheres", parent:null, isKind:true,
  rules: { perItem:"one"|"many", required:false, default?: tagId,
           show: { sidebar:true, rowDot:true, chips:false, todayGroup:true },
           ai: "pick-one" | "suggest-many" | "off" } }
```

Example tree from your data. The Work/Personal level is new and optional; you choose it.

```
Spheres            (one per item, default Personal, colored dot, in the sidebar)
  Work
    Veracross
    Gordon College
  Personal
    Asbury Grove
    Core Homeschool Learning
    Family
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

- Items get one field, `tags: [tagId…]`. It replaces `sphere` and `colls`. The kind's "one per item" rule is enforced when a
  tag is set: picking Gordon College removes Personal.
- People and organizations can carry `tags` too. That replaces a person's `area` and their Work/Personal type, so "Priya →
  Gordon College" is a plain tag and sphere guessing reads it directly.
- **Why a tag was added** is kept only when it wasn't you: `tagBy: { tagId: "ai" | "rule" | "calendar" }`. Rows can then say
  "added by AI", and Undo or a correction teaches the right rule. A tag can also keep `excluded: [itemId]` so a dynamic tag
  never re-adds an item you removed.
- **What stays a field, not a tag:** status, list (Next/Waiting/Someday), priority, mine-or-others, kind, dates, people links,
  linked events, related items. They change how things behave (completion, carrying forward, review), and the AI already
  handles them. Making them tags would add choices without adding power. They can become "system kinds" later if you want.

### Filtering, grouping, rows

- One **Tag** filter replaces the separate Sphere and Collection filters. Picking a parent includes its children; "exactly this
  tag" is an option. Group by any kind ("Group: Spheres") or by tag.
- Rows: the **colored dot comes from the first kind set to show a dot** (Spheres by default), as today. Other tags show as chips.
  Nothing new is added to rows.
- The sidebar's **Spheres** section lists the roots set to "sidebar", with their first level indented. It still doesn't grow
  with your data: deeper levels open on the tag's page.
- Library › **Tags** replaces Library › Collections. It uses the same page we just built, grouped by kind, with a tree in the
  List layout. Every tag has its own page, like a collection page today (Edit, items, Merge With…, Archive).
- **One tag picker** everywhere: type to search, with paths shown ("Work › Gordon College"). "+ New tag" asks for the kind. In
  any text, **`#` opens the tag picker** the way `@` opens the people and item picker. It is stored as an id, so renames never
  break.
- Merge, rename, move (change parent) and change kind work for every tag. Items always point at ids.

### AI workflows

- **One catalog, built from the tags,** goes into every prompt (`engineRun`, `analyzeContext`, the daily scan, Suggest Collections,
  dynamic refresh). It lists each kind with its rule, each tag's path, its definition and its signals. The descriptions typed into
  `analyzeContext` go away, because the catalog carries them, and a rename or a new sphere updates every prompt at once.
- **The answer is a list of tag names or paths**, checked against the catalog. "One per item" is enforced; for one-per-item kinds,
  a name the AI made up is dropped. A new name for a many-per-item kind becomes an Inbox proposal "New tag: …", never created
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

1. **Read layer, no data change.** Add `tagsOf(item)`, which builds tags from today's `sphere` and `colls`, and route
   `fieldVals`, filters, chips, grouping and the commands through it. Tests cover it. This is the large refactor, and it can't
   lose anything.
2. **Tag store and pages.** Add the `tags` records and Library › Tags with the tree, kinds, the picker and `#`. Make spheres and
   collections editable there. It writes to the old fields through an adapter until step 4.
3. **AI on the catalog.** Prompts use the catalog; answers are checked against it; signals replace the keyword regexes, the
   calendar and domain maps, and the person areas.
4. **Migration (backup first).** Export a full backup automatically, then:
   - write `tags` on items, proposals, saved views, drafts and people;
   - keep collection ids as tag ids, so `@[…](coll:id)` mentions still work;
   - move `meta/colors` and `meta/maint` signals onto the tags.

   The old fields stay, kept in step for a week, so rollback is a switch. Add a database index on `data->'tags'`.
5. **Cleanup.** Remove the old fields, `SPHERES`, the `records.sphere` column, the c-shows special case (it becomes a tag with
   keywords), and the old `ctype`. Old backups still import through a shim.
6. **Guide.** Update `docs/DESIGN.md` (Tags page, picker, `#`, the tree in the sidebar) and the decisions log.

Roughly: steps 1 and 3 are the large ones; 2 is medium; 4 to 6 are small but need care.

## Decisions for the owner

1. **Kinds as top-level tags** (one tree, as above) or a separate short list of kinds? Recommended: top-level tags. It matches
   "everything is a tag", and a kind gets a page too.
2. **Spheres stay one per item?** Recommended: yes by default, changeable per kind. Most items belong to one part of life.
   Many-per-item kinds cover the rest.
3. **The tree:** add Work and Personal as parents (as drawn above)? And where do Family, Friends and Church go? They are person
   areas today.
4. **People and organizations get tags** (replacing area and Work/Personal type)? Recommended: yes.
5. **`#` in text** opens the tag picker? Recommended: yes. `@` stays for people and items.
6. **Library name:** "Tags", or keep "Collections" for the page and call the object a tag only in Settings? Recommended: "Tags".
7. **Status, list, priority and mine-or-others stay fields?** Recommended: yes.
