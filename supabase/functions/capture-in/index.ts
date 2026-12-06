// Second Thoughts capture from outside the app (an iPhone Shortcut, the share sheet, anything that can POST).
// It cannot sign in, so it carries a personal token instead (header x-capture-token) and saves the text as a draft for
// one owner. With "process": true the app processes it the next time it opens; otherwise it waits in Drafts.
// Secrets: CAPTURE_TOKEN (a long random string you choose) and CAPTURE_OWNER (your user id, from Supabase > Authentication).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided. JWT checking is off for this function (supabase/config.toml).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "x-capture-token, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const same = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const token = Deno.env.get("CAPTURE_TOKEN") || "", owner = Deno.env.get("CAPTURE_OWNER") || "";
  if (token.length < 24 || !owner) return json({ error: "capture-in is not set up (CAPTURE_TOKEN of 24+ characters and CAPTURE_OWNER)" }, 500);
  if (!same(req.headers.get("x-capture-token") || "", token)) return json({ error: "wrong token" }, 401);
  const body = await req.json().catch(() => null);
  // text, and optionally a shared page's title and link (the Share sheet hands a Shortcut either); no line twice
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const parts: string[] = [];
  for (const s of [str(body?.title), str(body?.text), str(body?.url)]) {
    if (!s || parts.some((x) => x.includes(s))) continue;
    for (let i = parts.length - 1; i >= 0; i--) if (s.includes(parts[i])) parts.splice(i, 1);
    parts.push(s);
  }
  const text = parts.join("\n");
  if (!text) return json({ error: "text or url required" }, 400);
  if (text.length > 100_000) return json({ error: "text too long" }, 413);
  const now = Date.now(), id = "d" + now.toString(36) + Math.random().toString(36).slice(2, 6);
  const data: Record<string, unknown> = { id, text, pill: "auto", created: now, updated: now, src: String(body?.source || "Shortcut").slice(0, 60) };
  if (body?.process) data.status = "incoming";
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await admin.from("records").insert({ owner, coll: "drafts", id, data });
  if (error) return json({ error: "could not save" }, 500);
  return json({ ok: true, id, note: body?.process ? "It will be processed the next time Second Thoughts opens." : "Saved to Drafts." });
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}
