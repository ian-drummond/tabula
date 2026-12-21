import { describe, it, expect, beforeEach } from "vitest";
import { COMMANDS, exec, undo, preview, tools, byId, type Bridge } from "./commands";
import { buildCatalog } from "./tags";

const T = "2026-12-01";
function fakeApp(): Bridge {
  const S: Record<string, unknown> & { items: Record<string, unknown>[]; people: unknown[]; colls: unknown[]; props: Record<string, unknown>[] } = {
    items: [
      { id: "a", kind: "task", text: "Call the plumber", date: "2026-11-28", status: "open", sphere: "🏠 Personal", people: [], colls: [], history: ["2026-11-27"] },
      { id: "b", kind: "task", text: "Budget review", date: T, status: "open", sphere: "💼 Veracross", people: [], colls: [] },
      { id: "c", kind: "event", text: "Dentist", date: T, time: "10:00", people: [], colls: [] },
    ],
    people: [], colls: [], props: [],
  };
  const saved: string[] = [];
  const app: Bridge = {
    S, saved, today: () => T, tday: (i: { date: string }) => i.date, V: () => S.items, itemById: (id: string) => S.items.find((i) => i.id === id),
    isOpen: (i: { kind: string; status?: string }) => i.kind === "task" && (i.status || "open") === "open", listOf: (i: { kind: string; list?: string }) => (i.kind === "task" ? i.list || "next" : ""),
    carriedN: (i: { history?: unknown[] }) => (i.history || []).length, sphName: (s: string) => String(s).replace(/^\S+\s/, ""), shortDate: (d: string) => d,
    matches: (i: { text: string }, _f: unknown, q: string) => i.text.toLowerCase().includes(q.toLowerCase()),
    saveItem: async (it: { id: string }) => { saved.push(it.id); if (!S.items.some((x) => x.id === it.id)) S.items.push(it); }, save: async (_c: string, o: { id: string }) => { saved.push(o.id); }, del: async () => {},
    upsertLocal: (c: string, o: { id: string }) => { const a = S[c] as { id: string }[]; const i = a.findIndex((x) => x.id === o.id); if (i < 0) a.push(o); else a[i] = o; },
    render: () => {}, completeTask: async (it: { status: string }) => { it.status = "done"; },
    setList: (it: { list?: string }, v: string) => { it.list = v; }, uid: (p: string) => p + "1", SPHERES: ["🏠 Personal", "💼 Veracross"], DEFAULT_SPHERE: "🏠 Personal",
  };
  return app;
}

