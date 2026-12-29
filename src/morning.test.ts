import { describe, it, expect } from "vitest";
import { reflectPrompts, dayPrompts, whenWords, namesIn, appendReflection, summaryLine, whereOf, showsIn, reviewDue, patternTitle, type Item } from "./morning";

const TD = "2026-12-06"; // a Sunday
const people = [{ id: "jen", name: "Jen Drummond" }, { id: "dan", name: "Dan Moss" }, { id: "dan2", name: "Dan Price" }, { id: "me", name: "Ian Drummond", isSelf: true }];
const ev = (id: string, text: string, date: string, x: Partial<Item> = {}): Item => ({ id, kind: "event", text, date, ...x });

describe("whenWords", () => {
  it("says yesterday, a weekday within the week, else the date", () => {
    expect(whenWords("2026-12-05", TD)).toBe("yesterday");
    expect(whenWords("2026-12-04", TD)).toBe("on Friday");
    expect(whenWords("2026-11-28", TD)).toBe("on Nov 28");
  });
});

describe("reflectPrompts", () => {
  it("asks about recent events with nothing written, newest first", () => {
    const p = reflectPrompts([ev("a", "DC show", "2026-12-04", { people: ["jen"] }), ev("b", "Starbucks", "2026-12-05")], { today: TD, people });
    expect(p.map((x) => x.key)).toEqual(["ev:b", "ev:a"]);
    expect(p[0].q).toBe("How was Starbucks yesterday, and who was there?");
    expect(p[1].q).toBe("How was DC show with Jen on Friday?");
  });
  it("does not repeat a name the title already has", () => {
    const p = reflectPrompts([ev("a", "Lunch with Jen", "2026-12-05", { people: ["jen"] })], { today: TD, people });
    expect(p[0].q).toBe("How was Lunch with Jen yesterday?");
  });
  it("skips events with notes, with text, someone else's, sensitive, today's and older than a week", () => {
    const items: Item[] = [
      ev("n", "Noted", "2026-12-05"), { id: "note", kind: "note", text: "x", date: "2026-12-05", events: ["n"] },
      ev("t", "Written", "2026-12-05", { detail: "We talked about the move for a long time." }),
      ev("o", "Kate's recital", "2026-12-05", { whose: "other" }),
      ev("s", "Therapy", "2026-12-04", { sensitive: true }),
      ev("td", "Church", TD), ev("old", "Concert", "2026-11-20"),
    ];
    expect(reflectPrompts(items, { today: TD, people })).toEqual([]);
  });
  it("notices something that keeps happening, once, ahead of the rest", () => {
    const items = ["2026-11-22", "2026-11-29", TD.replace("06", "06")].slice(0, 2).map((d, n) => ev("h" + n, "Honeycomb with Jen", d, { people: ["jen"] }));
    items.push(ev("h2", "Honeycomb with Jen", "2026-11-15", { people: ["jen"] }), ev("x", "DC show", "2026-12-04"));
    const p = reflectPrompts(items, { today: TD, people });
    expect(p[0].type).toBe("pat");
    expect(p[0].q).toBe("Honeycomb with Jen, the last 3 Sundays. What do you like most about it?");
    expect(p[0].ids.sort()).toEqual(["h0", "h1", "h2"]);
    expect(p[0].sub).toMatch(/^Goes in the notes of the latest one/);
    expect(p.map((x) => x.key)).toEqual(["pat:honeycomb with jen", "ev:x"]); // the visits themselves aren't asked about again
  });
  it("honours skips until their day, and the maximum", () => {
    const items = [ev("a", "A", "2026-12-05"), ev("b", "B", "2026-12-04"), ev("c", "C", "2026-12-03"), ev("d", "D", "2026-12-02")];
    expect(reflectPrompts(items, { today: TD, people }).length).toBe(3);
    expect(reflectPrompts(items, { today: TD, people, skip: { "ev:a": "2026-12-07" } })[0].key).toBe("ev:b");
    expect(reflectPrompts(items, { today: TD, people, skip: { "ev:a": TD } })[0].key).toBe("ev:a"); // asked again from that day
    expect(reflectPrompts(items, { today: TD, people, max: 1 }).length).toBe(1);
  });
  it("asks about a finished priority task", () => {
    const p = reflectPrompts([{ id: "t", kind: "task", text: "Submit the grant", date: "2026-12-04", status: "done", star: true }], { today: TD, people });
    expect(p[0].q).toBe("You finished Submit the grant on Friday. How did it go?");
  });
});

