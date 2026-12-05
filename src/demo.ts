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

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const ymd = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };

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
      // Sam's story for the person timeline: coming up, the past, a fuzzy date, and a note that names Sam without a link
      { id: "e4", kind: "event", text: "Hike with Sam", date: day(9), time: "08:00", sphere: P, people: ["p1"], events: [], colls: [], created: now },
      { id: "e5", kind: "event", text: "Dinner at Sam's", date: day(-61), time: "18:30", sphere: P, people: ["p1"], events: [], colls: [], created: now },
      { id: "n3", kind: "note", text: "Book ideas", detail: "Sam recommended The Overstory.", date: day(-20), sphere: P, people: [], events: [], colls: [], created: now },
      { id: "n4", kind: "note", text: "How Sam and I met", detail: "At the Asbury Grove summer retreat.", date: "2016-07-01", datePrec: "year", sphere: P, people: ["p1"], events: [], colls: [], created: now },
      { id: "n2", kind: "note", text: "A quiet morning walk", detail: "Walked to the pond before anyone was up. I want more mornings like this.", date: day(-1), sphere: P, people: [], events: [], colls: [], created: now, journal: true },
    ],
    people: [
      { id: "p1", name: "Sam Rivera", first: "Sam", last: "Rivera", rel: "friend", area: "Friends", orgs: [{ id: "po2", org: null, name: "Northshore Library", rel: "Employee", role: "Librarian", start: "2019", end: "2023-08-31", notes: "" }] },
      { id: "p2", name: "Priya Shah", first: "Priya", last: "Shah", rel: "colleague", company: "Gordon College", org: "o1", area: "Gordon College", orgs: [{ id: "po1", org: "o1", name: "Gordon College", rel: "Employee", role: "Professor", start: "2015", end: "", notes: "" }] },
      { id: "p3", name: "Jordan Lee", first: "Jordan", last: "Lee", ignored: true },
    ],
    colls: [{ id: "c1", name: "Garden" }, { id: "c2", name: "Reading" }, { id: "c3", name: "Summer trip" }, { id: "c4", name: "Camping" }],
    props: [
      { id: "pr1", status: "pending", kind: "add", date: t, item: { kind: "task", text: "Order seeds for the garden", date: t, sphere: P }, reason: "From your capture", confidence: 0.8, srcType: "quick", src: { name: "Capture" }, capture: "k1" },
      { id: "pr2", status: "pending", kind: "add", date: t, item: { kind: "event", text: "Dentist", date: day(3), time: "10:00", sphere: P }, reason: "From your capture", confidence: 0.9, srcType: "quick", src: { name: "Capture" } },
      { id: "pr5", status: "pending", kind: "add", date: t, item: { kind: "event", text: "Case Sweeper", date: t, time: "14:30", sphere: G }, reason: "From calendar “Gordon”", sphereWhy: ["calendar name", "wording like your other items"], calName: "Gordon", confidence: 0.6, srcType: "calendar", src: { name: "Calendar", link: "https://example.com/event" } },
      { id: "pr6", status: "pending", kind: "add", date: day(3), item: { kind: "task", text: "Return the original paintings (bring to breakfast if Alex is there)", date: day(3), due: day(3), sphere: P }, dueGuess: true, reason: "From an email from Priya Shah: “Re: Folder shared with you”", tagPeople: ["Priya Shah", "Alex"], quote: "I’d say that you could return the originals for now as I work through my next steps.", confidence: 0.6, srcType: "gmail", src: { name: "Gmail", link: "https://example.com/mail" } },
      { id: "pr3", status: "rejected", kind: "add", date: day(-2), item: { kind: "task", text: "Something dismissed", date: day(-2), sphere: P } },
      { id: "pr4", status: "accepted", kind: "add", date: day(-2), item: { kind: "task", text: "Something confirmed", date: day(-2), sphere: P } },
    ],
    /* two quick captures for Library › Captures: one processed, one that failed (so Process Now and its swipe show) */
    caps: [
      { id: "k1", type: "quick", text: "Order seeds for the garden", title: "Order seeds", at: now - 3600e3, proc: { status: "ok", at: now - 3600e3, runs: 1 } },
      { id: "k2", type: "quick", text: "Call the plumber about the kitchen tap on Monday", title: "Call the plumber", at: now - 600e3, proc: { status: "failed", at: now - 600e3, runs: 0, why: "the connection dropped" } },
    ],
    imgs: [], orgs: [{ id: "o1", name: "Gordon College", type: "College", created: now }], events: [], views: [], drafts: [], meta: [{ id: "seed", v: 5 }],
  };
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
    const text = (prompt.split("TEXT:\n")[1] || "").trim(), words = text.split(/\s+/).filter(Boolean).length;
    if (words <= 25) return { title: text.slice(0, 40), outputs: [{ kind: "task", text, confidence: 0.92, date: null }] };
    const half = text.split(/(?<=[.!?])\s+/);
    return { title: "Long capture", outputs: [{ kind: "task", text: half[0] || text, confidence: 0.6 }, { kind: "note", text: half[1] || "More", detail: half.slice(1).join(" "), confidence: 0.55 }] };
  };
  const sample = Object.assign(async (prompt: string) => ({ text: (prompt.split("\n\n").pop() || "").trim() }),
    { json: async (prompt: string) => {
      if (prompt.includes("DOCUMENT:\n")) { // naming a document: a title from its first line, a summary from the next words
        const body = prompt.split("DOCUMENT:\n")[1] || "";
        const first = (body.split("\n").find((l) => l.trim()) || "").replace(/^#+\s*/, "").trim();
        return { title: first.slice(0, 60) || "Saved document", summary: "A saved document: " + body.replace(/\s+/g, " ").trim().slice(0, 80) + "." };
      }
      if (prompt.includes("TEXT:\n")) { await new Promise((r) => setTimeout(r, 2500)); return read(prompt); } // the real AI takes seconds
      return null;
    }, limits: async () => ({ images: false }) });
  const caps: Record<string, unknown> = { db, trash, assistant, sample, assets: null, downloads: null, dictation: null, mcp: null };
  const w = window as unknown as Record<string, unknown>;
  const wrapped = instrument(caps); // tap feedback and progress count the demo's saves and AI too (src/busy.ts)
  w.claude = { use: async (n: string) => wrapped[n] ?? null };
  /* a stand-in for the `fetch-doc` function: example.com has a small article, anything else is not found */
  w.tabulaFetchDoc = async (url: string) => {
    if (!/^https:\/\/(www\.)?example\.com(\/|$)/.test(url)) return { ok: false, reason: "status_404" };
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
  w.tabulaDemo = true;
}
