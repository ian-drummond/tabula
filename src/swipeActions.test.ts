import { describe, expect, it } from "vitest";
import { ACTIONS, DEFAULTS, loadCfg, normalize, saveCfg, shownActions } from "./swipeActions";

const ids = (a: { id: string }[]) => a.map((x) => x.id);

describe("normalize", () => {
  it("gives the defaults for nothing saved or junk", () => {
    expect(normalize(null)).toEqual(DEFAULTS);
    expect(normalize("x")).toEqual(DEFAULTS);
    expect(normalize({ task: { right: "done" } }).task.right).toEqual(DEFAULTS.task.right);
  });
  it("keeps known actions for the kind, once each, at most three", () => {
    const c = normalize({ task: { right: ["star", "star", "nope", "confirm", "done", "today", "drop"], left: [] } });
    expect(c.task.right).toEqual(["star", "done", "today"]);
    expect(c.task.left).toEqual([]); // a side can be left empty on purpose
    expect(c.item).toEqual(DEFAULTS.item);
  });
  it("keeps every default valid", () => {
    expect(normalize(DEFAULTS)).toEqual(DEFAULTS);
    for (const a of ACTIONS) expect(a.kinds.length).toBeGreaterThan(0);
  });
});

describe("shownActions", () => {
  const cfg = normalize({ task: { right: ["done", "star", "waiting"], left: ["moveon", "today", "pin"] } });
  it("shows an open task's actions in order", () => {
    expect(ids(shownActions(cfg, { kind: "task", open: true, moveOn: true, list: "next" }, "right"))).toEqual(["done", "star", "waiting"]);
  });
  it("turns Done into Reopen and hides open-only actions on a done task", () => {
    expect(ids(shownActions(cfg, { kind: "task", open: false }, "right"))).toEqual(["reopen"]);
    expect(ids(shownActions(cfg, { kind: "task", open: false }, "left"))).toEqual(["pin"]);
  });
  it("relabels toggles and skips the list the task is already on", () => {
    const r = shownActions(cfg, { kind: "task", open: true, star: true, list: "waiting" }, "right");
    expect(r.map((a) => a.label)).toEqual(["Done", "Not Priority"]);
    expect(shownActions(cfg, { kind: "task", open: true, pinned: true, moveOn: true }, "left").pop()!.label).toBe("Unpin");
  });
  it("skips Move Forward where the row has no move", () => {
    expect(ids(shownActions(cfg, { kind: "task", open: true, moveOn: false }, "left"))).toEqual(["today", "pin"]);
  });
  it("labels Move Forward with where the task goes", () => {
    expect(shownActions(cfg, { kind: "task", open: true, moveTo: "Today" }, "left")[0].label).toBe("Today");
    expect(shownActions(cfg, { kind: "task", open: true }, "left")[0].label).toBe("Move Forward");
  });
  it("uses the kind's own set", () => {
    expect(ids(shownActions(cfg, { kind: "inbox" }, "right"))).toEqual(["confirm"]);
    expect(ids(shownActions(cfg, { kind: "item" }, "left"))).toEqual(["archive", "more"]);
  });
});

describe("storage", () => {
  it("round-trips through a store", () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const c = normalize(null);
    c.inbox.left = ["edit"];
    saveCfg(c, store);
    expect(loadCfg(store).inbox.left).toEqual(["edit"]);
    m.set("bj_swipe_cfg", "{bad json");
    expect(loadCfg(store)).toEqual(DEFAULTS);
  });
});

describe("people, tags and captures rows", () => {
  it("a setting saved before these rows existed gets their defaults", () => {
    const c = normalize({ task: { right: ["done"], left: [] } });
    expect(c.person).toEqual(DEFAULTS.person);
    expect(c.tag).toEqual(DEFAULTS.tag);
    expect(c.capture).toEqual(DEFAULTS.capture);
  });
  it("offers only actions that fit the row", () => {
    const c = normalize({ person: { right: ["done", "pin", "rename"], left: ["open"] }, capture: { right: ["process", "pin"], left: [] } });
    expect(c.person.right).toEqual(["pin"]);
    expect(c.capture.right).toEqual(["process"]);
  });
  it("relabels Pin and Process, and leaves out what the row can't do", () => {
    const cfg = normalize(null);
    expect(shownActions(cfg, { kind: "person", pinned: true }, "right")[0].label).toBe("Unpin");
    expect(ids(shownActions(cfg, { kind: "tag", canPin: false }, "right"))).toEqual([]);
    expect(shownActions(cfg, { kind: "capture", processed: false }, "right")[0].label).toBe("Process Now");
    expect(shownActions(cfg, { kind: "capture", processed: true }, "right")[0].label).toBe("Process Again");
    expect(ids(shownActions(cfg, { kind: "capture", canProcess: false }, "right"))).toEqual([]);
  });
});