describe("namesIn", () => {
  it("finds full names and first names only one person has", () => {
    expect(namesIn("Jen and Dan Moss came", people).sort()).toEqual(["dan", "jen"]);
    expect(namesIn("Dan came", people)).toEqual([]); // two Dans
    expect(namesIn("Ian came", people)).toEqual([]); // not the owner
  });
});

describe("helpers", () => {
  it("appends an answer under what was there, dated", () => {
    expect(appendReflection("", "Loud and great", TD)).toBe("*Reflection, Dec 6:* Loud and great");
    expect(appendReflection("Tickets in Drive", "Great", TD)).toBe("Tickets in Drive\n\n*Reflection, Dec 6:* Great");
    expect(appendReflection("Keep", "  ", TD)).toBe("Keep");
  });
  it("summarises the day in one line", () => {
    expect(summaryLine({ events: 3, tasks: 1, inbox: 2 })).toBe("3 events · 1 task · 2 new in Inbox");
    expect(summaryLine({ events: 0, tasks: 0, inbox: 0 })).toBe("A clear day");
  });
  it("reads the where setting, defaulting to the morning review", () => {
    expect(whereOf("both")).toBe("both"); expect(whereOf("x")).toBe("morning");
    expect(showsIn("both", "inbox")).toBe(true); expect(showsIn("morning", "inbox")).toBe(false); expect(showsIn("off", "morning")).toBe(false);
  });
  it("offers the review in the morning until it is done", () => {
    expect(reviewDue(undefined, TD, 8)).toBe(true); expect(reviewDue(TD, TD, 8)).toBe(false); expect(reviewDue(undefined, TD, 15)).toBe(false);
  });
  it("keeps pattern note titles short", () => {
    expect(patternTitle("Honeycomb with Jen")).toBe("What I like about Honeycomb with Jen");
    expect(patternTitle("x".repeat(80)).length).toBeLessThanOrEqual(60);
  });
});

import { reviewCfg } from "./morning";
describe("reviewCfg", () => {
  it("turns every section on unless switched off", () => {
    expect(reviewCfg(null).start).toEqual({ today: true, due: true, prio: true, int: true, carry: true });
    expect(reviewCfg('{"close":{"tom":false}}').close).toEqual({ how: true, done: true, open: true, tom: false });
    expect(reviewCfg('{"start":{"int":false}}').start.int).toBe(false);
    expect(reviewCfg("not json").start.prio).toBe(true);
  });
});

import { closeDue } from "./morning";
describe("Close the Day", () => {
  it("asks about today's events too", () => {
    const items = [ev("a", "Lunch", TD)];
    expect(reflectPrompts(items, { today: TD, people })).toEqual([]);
    expect(reflectPrompts(items, { today: TD, people, withToday: true })[0].q).toBe("How was Lunch today, and who was there?");
  });
  it("is offered from 5 PM until the day is closed", () => {
    expect(closeDue(undefined, TD, 18)).toBe(true); expect(closeDue(undefined, TD, 12)).toBe(false); expect(closeDue(TD, TD, 20)).toBe(false);
  });
});

