// Second Thoughts Google connection: start sign-in, report status, disconnect.
// Supabase verifies the caller's JWT before this code runs. The refresh token lives in public.google_tokens
// and is only ever read by Edge Functions (service role).
// Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { canReadDrive, cleanId, cleanOrigin, RESUMABLE_CAP, resumableStart, cleanMime, cleanName, driveLink, folderQuery, FOLDER_NAME, multipartBody, planFor, reasonFor, titleOf, TEXT_CAP, UPLOAD_CAP } from "./drive.ts";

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
  "https://www.googleapis.com/auth/drive.readonly", // read any file the owner drops into the app as a document
  "https://www.googleapis.com/auth/contacts.readonly",
].join(" ");

const enc = new TextEncoder();
async function hmac(data: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const b64 = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");


/* ---- calling Google on the user's behalf ---- */
async function accessToken(admin: ReturnType<typeof createClient>, uid: string) {
  const { data } = await admin.from("google_tokens").select("refresh_token").eq("owner", uid).maybeSingle();
  if (!data?.refresh_token) throw new Error("not_connected");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: Deno.env.get("GOOGLE_CLIENT_ID")!,
      client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
      refresh_token: data.refresh_token,
      grant_type: "refresh_token",
    }),
  }).then((x) => x.json());
  if (!r.access_token) {
    if (r.error === "invalid_grant") { await admin.from("google_tokens").delete().eq("owner", uid); throw new Error("expired"); }
    throw new Error("token_refresh_failed");
  }
  return r.access_token as string;
}
async function gget(tok: string, url: string) {
  const r = await fetch(url, { headers: { authorization: "Bearer " + tok } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 403 && /scope|insufficient|permission|not been used|disabled/i.test(j?.error?.message || "")) throw new Error("scope_missing:" + (j?.error?.message || ""));
    throw new Error(j?.error?.message || "google_error_" + r.status);
  }
  return j;
}
// "2026-11-30T00:00:00" in a named time zone -> RFC 3339 with that zone's offset
function withOffset(local: string, tz: string) {
  const d = new Date(local + "Z");
  const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(d).find((x) => x.type === "timeZoneName")?.value || "GMT";
  const off = part === "GMT" ? "+00:00" : part.replace("GMT", "");
  return local + off;
}
const b64d = (s: string) => { try { return decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))); } catch { return ""; } };
function bodyText(payload: any): string {
  if (!payload) return "";
  if (payload.mimeType === "text/plain" && payload.body?.data) return b64d(payload.body.data);
  for (const p of payload.parts || []) { const t = bodyText(p); if (t) return t; }
  if (payload.mimeType === "text/html" && payload.body?.data) return b64d(payload.body.data).replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  return "";
}

/* ---- Drive: one file's name and text, for a document ---- */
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
function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
async function driveRead(admin: ReturnType<typeof createClient>, uid: string, fileId: string) {
  const id = cleanId(fileId);
  if (!id) return { ok: false, reason: "bad_id" };
  const tok = await accessToken(admin, uid);
  const headers = { authorization: "Bearer " + tok };
  const api = "https://www.googleapis.com/drive/v3/files/" + id;
  const m = await fetch(api + "?" + new URLSearchParams({ fields: "id,name,mimeType,size,modifiedTime,trashed", supportsAllDrives: "true" }), { headers });
  const f = await m.json().catch(() => ({}));
  if (!m.ok || f.trashed) {
    let reason = f.trashed ? "not_found" : reasonFor(m.status, f?.error?.message || "");
    if (!reason) throw new Error(f?.error?.message || "google_error_" + m.status);
    if (reason === "not_found" || reason === "no_access") {
      const { data } = await admin.from("google_tokens").select("scope").eq("owner", uid).maybeSingle();
      if (!canReadDrive(data?.scope)) reason = "scope_missing";
    }
    return { ok: false, reason };
  }
  const base = { ok: true, name: titleOf(f.name, f.mimeType), mimeType: f.mimeType, modifiedTime: f.modifiedTime };
  const plan = planFor(f.mimeType, f.size);
  if (plan.how === "too_large") return { ok: false, reason: "too_large" };
  if (plan.how === "none") return { ...base, contentType: f.mimeType };
  const ranged = plan.how === "media" && plan.kind === "text" && +f.size > plan.cap;
  const r = plan.how === "export"
    ? await fetch(api + "/export?" + new URLSearchParams({ mimeType: plan.mime }), { headers })
    : await fetch(api + "?" + new URLSearchParams({ alt: "media", supportsAllDrives: "true" }), { headers: ranged ? { ...headers, range: `bytes=0-${plan.cap - 1}` } : headers });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const reason = reasonFor(r.status, j?.error?.message || "");
    if (!reason) throw new Error(j?.error?.message || "google_error_" + r.status);
    return { ok: false, reason };
  }
  const cap = plan.how === "export" ? TEXT_CAP : plan.cap;
  const { bytes, truncated } = await readCapped(r, cap);
  if (plan.how === "media" && plan.kind === "bin") return truncated ? { ok: false, reason: "too_large" } : { ...base, contentType: f.mimeType, base64: toBase64(bytes) };
  const text = new TextDecoder("utf-8").decode(bytes).replace(/^﻿/, "");
  return { ...base, contentType: plan.how === "export" ? plan.mime : f.mimeType, text, truncated: truncated || ranged || undefined };
}

