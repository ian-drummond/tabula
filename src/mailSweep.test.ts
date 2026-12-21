import { describe, expect, it } from "vitest";
import { addrOf, isIgnored, threadAddr, addRange, autoRange, gaps, isNoise, isActionable, inInbox, mergeRanges, ownWords, preset, rangeText, readState, stepBack, threadQuery, threadText, toRead, threadWith, threadSubject, trimSeen, type MailThread } from "./mailSweep";

describe("reviewed ranges", () => {
  it("merges overlapping and touching ranges", () => {
    expect(mergeRanges([["2026-12-05", "2026-12-11"], ["2026-11-01", "2026-11-30"], ["2026-12-01", "2026-12-04"]])).toEqual([["2026-11-01", "2026-12-11"]]);
    expect(mergeRanges([["2026-12-05", "2026-12-11"], ["2026-11-01", "2026-11-20"]])).toEqual([["2026-11-01", "2026-11-20"], ["2026-12-05", "2026-12-11"]]);
    expect(addRange([["2026-12-05", "2026-12-11"]], ["2026-12-08", "2026-12-12"])).toEqual([["2026-12-05", "2026-12-12"]]);
  });
  it("drops malformed ranges when reading the state", () => {
    expect(readState({ ranges: [["x", "y"], ["2026-12-05", "2026-12-01"], ["2026-12-01", "2026-12-02"]], seen: { a: { h: 5, n: 2 }, b: "bad" } }))
      .toEqual({ ranges: [["2026-12-01", "2026-12-02"]], seen: { a: { h: "5", n: 2 } }, ignore: [] });
    expect(readState(null)).toEqual({ ranges: [], seen: {}, ignore: [] });
    expect(readState({ ignore: ["A@X.com", "a@x.com", "junk"] }).ignore).toEqual(["a@x.com"]);
  });
  it("finds the days not yet reviewed", () => {
    const rs: [string, string][] = [["2026-11-10", "2026-11-20"], ["2026-12-01", "2026-12-11"]];
    expect(gaps(rs, "2026-11-01", "2026-12-11")).toEqual([["2026-11-01", "2026-11-09"], ["2026-11-21", "2026-11-30"]]);
    expect(gaps(rs, "2026-12-02", "2026-12-05")).toEqual([]);
    expect(gaps([], "2026-12-02", "2026-12-05")).toEqual([["2026-12-02", "2026-12-05"]]);
    expect(gaps(rs, "2026-11-15", "2026-12-15")).toEqual([["2026-11-21", "2026-11-30"], ["2026-12-12", "2026-12-15"]]);
  });
});

describe("automatic sweep range", () => {
  it("reads the past week the first time", () => {
    expect(autoRange([], "2026-12-11")).toEqual(["2026-12-05", "2026-12-11"]);
  });
  it("then reads from yesterday, or from the end of what was reviewed, at most a week back", () => {
    expect(autoRange([["2026-12-05", "2026-12-11"]], "2026-12-11")).toEqual(["2026-12-10", "2026-12-11"]);
    expect(autoRange([["2026-12-05", "2026-12-08"]], "2026-12-11")).toEqual(["2026-12-08", "2026-12-11"]);
    expect(autoRange([["2026-11-01", "2026-11-20"]], "2026-12-11")).toEqual(["2026-12-05", "2026-12-11"]);
  });
  it("ignores a range reviewed in the future by mistake", () => {
    expect(autoRange([["2026-12-20", "2026-12-21"]], "2026-12-11")).toEqual(["2026-12-05", "2026-12-11"]);
  });
});

describe("stepping back", () => {
  it("takes the month before the earliest reviewed day", () => {
    expect(stepBack([["2026-12-05", "2026-12-11"]], "2026-12-11")).toEqual(["2026-11-05", "2026-12-04"]);
    expect(stepBack([["2026-11-05", "2026-12-11"]], "2026-12-11")).toEqual(["2026-10-05", "2026-11-04"]);
    expect(stepBack([], "2026-12-11")).toEqual(["2026-11-12", "2026-12-11"]);
  });
  it("handles short months and years", () => {
    expect(stepBack([["2026-03-31", "2026-04-10"]], "2026-12-11")).toEqual(["2026-03-01", "2026-03-30"]);
    expect(stepBack([["2026-01-15", "2026-02-01"]], "2026-12-11")).toEqual(["2025-12-15", "2026-01-14"]);
  });
  it("has presets", () => {
    expect(preset("week", "2026-12-11")).toEqual(["2026-12-05", "2026-12-11"]);
    expect(preset("month", "2026-12-11")).toEqual(["2026-11-12", "2026-12-11"]);
  });
});

