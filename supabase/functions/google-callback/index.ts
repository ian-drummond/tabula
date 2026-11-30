// Google sends the browser here after sign-in (verify_jwt is off in supabase/config.toml).
// We trust only the signed `state` made by the `google` function: it names the user, the page to return to,
// and expires after 10 minutes. We swap the code for tokens, keep the refresh token, and send the browser home.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const enc = new TextEncoder();
async function hmac(data: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const unb64 = (s: string) => atob(s.replace(/-/g, "+").replace(/_/g, "/"));
const back = (origin: string, result: string) => Response.redirect(`${origin}/?google=${result}`, 302);

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const secret = Deno.env.get("GOOGLE_CLIENT_SECRET"), clientId = Deno.env.get("GOOGLE_CLIENT_ID");
  const state = u.searchParams.get("state") || "";
  const [payload, sig] = state.split(".");
  if (!secret || !clientId || !payload || !sig || (await hmac(payload, secret)) !== sig) {
    return new Response("This sign-in link is not valid. Close this tab and try Connect again.", { status: 400 });
  }
  let st: { uid: string; origin: string; exp: number };
  try { st = JSON.parse(unb64(payload)); } catch { return new Response("Bad state", { status: 400 }); }
  if (Date.now() > st.exp) return back(st.origin, "expired");
  if (u.searchParams.get("error") || !u.searchParams.get("code")) return back(st.origin, "denied");

  const base = Deno.env.get("SUPABASE_URL")!;
  const tok = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: u.searchParams.get("code")!,
      client_id: clientId,
      client_secret: secret,
      redirect_uri: `${base}/functions/v1/google-callback`,
      grant_type: "authorization_code",
    }),
  }).then((r) => r.json());
  if (!tok.refresh_token) return back(st.origin, "failed");

  let email: string | null = null;
  try {
    const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: "Bearer " + tok.access_token } }).then((r) => r.json());
    email = info.email || null;
  } catch { /* email is only for display */ }

  const admin = createClient(base, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await admin.from("google_tokens").upsert({ owner: st.uid, refresh_token: tok.refresh_token, scope: tok.scope || null, email, updated_at: new Date().toISOString() });
  return back(st.origin, error ? "failed" : "connected");
});
