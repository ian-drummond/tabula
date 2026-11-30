// Second Thoughts Google connection: start sign-in, report status, disconnect.
// Supabase verifies the caller's JWT before this code runs. The refresh token lives in public.google_tokens
// and is only ever read by Edge Functions (service role).
// Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/drive.file",
].join(" ");

const enc = new TextEncoder();
async function hmac(data: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const b64 = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(jwt);
    const uid = u?.user?.id;
    if (!uid) return json({ error: "not signed in" }, 401);
    const body = await req.json().catch(() => ({}));
    const action = body.action;

    if (action === "status") {
      const { data } = await admin.from("google_tokens").select("email, scope, updated_at").eq("owner", uid).maybeSingle();
      return json({ connected: !!data, email: data?.email || null, scope: data?.scope || null });
    }

    if (action === "start") {
      const clientId = Deno.env.get("GOOGLE_CLIENT_ID"), secret = Deno.env.get("GOOGLE_CLIENT_SECRET");
      if (!clientId || !secret) return json({ error: "Google is not configured on the server" }, 500);
      const origin = String(body.origin || "");
      if (!/^https:\/\/[\w.-]+(:\d+)?$/.test(origin) && !/^http:\/\/localhost(:\d+)?$/.test(origin)) return json({ error: "bad origin" }, 400);
      const payload = b64(JSON.stringify({ uid, origin, exp: Date.now() + 10 * 60_000 }));
      const state = payload + "." + (await hmac(payload, secret));
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: `${url}/functions/v1/google-callback`,
        response_type: "code",
        scope: SCOPES,
        access_type: "offline",
        prompt: "consent",
        include_granted_scopes: "true",
        state,
      });
      return json({ url: "https://accounts.google.com/o/oauth2/v2/auth?" + q });
    }

    if (action === "disconnect") {
      const { data } = await admin.from("google_tokens").select("refresh_token").eq("owner", uid).maybeSingle();
      if (data?.refresh_token) {
        await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token: data.refresh_token }),
        }).catch(() => {});
      }
      await admin.from("google_tokens").delete().eq("owner", uid);
      return json({ connected: false });
    }

    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}
