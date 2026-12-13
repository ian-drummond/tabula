// The I/O half of voice-note transcription (owner, 2026-12-13), shared by the transcribe function and capture-in.
// Reads a stored audio piece, sends it to OpenAI, and keeps the words next to it (`<path>.txt`). A second call for the same piece
// gets the kept words, or waits for a call already running (`<path>.wip`), so nothing is paid for twice. The rules with no I/O are
// in ./transcribe.ts (tested).
import { defaultModels, MAX_BYTES, pickModel, readReply, textPath, uploadName, wipFresh, workPath } from "./transcribe.ts";

const BUCKET = "images";
export type Result = { ok: true; text: string; cached?: boolean } | { ok: false; reason: string };

// deno-lint-ignore no-explicit-any
async function readText(admin: any, path: string): Promise<string | null> {
  const { data, error } = await admin.storage.from(BUCKET).download(path);
  if (error || !data) return null;
  return await (data as Blob).text();
}
// deno-lint-ignore no-explicit-any
async function putText(admin: any, path: string, text: string) {
  await admin.storage.from(BUCKET).upload(path, new Blob([text], { type: "text/plain" }), { upsert: true, contentType: "text/plain" });
}

/** The words of one stored piece. `secs` (when known) picks the model; `prompt` carries the owner's words and the piece before. */
// deno-lint-ignore no-explicit-any
export async function transcribeStored(admin: any, path: string, o: { secs?: number | null; prompt?: string } = {}): Promise<Result> {
  const kept = await readText(admin, textPath(path));
  if (kept !== null) return { ok: true, text: kept, cached: true };
  const key = (Deno.env.get("OPENAI_API_KEY") || "").trim();
  if (!key) return { ok: false, reason: "no_key" };
  /* someone else is already on it: wait for their words rather than paying again */
  const wip = await readText(admin, workPath(path));
  if (wip !== null && wipFresh(Number(wip), Date.now())) {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      const t = await readText(admin, textPath(path));
      if (t !== null) return { ok: true, text: t, cached: true };
    }
    return { ok: false, reason: "working" };
  }
  await putText(admin, workPath(path), String(Date.now()));
  try {
    const { data: audio, error } = await admin.storage.from(BUCKET).download(path);
    if (error || !audio) return { ok: false, reason: "missing" };
    const blob = audio as Blob;
    if (blob.size > MAX_BYTES) return { ok: false, reason: "too_big" };
    if (blob.size < 200) return { ok: true, text: "" };
    const model = pickModel(defaultModels((k) => Deno.env.get(k)), blob.size, o.secs);
    const form = new FormData();
    form.append("file", new File([blob], uploadName(path), { type: blob.type || "audio/mp4" }));
    form.append("model", model);
    form.append("response_format", "json");
    if (o.prompt) form.append("prompt", o.prompt);
    const r = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { authorization: "Bearer " + key },
      body: form,
      signal: AbortSignal.timeout(280_000),
    });
    const body = await r.json().catch(() => ({}));
    const out = readReply(r.status, body);
    if (!out.ok) { console.error("transcribe", r.status, JSON.stringify(body).slice(0, 300)); return out; }
    await putText(admin, textPath(path), out.text);
    return out;
  } catch (e) {
    console.error(e);
    return { ok: false, reason: String((e as Error)?.name) === "TimeoutError" ? "timeout" : "upstream" };
  } finally {
    await admin.storage.from(BUCKET).remove([workPath(path)]).catch(() => {});
  }
}

/** Run work that must finish even when the caller hangs up (the phone locked): Supabase keeps the function alive for it. */
export function keepAlive(p: Promise<unknown>) {
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt && typeof rt.waitUntil === "function") rt.waitUntil(p.catch(() => {}));
}