/* the "Second Thoughts" folder's id, made on first use */
async function ensureFolder(tok: string): Promise<string> {
  const found = await gget(tok, "https://www.googleapis.com/drive/v3/files?" + new URLSearchParams({ q: folderQuery(), fields: "files(id)", pageSize: "1", spaces: "drive" }));
  const have = String(found.files?.[0]?.id || "");
  if (have) return have;
  const c = await fetch("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: { authorization: "Bearer " + tok, "content-type": "application/json" }, body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }) });
  const cj = await c.json().catch(() => ({}));
  if (!c.ok || !cj.id) throw new Error(cj?.error?.message || "google_error_" + c.status);
  return cj.id;
}

/* ---- Drive: start a resumable upload for a file too big to pass through this function; the browser sends the bytes ---- */
async function driveUploadStart(admin: ReturnType<typeof createClient>, uid: string, nameIn: unknown, mimeIn: unknown, sizeIn: unknown, originIn: unknown) {
  const size = Math.floor(+(sizeIn as number) || 0), origin = cleanOrigin(originIn);
  if (size <= 0) return { ok: false, reason: "bad_file" };
  if (size > RESUMABLE_CAP) return { ok: false, reason: "too_large" };
  if (!origin) return { ok: false, reason: "bad_file" };
  const tok = await accessToken(admin, uid);
  const folder = await ensureFolder(tok);
  const st = resumableStart(size, String(mimeIn || ""), origin);
  const r = await fetch(st.url, { method: "POST", headers: { authorization: "Bearer " + tok, ...st.headers }, body: JSON.stringify({ name: cleanName(nameIn), parents: [folder] }) });
  const at = r.headers.get("location") || "";
  if (!r.ok || !at.startsWith("https://www.googleapis.com/")) {
    const j = await r.json().catch(() => ({}));
    const reason = reasonFor(r.status, j?.error?.message || "");
    if (!reason) throw new Error(j?.error?.message || "google_error_" + r.status);
    return { ok: false, reason };
  }
  return { ok: true, uploadUrl: at };
}

/* ---- Drive: keep a file the owner added in a "Second Thoughts" folder (made on first use; `drive.file` is enough since the app made it) ---- */
async function driveUpload(admin: ReturnType<typeof createClient>, uid: string, nameIn: unknown, mimeIn: unknown, b64In: unknown) {
  let bytes: Uint8Array;
  try { const s = atob(String(b64In || "")); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); } catch { return { ok: false, reason: "bad_file" }; }
  if (!bytes.length) return { ok: false, reason: "bad_file" };
  if (bytes.length > UPLOAD_CAP) return { ok: false, reason: "too_large" };
  const tok = await accessToken(admin, uid);
  const auth = { authorization: "Bearer " + tok };
  const folder = await ensureFolder(tok);
  const mime = cleanMime(mimeIn), boundary = "st" + crypto.randomUUID().replace(/-/g, "");
  const up = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name", {
    method: "POST",
    headers: { ...auth, "content-type": "multipart/related; boundary=" + boundary },
    body: multipartBody({ name: cleanName(nameIn), parents: [folder] }, bytes, mime, boundary),
  });
  const uj = await up.json().catch(() => ({}));
  if (!up.ok || !uj.id) {
    const reason = reasonFor(up.status, uj?.error?.message || "");
    if (!reason) throw new Error(uj?.error?.message || "google_error_" + up.status);
    return { ok: false, reason };
  }
  return { ok: true, fileId: uj.id, name: uj.name, link: driveLink(uj.id), folderId: folder };
}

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
      /* check: true also tries the refresh token, so a connection Google has ended (Testing mode ends it about every 7 days)
         reads as not connected instead of "Connected" until the next calendar call fails (owner, 2026-12-11) */
      if (data && body.check) {
        try { await accessToken(admin, uid); } catch (e) {
          if ((e as Error).message === "expired") return json({ connected: false, expired: true, email: data.email || null });
        }
      }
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

    if (action === "calendar") {
      const tok = await accessToken(admin, uid);
      const p = body.params || {};
      if (body.op === "list_calendars") {
        const j = await gget(tok, "https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader");
        return json({ calendars: (j.items || []).map((c: any) => ({ id: c.id, summary: c.summaryOverride || c.summary, primary: !!c.primary })) });
      }
      if (body.op === "list_events") {
        const tz = String(p.timeZone || "America/New_York");
        const q = new URLSearchParams({
          timeMin: withOffset(String(p.startTime), tz), timeMax: withOffset(String(p.endTime), tz),
          singleEvents: "true", orderBy: "startTime", maxResults: String(Math.min(+p.pageSize || 50, 100)), timeZone: tz,
        });
        const j = await gget(tok, `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(String(p.calendarId))}/events?${q}`);
        // self and responseStatus let the app tell an invitation he accepted or declined (src/calSkip.ts selfReply); working-location
        // markers ("Home", "Office") on his own calendar are not events
        const items = (j.items || []).filter((e: any) => e.eventType !== "workingLocation");
        return json({ events: items.map((e: any) => ({ summary: e.summary, status: e.status, start: e.start, end: e.end, htmlLink: e.htmlLink, location: e.location || "", eventType: e.eventType || "default", organizer: e.organizer ? { name: e.organizer.displayName || "", email: e.organizer.email || "", self: !!e.organizer.self } : undefined, attendees:(e.attendees || []).map((a: any) => ({ name: a.displayName || "", email: a.email || "", ...(a.self ? { self: true } : {}), responseStatus: a.responseStatus || "needsAction" })) })) });
      }
      return json({ error: "unknown calendar op" }, 400);
    }

    if (action === "gmail") {
      const tok = await accessToken(admin, uid);
      const q = new URLSearchParams({ q: String(body.q || "newer_than:2d in:inbox"), maxResults: String(Math.min(+body.max || 10, 20)) });
      const list = await gget(tok, "https://gmail.googleapis.com/gmail/v1/users/me/messages?" + q);
      const out = [];
      for (const m of list.messages || []) {
        const j = await gget(tok, `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=full`);
        const h = (n: string) => (j.payload?.headers || []).find((x: any) => x.name.toLowerCase() === n)?.value || "";
        out.push({ id: j.id, threadId: j.threadId, from: h("from"), subject: h("subject"), date: h("date"), snippet: j.snippet || "", body: bodyText(j.payload).slice(0, Math.min(Math.max(+body.bodyMax || 3000, 500), 20000)) });
      }
      return json({ messages: out });
    }

    /* whole threads (src/mailSweep.ts): op "list" gives thread ids and history ids for a search, one page at a time; op "get" gives up
       to 5 threads in full (every message: sender, recipients, date, labels such as SENT, and its text) */
    if (action === "gmail_threads") {
      const tok = await accessToken(admin, uid);
      if (body.op === "get") {
        const ids = (Array.isArray(body.ids) ? body.ids : []).map(String).filter((x: string) => /^[A-Za-z0-9]+$/.test(x)).slice(0, 5);
        const per = Math.min(Math.max(+body.bodyMax || 4000, 500), 20000);
        const threads = [];
        for (const id of ids) {
          const j = await gget(tok, `https://gmail.googleapis.com/gmail/v1/users/me/threads/${id}?format=full`);
          threads.push({
            id: j.id, historyId: j.historyId,
            messages: (j.messages || []).map((m: any) => {
              const h = (n: string) => (m.payload?.headers || []).find((x: any) => x.name.toLowerCase() === n)?.value || "";
              return { id: m.id, from: h("from"), to: h("to"), date: h("date"), subject: h("subject"), labelIds: m.labelIds || [], snippet: m.snippet || "", body: bodyText(m.payload).slice(0, per) };
            }),
          });
        }
        return json({ threads });
      }
      const q = new URLSearchParams({ q: String(body.q || "newer_than:2d"), maxResults: String(Math.min(+body.max || 100, 500)) });
      if (body.pageToken) q.set("pageToken", String(body.pageToken));
      const list = await gget(tok, "https://gmail.googleapis.com/gmail/v1/users/me/threads?" + q);
      return json({ threads: (list.threads || []).map((t: any) => ({ id: t.id, historyId: t.historyId })), nextPageToken: list.nextPageToken || "" });
    }

    if (action === "drive_read") return json(await driveRead(admin, uid, body.fileId));

    if (action === "drive_upload") return json(await driveUpload(admin, uid, body.name, body.mime, body.base64));

    if (action === "drive_upload_start") return json(await driveUploadStart(admin, uid, body.name, body.mime, body.size, body.origin));

    if (action === "contacts") {
      const tok = await accessToken(admin, uid);
      const out: unknown[] = [];
      let page = "";
      for (let n = 0; n < 5; n++) {
        const q = new URLSearchParams({ personFields: "names,emailAddresses,phoneNumbers,organizations", pageSize: "1000" });
        if (page) q.set("pageToken", page);
        const j = await gget(tok, "https://people.googleapis.com/v1/people/me/connections?" + q);
        for (const c of j.connections || []) {
          const nm = c.names?.[0]?.displayName;
          if (!nm) continue;
          out.push({
            name: nm,
            emails: (c.emailAddresses || []).map((e: any) => e.value).filter(Boolean),
            phones: (c.phoneNumbers || []).map((e: any) => e.value).filter(Boolean),
            org: c.organizations?.[0]?.name || "",
            title: c.organizations?.[0]?.title || "",
          });
        }
        page = j.nextPageToken || "";
        if (!page) break;
      }
      return json({ contacts: out });
    }

    if (action === "person_lookup") {
      const tok = await accessToken(admin, uid);
      const name = String(body.name || "").trim(), email = String(body.email || "").trim();
      if (!name && !email) return json({ error: "name or email required" }, 400);
      const q = email ? `from:${email} OR to:${email}` : `from:"${name.replace(/"/g, "")}"`;
      const list = await gget(tok, "https://gmail.googleapis.com/gmail/v1/users/me/messages?" + new URLSearchParams({ q, maxResults: "6" }));
      const last = name.toLowerCase().split(/\s+/).pop() || "";
      const addrs = new Map<string, number>();
      const subjects: string[] = [];
      let sig = "", lastDate = "";
      for (const m of (list.messages || []).slice(0, 5)) {
        const j = await gget(tok, `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=full`);
        const h = (n: string) => (j.payload?.headers || []).find((x: any) => x.name.toLowerCase() === n)?.value || "";
        const from = h("from");
        const mm = from.match(/^(.*?)\s*<([^>]+)>$/) || [];
        const dn = (mm[1] || "").replace(/"/g, "").toLowerCase(), addr = (mm[2] || from).toLowerCase();
        if (email ? addr === email.toLowerCase() : dn.includes(last)) {
          addrs.set(addr, (addrs.get(addr) || 0) + 1);
          if (!sig) { sig = bodyText(j.payload).slice(-700); lastDate = h("date"); }
        }
        subjects.push(h("subject"));
      }
      return json({ total: list.resultSizeEstimate || 0, addresses: [...addrs.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]), subjects: subjects.slice(0, 5), signature: sig, lastDate });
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
    const m = String((e as Error).message || e);
    const code = m === "not_connected" || m === "expired" ? m : m.startsWith("scope_missing") ? "scope_missing" : undefined;
    return json({ error: m, code }, code ? 409 : 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}
