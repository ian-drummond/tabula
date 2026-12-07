import { describe, it, expect } from "vitest";
import { ICONS, kindIcon, sourceOf, ibxLayout, reviewPick, reviewStep, reviewKey } from "./visual";

describe("visual language", () => {
  it("every kind has an icon in the set", () => {
    for (const k of ["task", "event", "meeting", "note", "document", "person", "org"]) expect(ICONS[kindIcon(k)]).toBeTruthy();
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