describe("the Gmail search", () => {
  it("covers every folder but spam, trash and bulk, by local midnight", () => {
    const q = threadQuery("2026-12-05", "2026-12-11", "me+capture@example.com");
    const a = Math.floor(new Date("2026-12-05T00:00:00").getTime() / 1000), b = Math.floor(new Date("2026-12-12T00:00:00").getTime() / 1000);
    expect(q).toBe(`after:${a} before:${b} -in:spam -in:trash -in:chats -category:promotions -category:social -category:forums -deliveredto:me+capture@example.com`);
    expect(q).not.toContain("in:inbox");
  });
  it("reads a thread again only when it changed", () => {
    expect(toRead([{ id: "a", historyId: "1" }, { id: "b", historyId: "9" }, { id: "c", historyId: "3" }], { a: { h: "1", n: 2 }, b: { h: "4", n: 1 } }))
      .toEqual([{ id: "b", historyId: "9", again: true }, { id: "c", historyId: "3", again: false }]);
  });
});

const T = (ms: Partial<MailThread["messages"][number]>[]): MailThread => ({ id: "t", messages: ms });

describe("noise", () => {
  it("skips automated mail the owner never answered", () => {
    expect(isNoise(T([{ from: "Shop <no-reply@shop.com>" }, { from: "notifications@github.com" }]))).toBe(true);
    expect(isNoise(T([{ from: "Deals", labelIds: ["CATEGORY_PROMOTIONS"] }]))).toBe(true);
    expect(isNoise(T([]))).toBe(true);
  });
  it("keeps people, and anything the owner wrote in", () => {
    expect(isNoise(T([{ from: "Ryan Lee <ryan@example.com>" }]))).toBe(false);
    expect(isNoise(T([{ from: "support@vendor.com" }, { from: "Me <me@example.com>", labelIds: ["SENT"] }]))).toBe(false);
  });
  it("reads automated mail that asks the owner to act (a pickup, a bill, a form)", () => {
    const cvs = T([{ from: "CVS <shop@mynotifications.cvs.com>", subject: "Your order is ready for store pickup!", labelIds: ["CATEGORY_UPDATES", "INBOX"] }]);
    expect(isActionable(cvs)).toBe(true);
    expect(isNoise(cvs)).toBe(false);
    expect(isNoise(T([{ from: "no-reply@pharmacy.com", snippet: "Your prescription is ready at 12 Main St" }]))).toBe(false);
    expect(isNoise(T([{ from: "notifications@library.org", subject: "A hold is ready for you" }]))).toBe(false);
    expect(isNoise(T([{ from: "billing@power.com", subject: "Your bill is due on Jan 4" }]))).toBe(false);
    expect(isNoise(T([{ from: "alerts@ups.com", subject: "Delivery attempt: we missed you" }]))).toBe(false);
  });
  it("still skips automated news that needs nothing", () => {
    expect(isNoise(T([{ from: "no-reply@shop.com", subject: "Your order has shipped" }]))).toBe(true);
    expect(isNoise(T([{ from: "receipts@shop.com", subject: "Your receipt", snippet: "Thanks for your order! We'll email you when it's ready." }]))).toBe(true);
    expect(isNoise(T([{ from: "Deals", subject: "Ready for pickup today only!", labelIds: ["CATEGORY_PROMOTIONS"] }]))).toBe(true);
  });
  it("tells the AI whether the thread is still in the Inbox", () => {
    expect(inInbox(T([{ from: "a@b.c", labelIds: ["INBOX"] }]))).toBe(true);
    expect(inInbox(T([{ from: "a@b.c", labelIds: ["CATEGORY_UPDATES"] }]))).toBe(false);
    expect(inInbox(T([{ from: "a@b.c" }]))).toBe(undefined);
    expect(threadText(T([{ from: "a@b.c", subject: "x", labelIds: ["IMPORTANT"] }]))).toContain("archived");
    expect(threadText(T([{ from: "a@b.c", subject: "x", labelIds: ["INBOX"] }]))).toContain("Still in the owner's Inbox");
  });
  it("skips spam and trash", () => {
    expect(isNoise(T([{ from: "Ryan <ryan@example.com>", labelIds: ["TRASH"] }]))).toBe(true);
  });
});

