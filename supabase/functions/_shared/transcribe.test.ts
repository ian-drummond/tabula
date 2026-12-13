import { describe, expect, it } from "vitest";
import { audioType, defaultModels, extFor, okPath, pickModel, promptFor, readReply, textPath, uploadName, wipFresh, WIP_MS } from "./transcribe";

const M = { short: "gpt-4o-transcribe", long: "whisper-1" };

describe("which model reads a piece", () => {
  it("sends the app's short pieces to the short model and long memos to the long one", () => {
    expect(pickModel(M, 2_000_000, 240)).toBe("gpt-4o-transcribe");
    expect(pickModel(M, 2_000_000, 20 * 60)).toBe("whisper-1");
  });
  it("judges an unknown length by size", () => {
    expect(pickModel(M, 3 * 1024 * 1024)).toBe("gpt-4o-transcribe");
    expect(pickModel(M, 20 * 1024 * 1024, null)).toBe("whisper-1");
  });
  it("reads the models from the secrets, with defaults", () => {
    expect(defaultModels(() => undefined)).toEqual(M);
    expect(defaultModels((k) => (k === "TRANSCRIBE_MODEL" ? " gpt-x " : undefined)).short).toBe("gpt-x");
  });
});

describe("paths", () => {
  const u = "8d6c1c7e-0000-4000-8000-000000000000";
  it("allows only audio in the owner's own folder", () => {
    expect(okPath(u + "/abc-123.m4a", u)).toBe(true);
    expect(okPath(u + "/abc.webm", u)).toBe(true);
    expect(okPath("someone-else/abc.m4a", u)).toBe(false);
    expect(okPath(u + "/../x/abc.m4a", u)).toBe(false);
    expect(okPath(u + "/sub/abc.m4a", u)).toBe(false);
    expect(okPath(u + "/photo.jpg", u)).toBe(false);
    expect(okPath(42, u)).toBe(false);
    expect(okPath(u + "/a.m4a", "")).toBe(false);
  });
  it("keeps the transcript beside the audio", () => {
    expect(textPath(u + "/a.m4a")).toBe(u + "/a.m4a.txt");
  });
  it("names the upload so OpenAI knows the format", () => {
    expect(uploadName("u/a.caf")).toBe("a.m4a");
    expect(uploadName("u/a.webm")).toBe("a.webm");
  });
  it("works out types and extensions", () => {
    expect(audioType("x.m4a")).toBe("audio/mp4");
    expect(audioType("x.webm")).toBe("audio/webm");
    expect(audioType("noext")).toBe("audio/mp4");
    expect(extFor("audio/webm;codecs=opus")).toBe("webm");
    expect(extFor("audio/mp4")).toBe("m4a");
    expect(extFor("", "New Recording 12.m4a")).toBe("m4a");
    expect(extFor("application/octet-stream", "memo.wav")).toBe("wav");
  });
});

describe("the prompt", () => {
  it("lists the owner's words and ends with what came before", () => {
    const p = promptFor(["Veracross", "Ulli", "Ulli", ""], "one two three");
    expect(p).toBe("Names and words: Veracross, Ulli. one two three");
  });
  it("keeps only the tail of the earlier text", () => {
    const before = Array.from({ length: 200 }, (_, i) => "w" + i).join(" ");
    const p = promptFor([], before);
    expect(p.startsWith("w140")).toBe(true);
    expect(p.endsWith("w199")).toBe(true);
  });
  it("is empty with nothing to say", () => {
    expect(promptFor(null, undefined)).toBe("");
  });
});

describe("reading the reply", () => {
  it("returns the text", () => {
    expect(readReply(200, { text: " Hello there. " })).toEqual({ ok: true, text: "Hello there." });
  });
  it("says why there is none", () => {
    expect(readReply(401, {})).toEqual({ ok: false, reason: "key" });
    expect(readReply(429, {})).toEqual({ ok: false, reason: "busy" });
    expect(readReply(400, { error: { message: "Maximum content size limit (26214400) exceeded" } })).toEqual({ ok: false, reason: "too_big" });
    expect(readReply(400, { error: { message: "audio duration 1700 seconds is longer than 1500 seconds" } })).toEqual({ ok: false, reason: "too_big" });
    expect(readReply(400, { error: { message: "Invalid file format." } })).toEqual({ ok: false, reason: "format" });
    expect(readReply(500, {})).toEqual({ ok: false, reason: "upstream" });
    expect(readReply(200, {})).toEqual({ ok: false, reason: "upstream" });
  });
});

describe("work already running", () => {
  it("counts as running for a few minutes", () => {
    expect(wipFresh(1000, 1000 + WIP_MS - 1)).toBe(true);
    expect(wipFresh(1000, 1000 + WIP_MS + 1)).toBe(false);
    expect(wipFresh(NaN, 5)).toBe(false);
  });
});