import { rituals, splitDayNote, joinDayNote, howText, addedText } from "./morning";
describe("day reviews in the open", () => {
  it("offers Start the Day in the morning and Close the Day from 5 PM", () => {
    expect(rituals(undefined, 8)).toEqual({ start: "due", close: "later", week: "later", lead: "start" });
    expect(rituals({ done: 1 }, 8)).toEqual({ start: "done", close: "later", week: "later", lead: null });
    expect(rituals({ done: 1 }, 15).lead).toBe(null);
    expect(rituals(undefined, 15).start).toBe("missed");
    expect(rituals({ done: 1 }, 18).lead).toBe("close");
    expect(rituals({ done: 1, closed: 2 }, 21).lead).toBe(null);
    expect(rituals(undefined, 2).lead).toBe(null);
  });
  it("offers Plan the Week on Sunday when neither day review is due", () => {
    expect(rituals(undefined, 8, { dow: 0, done: false }).lead).toBe("start");
    expect(rituals({ done: 1 }, 15, { dow: 0, done: false })).toMatchObject({ week: "due", lead: "week" });
    expect(rituals({ done: 1 }, 15, { dow: 0, done: true })).toMatchObject({ week: "done", lead: null });
    expect(rituals({ done: 1 }, 15, { dow: 2, done: false })).toMatchObject({ week: "missed", lead: null });
  });
});
describe("Day note", () => {
  it("keeps Close the Day's section apart from what was written", () => {
    const d = joinDayNote("Slept badly.\nCall Dad", "Intention: rest (went well)");
    expect(d).toBe("Slept badly.\nCall Dad\n\n**How it went**\nIntention: rest (went well)");
    expect(splitDayNote(d)).toEqual({ body: "Slept badly.\nCall Dad", how: "Intention: rest (went well)" });
    expect(splitDayNote("Just words")).toEqual({ body: "Just words", how: "" });
    expect(joinDayNote("", "x")).toBe("**How it went**\nx");
    expect(joinDayNote("a", "")).toBe("a");
    expect(splitDayNote(joinDayNote("", "x"))).toEqual({ body: "", how: "x" });
  });
  it("writes how the day went", () => {
    expect(howText({ intention: "Rest", how: "good", howNote: "Nice walk" })).toBe("Intention: Rest (went well)\n\nNice walk");
    expect(howText({})).toBe("");
  });
  it("finds only the new lines", () => {
    expect(addedText("a\nb", "a\nb\nCall Dad tomorrow")).toBe("Call Dad tomorrow");
    expect(addedText("", "x")).toBe("x");
    expect(addedText("a", "a")).toBe("");
  });
});

import { carryDue, ratingLabel } from "./morning";
describe("yesterday not closed", () => {
  it("leads Start the Day only when yesterday was used and not closed", () => {
    expect(carryDue(undefined, 0)).toBe(false);
    expect(carryDue(undefined, 2)).toBe(true);
    expect(carryDue({ done: 1 }, 0)).toBe(true);
    expect(carryDue({ done: 1, closed: 2 }, 3)).toBe(false);
  });
  it("rates the day in words", () => {
    expect(ratingLabel("good")).toBe("Good"); expect(ratingLabel("x")).toBe("");
    expect(howText({ rate: "great", howNote: "Fun" })).toBe("Rated Great.\n\nFun");
  });
});

import { yearRatings } from "./morning";
describe("ratings on the Year page", () => {
  it("collects each rated day of the year, the Day note first", () => {
    const r = yearRatings(2026,
      [{ date: "2026-03-02", dayNote: true, rating: "great" }, { date: "2026-03-03", dayNote: true, rating: "great", deleted_at: 1 },
       { date: "2025-12-31", dayNote: true, rating: "good" }, { date: "2026-03-04", rating: "meh" }, { date: "2026-03-05", dayNote: true, rating: "bad" }],
      { "2026-03-02": { rate: "rough" }, "2026-03-03": { rate: "meh" }, "2026-01-01": {}, "2025-06-01": { rate: "good" } });
    expect([...r.entries()].sort()).toEqual([["2026-03-02", "great"], ["2026-03-03", "meh"]]);
  });
});

describe("dayPrompts", () => {
  const P = (k: string) => ({ key: k, type: "ev" as const, q: k, sub: "", ids: [], people: [], date: TD, placeholder: "", label: k, meta: "", ask: "" });
  it("picks up to max once, then never adds more as prompts are answered or put off", () => {
    const first = dayPrompts([P("a"), P("b"), P("c"), P("d"), P("e")], undefined, 3);
    expect(first.fresh).toBe(true);
    expect(first.picked).toEqual(["a", "b", "c"]);
    const later = dayPrompts([P("b"), P("c"), P("d"), P("e")], first.picked, 3); // "a" answered
    expect(later.fresh).toBe(false);
    expect(later.prompts.map((p) => p.key)).toEqual(["b", "c"]);
    expect(dayPrompts([P("d"), P("e")], first.picked, 3).prompts).toEqual([]);
  });
  it("keeps an empty pick as done for the day", () => {
    expect(dayPrompts([P("a")], [], 3).prompts).toEqual([]);
    expect(dayPrompts([], undefined, 3).fresh).toBe(false); // nothing to keep while the pool is empty
  });
});
describe("reflectPrompts mine", () => {
  it("uses the app's own guess of whose an event is", () => {
    const items = [ev("j", "Jen: dentist", "2026-12-05"), ev("m", "Coffee", "2026-12-05")];
    const p = reflectPrompts(items, { today: TD, people, mine: (i) => !String(i.text).startsWith("Jen:") });
    expect(p.map((x) => x.key)).toEqual(["ev:m"]);
  });
});

