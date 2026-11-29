# Start here

1. Read `AGENTS.md` (binding rules, including the design guide; nested `AGENTS.md` files apply inside their folders).
2. Read `docs/STATE.md` (where we are now) and skim `docs/PRODUCT.md` if the product is new to you.
3. Open work is in `roadmap.md`. Known quirks: `docs/known-issues.md`. Settled decisions: `docs/decisions.md`. File map: `docs/README.md`.

Reply style and other working preferences are in `docs/STATE.md` under "Working preferences". Follow them.

## Before you finish any session that changed code, content, or decisions
Do the end-of-session routine in `docs/README.md` without being asked:
- rewrite `docs/STATE.md`;
- tick and delete finished items in `roadmap.md`, add new open ones;
- log decisions in `docs/decisions.md`;
- put new standing rules in `AGENTS.md` (never status or dates of work);
- note new quirks in `docs/known-issues.md`.

Commit these with the work. A Stop hook reminds you once if source files changed but `docs/STATE.md` did not.

Never include status in this file; it is loaded every session.
