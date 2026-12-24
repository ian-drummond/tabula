import { instrument } from "./busy";
/*
  Demo mode, for development only: `npm run dev`, then open /?demo. It replaces Supabase with an in-memory store
  holding made-up sample data, so the interface can be opened (and screenshotted at phone size) without signing in.
  Nothing is saved; a reload starts again. Never included in a production build (main.ts checks import.meta.env.DEV).
*/
type Data = Record<string, unknown>;
type Doc = { id: string; exists: boolean; data: () => Data };
type Snap = { docs: Doc[] };

import { periodFrom } from "./dates";
import { wav } from "./voice";

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const ymd = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };

/* A person with years of routine, so the lenses and the Digest have something to fold (docs/product/plan-connected-views.md):
   practices and games every season, orthodontist visits, finished errands, a trip with what happened on it, a few highlights,
   notes that name her, and things still to come. Dates are relative to today, so the demo always looks current. */
function nora(now: number): Data[] {
  const F = "👪 Family", P = "🏠 Personal", out: Data[] = [];
  const base = { people: ["p4"], events: [], created: now };
  let n = 0;
  const add = (kind: string, text: string, date: string, extra: Data = {}) => out.push({ id: "x" + ++n, kind, text, date, sphere: F, colls: [], ...base, ...extra });
  const errands = ["Sign the permission slip", "Order new cleats", "Pay the lunch account", "Return her library books", "Email the coach about Saturday", "Buy poster board", "Book the dentist"];
  for (let d = -1150; d <= 40; d++) {
    const dt = new Date(); dt.setDate(dt.getDate() + d);
    const date = ymd(dt), dow = dt.getDay(), mon = dt.getMonth();
    const fall = mon >= 8 && mon <= 10, summer = mon === 6;
    if (fall && (dow === 2 || dow === 4)) add("event", d % 3 === 0 ? "Soccer practice (field 3)" : "Soccer practice", date, { time: "16:30", colls: ["c5"] });
    if (fall && dow === 6) add("event", "Soccer game", date, { time: "10:00", colls: ["c5"] });
    if (summer && (dow === 1 || dow === 3) && dt.getDate() < 29) add("event", "Swim lessons", date, { time: "09:00" });
    if (dt.getDate() === 12 && mon % 2 === 0) add("event", ["Orthodontist", "Ortho appt", "Braces check"][mon % 3], date, { time: "15:15", sphere: P });
    if (dow === 5 && d < 0) add("task", errands[Math.floor(Math.abs(d) / 7) % errands.length], date, { status: "done", history: [] });
    if (dt.getDate() === 20 && d < 0) add("note", "Nora this month", date, { detail: "What she is reading and what she is into.", colls: ["c6"] });
    if (mon === 8 && dt.getDate() === 3) add("event", "First day of school", date, { main: true, colls: ["c6"] });
    if (mon === 10 && dt.getDate() === 12 && d < 0) add("event", "Parent conference", date, { main: true, time: "17:00", colls: ["c6"] });
    if (mon === 6 && dt.getDate() === 3) {
      add("event", "Trip to Maine", date, { end: ymd(new Date(dt.getFullYear(), 6, 9)), sphere: F });
      const at = (k: number) => ymd(new Date(dt.getFullYear(), 6, 3 + k));
      add("event", "Lobster dinner in Portland", at(1)); add("event", "Whale watch", at(2)); add("note", "Nora's first time on a kayak", at(3), { detail: "She paddled the whole cove." }); add("event", "Acadia hike", at(4));
    }
  }
  add("event", "Winter recital", day(6), { time: "18:00", main: true, colls: ["c6"] });
  add("task", "Order a birthday cake", day(9), { status: "open", history: [] });
  add("task", "Find a summer camp", day(20), { status: "open", history: [], colls: ["c6"] });
  add("note", "The day Nora was born", "2014-03-22", { journal: true, detail: "Early on a Saturday." });
  out.push({ id: "xm1", kind: "note", text: "Weekend plans", detail: "Nora wants to see the tide pools again.", date: day(-12), sphere: F, people: [], events: [], colls: [], created: now });
  out.push({ id: "xm2", kind: "note", text: "Gift ideas", detail: "A field guide for Nora, maybe binoculars.", date: day(-16), sphere: F, people: [], events: [], colls: [], created: now });
  return out;
}

/* Stand-in photos for the Month grid, the Year in days and the timeline strips: soft two-colour gradients as SVG data URLs.
   Most are of Nora with a taken date; one has none and sits on the day of the dinner it is attached to. */
function photos(now: number): Data[] {
  const tones = [["#87b5d9", "#e8c48a"], ["#2f6f4f", "#a7c98a"], ["#d98a6b", "#5b3a5e"], ["#cfd9e0", "#6a7f8f"], ["#f2d17a", "#c0603a"], ["#3a5a8c", "#9fc0e6"]];
  const svg = (k: number) => {
    const [a, b] = tones[k % tones.length];
    return "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/></svg>`);
  };
  const shot = (k: number, d: number, extra: Data = {}) => ({ id: "im" + k, data: svg(k), src: "Photos", name: "", desc: "", people: ["p4"], w: 400, h: 300, taken: day(d) + "T15:00:00", at: day(0) + "T08:00", created: now, ...extra });
  return [
    shot(1, -1), shot(2, -1), { ...shot(3, -4), desc: "Raised beds along the fence with tomatoes and basil", tags: ["c1"] }, { ...shot(4, -9), desc: "Student garden plots behind the campus library", tags: ["c1"], sphere: "🎓 Gordon College" }, { ...shot(5, -16), desc: "Basil and tomatoes ready to pick in the garden" }, { ...shot(6, -16), lat: 42.57185, lng: -70.93245 }, { ...shot(7, -23), lat: 42.57175, lng: -70.9326 }, shot(8, -38), shot(9, -45), shot(10, -75), shot(11, -120),
    { ...shot(12, 0), people: [], parent: "e1" },
    { ...shot(13, 0), people: ["p1"], parent: "e5", taken: undefined, at: day(-2) + "T09:00" },
  ];
}

