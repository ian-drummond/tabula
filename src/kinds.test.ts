import { describe, expect, it } from "vitest";
import {
  ETYPE_TO_KIND, KINDS, KIND_ICONS, eventKind, guessEventKind, isMeeting, isPlain, kindDef, kindHas, kindLabel, kindsOf, kindUnsure, noteKind,
  orgKind, setEventKind, ORG_TYPES,
} from "./kinds";

describe("the registry", () => {
  it("every kind has an id, a label and an emoji, and ids are unique within a type", () => {
    for (const [type, ks] of Object.entries(KINDS)) {
      const ids = ks.map((k) => k.id);
      expect(new Set(ids).size, type).toBe(ids.length);
      for (const k of ks) { expect(k.id).toBeTruthy(); expect(k.label).toBeTruthy(); expect(k.emoji).toBeTruthy(); }
    }
  });
  it("every icon a kind names is drawn here or in src/visual.ts", () => {
    const visual = ["kEvent", "kMeet", "kNote"];
    for (const ks of Object.values(KINDS)) for (const k of ks) if (k.icon) expect(visual.includes(k.icon) || !!KIND_ICONS[k.icon], k.id).toBe(true);
  });
  it("the plain kind of a type is listed first and named like the type", () => {
    expect(kindsOf("event")[0].id).toBe("event");
    expect(kindsOf("note")[0].id).toBe("note");
    expect(kindsOf("task")).toEqual([]);
    expect(kindsOf("nonsense")).toEqual([]);
  });
  it("labels fall back to the type's word", () => {
    expect(kindLabel("event", "trip")).toBe("Trip");
    expect(kindLabel("event", "nope")).toBe("Event");
    expect(kindLabel("task", undefined)).toBe("Task");
    expect(kindDef("event", "family")).toBeNull();
  });
  it("a kind can add fields to its type's page", () => {
    expect(kindHas("event", "meeting", "transcript")).toBe(true);
    expect(kindHas("event", "call", "transcript")).toBe(true);
    expect(kindHas("event", "trip", "transcript")).toBe(false);
    expect(kindHas("event", undefined, "transcript")).toBe(false);
  });
  it("plain kinds are not worth naming on a row", () => {
    expect(isPlain("event", "event")).toBe(true);
    expect(isPlain("event", "")).toBe(true);
    expect(isPlain("event", "meeting")).toBe(false);
    expect(isPlain("note", "day")).toBe(false);
  });
});

