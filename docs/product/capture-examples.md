# Capture examples
Real entries and what they should become. Add one whenever a capture is misread, after fixing the general rule
(prompt in `ENG_GUIDE.quick`, rules in `smartParse`, or learning in `noteCorrection`), not just the instance.
When tests exist (roadmap 2.2) these become test cases.

| Entry | Should be | Why / what changed in the logic |
|---|---|---|
| Edit photos from Larcom holiday pops show | Task, linked to the event (or offer to create it) | A task is something to do even when it mentions an event. Guide says so; action verbs list widened; event reference lookup and `mentionsEvent`. |
| The dining room table plus the other table together are 150 inches long. Looking at getting a table cloth to span both. | Note | A description with no action is a note. Default for no action cue is note. |
| Starbucks 7-12 with Jen | Event | Has a time and an occasion. |
| Summer of 2004 at the lake with Dan | Event or note with an approximate date (Summer 2004) | Fuzzy dates keep the owner's words. |
| Pendo process, on the "Veracross" calendar | Sphere Veracross | The old rule only mapped a calendar literally named "Calendar". Now the calendar name, what you confirmed for that calendar, attendees (people and email domains), wording like past items, and keywords vote together (`guessSphere`); the Inbox row says why. |
| "I don't like the verb sort…", with a person Don Humpton | No person tagged or linked | Name matching ignored case and apostrophes, so "don" in "don't" matched Don. Now (`nameHit` in `public/legacy/app.js`, used by `findPeople` and `linkTerms`) a one-word name must be capitalized, a contraction (don't, he'll) never counts (a possessive, Don's, does), and a name that is also an everyday word (Will, Mark, May, Grant…) doesn't count at the start of a sentence. Full names still match in any case. |
| A note that says "retiring the legacy case form", with an existing event "Case Form Retirement Party" | Not linked (a shared topic is not the same occasion) | Link an existing event only when the text is clearly about that same occasion (rule in `engineRun`). Wrong links can be removed with the unlink icon on the linked row. |
| A long dictated task ("Call the insurance company about the claim for the car, ask whether the rental is covered and send the photos") | Task titled "Call the insurance company about the claim", the whole wording in the description | Every output's "text" is a short descriptive title (rule in `engineRun`); a title still too long is split by `splitTitle` in `src/titles.ts`. |
| A long note about the day that covers lunch, a project and a phone call | Note titled "Note about lunch, the project and Mom's call" | The overall title names the topics instead of copying the first words. |
| A journal note: "James was telling the table that he was just laid off this week…" | Not hidden; at most a Review suggestion | Processing hid any note that matched one word on a list. Now nothing is hidden automatically; Review's Possibly sensitive quotes the words and sentence, and a No (with an optional reason) stops those words being suggested (`src/sensitive.ts`). |
| "Dan Moss started at Acme as director of sales. Sam's new email is sam@rivera.net. The plumber came." | Three updates: Dan's job (the old one ends), Sam's email, the plumber task done; no new tasks | A change to something the owner already has is an update, not a new item (`UPDATE_RULE` in `src/updates.ts`, open tasks listed for the reader); each waits for Yes. |

- 2026-12-02: "flu season is here" must not go to Shows & Movies (the word "season" alone is not a signal); "Watched two episodes of Slow Horses" and "Saw a film with Sam" still do.