function seed(): Record<string, Data[]> {
  const t = day(0), now = Date.now();
  const P = "🏠 Personal", G = "🎓 Gordon College", A = "🏕️ Asbury Grove";
  const task = (id: string, text: string, date: string, extra: Data = {}) => ({ id, kind: "task", text, date, status: "open", sphere: P, people: [], events: [], colls: [], created: now, history: [], ...extra });
  return {
    items: [
      { id: "e1", kind: "event", text: "Coffee with Sam", date: t, time: "09:30", sphere: P, people: ["p1"], events: [], colls: [], created: now },
      { id: "e2", kind: "event", text: "Department meeting", date: t, time: "13:00", sphere: G, people: [], events: [], colls: [], created: now },
      { id: "e3", kind: "event", text: "Choir rehearsal", date: t, time: "19:00", sphere: A, people: [], events: [], colls: ["c4"], created: now },
      task("t1", "Draft the reading list for spring", day(-1), { history: [day(-3), day(-2)], colls: ["c2"] }),
      task("t2", "Call the plumber about the kitchen sink", day(-1), { history: [day(-8), day(-6), day(-4), day(-3), day(-2), day(-1), day(-1)] }),
      task("t3", "Send Sam the article about note-taking", t, { people: ["p1"], minutes: 30 }),
      task("t4", "Grade the first essay batch", t, { sphere: G, minutes: 90 }),
      task("t5", "Book the campsite for June", day(2), { sphere: A, colls: ["c3", "c4"], start: day(-1) }),
      task("t6", "Renew library books", day(-7), { history: [day(-9)], colls: ["c2"] }),
      task("t7", "Ask Priya to review the budget", day(1), { list: "waiting", people: ["p2"] }),
      { id: "t8", kind: "task", text: "Clean out the garage", date: day(-5), status: "done", sphere: P, people: [], events: [], colls: [], created: now, history: [] },
      // due within a week or a month (src/dates.ts)
      task("t9", "Write the parish newsletter", day(-2), { due: periodFrom("week", t), dueKind: "week", minutes: 60 }),
      task("t10", "Renew the passport", day(-10), { due: periodFrom("month", t), dueKind: "month", monthly: true }),
      { id: "n1", kind: "note", text: "Ideas for the garden", detail: "- Raised beds along the fence\n- Tomatoes and basil", date: t, sphere: P, people: [], events: [], colls: ["c1"], created: now },
      { id: "d1", kind: "document", text: "Budget plan 2027", detail: "Budget plan 2027\n\nThe plan holds spending flat while adding two hires.", date: day(-2), sphere: P, people: [], events: [], colls: [], created: now, doc: { provider: "web", url: "https://example.com/budget", label: "example.com", textStatus: "ok", fetchedAt: now, summary: "A plan for 2027 that holds spending flat while adding two hires and cutting travel by a fifth." } },
      // Sam's story for the person timeline: coming up, the past, a fuzzy date, and a note that names Sam without a link
      { id: "e4", kind: "event", text: "Hike with Sam", date: day(9), time: "08:00", sphere: P, people: ["p1"], events: [], colls: [], created: now },
      // recent things with nothing written, for the morning review's reflection prompts (src/morning.ts)
      /* a trip with events inside it (src/nest.ts): the flight and a day out are Part of it, and one sits ready to be added */
      { id: "e20", kind: "event", sub: "trip", text: "Florida trip", date: day(24), end: day(28), sphere: P, people: [], events: [], colls: [], created: now, detail: "Five days in Orlando with the family." },
      { id: "e21", kind: "event", text: "Flight to Orlando", date: day(24), time: "07:10", sphere: P, people: [], events: [], colls: [], created: now, within: "e20" },
      { id: "e22", kind: "event", text: "Day at the springs", date: day(25), time: "09:00", sphere: P, people: [], events: [], colls: [], created: now, within: "e20" },
      { id: "e23", kind: "event", text: "Dinner at the beach house", date: day(26), time: "18:30", sphere: P, people: [], events: [], colls: [], created: now },
      task("t20", "Book a rental car", day(10), { events: ["e21"] }),
      { id: "e6", kind: "event", text: "Jazz show at the Larcom", date: day(-2), time: "20:00", sphere: P, people: [], events: [], colls: [], created: now, places: ["pl-lt"] },
      { id: "e7", kind: "event", text: "Bagels with Sam", date: day(-7), time: "08:30", sphere: P, people: ["p1"], events: [], colls: [], created: now, places: ["pl-bw"] },
      { id: "e8", kind: "event", text: "Bagels with Sam", date: day(-14), time: "08:30", sphere: P, people: ["p1"], events: [], colls: [], created: now, places: ["pl-bw"] },
      { id: "e9", kind: "event", text: "Bagels with Sam", date: day(-21), time: "08:30", sphere: P, people: ["p1"], events: [], colls: [], created: now, places: ["pl-bw"] },
      // places (src/places.ts): dinner at a restaurant in Danvers, an earlier one there, a task about it, and an event with only words for where
      { id: "e10", kind: "event", text: "Dinner with Sam and Priya", date: t, time: "18:30", sphere: P, people: ["p1", "p2"], events: [], colls: [], created: now, places: ["pl-hg"] },
      { id: "e11", kind: "event", text: "Lunch with Dad", date: day(-16), time: "12:00", sphere: P, people: [], events: [], colls: [], created: now, places: ["pl-hg"] },
      task("t13", "Book the back room for the team dinner", day(3), { sphere: G, places: ["pl-hg"] }),
      { id: "e12", kind: "event", text: "Brunch with the Mosses", date: day(4), time: "10:30", sphere: P, people: ["p7", "p8"], events: [], colls: [], created: now, whereText: "Pizza Barn" },
      { id: "e5", kind: "event", text: "Dinner at Sam's", date: day(-61), time: "18:30", sphere: P, people: ["p1"], events: [], colls: [], created: now },
      { id: "n3", kind: "note", text: "Book ideas", detail: "Sam recommended The Overstory.", date: day(-20), sphere: P, people: [], events: [], colls: [], created: now },
      { id: "n4", kind: "note", text: "How Sam and I met", detail: "At the Asbury Grove summer retreat.", date: "2016-07-01", datePrec: "year", sphere: P, people: ["p1"], events: [], colls: [], created: now },
      { id: "n5", kind: "note", text: "Breakfast with the group", detail: "Sam was telling the table he was just laid off this week. He seemed upbeat about what comes next.", date: day(-1), sphere: P, people: ["p1"], events: [], colls: [], created: now, sensitive: true, sensWhy: "the text mentions conflict (flagged automatically)" },
      { id: "n6", kind: "note", text: "Budget night", detail: "Went through the mortgage papers and the savings plan.", date: day(-2), sphere: P, people: [], events: [], colls: [], created: now },
      ...nora(now),
      // a long reflection across work and family, and what processing made from it (src/sourceNotes.ts): a source note
      { id: "n7", kind: "note", text: "Office day, the reading list and Nora's recital", detail: "Office day on campus. Priya and I went through the spring reading list and cut it to twelve titles; she wants the syllabus draft by Friday so the department can sign off before the break. The essay rubric needs one more pass too.\n\nAfter work I picked Nora up from piano. Her recital is next Saturday and she is nervous about the Chopin piece, so we practised the hard bars twice after dinner. Kate thinks we should get her flowers for afterwards and invite her grandparents. Nora asked if Sam could come too.\n\nTired but a good day overall. I want to keep the office days for deep work and leave email for the evenings.", date: day(-4), sphere: G, people: ["p2", "p4", "p5"], events: [], colls: [], created: now, journal: true },
      task("t11", "Send Priya the syllabus draft", day(1), { sphere: G, people: ["p2"], parent: "n7" }),
      task("t12", "Buy flowers for Nora's recital", day(5), { people: ["p4"], parent: "n7" }),
      // notes saved before titles were split out: the whole text sits in the title (the title sweep gives them one, src/library.ts)
      { id: "n8", kind: "note", text: "Talked with Priya after the faculty meeting about splitting the intro course into two sections next fall. She thinks enrollment can carry it if we move one section to the evening, and wants numbers from the registrar first.", date: day(-3), sphere: G, people: ["p2"], events: [], colls: [], created: now },
      { id: "n9", kind: "note", text: "Garden plan for spring. Move the raspberries to the back fence, two more raised beds by the shed, and ask Sam about his spare rain barrel.", date: day(-9), sphere: P, people: ["p1"], events: [], colls: ["c1"], created: now },
      { id: "n10", kind: "note", text: "", detail: "Nora's teacher says she reads well above grade level now. Look for a library card of her own and the summer reading program.", date: day(-15), sphere: "👪 Family", people: ["p4"], events: [], colls: [], created: now },
      { id: "n11", kind: "note", text: "Thinking about the year ahead", detail: "More walks, fewer evening emails.", date: day(-30), sphere: P, people: [], events: [], colls: [], created: now, titleBy: "you" },
      { id: "d2", kind: "document", text: "Spring syllabus draft", detail: "Spring syllabus draft\n\nWeek 1: introductions and the reading list. Week 2: the first essay and peer review. Week 3: close reading workshop.", date: day(-6), sphere: G, people: ["p2"], events: [], colls: [], created: now, doc: { provider: "gdrive", url: "https://docs.google.com/document/d/abc123def456/edit", fileId: "abc123def456", label: "Google Doc", textStatus: "ok", fetchedAt: now, summary: "Twelve-week plan for the spring course, with readings and essay dates." } },
      { id: "d3", kind: "document", text: "Household budget 2027", detail: "Category, Monthly\nMortgage, 1850\nGroceries, 900\nUtilities, 310", date: day(-8), sphere: P, people: [], events: [], colls: [], created: now, doc: { provider: "gdrive", url: "https://docs.google.com/spreadsheets/d/sheet987654321/edit", fileId: "sheet987654321", label: "Google Sheet", textStatus: "ok", fetchedAt: now, summary: "Monthly household spending by category for next year." } },
      { id: "d4", kind: "document", text: "Home insurance policy", detail: "Policy summary. Dwelling coverage, personal property, liability and deductibles for the house on Elm Street.", date: day(-40), sphere: P, people: [], events: [], colls: [], created: now, doc: { provider: "upload", url: "", label: "File", textStatus: "ok", fileName: "insurance-policy-2026.pdf", mime: "application/pdf", summary: "The house policy: what is covered, the limits and the deductibles." } },
      { id: "d5", kind: "document", text: "How to prune raspberries", detail: "Cut the canes that fruited this year down to the ground after harvest. Thin the new canes to four or five per foot.", date: day(-12), sphere: P, people: [], events: [], colls: ["c1"], created: now, doc: { provider: "web", url: "https://garden.example.org/raspberries", label: "garden.example.org", textStatus: "ok", fetchedAt: now } },
      { id: "n2", kind: "note", text: "A quiet morning walk", detail: "Walked to the pond before anyone was up. I want more mornings like this.", date: day(-1), sphere: P, people: [], events: [], colls: [], created: now, journal: true },
    ],
    people: [
      { id: "p1", name: "Sam Rivera", first: "Sam", last: "Rivera", rel: "friend", area: "Friends", born: "--" + day(3).slice(5) /* a birthday with no year (src/keyDates.ts) */, orgs: [{ id: "po2", org: null, name: "Northshore Library", rel: "Employee", role: "Librarian", start: "2019", end: "2023-08-31", notes: "" }] },
      { id: "p2", name: "Priya Shah", first: "Priya", last: "Shah", rel: "colleague", place: "Wenham", company: "Gordon College", org: "o1", area: "Gordon College", orgs: [{ id: "po1", org: "o1", name: "Gordon College", rel: "Employee", role: "Professor", start: "2015", end: "", notes: "" }] },
      { id: "p3", name: "Jordan Lee", first: "Jordan", last: "Lee", ignored: true },
      { id: "p4", name: "Nora Hale", first: "Nora", last: "Hale", rels: ["Child"], context: "daughter", area: "Family", born: "2014-03-22" },
      // family and relationships (src/ties.ts): enough for each suggestion rule to show once
      { id: "p5", name: "Kate Hale", first: "Kate", last: "Hale", rels: ["Spouse"], area: "Family", born: "1981-08-03", bio: "Nurse at Beverly Hospital. Sings in the Asbury Grove choir." },
      { id: "p6", name: "Theo Hale", first: "Theo", last: "Hale", rels: ["Child"], area: "Family", born: "2017-05" },
      { id: "p7", name: "Dan Moss", first: "Dan", last: "Moss", rel: "friend", area: "Friends", dates: [{ id: "kd1", label: "Name day", date: "--" + day(0).slice(5) }] },
      { id: "p8", name: "Lisa Moss", first: "Lisa", last: "Moss", rel: "friend", area: "Friends" },
      { id: "p9", name: "Raj Shah", first: "Raj", last: "Shah", rel: "neighbor", area: "Friends", place: "Wenham" },
      { id: "p10", name: "Ellen Rivera", first: "Ellen", last: "Rivera", area: "Friends" },
      { id: "p11", name: "Ruth Ames", first: "Ruth", last: "Ames", area: "Family", born: "1946", died: "2019-11" },
      { id: "p12", name: "Walt Ames", first: "Walt", last: "Ames", area: "Family", born: "1944" },
      // two Possible duplicates on People: the same full name entered twice, and a lone first name
      { id: "p13", name: "Priya Shah", first: "Priya", last: "Shah", email: "priya.shah@example.com", place: "Beverly" },
      { id: "p14", name: "Dan", first: "Dan", rel: "friend" },
      // the owner (This Is Me): with Kate, Nora and Theo it brings the “Your household” suggestion (src/ties.ts rule 8)
      { id: "p0", name: "Chris Hale", first: "Chris", last: "Hale", isSelf: true, area: "Family", place: "Hamilton", orgs: [{ id: "po0", org: "o1", name: "Gordon College", rel: "Teacher", role: "Lecturer", start: "2018", end: "", notes: "" }] },
    ],
    ties: [
      { id: "ti1", a: "p7", b: "p8", type: "spouse", start: "2009-06" }, // a note can tell the app they divorced
      { id: "ti2", a: "p1", b: "p10", type: "spouse", start: "2012-" + day(9).slice(5) /* a wedding anniversary on Today */ },
      { id: "ti3", a: "p11", b: "p5", type: "parent" },
      { id: "ti4", a: "p12", b: "p5", type: "parent" },
      { id: "ti5", a: "p11", b: "p12", type: "spouse", start: "1968" },
    ],
    households: [
      { id: "hh1", members: ["p7", "p8"], place: "Topsfield", address: "12 Elm Street" },
      { id: "hh2", members: ["p1"], place: "Salem" },
    ],
    colls: [{ id: "c1", name: "Garden" }, { id: "c2", name: "Reading" }, { id: "c3", name: "Summer trip" }, { id: "c4", name: "Camping" }, { id: "c5", name: "Soccer" }, { id: "c6", name: "School" }],
    props: [
      { id: "pr1", status: "pending", kind: "add", date: t, item: { kind: "task", text: "Order seeds for the garden", date: t, sphere: P }, reason: "From your capture", confidence: 0.8, srcType: "quick", src: { name: "Capture" }, capture: "k1" },
      { id: "pr2", status: "pending", kind: "add", date: t, item: { kind: "event", text: "Dentist", date: day(3), time: "10:00", sphere: P }, reason: "From your capture", confidence: 0.9, srcType: "quick", src: { name: "Capture" } },
      { id: "pr5", status: "pending", kind: "add", date: t, item: { kind: "event", text: "Case Sweeper", date: t, time: "14:30", sphere: G }, reason: "From calendar “Gordon”", sphereWhy: ["calendar name", "wording like your other items"], calName: "Gordon", confidence: 0.6, srcType: "calendar", src: { name: "Calendar", link: "https://example.com/event" } },
      { id: "pr6", status: "pending", kind: "add", date: day(3), item: { kind: "task", text: "Return the original paintings (bring to breakfast if Alex is there)", date: day(3), due: day(3), sphere: P }, dueGuess: true, reason: "From an email from Priya Shah: “Re: Folder shared with you”", tagPeople: ["Priya Shah", "Alex"], quote: "I’d say that you could return the originals for now as I work through my next steps.", confidence: 0.6, srcType: "gmail", src: { name: "Gmail", link: "https://example.com/mail" } },
      // a change to something already there, from a capture (owner, 2026-12-12: Start the Day showed one as just "Capture"; src/reviewPeek.ts)
      { id: "pr7", status: "pending", kind: "upd", date: t, targetType: "person", targetId: "p1", upd: { target: "person", ref: "p1", field: "note", value: "Started a pottery class on Thursdays", confidence: 0.8 }, from: "", quote: "Sam started a pottery class on Thursdays", reason: "From your note", srcType: "journal", src: { name: "Capture" }, capture: "k3", created: now - 1800e3 },
      { id: "pr8", status: "pending", kind: "moveEv", date: t, targetId: "e4", newDate: day(10), newTime: "", cancel: false, reason: "From your capture", src: { name: "Capture" }, capture: "k3", created: now - 1800e3 },
      { id: "pr3", status: "rejected", kind: "add", date: day(-2), item: { kind: "task", text: "Something dismissed", date: day(-2), sphere: P } },
      { id: "pr4", status: "accepted", kind: "add", date: day(-2), item: { kind: "task", text: "Something confirmed", date: day(-2), sphere: P } },
      // three club events dismissed before (src/calSkip.ts learns the calendar from them)
      ...["Snack rota", "Field day setup", "Coaches call"].map((x, k) => ({ id: "prc" + k, status: "rejected", kind: "add", date: day(-3 - k * 7), calName: "Soccer club", item: { kind: "event", text: x, date: day(-3 - k * 7), sphere: P }, reason: "From calendar “Soccer club”" })),
    ],
    /* two quick captures for Library › Captures: one processed, one that failed (so Process Now and its swipe show) */
    caps: [
      { id: "k1", type: "quick", text: "Order seeds for the garden", title: "Order seeds", at: now - 3600e3, proc: { status: "ok", at: now - 3600e3, runs: 1 } },
      { id: "k3", type: "journal", src: { name: "Capture" }, text: "Long walk this morning. Ran into Sam at the library; Sam started a pottery class on Thursdays and loves it.\n\nWe pushed our hike back a day because of the rain forecast. Need to remember to bring the map this time, and maybe ask Priya if she wants to come along. The trail by the reservoir should be quiet that early.", at: now - 1800e3, proc: { status: "ok", at: now - 1800e3, runs: 1 } },
      { id: "k2", type: "quick", text: "Call the plumber about the kitchen tap on Monday", title: "Call the plumber", at: now - 600e3, proc: { status: "failed", at: now - 600e3, runs: 0, why: "the connection dropped" } },
    ],
    // two photos shared from the Photos app today (capture-in), waiting for the owner to say where they go
    imgs: photos(now).concat(["#7fb3d5", "#a9cf8f"].map((c, k): Data => ({ id: "im-sh" + k, data: "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="72"><rect width="96" height="72" fill="${c}"/></svg>`),
      parent: "", src: "Shared from iPhone", name: "", desc: "", people: [], w: 96, h: 72, at: t + "T08:00", taken: t + "T07:4" + k, created: now, place: "ask", batch: "sh1" }))
      // an import from Apple Photos (capture-in with import: true): seven photos over two days, waiting in the Inbox's Photos to sort
      .concat(([[0, "09:40", "#e8b86d", 300], [0, "09:55", "#d98c5f", 420], [0, "10:05", "#c97b84", 380], [0, "13:20", "#8e9fd1", 250], [-1, "11:00", "#9fc5a8", 200], [-1, "16:30", "#b3a2d6", 260], [-1, "", "#cccccc", 900]] as [number, string, string, number][])
        .map(([d, hm, c, kb], k): Data => ({ id: "im-imp" + k, data: "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="72"><rect width="96" height="72" fill="${c}"/></svg>`),
          parent: "", src: "Shared from iPhone", name: "", desc: "", people: [], w: 96, h: 72, at: day(d) + "T20:00", created: now, place: "ask", imp: true, bytes: kb * 1000,
          ...(hm ? { taken: day(d) + "T" + hm + ":00" } : { png: true }) })))),
    // a voice note recorded into "Weekend plans" (app.js › Voice notes): its audio, the transcript as heard and the cleaned-up text
    audio: [{ id: "au-demo1", title: "Tide pools and the weekend", at: day(-12) + "T09:14:00", created: now - 12 * 864e5, updated: now - 12 * 864e5, src: "app", status: "done", placed: "box",
      on: ["item:xm1"], pieces: [{ aid: "demo-tone.wav", n: 0, mime: "audio/wav", secs: 3, text: "So um Nora wants to see the tide pools again and uh we could go Saturday morning if the the tide is low enough." }],
      transcript: "So um Nora wants to see the tide pools again and uh we could go Saturday morning if the the tide is low enough.",
      clean: "Nora wants to see the tide pools again. We could go Saturday morning if the tide is low enough.", cleanBy: "ai", cleanAt: now - 12 * 864e5, cleanN: 1 }],
    // a restaurant kept as an organization before places existed: it becomes a place on load (src/places.ts orgsToPlaces)
    orgs: [{ id: "o1", name: "Gordon College", type: "College", created: now, place: "pl-gc" }, { id: "o2", name: "Pizza Barn", type: "Restaurant", note: "Thin crust, near the rotary.", created: now }],
    places: [
      { id: "pl-us", name: "United States", kind: "country", short: "US", created: now },
      { id: "pl-ma", name: "Massachusetts", kind: "region", short: "MA", parent: "pl-us", created: now },
      { id: "pl-dv", name: "Danvers", kind: "town", parent: "pl-ma", lat: 42.5751, lng: -70.9301, created: now },
      { id: "pl-bv", name: "Beverly", kind: "town", parent: "pl-ma", lat: 42.5584, lng: -70.88, created: now },
      { id: "pl-wh", name: "Wenham", kind: "town", parent: "pl-ma", lat: 42.6043, lng: -70.8912, created: now },
      { id: "pl-hg", name: "Harbor Grill", kind: "restaurant", parent: "pl-dv", address: "142 Water Street, Danvers, MA 01923", lat: 42.5718, lng: -70.9325, note: "Good booths in the back. Ask for the fish tacos.", people: ["p1"], created: now },
      { id: "pl-sm", name: "St. Mary's", kind: "church", parent: "pl-dv", address: "24 Conant Street, Danvers, MA", lat: 42.576, lng: -70.9318, created: now },
      { id: "pl-ep", name: "Endicott Park", kind: "park", parent: "pl-dv", lat: 42.5886, lng: -70.9655, created: now },
      { id: "pl-bw", name: "Bagel World", kind: "cafe", parent: "pl-dv", address: "9 Maple Street, Danvers, MA", lat: 42.5677, lng: -70.944, created: now },
      { id: "pl-lt", name: "Larcom Theatre", kind: "venue", parent: "pl-bv", address: "13 Wallis Street, Beverly, MA", lat: 42.5471, lng: -70.8779, created: now },
      { id: "pl-gc", name: "Gordon College", kind: "school", parent: "pl-wh", address: "255 Grapevine Road, Wenham, MA", lat: 42.5895, lng: -70.8215, created: now },
    ],
    events: [], views: [], drafts: [], meta: [{ id: "seed", v: 5 }, { id: "morning", days: demoRatings(), skip: {}, weeks: {} }, { id: "glossary", gdemo1: { term: "Double Bowl", kind: "place", heard: ["Double Bull"], note: "a restaurant", at: now } }],
  };
}

