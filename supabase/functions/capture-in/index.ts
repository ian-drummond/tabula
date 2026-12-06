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
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if (Array.isArray(body?.images)) return photos(admin, owner, body);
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
  const { error } = await admin.from("records").insert({ owner, coll: "drafts", id, data });
  if (error) return json({ error: "could not save" }, 500);
  return json({ ok: true, id, note: body?.process ? "It will be processed the next time Second Thoughts opens." : "Saved to Drafts." });
});

/* Photos shared from the Photos app: { images: [{ data: base64 JPEG, taken?: ISO date }] }, already made small by the Shortcut
   (Resize Image). Each is stored in the private images bucket and gets an image record with `place: "ask"`: the app asks
   which event or item it belongs to the next time it opens, suggesting what is on the day it was taken. The app reads the
   photo's own EXIF date when `taken` is missing. With `import: true` (a Shortcut sending a month of photos, one request
   each) they wait in the Inbox's Photos to sort review instead, which keeps the best one or two of each day or event. */
const MAX_PHOTOS = 20, MAX_BYTES = 2_000_000;
// deno-lint-ignore no-explicit-any
async function photos(admin: any, owner: string, body: any) {
  const list = (body.images as unknown[]).slice(0, MAX_PHOTOS + 1);
  if (!list.length) return json({ error: "no images" }, 400);
  if (list.length > MAX_PHOTOS) return json({ error: `at most ${MAX_PHOTOS} photos at once` }, 413);
  const note = typeof body.text === "string" ? body.text.trim().slice(0, 2000) : "";
  const batch = "sh" + Date.now().toString(36);
  let n = 0;
  for (const raw of list) {
    const o = typeof raw === "string" ? { data: raw } : (raw as Record<string, unknown>) || {};
    const b64 = String(o.data || "").replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
    let bytes: Uint8Array;
    try { bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch { return json({ error: "an image is not base64" }, 400); }
    if (bytes.length > MAX_BYTES) return json({ error: "an image is over 2 MB: resize it in the Shortcut first" }, 413);
    const png = bytes[0] === 0x89 && bytes[1] === 0x50, jpg = bytes[0] === 0xff && bytes[1] === 0xd8;
    if (!png && !jpg) return json({ error: "send JPEG or PNG (Convert Image in the Shortcut)" }, 415);
    const aid = crypto.randomUUID() + (png ? ".png" : ".jpg");
    const up = await admin.storage.from("images").upload(`${owner}/${aid}`, bytes, { contentType: png ? "image/png" : "image/jpeg", upsert: false });
    if (up.error) return json({ error: "could not store an image", saved: n }, 500);
    const now = Date.now(), id = "im-" + crypto.randomUUID().slice(0, 8);
    const taken = typeof o.taken === "string" && /^\d{4}-\d{2}-\d{2}/.test(o.taken) ? o.taken.slice(0, 25) : undefined;
    const data: Record<string, unknown> = { id, aid, parent: "", src: String(body.source || "Shared from iPhone").slice(0, 60), name: "", desc: "",
      people: [], w: 0, h: 0, at: new Date(now).toISOString().slice(0, 16), created: now, place: "ask", batch, bytes: bytes.length, ...(png ? { png: true } : {}), ...(body.import ? { imp: true } : {}), ...(taken ? { taken } : {}), ...(note ? { note } : {}) };
    const { error } = await admin.from("records").insert({ owner, coll: "imgs", id, data });
    if (error) return json({ error: "could not save an image record", saved: n }, 500);
    n++;
  }
  return json({ ok: true, saved: n, note: `${n} photo${n === 1 ? "" : "s"} saved. Second Thoughts will ask where ${n === 1 ? "it goes" : "they go"} when it opens.` });
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}
