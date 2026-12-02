import { describe, it, expect, vi } from "vitest";

vi.mock("./supabase", () => ({ supabase: {}, configured: false }));
// platform.ts attaches helpers to window when it loads
vi.stubGlobal("window", {});
const { firstJson } = await import("./platform");

describe("firstJson: pull the first JSON value out of an AI reply", () => {
  it("parses plain JSON objects and arrays", () => {
    expect(firstJson('{"a":1}')).toEqual({ a: 1 });
    expect(firstJson("[1,2,3]")).toEqual([1, 2, 3]);
  });
  it("strips a code fence, with or without the json tag", () => {
    expect(firstJson('```json\n{"a":[1]}\n```')).toEqual({ a: [1] });
    expect(firstJson('```\n{"a":2}\n```')).toEqual({ a: 2 });
  });
  it("skips prose before and after the value", () => {
    expect(firstJson('Here you go: {"a":1} hope that helps')).toEqual({ a: 1 });
  });
  it("handles nesting and braces or escaped quotes inside strings", () => {
    expect(firstJson('{"a":{"b":[{"c":"}"}]},"d":"say \\"hi\\" {"}')).toEqual({ a: { b: [{ c: "}" }] }, d: 'say "hi" {' });
  });
  it("returns only the first value when two follow each other", () => {
    expect(firstJson('{"a":1} {"b":2}')).toEqual({ a: 1 });
  });
  it("returns null when there is no JSON, it is cut off, or it is malformed", () => {
    expect(firstJson("no json here")).toBeNull();
    expect(firstJson("")).toBeNull();
    expect(firstJson('{"a":1')).toBeNull();
    expect(firstJson("{a:1}")).toBeNull();
  });
});