/* Rate the day answers on most of the last 150 days (a rough patch five weeks ago, a good run lately), for the Year page's
   "How It Went" tints. Yesterday and today are left unrated so Close the Day still has something to ask. */
function demoRatings(): Record<string, Data> {
  const out: Record<string, Data> = {}, W = ["good", "meh", "good", "great", "good", "meh", "good"];
  for (let n = 150; n >= 2; n--) {
    if (n % 9 === 4 || n % 13 === 0) continue;
    const rate = n >= 33 && n <= 40 ? (n % 3 ? "rough" : "meh") : n <= 12 ? (n % 4 ? "great" : "good") : W[n % 7];
    out[day(-n)] = { rate };
  }
  return out;
}

export function installDemo() {
  const store = new Map<string, Map<string, Data>>();
  const gone: { coll: string; id: string; data: Data; deleted_at: string }[] = [];
  for (const [c, rows] of Object.entries(seed())) store.set(c, new Map(rows.map((r) => [String(r.id), r])));
  const listeners = new Map<string, Set<(s: Snap) => void>>();
  const coll = (c: string) => { if (!store.has(c)) store.set(c, new Map()); return store.get(c)!; };
  const snap = (c: string): Snap => ({ docs: [...coll(c).entries()].map(([id, d]) => ({ id, exists: true, data: () => clone(d) })) });
  const emit = (c: string) => setTimeout(() => (listeners.get(c) || new Set()).forEach((cb) => cb(snap(c))), 20);
  const db = {
    collection(c: string) {
      return {
        onSnapshot(cb: (s: Snap) => void) {
          if (!listeners.has(c)) listeners.set(c, new Set());
          listeners.get(c)!.add(cb);
          setTimeout(() => cb(snap(c)), 30);
          return () => listeners.get(c)!.delete(cb);
        },
      };
    },
    doc(path: string) {
      const i = path.indexOf("/"), c = path.slice(0, i), id = path.slice(i + 1);
      return {
        async get(): Promise<Doc> { const d = coll(c).get(id); return { id, exists: !!d, data: () => clone(d || {}) }; },
        async set(obj: Data) { coll(c).set(id, clone(obj)); },
        async delete() { const d = coll(c).get(id); if (d) gone.unshift({ coll: c, id, data: clone(d), deleted_at: new Date().toISOString() }); coll(c).delete(id); emit(c); },
      };
    },
  };
  const trash = {
    async list() { return gone.slice(); },
    async restore(c: string, id: string) { const i = gone.findIndex((g) => g.coll === c && g.id === id); if (i < 0) return null; const [g] = gone.splice(i, 1); coll(c).set(id, g.data); emit(c); return clone(g.data); },
    async purgeOlder() {},
  };
  /* a scripted stand-in for the assistant, so the Ask sheet can be tried without the AI: it knows three requests */
  // deno-lint-ignore no-explicit-any
  const assistant = { async turn(body: { messages: any[] }) {
    await new Promise((r) => setTimeout(r, 300));
    const M = body.messages, last = M[M.length - 1];
    const firstUser = [...M].reverse().find((m) => m.role === "user" && m.content.some((b: { type: string }) => b.type === "text"));
    const q = String(firstUser?.content.find((b: { type: string }) => b.type === "text")?.text || "").replace(/^<context>[\s\S]*?<\/context>\s*/, "").toLowerCase();
    const result = last.content.find((b: { type: string }) => b.type === "tool_result");
    const call = (name: string, input: unknown) => ({ content: [{ type: "tool_use", id: "tu" + Date.now(), name, input }], stop_reason: "tool_use" });
    const say = (text: string) => ({ content: [{ type: "text", text }], stop_reason: "end_turn" });
    if (q.includes("overdue")) {
      if (!result) return call("search_items", { status: "overdue" });
      const d = JSON.parse(result.content).data; return say(`${d.total} tasks are overdue:\n` + d.items.map((i: { id: string }) => `[[item:${i.id}]]`).join("\n"));
    }
    if (q.includes("inbox")) {
      if (!result) return call("list_inbox", {});
      if (result.content.includes("proposals")) { const d = JSON.parse(result.content).data; return call("apply_changes", { summary: "Process the Inbox: confirm " + d.total, changes: d.proposals.map((p: { id: string }) => ({ command: "confirm_proposal", args: { id: p.id } })) }); }
      return say("Done. " + JSON.parse(result.content.startsWith("{") ? result.content : '{"summary":""}').summary);
    }
    if (q.includes("someday")) {
      if (!result) return call("set_task_list", { id: "t2", list: "someday" });
      return say("Moved it to Someday.");
    }
    return say("This is demo mode, so there is no AI. Try “What's overdue?”, “Process my inbox” or “Put the plumber task on someday”.");
  } };
  /* a scripted stand-in for the AI reading of a capture: a short line is one task it is sure about; a longer one is split
     into two pieces it is less sure of. Anything else gets the text back unchanged. */
  const read = (prompt: string) => {
    const all = (prompt.split("TEXT:\n")[1] || "").trim(), fix = all.match(/\n---\nThe owner looked at my first reading and says: (.*)/);
    const text = all.split("\n\n---\n")[0].trim(), words = text.split(/\s+/).filter(Boolean).length;
    /* a correction asking for N tasks: split the entry at its "and"s and commas, as the real AI would */
    const n = fix && ({ two: 2, three: 3, four: 4 } as Record<string, number>)[(fix[1].match(/\b(two|three|four)\s+tasks\b/i) || [])[1]?.toLowerCase() || ""];
    if (n) {
      const parts = text.split(/,\s*|\s+and also\s+|\s+and\s+/i).map((s) => s.trim()).filter(Boolean).slice(0, n);
      return { title: text.slice(0, 40), outputs: parts.map((s) => ({ kind: "task", text: s[0].toUpperCase() + s.slice(1), confidence: 0.9, date: null })) };
    }
    if (words <= 25) return { title: text.slice(0, 40), outputs: [{ kind: "task", text, confidence: 0.92, date: null }] };
    const half = text.split(/(?<=[.!?])\s+/);
    return { title: "Long capture", outputs: [{ kind: "task", text: half[0] || text, confidence: 0.6 }, { kind: "note", text: half[1] || "More", detail: half.slice(1).join(" "), confidence: 0.55 }] };
  };
  /* pictures: a mostly white one stands in for a page of text (a school flyer), anything else for a photo (src/readPictures.ts) */
  const FLYER = "Harbor School Winter Concert\n\nFriday, January 15 at 7:00 PM in the main auditorium. Doors open at 6:30 PM.\n\nPlease return the permission slip to Ms. Alvarez by January 8. Bring a dessert to share.\n\nQuestions? Call the school office at 978-555-0142.";
  const looksWhite = async (b?: Blob) => {
    if (!b) return false;
    const bmp = await createImageBitmap(b), cv = document.createElement("canvas");
    cv.width = cv.height = 24;
    const g = cv.getContext("2d")!;
    g.drawImage(bmp, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data;
    let white = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) white++;
    return white > 24 * 24 * 0.6;
  };
  const sample = Object.assign(async (prompt: string, o?: { images?: Blob[] }) => {
      if (prompt.startsWith("Copy out the text in this picture")) { await new Promise((r) => setTimeout(r, 500)); return { text: (await looksWhite(o?.images?.[0])) ? "[[print]]\n" + FLYER : "[[none]]" }; }
      return { text: (prompt.split("\n\n").pop() || "").trim() };
    },
    { json: async (prompt: string, o?: { images?: Blob[] }) => {
      if (prompt.startsWith("Look at this image")) { const page = await looksWhite(o?.images?.[0]); return { desc: page ? "A printed school flyer on white paper." : "A photo of a garden bed in the sun.", page, hand: false }; }
      if (prompt.startsWith("You tidy a transcript")) { // a voice note's clean-up (src/voice.ts › cleanPrompt): fillers out, a heading, a to-do
        const body = (prompt.split("<<<\n")[1] || "").split("\n>>>")[0];
        const tidy = body.replace(/\b(so |um,? |uh,? )/gi, "").replace(/\b(\w+) \1\b/gi, "$1").replace(/ and also /g, ". Also ").trim();
        const sent = tidy.split(/(?<=[.!?])\s+/).map((x) => x.charAt(0).toUpperCase() + x.slice(1));
        const todo = sent.filter((x) => /\bneed to\b/i.test(x)).map((x) => "- [ ] " + x.replace(/^.*?need to /i, "").replace(/^\w/, (c) => c.toUpperCase()));
        const text = (sent.length > 1 ? "## Walk with Sam\n\n" : "") + sent.filter((x) => !/\bneed to\b/i.test(x)).join(" ") + (todo.length ? "\n\n" + todo.join("\n") : "");
        return { text, title: prompt.includes('"title"') ? "Walk with Sam and the lease" : undefined };
      }
      if (prompt.includes("\nDESCRIPTION:\n")) { // filing a photo (src/imageTags.ts › imagePrompt): the existing tags its description names
        const body = prompt.split("\nDESCRIPTION:\n")[1] || "";
        const tags = ((prompt.split("\n").find((l) => l.startsWith("Existing tags: ")) || "").slice(15)).split(/;\s*/).map((x) => x.replace(/\s*[[(].*$/, "").trim()).filter((x) => x && x !== "(none)" && new RegExp("\\b" + x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(body));
        return { sphere: /garden|tomato|basil/i.test(body) ? "🏠 Personal" : null, tags };
      }
      if (prompt.includes("DOCUMENT:\n")) { // naming a document: a title from its first line, a summary from the next words
        const body = prompt.split("DOCUMENT:\n")[1] || "";
        const first = (body.split("\n").find((l) => l.trim()) || "").replace(/^#+\s*/, "").trim();
        // people and tags: the known names and tags the text says outright (src/docAi.ts keeps only what is worth asking about)
        const list = (label: string) => ((prompt.split("\n").find((l) => l.startsWith(label + ": ")) || "").slice(label.length + 2)).split(/;\s*/).map((x) => x.replace(/\s*([[(]|=).*$/, "").trim()).filter((x) => x && x !== "(none)");
        const says = (n: string) => new RegExp("\\b" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(body);
        const sphere = list("Spheres").map((x) => x.replace(/^"|"$/g, "")).find((s) => says(s.replace(/^\W+\s*/, "")));
        return { title: first.slice(0, 60) || "Saved document", summary: "A saved document: " + body.replace(/\s+/g, " ").trim().slice(0, 80) + ".",
          sphere: sphere || null, people: list("Known people").filter(says), tags: list("Existing tags").filter(says) };
      }
      if (prompt.includes('{"titles":[')) { // the note title sweep (src/library.ts): the first few words of each note, as a stand-in
        const notes = prompt.split("\n").filter((l) => l.startsWith('{"id":')).map((l) => JSON.parse(l) as { id: string; note: string });
        return { titles: notes.map((n) => ({ id: n.id, title: n.note.replace(/[.,;:].*$/s, "").split(/\s+/).slice(0, 6).join(" ") })) };
      }
      if (prompt.includes("\nTITLES:\n")) { // groupings (src/digest.ts): a stand-in that knows the orthodontist by three names
        await new Promise((r) => setTimeout(r, 1200));
        const hit = (prompt.split("\nTITLES:\n")[1] || "").split("\n").filter((l) => /ortho|braces/i.test(l)).map((l) => parseInt(l, 10));
        return { groups: hit.length > 1 ? [{ name: "Orthodontist", titles: hit }] : [] };
      }
      if (prompt.includes("\nREQUEST:\n")) { // Describe a View (src/lens.ts): a stand-in that knows a few plain words
        await new Promise((r) => setTimeout(r, 1200));
        const q = (prompt.split("\nREQUEST:\n")[1] || "").toLowerCase(), rules: Data[] = [], shown: string[] = [];
        for (const line of prompt.split("\n").filter((l) => /^- \w+ \(/.test(l))) {
          const f = line.slice(2).split(" ")[0];
          for (const m of line.matchAll(/"([^"]+)" ×\d+/g)) {
            const plain = m[1].replace(/^[^A-Za-z]+/, "").toLowerCase();
            if (!plain || !q.includes(plain)) continue;
            const hide = new RegExp("(leave out|hide|without|no) (the )?" + plain).test(q);
            rules.push({ f, o: hide ? "not" : "is", v: m[1] });
            if (!hide) shown.push(m[1].replace(/^[^A-Za-z]+/, ""));
          }
        }
        return {
          name: shown.length ? shown.slice(0, 2).join(" and ") : "Described View", rules, match: rules.filter((r) => r.o === "is").length > 1 ? "any" : "all",
          detail: /fold|condense|summar/.test(q) ? "digest" : /big things|highlights/.test(q) ? "highlights" : "all", span: /this year/.test(q) ? "year" : /lately|recent/.test(q) ? "90d" : "all",
          group: /by sphere/.test(q) ? "sphere" : "", scope: /open|owe/.test(q) ? "open" : "all", applies: /kids|children|colleagues/.test(q) ? "relationship" : /every/.test(q) ? "all" : "page",
        };
      }
      if (prompt.includes("TEXT:\n")) { // the real AI takes seconds
        await new Promise((r) => setTimeout(r, 2500));
        const out: Data = read(prompt), text = (prompt.split("TEXT:\n")[1] || "").split("\n\n---\n")[0];
        /* relationships (src/ties.ts): "Lisa and Dan finalized the divorce in March… she moved to Salem" */
        const m = text.match(/\b([A-Z][a-z]+(?: [A-Z][a-z]+)?) and ([A-Z][a-z]+(?: [A-Z][a-z]+)?)[^.]*divorce(?: in ([A-Z][a-z]+))?/);
        if (m) {
          const mon = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].indexOf(m[3] || "");
          out.ties = [{ person: m[1], other: m[2], relation: "ex-spouse", ended: "divorced", start: "", end: day(0).slice(0, 4) + (mon >= 0 ? "-" + String(mon + 1).padStart(2, "0") : "") }];
          const mv = text.match(/moved (?:back )?to ([A-Z][a-z]+)/);
          if (mv) out.facts = [{ name: m[1], born: "", died: "", lives: mv[1] }];
        }
        /* updates to records the owner has (src/updates.ts): a new job, a new email, a task that's done */
        const ups: Data[] = [];
        const job = text.match(/\b([A-Z][a-z]+ [A-Z][a-z]+) (?:started|is starting|now works|got a job) (?:at|with) ([A-Z][\w&]*(?: [A-Z][\w&]*)*)(?: as (?:a |an |the )?([a-z][a-z ]*[a-z]))?/);
        if (job) ups.push({ target: "person", ref: job[1], field: "job", value: job[2], role: job[3] ? job[3].replace(/\b\w/g, (c) => c.toUpperCase()) : "", quote: job[0], confidence: 0.85 });
        const em = text.match(/\b([A-Z][a-z]+(?: [A-Z][a-z]+)?)[’']s new email is (\S+@\S+?)[.,]?(?:\s|$)/);
        if (em) ups.push({ target: "person", ref: em[1].includes(" ") ? em[1] : ({ Sam: "Sam Rivera", Priya: "Priya Shah", Kate: "Kate Hale" } as Record<string, string>)[em[1]] || em[1], field: "email", value: em[2], quote: em[0], confidence: 0.9 });
        if (/\b(came|fixed|finished|took care of)\b/i.test(text)) {
          const tasks = (prompt.split("Open tasks (id|due|title):\n")[1] || "").split("\nExisting tags")[0].split("\n").filter((l) => l.includes("|"));
          for (const l of tasks) {
            const [id, , title] = l.split("|");
            if ((title.toLowerCase().match(/[a-z]{6,}/g) || []).some((w) => text.toLowerCase().includes(w))) { ups.push({ target: "task", ref: id, field: "done", quote: text.slice(0, 60), confidence: 0.8 }); break; }
          }
        }
        if (ups.length) { out.updates = ups; if (!/\b(need to|have to|must|should|remember to)\b/i.test(text)) out.outputs = []; }
        return out;
      }
      return null;
    }, limits: async () => ({ images: true }) });
  /* a stand-in for Gmail: one email forwarded to the owner's +capture address (src/inbound.ts); the regular pull finds nothing */
  const mcp = {
    async listTools() { return { servers: [{ server: "Gmail" }, { server: "Google Calendar" }] }; },
    async describeTool() { return null; },
    async callTool(server: string, tool: string, input: Data) {
      /* a stand-in Google Calendar for Set Up the Day (src/calMatch.ts): today's choir rehearsal under another title, the Case Sweeper
         proposal's own event under another title, and one event that is really new; only the last should reach the Inbox */
      if (server === "Google Calendar" && tool === "list_calendars") return { payload: { calendars: [{ id: "fam", summary: "Family" }, { id: "sam", summary: "Sam" }, { id: "club", summary: "Soccer club" }, { id: "me@example.com", summary: "me@example.com", primary: true }] } };
      if (server === "Google Calendar" && tool === "list_events") {
        const d = String(input.startTime || "").slice(0, 10);
        if (d !== day(0)) return { payload: { events: [] } };
        const at = (h: string) => ({ dateTime: new Date(`${d}T${h}:00`).toISOString() });
        /* src/calSkip.ts: Sam's own calendar isn't the owner's, and the club calendar is one he always dismisses: both come in marked
           "won't add"; so does a family event he declined */
        if (input.calendarId === "sam") return { payload: { events: [{ summary: "Sam: Book club", status: "confirmed", start: at("19:30"), end: at("21:00"), htmlLink: "https://example.com/sam-book" }] } };
        /* his own (primary) calendar, titled with his address by Google: read as "My Calendar"; an invitation he accepted is added */
        if (input.calendarId === "me@example.com") return { payload: { events: [{ summary: "Catch up with Robin", status: "confirmed", start: at("13:30"), end: at("14:00"), htmlLink: "https://example.com/robin", organizer: { name: "", email: "robin@example.org", self: false }, attendees: [{ email: "robin@example.org", responseStatus: "accepted" }, { email: "me@example.com", self: true, responseStatus: "accepted" }] }] } };
        if (input.calendarId === "club") return { payload: { events: [{ summary: "U12 board meeting", status: "confirmed", start: at("18:00"), end: at("19:00"), htmlLink: "https://example.com/club", location: "Danvers Indoor Sports, 150 Andover St, Danvers, MA" }] } };
        return { payload: { events: [
          { summary: "Me: Sing with the choir", status: "confirmed", start: at("19:00"), end: at("21:00"), htmlLink: "https://example.com/choir", location: "St. Mary's, 24 Conant Street, Danvers, MA" },
          { summary: "Gordon sweep meeting", status: "confirmed", start: at("16:00"), end: at("17:00"), htmlLink: "https://example.com/event" },
          { summary: "Pick up the dry cleaning", status: "confirmed", start: at("17:00"), end: at("17:30"), htmlLink: "https://example.com/cleaning" },
          { summary: "Neighborhood potluck", status: "confirmed", start: at("12:00"), end: at("13:00"), htmlLink: "https://example.com/potluck", attendees: [{ email: "host@example.com" }, { email: "me@example.com", self: true, responseStatus: "declined" }] },
        ] } };
      }
      if (server === "Gmail" && tool === "search_messages" && String(input.q || "").startsWith("deliveredto:"))
        return { payload: { messages: [{ id: "demo-fwd-1", threadId: "t1", from: "Owner", subject: "Fwd: Soccer schedule", date: "", snippet: "",
          body: "Add the Saturday game to my calendar.\n\n---------- Forwarded message ---------\nFrom: Coach Dana\nDate: Fri, Dec 4, 2026\nSubject: Soccer schedule\nTo: Parents\n\nThe game is Saturday at 10 at Pingree Field." }] } };
      /* whole threads (src/mailSweep.ts): one real exchange the owner answered and archived, one automated notice */
      if (server === "Gmail" && tool === "list_threads") return { payload: { threads: [{ id: "dt1", historyId: "101" }, { id: "dt2", historyId: "55" }], nextPageToken: "" } };
      if (server === "Gmail" && tool === "get_threads") {
        const at = (n: number, h: number) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, 0, 0, 0); return d.toUTCString(); };
        const T: Record<string, unknown> = {
          dt1: { id: "dt1", historyId: "101", messages: [
            { id: "m1", from: "Priya Shah <priya@example.com>", to: "me@example.com", date: at(2, 9), subject: "Garden club website", labelIds: ["CATEGORY_PERSONAL"], body: "Good news: the garden club voted to go ahead with the new website, and they want it live before the spring sale. Can you send me the photos from the autumn show by Friday?" },
            { id: "m2", from: "Me <me@example.com>", to: "priya@example.com", date: at(2, 11), subject: "Re: Garden club website", labelIds: ["SENT"], body: "That's great news! I'll send the photos Thursday.\n\nOn Tue, Priya Shah wrote:\n> Good news" },
          ] },
          dt2: { id: "dt2", historyId: "55", messages: [{ id: "m3", from: "Shop <no-reply@shop.example.com>", date: at(1, 8), subject: "Your order has shipped", labelIds: ["CATEGORY_UPDATES"], body: "Your order has shipped." }] },
        };
        return { payload: { threads: (Array.isArray(input.ids) ? input.ids : []).map((id) => T[String(id)]).filter(Boolean) } };
      }
      if (server === "Gmail") return { payload: { messages: [] } };
      throw { code: "server_not_connected", message: "demo" };
    },
  };
  /* voice notes in the demo: audio is kept in memory, and "transcription" returns made-up talk after a moment. Only the audio half of
     assets is offered, so images still keep their small copies inline as before. */
  const blobs = new Map<string, Blob>();
  const tone = () => { const r = 8000, s = new Float32Array(r * 3); for (let i = 0; i < s.length; i++) s[i] = 0.2 * Math.sin((2 * Math.PI * 220 * i) / r) * Math.min(1, (s.length - i) / 800); return new Blob([wav(s, r) as BlobPart], { type: "audio/wav" }); };
  const assets = {
    async uploadAudio(blob: Blob, ext: string) { const id = "demo-" + Math.random().toString(36).slice(2, 10) + "." + ext; blobs.set(id, blob); return { id }; },
    async uploadFile(file: File) { const id = "demo-" + Math.random().toString(36).slice(2, 10) + ((file.name.match(/\.[A-Za-z0-9]{1,8}$/) || [""])[0].toLowerCase()); blobs.set(id, file); return { id }; },
    async url(id: string) { const b = blobs.get(id) || (id === "demo-tone.wav" ? tone() : null); return b ? URL.createObjectURL(b) : ""; },
    async read(id: string) { const b = blobs.get(id); if (!b) throw new Error("missing"); return b; },
    async delete(id: string) { blobs.delete(id); },
  };
  let said = 0;
  const TALK = [
    "So um I walked over to Cabot Street this morning with Sam and uh we talked about the lease renewal and and Sam thinks we should ask for two years.",
    "Also I need to call Priya about the hike on Saturday and uh bring the map this time.",
  ];
  (window as unknown as Record<string, unknown>).tabulaTranscribe = async () => { await new Promise((r) => setTimeout(r, 700)); return { ok: true, text: TALK[said++ % TALK.length] }; };
  const caps: Record<string, unknown> = { db, trash, assistant, sample, assets, downloads: null, dictation: null, mcp };
  const w = window as unknown as Record<string, unknown>;
  const wrapped = instrument(caps); // tap feedback and progress count the demo's saves and AI too (src/busy.ts)
  w.claude = { use: async (n: string) => wrapped[n] ?? null };
  /* a stand-in for the `places` function (OpenStreetMap, no Google key): a few places around Danvers. Search matches words; nearby
     lists what is within 300 m of the point; a dropped pin is a street address in Danvers. */
  const PL_FIX = [
    { name: "Harbor Grill", kind: "restaurant", address: "142 Water Street, Danvers, MA 01923", lat: 42.5718, lng: -70.9325, town: "Danvers", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", osm: "n101" },
    { name: "Danvers Square Café", kind: "cafe", address: "5 High Street, Danvers, MA", lat: 42.5729, lng: -70.9335, town: "Danvers", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", osm: "n102" },
    { name: "Pizza Barn", kind: "restaurant", address: "60 Andover Street, Danvers, MA", lat: 42.5612, lng: -70.9719, town: "Danvers", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", osm: "n103" },
    { name: "Double Bowl", kind: "restaurant", address: "200 Cabot Street, Beverly, MA", lat: 42.5486, lng: -70.8806, town: "Beverly", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", osm: "n104" },
    { name: "Salem", kind: "town", lat: 42.5195, lng: -70.8967, town: "Salem", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", osm: "r105" },
    { name: "Danvers", kind: "town", lat: 42.5751, lng: -70.9301, town: "Danvers", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US", osm: "r106" },
  ];
  const plDist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => Math.hypot((a.lat - b.lat) * 111000, (a.lng - b.lng) * 82000);
  w.tabulaPlacesApi = async (b: { op: string; q?: string; lat?: number; lng?: number }) => {
    await new Promise((r) => setTimeout(r, 250));
    const at = typeof b.lat === "number" && typeof b.lng === "number" ? { lat: b.lat, lng: b.lng } : null;
    if (b.op === "status") return { ok: true, google: false };
    if (b.op === "search") {
      const words = String(b.q || "").toLowerCase().split(/[\s,]+/).filter((x) => x.length > 1);
      const hits = PL_FIX.filter((f) => words.length && words.every((x) => (f.name + " " + (f.address || "") + " " + f.town).toLowerCase().includes(x)));
      return { ok: true, via: "osm", results: hits.map((f) => ({ ...f, ...(at ? { dist: Math.round(plDist(at, f)) } : {}) })) };
    }
    if (!at) return { ok: false, reason: "no_point" };
    if (b.op === "nearby") return { ok: true, via: "osm", results: PL_FIX.filter((f) => f.kind !== "town").map((f) => ({ ...f, dist: Math.round(plDist(at, f)) })).filter((f) => f.dist < 300).sort((x, y) => x.dist - y.dist) };
    return { ok: true, via: "osm", results: [{ name: "12 Elm Street", kind: "other", address: "12 Elm Street, Danvers, MA 01923", lat: at.lat, lng: at.lng, town: "Danvers", state: "Massachusetts", stateShort: "MA", country: "United States", countryCode: "US" }] };
  };
  /* a stand-in for the `fetch-doc` function: example.com has a small article, anything else is not found */
  w.tabulaFetchDoc = async (url: string) => {
    if (!/^https:\/\/(www\.)?example\.com(\/|$)/.test(url)) return { ok: false, reason: "status_404" };
    if (/garden/.test(url)) // a page that names a known person and an existing tag: the Inbox gets a suggestion for it
      return { ok: true, finalUrl: url, contentType: "text/html; charset=utf-8", text: "<html><head><title>Untitled</title></head><body><article><h1>Raised bed plan</h1><p>Sam Rivera drew up this garden plan: three raised beds along the fence, tomatoes and basil in the sunniest one.</p></article></body></html>" };
    return { ok: true, finalUrl: url, contentType: "text/html; charset=utf-8", text: "<html><head><title>Budget plan 2027 | Example</title></head><body><nav>Home About</nav><article><h1>Budget plan 2027</h1><p>The plan holds spending flat while adding two hires.</p><ul><li>Hiring: two roles</li><li>Travel: cut by a fifth</li></ul></article><footer>Contact us</footer></body></html>" };
  };
  /* a stand-in for the `google` function's Drive read: a Doc with a name and text, a folder with a name only, one id that Drive can't find */
  w.tabulaDriveDoc = async (id: string) => {
    if (id.startsWith("1NotFound")) return { ok: false, reason: "not_found" };
    if (id.startsWith("1Folder")) return { ok: true, name: "Project files", contentType: "application/vnd.google-apps.folder" };
    return { ok: true, name: "Trip plan", contentType: "text/plain", text: "Trip plan\n\nLeave Friday morning.\nBook the hotel by Monday.\n" };
  };
  /* a stand-in for keeping a file in Drive: any file works, except one with "nodrive" in its name, which fails */
  w.tabulaDriveUpload = async (f: File) => {
    if (/nodrive/i.test(f.name)) return { ok: false, reason: "not_connected" };
    const id = "1Demo" + btoa(f.name).replace(/[^A-Za-z0-9]/g, "").padEnd(24, "x").slice(0, 28);
    return { ok: true, fileId: id, name: f.name, link: "https://drive.google.com/file/d/" + id + "/view" };
  };
  // the Google connection, signed in as a made-up address, so the forwarding address and forwarded mail can be tried
  w.tabulaGoogle = { status: async () => ({ connected: true, email: ["owner", "example.com"].join("@") }), connect: async () => {}, disconnect: async () => {} };
  w.tabulaDemo = true;
}