describe("commands", () => {
  let app: Bridge;
  beforeEach(() => { app = fakeApp(); });

  it("opens a page on a named lens, and keeps a described one as a saved lens", async () => {
    const opened: unknown[] = [];
    Object.assign(app, { lensFields: () => ["coll", "sphere"], lensOpen: (...x: unknown[]) => opened.push(x) });
    Object.assign(app.S, { views: [], people: [{ id: "p1", name: "Jen" }] });
    const r1 = await exec("set_page_lens", { page_kind: "person", page_id: "p1", lens: "highlights" }, app);
    expect(r1.summary).toBe("Showing Jen through Highlights");
    expect((opened[0] as [string, string, { id: string }])[2].id).toBe("highlights");
    await exec("set_page_lens", { page_kind: "person", page_id: "p1", name: "By Sphere Lately", span: "90d", group: "sphere", detail: "digest", rules: [{ f: "sphere", o: "not", v: "Work" }, { f: "nope", o: "is", v: "x" }], keep: "relationship", relationship: "Spouse", open_on_it: true }, app);
    expect((app.S.views as unknown[])[0]).toEqual({ id: "v1", order: 0, lens: { name: "By Sphere Lately", pageKind: "person", def: true, where: { f: "rel", v: "Spouse" }, spec: { span: "90d", detail: "digest", group: "sphere", mode: "timeline", adv: { m: "all", c: [{ f: "sphere", o: "not", v: "Work" }] } } } });
    await expect(exec("set_page_lens", { page_kind: "person", page_id: "p1", lens: "zebra" }, app)).rejects.toThrow(/No lens called zebra/);
  });

  it("every command has a name, a description and an object schema the API accepts", () => {
    for (const c of COMMANDS) { expect(c.id).toMatch(/^[a-z_]+$/); expect(c.description.length).toBeGreaterThan(10); expect(c.input.type).toBe("object"); }
    expect(tools().length).toBe(COMMANDS.length);
  });

  it("makes a task due within a week or a month, and sets how long it takes, with Undo", async () => {
    let r = await exec("set_due_period", { id: "b", period: "week", date: "2026-12-03" }, app);
    const b = app.itemById("b");
    expect(b).toMatchObject({ due: "2026-11-29", dueKind: "week" });
    expect(r.summary).toContain("is due this week");
    r = await exec("set_due_period", { id: "b", period: "month", date: "2027-01-20" }, app);
    expect(b).toMatchObject({ due: "2027-01-01", dueKind: "month", monthly: true });
    expect(r.summary).toContain("is due in January 2027");
    r = await exec("set_duration", { id: "b", minutes: 90 }, app);
    expect(b.minutes).toBe(90);
    expect(r.summary).toContain("takes 1h30");
    expect(r.undoable).toBe(true);
    await undo(app);
    expect(app.itemById("b").minutes).toBeUndefined();
  });

  it("finds overdue tasks", async () => {
    const r = await exec("search_items", { status: "overdue" }, app);
    expect((r.data as { items: { id: string }[] }).items.map((i) => i.id)).toEqual(["a"]);
    expect(r.undoable).toBe(false);
  });

  it("searches by tag (a sphere by name, or a whole branch) and reports items' tags", async () => {
    app.tagCat = () => buildCatalog({ spheres: app.SPHERES, colls: [], defaultSphere: app.DEFAULT_SPHERE });
    const ids = async (tag: string) => ((await exec("search_items", { tag }, app)).data as { items: { id: string }[] }).items.map((i) => i.id).sort();
    expect(await ids("Veracross")).toEqual(["b"]);
    expect(await ids("Spheres")).toEqual(["a", "b", "c"]); // the branch includes every sphere; c defaults to Personal
    const r = await exec("search_items", { tag: "Veracross" }, app);
    expect((r.data as { items: { tags: string[] }[] }).items[0].tags).toEqual(["Veracross"]);
    await expect(exec("search_items", { tag: "Nope" }, app)).rejects.toThrow("No tag named Nope");
  });

  it("completes a task, and Undo puts it back", async () => {
    const r = await exec("complete_task", { id: "a" }, app);
    expect(r.undoable).toBe(true);
    expect(app.itemById("a").status).toBe("done");
    await undo(app);
    expect(app.itemById("a").status).toBe("open");
  });

  it("undoes an item it created by removing it", async () => {
    await exec("create_item", { kind: "task", text: "Buy stamps" }, app);
    expect(app.itemById("i1")).toBeTruthy();
    await undo(app);
    expect(app.itemById("i1")).toBeFalsy();
  });

  it("adds a document from a link, and never twice for the same file", async () => {
    const url = "https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit?usp=sharing";
    const r = await exec("add_document", { url }, app);
    expect(app.itemById("i1")).toMatchObject({ kind: "document", text: "Untitled Google Doc", doc: { provider: "gdrive", fileId: "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789" } });
    expect(r.data).toMatchObject({ kind: "document", link: "https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit", source: "Google Doc" });
    // the same file by another address is not added again
    const again = await exec("add_document", { url: "https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789" }, app);
    expect(again.summary).toContain("Already saved");
    expect(app.S.items.filter((i: { kind: string }) => i.kind === "document").length).toBe(1);
    await expect(exec("add_document", { url: "not a link" }, app)).rejects.toThrow("web address");
    expect((await exec("search_items", { kind: "document" }, app)).data).toMatchObject({ total: 1 });
  });

  it("reads a document's text after adding it, and again on request", async () => {
    const reads: string[] = [];
    app.readDocument = async (it: { id: string; detail?: string }) => { reads.push(it.id); it.detail = "Saved text here."; return { status: "ok", words: 3, edited: false }; };
    const r = await exec("add_document", { url: "https://example.com/report", title: "Report" }, app);
    expect(r.summary).toContain("3 words saved");
    expect(app.itemById("i1")).toMatchObject({ detail: "Saved text here." });
    const again = await exec("refresh_document", { id: "i1" }, app);
    expect(again.summary).toContain("3 words saved");
    expect(reads).toEqual(["i1", "i1"]);
    app.readDocument = async () => ({ status: "failed", words: 0, note: "The page wasn't found (404)." });
    expect((await exec("refresh_document", { id: "i1" }, app)).summary).toContain("404");
    await expect(exec("refresh_document", { id: "nope" }, app)).rejects.toThrow("No item");
  });

  it("summarizes a document, naming it only when its title says nothing", async () => {
    app.aiDocument = async (it: { text: string; doc: Record<string, unknown> }) => { it.doc.summary = "A short summary."; return { titled: false, summarized: true }; };
    await exec("add_document", { url: "https://example.com/report", title: "Report" }, app);
    const r = await exec("summarize_document", { id: "i1" }, app);
    expect(r.summary).toContain("Summarized");
    expect(r.data).toMatchObject({ summary: "A short summary." });
    app.aiDocument = async () => ({ titled: false, summarized: false, why: "There is no saved text to read." });
    await expect(exec("summarize_document", { id: "i1" }, app)).rejects.toThrow("no saved text");
    await expect(exec("summarize_document", { id: "a" }, app)).rejects.toThrow("not a document");
  });

  it("refuses to read an item that is not a document", async () => {
    app.readDocument = async () => ({ status: "ok", words: 1 });
    await expect(exec("refresh_document", { id: "a" }, app)).rejects.toThrow("not a document");
  });

  it("Undo removes a document it added", async () => {
    await exec("add_document", { url: "https://example.com/report", title: "Report" }, app);
    expect(app.itemById("i1")).toMatchObject({ kind: "document", text: "Report", doc: { provider: "web" } });
    await undo(app);
    expect(app.itemById("i1")).toBeFalsy();
  });

  it("lists what a change will touch, for the preview card", () => {
    expect(preview("complete_task", { id: "b" }, app).lines).toEqual(["Budget review"]);
    expect(preview("apply_changes", { changes: [{ command: "move_task", args: { id: "b", date: "2026-12-05" } }] }, app).lines[0]).toContain("Budget review");
  });

  it("applies several changes and lists them in the preview", async () => {
    const args = { summary: "Tidy up", changes: [{ command: "set_task_list", args: { id: "a", list: "someday" } }, { command: "complete_task", args: { id: "b" } }, { command: "search_items", args: {} }] };
    expect(preview("apply_changes", args, app).lines.length).toBe(3);
    const r = await exec("apply_changes", args, app);
    expect((r.data as { done: string[]; failed: string[] }).done.length).toBe(2);
    expect((r.data as { failed: string[] }).failed.length).toBe(1);
    expect(byId("apply_changes")?.kind).toBe("risky");
  });

  it("makes a link Key or Mentioned, only between linked things", async () => {
    const calls: unknown[][] = [];
    app.setLinkKind = async (...a: unknown[]) => { calls.push(a); };
    app.isLinked = (x: { id: string }, y: { id: string }) => x.id === "a" && y.id === "b";
    await exec("set_link_strength", { id: "a", other: "b", strength: "mentioned" }, app);
    expect((calls[0] as [{ id: string }, string, string]).slice(1)).toEqual(["b", "mention"]);
    await expect(exec("set_link_strength", { id: "b", other: "a", strength: "key" }, app)).rejects.toThrow(/not linked/);
  });

  it("links two items, and merges one task into another with the proposed title unless told otherwise", async () => {
    const linked: string[][] = [], merged: unknown[][] = [];
    app.linkItems = async (x: { id: string }, y: { id: string }) => { linked.push([x.id, y.id]); };
    app.mergeProposal = () => ({ title: "Budget review (plumber)", detail: "", day: "2026-11-28", sphere: "💼 Veracross", star: false });
    app.mergeTasksInto = async (...a: unknown[]) => { merged.push(a); };
    await exec("link_items", { a: "a", b: "b" }, app);
    expect(linked).toEqual([["a", "b"]]);
    expect(byId("merge_tasks")?.kind).toBe("risky");
    expect(preview("merge_tasks", { keep_id: "b", drop_id: "a" }, app).lines).toEqual(["Budget review", "Call the plumber"]);
    await exec("merge_tasks", { keep_id: "b", drop_id: "a", date: "2026-12-03" }, app);
    const [keep, drop, v, o] = merged[0] as [{ id: string }, { id: string }, { title: string; day: string }, { quiet: boolean }];
    expect([keep.id, drop.id, v.title, v.day, o.quiet]).toEqual(["b", "a", "Budget review (plumber)", "2026-12-03", true]);
    await expect(exec("merge_tasks", { keep_id: "b", drop_id: "b" }, app)).rejects.toThrow();
    await expect(exec("merge_tasks", { keep_id: "b", drop_id: "c" }, app)).rejects.toThrow(/not a task/);
  });

  it("stays within the assistant function's limit of 80 tools", () => {
    expect(tools().length).toBeLessThanOrEqual(80);
    const kinds = Object.fromEntries(COMMANDS.map((c) => [c.id, c.kind]));
    expect(kinds).toMatchObject({ search_people: "read", get_person: "read", list_organizations: "read", get_organization: "read", list_collections: "read",
      link_person: "change", tag_person_or_org: "change", untag_person_or_org: "change", create_collection: "change", rename_collection: "change",
      add_to_collection: "change", remove_from_collection: "change", archive_collection: "risky" });
  });

  describe("people, organizations and collections", () => {
    beforeEach(() => {
      const S = app.S as Record<string, unknown[]> & { items: Record<string, unknown>[] };
      S.people = [
        { id: "p1", name: "Sam Rivera", akas: ["Sammy"], rel: "friend", tags: ["t-fam"], email: "sam@example.com" },
        { id: "p2", name: "Priya Shah", rel: "colleague", org: "o1", orgs: [{ org: "o1", name: "Gordon College", role: "Dean", start: "2020" }] },
        { id: "p3", name: "Jordan Lee", ignored: true },
        { id: "p4", name: "Ken Old", company: "Acme Books", role: "Owner" },
      ];
      S.orgs = [{ id: "o1", name: "Gordon College", type: "College", tags: ["sph:veracross"] }, { id: "o2", name: "Acme Books" }];
      S.colls = [{ id: "c1", name: "Garden" }, { id: "c2", name: "Reading" }];
      S.arch_colls = [{ id: "c9", name: "Old stuff", archivedAt: 1 }];
      S.tags = [];
      let n = 0;
      app.uid = (p: string) => p + "-new" + ++n;
      S.items.push({ id: "n1", kind: "note", text: "Lunch with Sam", date: "2026-11-20", people: ["p1"], colls: ["c1"] }, { id: "n2", kind: "note", text: "Sam's book list", date: "2026-11-25", people: ["p1"], colls: [] }, { id: "n3", kind: "note", text: "Budget with Priya", date: "2026-11-26", people: ["p2"], colls: [] });
      /* the legacy app's upsertLocal keeps archived collections apart */
      app.upsertLocal = (c: string, o: { id: string; archivedAt?: number }) => {
        for (const k of [c, "arch_" + c]) if (S[k]) S[k] = S[k].filter((x) => (x as { id: string }).id !== o.id);
        const k = o.archivedAt && (c === "colls" || c === "people") ? "arch_" + c : c;
        (S[k] = S[k] || []).push(o);
      };
      app.tagCat = () => {
        const cat = buildCatalog({ spheres: app.SPHERES, colls: S.colls as { id: string; name: string }[], defaultSphere: app.DEFAULT_SPHERE, records: [{ id: "t-fam", group: true, name: "Family", branch: "root:spheres", parent: "sph:personal" }] });
        return cat;
      };
    });
    const data = (r: { data?: unknown }) => r.data as Record<string, any>;

    it("puts a person on an item, and gives a person an organization, for the assistant", async () => {
      const r = await exec("link_person", { person_id: "p2", item_id: "n1" }, app);
      expect(r.summary).toContain("Priya Shah");
      expect(app.itemById("n1")).toMatchObject({ people: ["p1", "p2"], plink: { p2: { k: "about", by: "you" } } });
      expect((await exec("link_person", { person_id: "p2", item_id: "n1" }, app)).summary).toContain("already on");
      const person = (id: string) => app.S.people.find((p: { id: string }) => p.id === id);
      await exec("link_person", { person_id: "p1", org_id: "o1", relationship: "Alumnus", end: "1994" }, app);
      expect(person("p1").orgs).toMatchObject([{ org: "o1", name: "Gordon College", rel: "Alumnus", end: "1994" }]);
      await exec("link_person", { person_id: "p2", org_id: "o1", relationship: "Employee" }, app);
      expect(person("p2").orgs).toMatchObject([{ org: "o1", role: "Dean", rel: "Employee", start: "2020" }]);
      await expect(exec("link_person", { person_id: "p1" }, app)).rejects.toThrow(/item_id or org_id/);
      await exec("link_person", { item_id: "n1", org_id: "o1" }, app);
      expect(app.S.items.find((i: any) => i.id === "n1").orgs).toEqual(["o1"]);
      await expect(exec("link_person", {}, app)).rejects.toThrow();
    });

    it("finds people by name, tag or organization, most mentioned first, leaving out the untracked", async () => {
      expect(data(await exec("search_people", {}, app)).people.map((p: { id: string }) => p.id)).toEqual(["p1", "p2", "p4"]);
      expect(data(await exec("search_people", { query: "sammy" }, app)).people[0]).toMatchObject({ id: "p1", mentions: 2, lastMentioned: "2026-11-25", tags: ["Family"] });
      expect(data(await exec("search_people", { tag: "Family" }, app)).people.map((p: { id: string }) => p.id)).toEqual(["p1"]); // Family is an ordinary tag (spheres are a field)
      expect(data(await exec("search_people", { organization: "acme" }, app)).people[0]).toMatchObject({ id: "p4", organizations: ["Acme Books"], role: "Owner" });
      expect(data(await exec("search_people", { query: "jordan" }, app)).total).toBe(0);
      await expect(exec("search_people", { tag: "Nope" }, app)).rejects.toThrow("No tag named Nope");
    });

    it("opens a person with their tags, organizations and recent items", async () => {
      const d = data(await exec("get_person", { id: "p2" }, app));
      expect(d).toMatchObject({ name: "Priya Shah", organizations: [{ id: "o1", name: "Gordon College", role: "Dean", from: "2020" }], mentions: 1 });
      expect(d.recentItems.map((i: { id: string }) => i.id)).toEqual(["n3"]);
      expect(data(await exec("get_person", { id: "p1" }, app)).recentItems.map((i: { id: string }) => i.id)).toEqual(["n2", "n1"]);
      await expect(exec("get_person", { id: "zz" }, app)).rejects.toThrow("No person");
    });

    it("lists organizations and opens one with its people and their items", async () => {
      const L = data(await exec("list_organizations", {}, app)).organizations;
      expect(L.map((o: { id: string; people: number }) => [o.id, o.people])).toEqual([["o1", 1], ["o2", 0]]);
      expect(L[0]).toMatchObject({ type: "College", tags: ["Veracross"] });
      const d = data(await exec("get_organization", { id: "o1" }, app));
      expect(d.people).toEqual([{ id: "p2", name: "Priya Shah", role: "Dean" }]);
      expect(d.recentItems.map((i: { id: string }) => i.id)).toEqual(["n3"]);
    });

    it("tags and untags a person or an organization, and Undo puts the tags back", async () => {
      const S = app.S as Record<string, { id: string; tags?: string[] }[]>;
      const r = await exec("tag_person_or_org", { person_id: "p2", tag: "Family" }, app);
      expect([r.summary, r.undoable]).toEqual(["Tagged Priya Shah “Family”", true]);
      expect(S.people.find((p) => p.id === "p2")!.tags).toEqual(["t-fam"]);
      await undo(app);
      expect(S.people.find((p) => p.id === "p2")!.tags).toBeUndefined();
      await exec("untag_person_or_org", { org_id: "o1", tag: "Veracross" }, app);
      expect(S.orgs.find((o) => o.id === "o1")!.tags).toEqual([]);
      expect((await exec("untag_person_or_org", { org_id: "o1", tag: "Veracross" }, app)).summary).toContain("doesn't have");
      await expect(exec("tag_person_or_org", { person_id: "p1", tag: "Spheres" }, app)).rejects.toThrow(/inside Spheres/);
      await expect(exec("tag_person_or_org", { tag: "Family" }, app)).rejects.toThrow(/person_id or org_id/);
      expect(preview("tag_person_or_org", { person_id: "p1", tag: "Family" }, app).lines).toEqual(["Sam Rivera"]);
    });

    it("starts, renames and archives a collection, each with Undo", async () => {
      const S = app.S as Record<string, { id: string; name: string; archivedAt?: number }[]>;
      expect(data(await exec("list_collections", {}, app)).collections).toEqual([{ id: "c1", name: "Garden", items: 1 }, { id: "c2", name: "Reading", items: 0 }]);
      const r = await exec("create_collection", { name: "Recipes" }, app);
      expect(r.undoable).toBe(true);
      expect(S.colls.map((c) => c.name)).toContain("Recipes");
      await undo(app);
      expect(S.colls.map((c) => c.name)).not.toContain("Recipes");
      await expect(exec("create_collection", { name: "garden" }, app)).rejects.toThrow(/already/);
      await expect(exec("create_collection", { name: "Old stuff" }, app)).rejects.toThrow(/archived/);

      await exec("rename_collection", { collection: "garden", name: "Garden plans" }, app);
      expect(S.colls.find((c) => c.id === "c1")!.name).toBe("Garden plans");
      await expect(exec("rename_collection", { collection: "Reading", name: "garden PLANS" }, app)).rejects.toThrow(/already/);
      await undo(app);
      expect(S.colls.find((c) => c.id === "c1")!.name).toBe("Garden");

      expect(preview("archive_collection", { collection: "Reading" }, app).lines).toEqual(["Reading"]);
      await exec("archive_collection", { collection: "Reading" }, app);
      expect(S.colls.map((c) => c.id)).toEqual(["c1"]);
      expect(S.arch_colls.map((c) => c.id)).toContain("c2");
      await expect(exec("add_to_collection", { id: "a", collection: "Reading" }, app)).rejects.toThrow(/archived/);
      await undo(app);
      expect(S.colls.map((c) => c.id).sort()).toEqual(["c1", "c2"]);
    });

    it("adds an item to a collection and takes it out again, also through apply_changes", async () => {
      await exec("add_to_collection", { id: "a", collection: "Reading" }, app);
      expect(app.itemById("a").colls).toEqual(["c2"]);
      expect((await exec("add_to_collection", { id: "a", collection: "Reading" }, app)).summary).toContain("already");
      await exec("remove_from_collection", { id: "n1", collection: "Garden" }, app);
      expect(app.itemById("n1").colls).toEqual([]);
      await undo(app);
      expect(app.itemById("n1").colls).toEqual(["c1"]);
      await expect(exec("add_to_collection", { id: "a", collection: "Nope" }, app)).rejects.toThrow("No collection named Nope");
      const args = { summary: "File both", changes: [{ command: "add_to_collection", args: { id: "b", collection: "Garden" } }, { command: "add_to_collection", args: { id: "c", collection: "Garden" } }] };
      expect(preview("apply_changes", args, app).lines).toEqual(["Add an item to a collection: Budget review → Garden", "Add an item to a collection: Dentist → Garden"]);
      await exec("apply_changes", args, app);
      expect([app.itemById("b").colls, app.itemById("c").colls]).toEqual([["c1"], ["c1"]]);
      await undo(app);
      expect([app.itemById("b").colls, app.itemById("c").colls]).toEqual([[], []]);
    });
  });

  it("finds images and files them under a tag or sphere, with Undo", async () => {
    Object.assign(app.S, { colls: [{ id: "c1", name: "Garden" }], imgs: [{ id: "m1", desc: "Raised beds with tomatoes", parent: "b", people: [] }, { id: "m2", desc: "A cat", people: [] }] });
    app.tagCat = () => buildCatalog({ spheres: app.SPHERES, colls: app.S.colls, defaultSphere: app.DEFAULT_SPHERE });
    app.imgInh = (m: { parent?: string }) => (m.parent ? app.itemById(m.parent).sphere : app.DEFAULT_SPHERE);
    app.imgLinks = (m: { parent?: string }) => (m.parent ? [m.parent] : []);
    const r = await exec("search_images", { query: "tomatoes" }, app);
    expect(r.data).toMatchObject({ total: 1, images: [{ id: "m1", sphere: "Veracross", attached_to: ["Budget review"] }] });
    await exec("tag_image", { image_id: "m1", tag: "Garden" }, app);
    const m1 = (app.S.imgs as { id: string; tags?: string[]; sphere?: string }[])[0];
    expect(m1.tags).toEqual(["c1"]);
    expect(m1.sphere).toBeUndefined();
    expect(((await exec("search_images", { tag: "Garden" }, app)).data as { total: number }).total).toBe(1);
    await exec("tag_image", { image_id: "m1", tag: "Personal" }, app);
    expect((app.S.imgs as { sphere?: string }[])[0].sphere).toBe("🏠 Personal");
    await expect(exec("untag_image", { image_id: "m1", tag: "Personal" }, app)).rejects.toThrow(/always has a sphere/);
    await undo(app);
    expect((app.S.imgs as { sphere?: string }[])[0].sphere).toBeUndefined();
  });

  it("merges two notes or two events, but not a task and not mixed kinds", async () => {
    const S = app.S as { items: Record<string, unknown>[] };
    S.items.push({ id: "n1", kind: "note", text: "Garden ideas", date: T, people: [], colls: [] }, { id: "n2", kind: "note", text: "Garden ideas for spring", date: T, people: [], colls: [] });
    const merged: unknown[][] = [];
    app.mergeProposalItems = () => ({ title: "Garden ideas for spring", detail: "x", day: T, time: "", sphere: "🏠 Personal" });
    app.mergeItemsInto = async (...a: unknown[]) => { merged.push(a); };
    expect(byId("merge_items")?.kind).toBe("risky");
    expect(preview("merge_items", { keep_id: "n1", drop_id: "n2" }, app).lines).toEqual(["Garden ideas", "Garden ideas for spring"]);
    await exec("merge_items", { keep_id: "n1", drop_id: "n2" }, app);
    const [keep, drop, v, o] = merged[0] as [{ id: string }, { id: string }, { title: string }, { quiet: boolean }];
    expect([keep.id, drop.id, v.title, o.quiet]).toEqual(["n1", "n2", "Garden ideas for spring", true]);
    await expect(exec("merge_items", { keep_id: "n1", drop_id: "c" }, app)).rejects.toThrow(/two notes or two events/);
    await expect(exec("merge_items", { keep_id: "a", drop_id: "b" }, app)).rejects.toThrow(/merge_tasks/);
  });
  it("pins and unpins items, people and pages, and Undo takes a new pin away", async () => {
    Object.assign(app.S, { views: [], people: [{ id: "p1", name: "Jen" }] });
    app.pinOf = (k: string, id: string) => (app.S.views as { pin?: { k: string; id: string } }[]).find((v) => v.pin && v.pin.k === k && v.pin.id === id) || null;
    app.listNames = () => ({ prio: "Priorities" });
    let r = await exec("pin_to_sidebar", { what: "person", id: "p1" }, app);
    expect(r.summary).toBe("Pinned “Jen” to the sidebar");
    expect(app.S.views).toEqual([{ id: "pn1", name: "Jen", pin: { k: "person", id: "p1" }, order: 0 }]);
    expect((await exec("pin_to_sidebar", { what: "person", id: "p1" }, app)).summary).toContain("already pinned");
    await undo(app);
    expect(app.S.views).toEqual([]);
    r = await exec("pin_to_sidebar", { what: "page", page: "list:prio" }, app);
    expect(r.summary).toContain("“Priorities”");
    await exec("pin_to_sidebar", { what: "page", page: "list:prio", pinned: false }, app);
    expect(app.S.views).toEqual([]);
    await undo(app);
    expect((app.S.views as unknown[]).length).toBe(1);
    await expect(exec("pin_to_sidebar", { what: "page", page: "nowhere" }, app)).rejects.toThrow(/Pick a page/);
    app.itemById("a").sensitive = true;
    await expect(exec("pin_to_sidebar", { what: "item", id: "a" }, app)).rejects.toThrow(/sensitive/);
  });

  it("pins a collection through its own sidebar setting, but never a sphere", async () => {
    Object.assign(app.S, { views: [], colls: [{ id: "c1", name: "Garden" }] });
    app.tagCat = () => buildCatalog({ spheres: app.SPHERES, colls: app.S.colls, defaultSphere: app.DEFAULT_SPHERE });
    const calls: unknown[] = [];
    app.pinOf = () => null; app.pinMany = async (L: unknown) => { calls.push(L); };
    await exec("pin_to_sidebar", { what: "tag", id: "Garden" }, app);
    expect(calls).toEqual([[["tag", "c1"]]]);
    await expect(exec("pin_to_sidebar", { what: "tag", id: "Personal" }, app)).rejects.toThrow(/Spheres/);
  });

  it("saves a view from settings or from the open list, lists it, opens and removes it", async () => {
    Object.assign(app.S, { views: [{ id: "L", lens: { name: "a lens" } }], view: "list", arg: "lnext", filt: { "list-lnext": { sphere: "Work" } }, fq: { "list-lnext": "deck" }, adv: {}, groups: { "list-lnext": "person" }, modes: {}, sorts: {} });
    app.lensFields = () => ["text", "sphere", "dueday"];
    await exec("save_view", { name: "Work this week", list: "week", rules: [{ f: "sphere", o: "is", v: "Work" }, { f: "dueday", o: "set" }, { f: "zebra", o: "is", v: "x" }], match: "any", group: "date" }, app);
    const v = (app.S.views as Record<string, unknown>[])[1];
    expect(v).toEqual({ id: "v1", name: "Work this week", list: "week", filt: {}, fq: "", adv: { m: "any", c: [{ f: "sphere", o: "is", v: "Work" }, { f: "dueday", o: "set", v: "" }] }, group: "date", mode: "list", sort: { f: "date", d: 1 }, order: 0 });
    app.uid = (p: string) => p + "2";
    await exec("save_view", { name: "Decks", from_current: true }, app);
    expect((app.S.views as Record<string, unknown>[])[2]).toMatchObject({ id: "v2", list: "lnext", filt: { sphere: "Work" }, fq: "deck", group: "person", order: 1 });
    const r = await exec("list_sidebar", {}, app);
    expect(r.data).toMatchObject({ views: [{ name: "Work this week", list: "week", match: "any" }, { name: "Decks", search: "deck" }], pins: [] });
    await exec("remove_view", { name: "decks" }, app);
    expect((app.S.views as unknown[]).length).toBe(2);
    await undo(app);
    expect((app.S.views as unknown[]).length).toBe(3);
    await expect(exec("open_view", { name: "a lens" }, app)).rejects.toThrow(/No saved view/);
    app.S.view = "daily";
    await expect(exec("save_view", { name: "x", from_current: true }, app)).rejects.toThrow(/isn't a list/);
  });

  it("finds more about a person and says how many suggestions wait", async () => {
    Object.assign(app.S, { people: [{ id: "p1", name: "Jen" }] });
    app.findMore = async (k: string, id: string) => { expect([k, id]).toEqual(["person", "p1"]); app.S._focus = [{ id: "s1" }, { id: "s2" }, { id: "s1" }]; };
    expect((await exec("find_more", { kind: "person", id: "p1" }, app)).summary).toBe("2 suggestions for Jen are on the Find More sheet");
    await expect(exec("find_more", { kind: "event", id: "a" }, app)).rejects.toThrow(/not an event/);
  });

  it("reads and answers the suggestions on a record", async () => {
    const calls: unknown[] = [];
    app.recSugs = (kind: string, rec: { id: string }) => (kind === "item" && rec.id === "a" ? [{ key: "rs|loose|a", title: "Moved 4 times. Park it?", why: "", acts: [{ id: "some", label: "Someday" }], no: "later" }] : []);
    app.recSugDo = async (key: string, v: string, txt: string) => { calls.push([key, v, txt]); return v !== "bad"; };
    const r = await exec("get_suggestions", { kind: "item", id: "a" }, app);
    expect(r.summary).toMatch(/^1 suggestion on/);
    expect(r.data).toEqual([{ key: "rs|loose|a", suggestion: "Moved 4 times. Park it?", choices: ["some (Someday)", "later (Not Now, 30 days)"] }]);
    expect((await exec("answer_suggestion", { kind: "item", id: "a", key: "rs|loose|a", choice: "some" }, app)).summary).toBe("Done: Moved 4 times. Park it?");
    expect(calls).toEqual([["rs|loose|a", "some", ""]]);
    await expect(exec("answer_suggestion", { kind: "item", id: "a", key: "nope", choice: "some" }, app)).rejects.toThrow(/No suggestion/);
    await expect(exec("answer_suggestion", { kind: "item", id: "a", key: "rs|loose|a", choice: "bad" }, app)).rejects.toThrow(/didn't apply/);
  });

  it("summarizes a meeting from its transcript, reads it back, and Undo restores the old summary", async () => {
    const ev = app.itemById("c");
    Object.assign(ev, { transcript: "We agreed to ship on Friday.", summary: "Old." });
    app.S.sample = () => {};
    app.summarizeMeeting = async (e: { summary: string; sumFmt: string }, fmt: string) => { e.summary = "Ship Friday."; e.sumFmt = fmt; };
    const r = await exec("summarize_meeting", { id: "c", format: "decisions" }, app);
    expect(r.data).toEqual({ summary: "Ship Friday." });
    const g = await exec("get_meeting", { id: "c" }, app);
    expect(g.data).toMatchObject({ summary: "Ship Friday.", summary_format: "decisions", transcript_words: 6 });
    await undo(app);
    expect(app.itemById("c").summary).toBe("Old.");
    app.summarizeMeeting = async () => {};
    await expect(exec("summarize_meeting", { id: "c" }, app)).rejects.toThrow(/Couldn't/);
    await expect(exec("summarize_meeting", { id: "a" }, app)).rejects.toThrow(/not a meeting/);
    delete app.itemById("c").transcript;
    await expect(exec("summarize_meeting", { id: "c" }, app)).rejects.toThrow(/no transcript/);
  });

  it("adds a transcript to a new meeting, and Undo takes the meeting away", async () => {
    app.attachTranscript = async (text: string, o: { evId: string }) => { expect(o.evId).toBe("auto"); const ev = { id: "m9", kind: "event", text: "Budget sync", date: T, transcript: text }; app.S.items.push(ev); return ev; };
    const r = await exec("add_meeting_transcript", { text: "Hello all." }, app);
    expect(r.summary).toContain("“Budget sync”");
    await undo(app);
    expect(app.itemById("m9")).toBeUndefined();
  });

  it("adds a place in a new town and state, reuses it, links an item there, and Undo takes them away", async () => {
    let n = 0;
    Object.assign(app, { uid: (p: string) => p + ++n, plSave: async (p: { id: string }) => app.upsertLocal("places", p) });
    app.S.places = [];
    const r = await exec("add_place", { name: "Harbor Grill", town: "Danvers, ma" }, app);
    expect(r.summary).toBe("Added Harbor Grill in Danvers");
    const L = app.S.places as { id: string; name: string; kind: string; parent?: string }[];
    expect(L.map((p) => [p.name, p.kind])).toEqual([["MA", "region"], ["Danvers", "town"], ["Harbor Grill", "restaurant"]]);
    expect((r.data as { in: string }).in).toBe("Danvers, MA");
    expect((await exec("add_place", { name: "harbor grill", town: "Danvers" }, app)).summary).toBe("Harbor Grill is already a place");
    const s = await exec("set_item_place", { id: "c", place: "Harbor Grill" }, app);
    expect(s.summary).toBe("“Dentist” at Harbor Grill");
    expect(app.itemById("c").places).toEqual([L[2].id]);
    const lp = await exec("list_places", { query: "danvers" }, app);
    expect((lp.data as { places: { name: string }[] }).places.map((p) => p.name)).toEqual(["Danvers", "Harbor Grill"]);
    await undo(app);
    expect(app.itemById("c").places).toBeUndefined();
    await undo(app);
    expect(app.S.places).toEqual([]);
    await expect(exec("set_item_place", { id: "c", place: "Nowhere" }, app)).rejects.toThrow(/add_place/);
  });
});