describe("event kinds", () => {
  it("sub wins when it names a kind", () => {
    expect(eventKind({ kind: "event", sub: "meeting", etype: "trip" })).toEqual({ id: "meeting", by: "" });
    expect(eventKind({ kind: "event", sub: "trip", subAuto: true })).toEqual({ id: "trip", by: "rule" });
    expect(eventKind({ kind: "event", sub: "trip", subAuto: true, subAI: true })).toEqual({ id: "trip", by: "ai" });
  });
  it("a transcript or a summary makes a meeting", () => {
    expect(eventKind({ kind: "event", sub: "event", transcript: "Hi all" }).id).toBe("meeting");
    expect(eventKind({ kind: "event", summary: "We agreed" }).id).toBe("meeting");
    expect(isMeeting({ kind: "event", summary: "x" })).toBe(true);
    expect(isMeeting({ kind: "note", summary: "x" })).toBe(false);
  });
  it("the old Type list reads as kinds; family, work and local are plain events", () => {
    expect(eventKind({ kind: "event", sub: "event", etype: "health", etypeAuto: true })).toEqual({ id: "appointment", by: "rule" });
    expect(eventKind({ kind: "event", sub: "event", etype: "trip" })).toEqual({ id: "trip", by: "" });
    expect(eventKind({ kind: "event", sub: "event", etype: "call", etypeAuto: true, etypeAI: true })).toEqual({ id: "call", by: "ai" });
    for (const t of ["family", "work", "local", "other"]) expect(eventKind({ kind: "event", sub: "event", etype: t }).id).toBe("event");
    for (const v of Object.values(ETYPE_TO_KIND)) expect(kindDef("event", v)).not.toBeNull();
  });
  it("setting a kind folds the old Type away and marks guesses", () => {
    const it1: Record<string, unknown> = { kind: "event", sub: "event", etype: "trip", etypeAuto: true, etypeAI: true };
    setEventKind(it1, "gathering");
    expect(it1).toEqual({ kind: "event", sub: "gathering" });
    setEventKind(it1, "call", "ai");
    expect(it1).toMatchObject({ sub: "call", subAuto: true, subAI: true });
    setEventKind(it1, "trip", "rule");
    expect(it1.subAI).toBeUndefined();
    setEventKind(it1, "event");
    expect(it1).toEqual({ kind: "event", sub: "event" });
    expect(eventKind(it1)).toEqual({ id: "event", by: "" });
    setEventKind(it1, "family");
    expect(it1.sub).toBe("event");
  });
  it("a plain event is never shown as a guess, but the AI may still look at it", () => {
    const e = setEventKind({ kind: "event" } as Record<string, unknown>, "event", "rule");
    expect(eventKind(e)).toEqual({ id: "event", by: "" });
    expect(kindUnsure(e)).toBe(true);
    expect(kindUnsure(setEventKind({ kind: "event" }, "trip"))).toBe(false);
    expect(kindUnsure({ kind: "event" })).toBe(true);
    expect(kindUnsure({ kind: "event", sub: "event", etype: "trip" })).toBe(false);
    expect(kindUnsure({ kind: "event", sub: "event", etype: "trip", etypeAuto: true })).toBe(true);
    expect(kindUnsure({ kind: "event", sub: "event" })).toBe(false);
    expect(kindUnsure({ kind: "event", sub: "meeting", subAuto: true, transcript: "x" })).toBe(false);
  });
  it("guesses from the words", () => {
    const g = (text: string, detail = "") => guessEventKind({ text, detail });
    expect(g("Weekly sync with the team")).toBe("meeting");
    expect(g("Zoom call about the budget")).toBe("meeting");
    expect(g("1:1 with Dana")).toBe("meeting");
    expect(g("Call with Mom")).toBe("call");
    expect(g("Voicemail from the school")).toBe("call");
    expect(g("FaceTime with Grandma")).toBe("call");
    expect(g("Dentist")).toBe("appointment");
    expect(g("Orthodontist")).toBe("appointment");
    expect(g("Ortho appt")).toBe("appointment");
    expect(g("Braces check")).toBe("appointment");
    expect(g("Dad retired")).toBe("milestone");
    expect(g("Soccer game")).toBe("event");
    expect(g("Flight to Denver")).toBe("trip");
    expect(g("Aunt Jo in from Ohio")).toBe("visitor");
    expect(g("Visit to the museum")).toBe("event");
    expect(g("Sam's birthday party")).toBe("gathering");
    expect(g("Graduation")).toBe("milestone");
    expect(g("Coffee at Gracenote")).toBe("event");
    expect(g("Lunch", "Where: hotel restaurant")).toBe("trip");
  });
});

describe("notes and organizations", () => {
  it("a note is a Day note, a Source or a Note", () => {
    expect(noteKind({ dayNote: true }, true)).toBe("day");
    expect(noteKind({}, true)).toBe("source");
    expect(noteKind({}, false)).toBe("note");
    expect(noteKind(null, false)).toBe("note");
  });
  it("an organization's free-text type reads as a kind when it is a known word", () => {
    expect(orgKind("Church")?.id).toBe("church");
    expect(orgKind("church")?.id).toBe("church");
    expect(orgKind("Club")?.id).toBe("club");
    expect(orgKind("Club or group")?.id).toBe("club");
    expect(orgKind("Hedge fund")).toBeNull();
    expect(orgKind("")).toBeNull();
    expect(ORG_TYPES).toContain("Restaurant");
  });
});
