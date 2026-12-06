# Plan: calendars that show what each day held

Status: **built 2026-12-06** (owner chose all three, in that order). Mockups were in the project files (day-calendar/). The owner 2026-12-06 on the first round: right idea, but colours too strong and varied, maybe too much per day. Second round: no sphere colours; a day shows its photo, else one small grey mark for how full it was (three sizes); desktop adds the main event in grey; no counts. Year uses one accent colour in three light shades, no photos.

## How other apps do it
- **Day One**: month grid; a day with a photo shows that photo as the cell, other days with entries get a fill; tap a day for its entries.
- **Daylio / "Year in Pixels"**: one square per day for a whole year, coloured by mood; patterns jump out at a glance.
- **GitHub contributions / Apple Fitness rings**: depth of colour = how much happened.
- **Apple Photos Days**: the best photo of a day stands for the day.

## Options (first round; the colours were dropped in the second, see Status)
**A. Month as a photo grid (Day One style).** Month gets a List | Grid switch. Each day cell shows its photo if it has one;
otherwise thin sphere bars (one per sphere active that day, darker = busier). On desktop the cell also names the day's main event
(the existing Main events) and a count. Tap a day: a sheet with its photos and items, folded like the Digest ("3 tasks done").

**B. Year in days.** The Year page gets a 12 × 31 grid: one square per day, colour = the day's main sphere, depth = how much
happened, a photo day shows a tiny photo. Click a square to open the day. Best for seeing seasons and gaps.

**C. Photos on the person timeline.** Each month heading on a person's (or tag's) timeline gets a strip of that month's photos
of them; the timeline's roadmap leftover "photos on the rail".

## Recommendation
All three, in that order, built on one shared piece, `src/dayActivity.ts`, which turns a day's items and photos into a
"day signature" (count, spheres, cover photo, main event; tested). A first, B second, C third. The same grid can later be a
Calendar layout on person, tag and collection pages ("days with Nora").

## What a photo's day is
Taken date from the photo (EXIF, read before shrinking), else the item it is
attached to, else when it was added. `taken` is stored on image records by the iPhone capture work (PR #112, `src/exif.ts`); older images have none. Cover photo: the main event's photo first, else the first photo of the day.

## As built
- Month opens on **Grid** on every device (the List | Grid choice is kept per device, `bj_mlay`); List is the old bullet-journal
  log. On the phone the totals tiles hide in Grid, like Calendar.
- A day's activity counts items dated that day plus its photos; a task spanning from its start to its due is not counted. Levels are
  thirds of the busy days in the range shown (month or year), so a quiet month still has full days.
- Tap a day: a panel under the grid with its date (opens the day's log), its photos (tap to view) and its items by kind. A
  square on the Year opens that month's grid on that day.
- On a person's timeline the strips sit under week and month headings (Everything and Digest alike) and show photos they are
  tagged in or attached to items linked to them. A period with photos but no items gets no heading, so no strip.
- Logic: `src/dayActivity.ts` (`buildDays`, `photoDay`, tested); drawing: `monthGrid`, `yearDays`, `tlPhotos` in `app.js`.
