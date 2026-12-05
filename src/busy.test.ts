import { describe, expect, it } from "vitest";
import { countdown, estimate, instrument, learn, track } from "./busy";

describe("countdown", () => {
  it("counts whole seconds down to the estimate", () => {
    expect(countdown(5000, 0)).toBe("5s");
    expect(countdown(5000, 1200)).toBe("4s");
    expect(countdown(5000, 4100)).toBe("1s");
  });
  it("says Almost done once past the estimate", () => {
    expect(countdown(5000, 5000)).toBe("Almost done");
    expect(countdown(5000, 9000)).toBe("Almost done");
  });
});

describe("learn", () => {
  it("moves the estimate part of the way toward what it took", () => {
    expect(learn("ai", 10000, { ai: 5000 }).ai).toBe(6500);
    expect(learn("save", 200, {}).save).toBe(480); // from the first guess of 600
  });
  it("caps one very slow run so it cannot swamp the estimate", () => {
    expect(learn("ai", 600000, { ai: 5000 }).ai).toBe(21500);
  });
  it("starts from a first guess with nothing stored", () => {
    expect(estimate("ai")).toBeGreaterThan(0);
  });
});

describe("instrument", () => {
  it("passes writes and AI calls through unchanged", async () => {
    const calls: string[] = [];
    const db = { doc: (p: string) => ({ get: async () => p, set: async (o: { v: number }) => { calls.push("set " + p + " " + o.v); return true; }, delete: async () => { calls.push("del " + p); } }) };
    const sample = Object.assign(async (q: string) => ({ text: q }), { json: async (q: string) => ({ q }), limits: async () => ({ images: false }) });
    const w = instrument({ db, sample, other: 1 }) as { db: typeof db; sample: typeof sample; other: number };
    expect(await w.db.doc("items/a").set({ v: 2 })).toBe(true);
    await w.db.doc("items/b").delete();
    expect(await w.db.doc("items/c").get()).toBe("items/c");
    expect(await w.sample("hi")).toEqual({ text: "hi" });
    expect(await w.sample.json("x")).toEqual({ q: "x" });
    expect(await w.sample.limits()).toEqual({ images: false });
    expect(w.other).toBe(1);
    expect(calls).toEqual(["set items/a 2", "del items/b"]);
  });
  it("returns a failed write's error to the caller", async () => {
    await expect(track(Promise.reject(new Error("no")), "save")).rejects.toThrow("no");
  });
});
