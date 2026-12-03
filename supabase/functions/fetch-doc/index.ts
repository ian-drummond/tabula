// Second Thoughts: fetch a web page or PDF for a document. The browser sends an address; this function fetches it (so the
// owner's browser isn't blocked by other sites' cross-origin rules) and returns the raw text, or the PDF's bytes. It does not
// strip or read anything: the app does that (src/docText.ts). Only signed-in users can call it.
// Guards (guard.ts): https only, no login or odd port in the address, never an address or a private or local host, every
// redirect and every host name's addresses checked again, a time limit, and a size cap.
// Replies are always 200 with { ok: true, ... } or { ok: false, reason }, so the app can say why in plain words.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkUrl, isPrivateIp, kindOf, PDF_CAP, TEXT_CAP } from "./guard.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MAX_HOPS = 5;

async function publicHost(host: string): Promise<"ok" | "blocked" | "network"> {
  const found: string[] = [];
  for (const t of ["A", "AAAA"] as const) {
    try { found.push(...(await Deno.resolveDns(host, t))); } catch { /* none of this type */ }
  }
  if (!found.length) return "network";
  return found.some(isPrivateIp) ? "blocked" : "ok";
}

async function readCapped(r: Response, cap: number): Promise<{ bytes: Uint8Array; truncated: boolean }> {
  const reader = r.body?.getReader();
  if (!reader) return { bytes: new Uint8Array(), truncated: false };
  const parts: Uint8Array[] = [];
  let n = 0, truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (n + value.length > cap) { parts.push(value.subarray(0, cap - n)); n = cap; truncated = true; await reader.cancel().catch(() => {}); break; }
    parts.push(value); n += value.length;
  }
  const bytes = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { bytes.set(p, o); o += p.length; }
  return { bytes, truncated };
}

function decode(bytes: Uint8Array, contentType: string): string {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
  const label = (contentType.match(/charset\s*=\s*["']?([\w-]+)/i) || head.match(/<meta[^>]+charset\s*=\s*["']?([\w-]+)/i) || [])[1] || "utf-8";
  try { return new TextDecoder(label).decode(bytes); } catch { return new TextDecoder("utf-8").decode(bytes); }
}
function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(jwt);
    if (!u?.user?.id) return json({ error: "not signed in" }, 401);
    const body = await req.json().catch(() => ({}));
    let cur = checkUrl(String(body.url || ""));
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      if (!cur.ok) return json({ ok: false, reason: cur.reason });
      const host = await publicHost(cur.url.hostname);
      if (host !== "ok") return json({ ok: false, reason: host });
      let r: Response;
      try {
        r = await fetch(cur.url.href, {
          redirect: "manual",
          signal: AbortSignal.timeout(8000),
          headers: { "user-agent": "SecondThoughts/1.0 (personal document reader)", accept: "text/html,text/plain,application/pdf;q=0.9,*/*;q=0.1" },
        });
      } catch (e) {
        return json({ ok: false, reason: (e as Error).name === "TimeoutError" ? "timeout" : "network" });
      }
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
        await r.body?.cancel().catch(() => {});
        try { cur = checkUrl(new URL(r.headers.get("location")!, cur.url).href); } catch { return json({ ok: false, reason: "bad_url" }); }
        continue;
      }
      if (!r.ok) { await r.body?.cancel().catch(() => {}); return json({ ok: false, reason: "status_" + r.status }); }
      const contentType = r.headers.get("content-type") || "";
      const kind = kindOf(contentType);
      if (!kind) { await r.body?.cancel().catch(() => {}); return json({ ok: true, finalUrl: cur.url.href, contentType }); }
      const cap = kind === "pdf" ? PDF_CAP : TEXT_CAP;
      const declared = Number(r.headers.get("content-length") || 0);
      if (kind === "pdf" && declared > cap) { await r.body?.cancel().catch(() => {}); return json({ ok: false, reason: "too_large" }); }
      try {
        const { bytes, truncated } = await readCapped(r, cap);
        if (kind === "pdf") return truncated ? json({ ok: false, reason: "too_large" }) : json({ ok: true, finalUrl: cur.url.href, contentType, base64: toBase64(bytes) });
        return json({ ok: true, finalUrl: cur.url.href, contentType, text: decode(bytes, contentType), truncated: truncated || undefined });
      } catch (e) {
        return json({ ok: false, reason: (e as Error).name === "TimeoutError" ? "timeout" : "network" });
      }
    }
    return json({ ok: false, reason: "network" }); // too many redirects
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}