describe("thread text", () => {
  it("cuts quoted replies", () => {
    expect(ownWords("Sounds great!\n\nOn Tue, Dec 8, 2026 at 9:00 AM Ryan <r@x.com> wrote:\n> old text")).toBe("Sounds great!");
    expect(ownWords("Yes.\nOn Tue, Dec 8, 2026 at 9:00 AM Ryan Lee <r@x.com>\nwrote:\n> old")).toBe("Yes.");
    expect(ownWords("Fine\n\nFrom: Ryan\nSent: Monday\nTo: me\n\nold")).toBe("Fine");
    expect(ownWords("Hi\n> quoted\nthere")).toBe("Hi\nthere");
  });
  it("marks the owner's messages and the ones read before", () => {
    const t = T([
      { from: "Ryan Lee <ryan@example.com>", to: "me@example.com", date: "Tue, 8 Dec 2026 09:00:00 -0500", subject: "Lingua Latina Plus", body: "The beta is live." },
      { from: "Me <me@example.com>", date: "Tue, 8 Dec 2026 10:00:00 -0500", subject: "Re: Lingua Latina Plus", body: "Great!\n\nOn Tue Ryan wrote:\n> The beta is live.", labelIds: ["SENT"] },
      { from: "Ryan Lee <ryan@example.com>", date: "Thu, 10 Dec 2026 09:00:00 -0500", subject: "Re: Lingua Latina Plus", body: "200 students signed up." },
    ]);
    const s = threadText(t, 2);
    expect(s).toContain("Subject: Lingua Latina Plus");
    expect(s).toContain("the first 2 were read before");
    expect(s).toContain("--- (read before) Ryan Lee, Tue, 8 Dec");
    expect(s).toContain("--- (read before) Me, Tue, 8 Dec 2026 10:00:00 -0500\nGreat!");
    expect(s).not.toContain("> The beta");
    expect(s).toContain("--- Ryan Lee, Thu, 10 Dec 2026 09:00:00 -0500\n200 students");
    expect(threadWith(t)).toBe("Ryan Lee");
    expect(threadSubject({ id: "x", messages: [{ subject: "Re: Fwd: Plans" }] })).toBe("Plans");
  });
  it("keeps the newest messages of a long thread", () => {
    const t = T(Array.from({ length: 10 }, (_, i) => ({ from: "A <a@x.com>", date: "d" + i, body: String(i).repeat(3000) })));
    const s = threadText(t, 0, 10000);
    expect(s.length).toBeLessThanOrEqual(10000);
    expect(s).toContain("earlier messages left out");
    expect(s).toContain("9".repeat(3000));
  });
});

describe("small things", () => {
  it("words a range", () => {
    expect(rangeText(["2026-12-05", "2026-12-11"])).toBe("Dec 5 – Dec 11, 2026");
    expect(rangeText(["2025-12-05", "2026-01-11"])).toBe("Dec 5, 2025 – Jan 11, 2026");
    expect(rangeText(["2026-12-05", "2026-12-05"])).toBe("Dec 5, 2026");
  });
  it("keeps the newest seen threads", () => {
    expect(Object.keys(trimSeen({ a: { h: "1", n: 1 }, b: { h: "1", n: 1 }, c: { h: "1", n: 1 } }, 2))).toEqual(["b", "c"]);
  });
});

describe("ignored senders", () => {
  it("reads addresses", () => {
    expect(addrOf("Ryan Lee <Ryan@Example.com>")).toBe("ryan@example.com");
    expect(addrOf("ryan@example.com")).toBe("ryan@example.com");
    expect(addrOf("Ryan")).toBe("");
    expect(threadAddr(T([{ from: "Me <me@x.com>", labelIds: ["SENT"] }, { from: "Ann <ann@x.com>" }]))).toBe("ann@x.com");
  });
  it("skips a thread only when every sender is ignored and the owner never wrote", () => {
    expect(isIgnored(T([{ from: "Shop <deals@shop.com>" }]), ["deals@shop.com"])).toBe(true);
    expect(isIgnored(T([{ from: "Shop <deals@shop.com>" }, { from: "Ann <ann@x.com>" }]), ["deals@shop.com"])).toBe(false);
    expect(isIgnored(T([{ from: "Shop <deals@shop.com>" }, { from: "Me", labelIds: ["SENT"] }]), ["deals@shop.com"])).toBe(false);
    expect(isIgnored(T([{ from: "Shop <deals@shop.com>" }]), [])).toBe(false);
  });
});
