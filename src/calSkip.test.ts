import { describe, expect, it } from "vitest";
import { decidesAll, isCalEvent, learn, selfReply, skipCall, skips, titleKey, type CalProp } from "./calSkip";

const ev = (o: Partial<CalProp> & { text?: string; whose?: string } = {}): CalProp => ({
  kind: "add", status: "pending", calName: o.calName ?? "Family", org: o.org, attendees: o.attendees, keep: o.keep,
  dismissReason: o.dismissReason, auto: o.auto, ...(o.status ? { status: o.status } : {}),
  item: { kind: "event", text: o.text ?? "Soccer practice", ...(o.whose ? { whose: o.whose } : {}) },
});
const no = (o: Parameters<typeof ev>[0]) => ev({ ...o, status: "rejected" });
const yes = (o: Parameters<typeof ev>[0]) => ev({ ...o, status: "accepted" });

describe("titleKey", () => {
  it("drops times, digits and punctuation", () => {
    expect(titleKey("Jen: Pilates 9:30 am")).toBe("jen pilates");
    expect(titleKey("Jen – Pilates")).toBe("jen pilates");
  });
});

describe("selfReply", () => {
  it("reads the attendee marked self", () => {
    expect(selfReply([{ email: "a@x.com" }, { email: "me@x.com", self: true, responseStatus: "declined" }])).toBe("declined");
    expect(selfReply([{ email: "a@x.com" }])).toBeNull();
    expect(selfReply(undefined)).toBeNull();
  });
});

describe("isCalEvent", () => {
  it("only events the sweep found on a calendar", () => {
    expect(isCalEvent(ev())).toBe(true);
    expect(isCalEvent({ kind: "add", item: { kind: "event", text: "x" } })).toBe(false);
    expect(isCalEvent({ kind: "add", calName: "Family", item: { kind: "task", text: "x" } })).toBe(false);
  });
});

describe("skipCall", () => {
  it("errs on only the owner's own events: someone else's calendar is not added", () => {
    const c = skipCall(ev({ calName: "Jen", whose: "other" }), learn([]), { ownerName: "Jen" });
    expect(c).toEqual({ skip: true, why: "On Jen's calendar, not yours" });
    expect(skipCall(ev({ calName: "Family" }), learn([]))).toBeNull();
  });
  it("adds someone else's event the owner accepted", () => {
    const p = ev({ whose: "other", attendees: [{ self: true, responseStatus: "accepted" }] });
    expect(skipCall(p, learn([]))).toBeNull();
  });
  it("never adds an event the owner declined", () => {
    expect(skipCall(ev({ attendees: [{ self: true, responseStatus: "declined" }] }), learn([]))?.skip).toBe(true);
  });
  it("learns a calendar the owner usually dismisses", () => {
    const m = learn([no({ calName: "Kids" }), no({ calName: "Kids", text: "Art" }), no({ calName: "Kids", text: "Swim" }), yes({ calName: "Kids", text: "Recital" })]);
    expect(skipCall(ev({ calName: "Kids", text: "Chess" }), m)?.why).toBe("You usually dismiss events from the Kids calendar");
  });
  it("needs a few calls before deciding about a calendar", () => {
    const m = learn([no({ calName: "Kids", text: "Art" }), no({ calName: "Kids", text: "Swim" })]);
    expect(skipCall(ev({ calName: "Kids", text: "Chess" }), m)).toBeNull();
  });
  it("a calendar the owner mostly adds from is his, even when it is named for someone", () => {
    const m = learn([yes({ calName: "Jen", text: "A" }), yes({ calName: "Jen", text: "B" }), no({ calName: "Jen", text: "C" })]);
    expect(skipCall(ev({ calName: "Jen", whose: "other", text: "Date night" }), m)).toBeNull();
  });
  it("learns a title dismissed twice and never added", () => {
    const m = learn([no({ text: "Jen: Pilates 9:30" }), no({ text: "Jen: Pilates" })]);
    expect(skipCall(ev({ text: "Jen: Pilates" }), m)?.why).toBe("You dismissed it 2 times before");
  });
  it("a title the owner added before wins over its calendar", () => {
    const m = learn([no({ calName: "Jen", text: "A" }), no({ calName: "Jen", text: "B" }), no({ calName: "Jen", text: "C" }), yes({ calName: "Jen", text: "Dinner with friends" })]);
    expect(skipCall(ev({ calName: "Jen", text: "Dinner with friends" }), m)).toBeNull();
  });
  it("learns an organizer", () => {
    const m = learn(["A", "B", "C"].map((t) => no({ org: "coach@club.org", calName: "Cal" + t, text: t })));
    expect(skipCall(ev({ org: "Coach@club.org", text: "Game" }), m)?.why).toBe("You usually dismiss events from Coach@club.org");
  });
  it("leaves out dismissals that don't say no, and the app's own", () => {
    const m = learn([no({ text: "X", dismissReason: "handled" }), no({ text: "X", dismissReason: "auto" }), no({ text: "X", dismissReason: "wrong" }), yes({ text: "X", auto: true })]);
    expect(m.title).toEqual({});
  });
  it("the owner's flip always wins", () => {
    expect(skipCall(ev({ whose: "other", keep: true }), learn([]))).toEqual({ skip: false, why: "You chose to add it" });
    expect(skips(ev({ keep: false }), learn([]))).toBe(true);
    expect(skips(ev({ whose: "other", keep: true }), learn([]))).toBe(false);
  });
});

describe("decidesAll", () => {
  it("is true only when every suggestion he had to decide was chosen", () => {
    expect(decidesAll(["a", "b"], ["a", "b"])).toBe(true);
    expect(decidesAll(["a", "b", "skipped"], ["a", "b"])).toBe(true);
    expect(decidesAll(["a"], ["a", "b"])).toBe(false);
  });
  it("is false when only marked rows waited", () => expect(decidesAll(["skipped"], [])).toBe(false));
});
