import { describe, it, expect } from "vitest";
import { enqueue, isNetErr, netWords, storedUserId, type Pending } from "./offline";

const p = (o: Partial<Pending>): Pending => ({ coll: "items", id: "a", op: "set", at: 1, ...o });

describe("the outbox", () => {
  it("keeps one change per record, with the first change's base and version", () => {
    let l = enqueue([], p({ data: { text: "A" }, base: { text: "0" }, known: "v1" }));
    l = enqueue(l, p({ data: { text: "B" }, base: { text: "A" }, known: "v1" }));
    l = enqueue(l, p({ id: "b", data: { text: "x" } }));
    expect(l).toHaveLength(2);
    expect(l[0]).toMatchObject({ data: { text: "B" }, base: { text: "0" }, known: "v1" });
  });
  it("a delete after a save is just a delete", () => {
    const l = enqueue(enqueue([], p({ data: { text: "A" }, known: "v1" })), p({ op: "delete" }));
    expect(l).toEqual([expect.objectContaining({ op: "delete", known: "v1" })]);
  });
});

describe("telling a lost connection from a refused change", () => {
  it("reads supabase-js and browser fetch failures as no connection", () => {
    expect(isNetErr({ message: "TypeError: Failed to fetch", code: "" })).toBe(true);
    expect(isNetErr({ message: "Load failed", code: "" })).toBe(true);
    expect(isNetErr(new TypeError("NetworkError when attempting to fetch resource."))).toBe(true);
    expect(isNetErr({ name: "AuthRetryableFetchError", message: "x" })).toBe(true);
  });
  it("doesn't read a database refusal as no connection", () => {
    expect(isNetErr({ message: "new row violates row-level security policy", code: "42501" })).toBe(false);
    expect(isNetErr(new Error("This record keeps changing on another device."))).toBe(false);
    expect(isNetErr(null)).toBe(false);
  });
});

describe("the status words", () => {
  it("says only what matters", () => {
    expect(netWords({ online: true, waiting: 0, syncing: false })).toBe("");
    expect(netWords({ online: false, waiting: 0, syncing: false })).toBe("Offline");
    expect(netWords({ online: false, waiting: 1, syncing: false })).toBe("Offline · 1 change waiting");
    expect(netWords({ online: true, waiting: 3, syncing: true })).toBe("Syncing 3 changes…");
  });
});

describe("the account on the device", () => {
  it("finds the user id in the stored session", () => {
    const m = new Map([["other", "1"], ["sb-abc-auth-token", JSON.stringify({ access_token: "t", user: { id: "u1" } })]]);
    const ls = { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null };
    expect(storedUserId(ls)).toBe("u1");
    expect(storedUserId({ length: 0, key: () => null, getItem: () => null })).toBe("");
  });
});