import { skipRest, REFLECT_LIST } from "./morning";
describe("Reflect as a list to pick from", () => {
  it("gives each thing a title, a quiet line and a short question", () => {
    const items = [ev("m", "Coffee", "2026-12-05"), { ...ev("d", "Dinner", "2026-12-02"), people: ["p1"] }];
    const p = reflectPrompts(items, { today: TD, people: [{ id: "p1", name: "Jen Smith" }], max: REFLECT_LIST });
    const c = p.find((x) => x.key === "ev:m")!, d = p.find((x) => x.key === "ev:d")!;
    expect([c.label, c.meta, c.ask]).toEqual(["Coffee", "Yesterday", "How was it, and who was there?"]);
    expect(d.meta).toMatch(/ · with Jen$/);
    expect(d.ask).toBe("How was it?");
  });
  it("skips what wasn't picked, for a month (a pattern for two)", () => {
    const P = (k: string, type: "ev" | "pat" = "ev") => ({ key: k, type, q: k, sub: "", ids: [], people: [], date: TD, placeholder: "", label: k, meta: "", ask: "" });
    expect(skipRest([P("a"), P("b"), P("c", "pat")], ["a"], "2026-12-06")).toEqual({ b: "2027-01-05", c: "2027-02-04" });
  });
});

import { startSteps, currentStep, startHint } from "./morning";
describe("Start the Day parts", () => {
  it("leads with what's new, and has yesterday and reflect only when they apply", () => {
    expect(startSteps({ carry: false, reflect: false })).toEqual(["new", "plan"]);
    expect(startSteps({ carry: true, reflect: true })).toEqual(["new", "carry", "plan", "ref"]);
  });
  it("opens what's new, then today's plan, or the part picked", () => {
    const s = startSteps({ carry: true, reflect: true });
    expect(currentStep(s, null, 3)).toBe("new");
    expect(currentStep(s, null, 0)).toBe("plan"); // never yesterday or reflect by itself
    expect(currentStep(s, "ref", 3)).toBe("ref");
    expect(currentStep(["new", "plan"], "carry", 3)).toBe("new"); // yesterday was closed, so its part is gone
  });
  it("says what starting now does with undecided things", () => {
    expect(startHint(1)).toBe("1 not decided yet; it waits in the Inbox");
    expect(startHint(5)).toBe("5 not decided yet; they wait in the Inbox");
    expect(startHint(0, true)).toBe("Still looking for anything new…");
    expect(startHint(0)).toBe("All set. The rest is optional.");
  });
});

import { closeSteps, closeStep, closeHint } from "./morning";
describe("Close the Day parts", () => {
  const all = closeSteps({ open: true, how: true, ref: true, tom: true });
  it("leads with open tasks and leaves out what is off", () => {
    expect(all).toEqual(["open", "how", "ref", "tom"]);
    expect(closeSteps({ open: false, how: true, ref: false, tom: true })).toEqual(["how", "tom"]);
  });
  it("opens the tasks, then how today went, or the part picked", () => {
    expect(closeStep(all, null, 2)).toBe("open");
    expect(closeStep(all, null, 0)).toBe("how");
    expect(closeStep(all, "tom", 2)).toBe("tom");
    expect(closeStep(["ref", "tom"], null, 2)).toBeNull();
  });
  it("says what closing now does with open tasks", () => {
    expect(closeHint(1)).toBe("1 task still open; it carries over");
    expect(closeHint(3)).toBe("3 tasks still open; they carry over");
    expect(closeHint(0)).toBe("All set. The rest is optional.");
  });
});
