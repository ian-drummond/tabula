// Second Thoughts voice notes (owner, 2026-12-13): turn a stored audio piece into words. Only signed-in users can call it.
//   { op: "status" }                          whether the OpenAI key is set
//   { path, secs?, words?, before? }          the words of one piece in the owner's folder of the "images" bucket
// The work carries on when the app hangs up (a locked phone), and the words are kept beside the audio (`<path>.txt`), so the app
// gets them the next time it asks without paying again. Replies are always 200: { ok: true, text } or { ok: false, reason }.
// Secrets: OPENAI_API_KEY (required); TRANSCRIBE_MODEL (default gpt-4o-transcribe), TRANSCRIBE_MODEL_LONG (default whisper-1, for
// pieces over 8 minutes); TRANSCRIBE_DAILY_CAP (default 300 pieces a day, counted in public.ai_usage when that table exists).
// Only the audio and a short prompt (the owner's glossary words and the end of the piece before) go to OpenAI.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { okPath, promptFor } from "../_shared/transcribe.ts";
import { keepAlive, transcribeStored } from "../_shared/transcribeRun.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(jwt);
    const uid = u?.user?.id;
    if (!uid) return json({ ok: false, reason: "signin" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body.op === "status") return json({ ok: true, key: !!(Deno.env.get("OPENAI_API_KEY") || "").trim() });
    if (!okPath(body.path, uid)) return json({ ok: false, reason: "path" });
    const cap = Number(Deno.env.get("TRANSCRIBE_DAILY_CAP") || 300);
    const { data: n, error: capErr } = await admin.rpc("ai_usage_bump", { p_owner: uid, p_kind: "transcribe" });
    if (!capErr && (n as number) > cap) return json({ ok: false, reason: "cap" });
    const secs = typeof body.secs === "number" ? body.secs : null;
    const work = transcribeStored(admin, body.path, { secs, prompt: promptFor(body.words, body.before) });
    keepAlive(work);
    return json(await work);
  } catch (e) {
    console.error(e);
    return json({ ok: false, reason: "upstream" });
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}
