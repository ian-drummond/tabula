import { describe, it, expect } from "vitest";
import { ICONS, kindIcon, sourceOf, ibxLayout, reviewPick, reviewStep, reviewKey } from "./visual";
import * as V from "./visual";

describe("visual language", () => {
  it("every kind has an icon in the set", () => {
    for (const k of ["task", "event", "meeting", "note", "document", "person", "org", "place"]) expect(ICONS[kindIcon(k)]).toBeTruthy();
    expect(kindIcon("unknown")).toBe("kNote");
  });
  it("reads where an item came from", () => {
    expect(sourceOf({ src: { name: "Gmail: Re: Folder shared" } })).toEqual({ icon: "mail", label: "Re: Folder shared" });
    expect(sourceOf({ src: { name: "Google Calendar: Gordon" } })).toEqual({ icon: "kEvent", label: "Gordon" });
    expect(sourceOf({ calName: "Gordon" })).toEqual({ icon: "kEvent", label: "Gordon" });
    expect(sourceOf({ src: { name: "Quick add" } })?.icon).toBe("pen");
    expect(sourceOf({ src: { name: "Capture" } })?.label).toBe("Your capture");
    expect(sourceOf({ capture: "c1" })?.icon).toBe("pen");
    expect(sourceOf({ src: { name: "Meeting: Latin 1" } })?.icon).toBe("kMeet");
    expect(sourceOf({ srcType: "email" })?.label).toBe("Email");
  });
  it("says nothing for things made by hand", () => {
    expect(sourceOf({})).toBeNull();
    expect(sourceOf(null)).toBeNull();
    expect(sourceOf({ src: { name: "Added on event" } })).toBeNull();
    expect(sourceOf({ src: { name: "Added from a linked item" } })).toBeNull();
  });
  it("reads the Inbox layout, List by default", () => {
    expect(ibxLayout("cards")).toBe("cards");
    expect(ibxLayout("review")).toBe("review");
    expect(ibxLayout(null)).toBe("list");
    expect(ibxLayout("board")).toBe("list");
  });
  it("Review shows the next one after a confirm", () => {
    expect(reviewPick(["a", "b", "c"], "b", 0)).toBe("b");
    expect(reviewPick(["a", "c"], "b", 1)).toBe("c"); // b was confirmed: the one now in its place
    expect(reviewPick(["a"], "b", 1)).toBe("a"); // b was the last: clamp
    expect(reviewPick([], "b", 0)).toBeNull();
    expect(reviewPick(["a", "b"], null, NaN)).toBe("a");
  });
  it("steps and wraps", () => {
    expect(reviewStep(["a", "b", "c"], "c", 1)).toBe("a");
    expect(reviewStep(["a", "b", "c"], "a", -1)).toBe("c");
    expect(reviewStep(["a", "b"], "zz", 1)).toBe("a");
    expect(reviewStep([], "a", 1)).toBeNull();
  });
  it("maps keys, never while typing or with a modifier", () => {
    expect(reviewKey({ key: "Enter" }, false)).toBe("confirm");
    expect(reviewKey({ key: "x" }, false)).toBe("dismiss");
    expect(reviewKey({ key: "e" }, false)).toBe("edit");
    expect(reviewKey({ key: "ArrowRight" }, false)).toBe("next");
    expect(reviewKey({ key: "ArrowLeft" }, false)).toBe("prev");
    expect(reviewKey({ key: "Enter" }, true)).toBeNull();
    expect(reviewKey({ key: "x", metaKey: true }, false)).toBeNull();
    expect(reviewKey({ key: "q" }, false)).toBeNull();
  });
});

import { personFacts, personNav } from "./visual";
describe("people cards", () => {
  it("place first, then what's next, at most two", () => {
    const r = personFacts({ place: "Beverly", nextEvent: { text: "Coffee", when: "Thu" }, openTask: "Send article", last: "Dec 1" });
    expect(r.facts).toEqual([
      { icon: "place", text: "Beverly" },
      { icon: "kEvent", text: "Coffee · Thu" },
    ]);
    expect(personFacts({ openTask: "Send article", last: "Dec 1" }).facts[0]).toEqual({ icon: "kTask", text: "Send article" });
    expect(personFacts({ last: "Dec 1" }).facts[0].text).toBe("Last: Dec 1");
    expect(personFacts({ life: "1944 · 82" }).facts[0].icon).toBe("cake");
    expect(personFacts({}).facts).toEqual([]);
  });
  it("a key date gets a badge only within a week", () => {
    expect(personFacts({ keyDate: { when: "Thu", inDays: 3 } }).badge).toEqual({ icon: "cake", text: "Thu" });
    expect(personFacts({ keyDate: { when: "Dec 30", inDays: 20 } }).badge).toBeNull();
    expect(personFacts({ keyDate: { when: "This month", inDays: -1 } }).badge).toBeNull();
  });
  it("steps through the list you came from", () => {
    expect(personNav(["a", "b", "c"], "b")).toEqual({ prev: "a", next: "c", label: "2 of 3" });
    expect(personNav(["a", "b", "c"], "a")).toEqual({ prev: null, next: "b", label: "1 of 3" });
    expect(personNav(["a"], "a")).toBeNull();
    expect(personNav(["a", "b"], "z")).toBeNull();
  });
});

describe("quick view switches and person cards", () => {
  it("mirrors a layout seg only when every label is a layout", () => {
    expect(V.viewSwitch(["List", "Cards", "Table", "Board"])!.map((x) => x.icon)).toEqual(["vList", "vCards", "vTable", "vBoard"]);
    expect(V.viewSwitch(["List", "Table"])![1].title).toBe("Table");
    expect(V.viewSwitch(["Upcoming 14", "Past 3"])).toBeNull();
    expect(V.viewSwitch(["List"])).toBeNull();
    expect(V.viewSwitch(["List", "Map"])!.map((x) => x.icon)).toEqual(["vList", "vMap"]);
  });
  it("orders cards by the saved order, then new ones", () => {
    expect(V.cardOrder(["b", "x", "a"], ["a", "b", "c"])).toEqual(["b", "a", "c"]);
    expect(V.cardOrder(null, ["a", "b"])).toEqual(["a", "b"]);
    expect(V.cardOrder("junk", ["a"])).toEqual(["a"]);
  });
  it("moves a card before another or to the end", () => {
    expect(V.moveCard(["a", "b", "c"], "c", "a")).toEqual(["c", "a", "b"]);
    expect(V.moveCard(["a", "b", "c"], "a", null)).toEqual(["b", "c", "a"]);
    expect(V.moveCard(["a", "b"], "a", "a")).toEqual(["a", "b"]);
    expect(V.personLayout("top")).toBe("top");
    expect(V.personLayout("x")).toBe("side");
  });
});
