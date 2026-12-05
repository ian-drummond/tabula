# Docs map

| File | Question it answers | Changes |
|---|---|---|
| `CLAUDE.md` | Where does a session start, and what must it do at the end? | Almost never |
| `AGENTS.md` | What rules must the code always follow? | When a standing rule is made |
| `docs/PRODUCT.md` | What is this product, who uses it, how is it built? | When the product changes shape |
| `docs/STATE.md` | Where are we right now? | Every working session |
| `roadmap.md` | What is still open? (open items only) | Every working session |
| `docs/decisions.md` | What did the owner decide, and when? | When a decision is made |
| `docs/known-issues.md` | What looks broken but is known? | When one appears or is fixed |
| `docs/DESIGN.md` | Style and design guide (binding; kept in place because code comments link to it) | When the design changes |
| `docs/iphone-test.md` | What should the owner try on the iPhone and in Safari after recent work? | When a batch of phone or Safari work lands |
| `docs/product/` | One file per feature plan | When a plan is made or revised |
| `docs/archive/` | Finished history | Never edited; files are moved in |
| `CHANGELOG.md` | What shipped, in the users' words | At release time (not created yet) |

## End-of-session routine
1. Rewrite docs/STATE.md (where we are, in progress, next).
2. Tick and delete finished items in roadmap.md; add new open items.
3. Add a line to docs/decisions.md for any decision the owner made.
4. Add new standing rules to AGENTS.md (never status).
5. Update docs/known-issues.md if something new was learned.
6. PR descriptions follow the PR template.
