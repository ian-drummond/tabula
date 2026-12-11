// Second Thoughts push notifications: task reminders, the morning review notification, and Done / Snooze from a notification.
//
// One function, several operations (POST { op }):
//   key     → { publicKey }: the VAPID public key a browser needs to subscribe. The keys are made on the first call and kept in
//             push_config (service role only), so there is nothing to set up by hand.
//   test    → sends a test notification to the caller's devices (signed-in only: the app's Authorization header).
//   tick    → sends what is due now (reminders, the morning review, Close the Day). pg_cron calls it every minute (migration 20261206200000_push.sql). Anyone may call it: it
//             only sends what is due and not sent yet (push_sent), and runs at most every 20 seconds.
//   act     → { action: "done" | "snooze", t: signed token } from a notification's button, signed by `tick`, valid 7 days.
// JWT checking is off for this function (supabase/config.toml) because pg_cron and the service worker carry no sign-in.
// Optional secret PUSH_CONTACT: an https: or mailto: address push services may use to reach the app's owner.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { ApplicationServer, exportApplicationServerKey, exportVapidKeys, generateVapidKeys, importVapidKeys, PushMessageError, Urgency } from "jsr:@negrel/webpush@0.5.0";
import { badgeCount, checkAct, dueReminders, eveningBody, eveningDue, googleCheckKey, googleEndedPush, localIsoIn, localParts, morningBody, morningDue, openToday, signAct, type Push, type Task } from "../_shared/remind.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
// deno-lint-ignore no-explicit-any
type Db = any;
type Sub = { owner: string; endpoint: string; p256dh: string; auth: string; tz: string | null; updated_at: string };
type Conf = { keys: CryptoKeyPair; publicKey: string; secret: string };

const SNOOZE_MS = 3600e3, ACT_DAYS = 7;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const body = await req.json().catch(() => ({}));
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    const conf = await config(admin);
    switch (body?.op) {
      case "key": return json({ publicKey: conf.publicKey });
      case "test": {
        const owner = await signedIn(admin, req);
        if (!owner) return json({ error: "sign in first" }, 401);
        const subs = await subsOf(admin, [owner]);
        const n = await sendAll(admin, conf, subs.filter((s) => !body.endpoint || s.endpoint === body.endpoint), {
          key: "t:" + Date.now(), title: "Second Thoughts", body: "Notifications are working on this device.", tag: "test", url: "/",
        }, null);
        return json({ ok: true, sent: n });
      }
      case "tick": return json(await tick(admin, conf));
      case "act": return json(await act(admin, conf, body));
      default: return json({ error: "unknown op" }, 400);
    }
  } catch (e) {
    console.error("push", body?.op, e);
    // the tables come from migration 20261206200000_push.sql, applied by Actions › Database migrations › apply
    const missing = /push_(config|subs|sent)|push_tick_gate/.test(String((e as { message?: string })?.message || e));
    return json({ error: missing ? "Notifications aren't set up on the server yet: run Database migrations with apply in GitHub Actions." : "push failed" }, 500);
  }
});

/* the VAPID keys and the signing secret, made once */
async function config(admin: Db): Promise<Conf> {
  const { data, error } = await admin.from("push_config").select("vapid,secret").eq("id", 1).maybeSingle();
  if (error) throw new Error("push_config: " + error.message);
  if (data?.vapid && data?.secret) {
    const keys = await importVapidKeys(data.vapid);
    return { keys, publicKey: await exportApplicationServerKey(keys), secret: data.secret };
  }
  const keys = await generateVapidKeys({ extractable: true });
  const vapid = await exportVapidKeys(keys);
  const secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  // two first calls at once: the second insert loses and both read the winner
  await admin.from("push_config").upsert({ id: 1, vapid, secret }, { onConflict: "id", ignoreDuplicates: true });
  const again = await admin.from("push_config").select("vapid,secret").eq("id", 1).single();
  const k2 = await importVapidKeys(again.data.vapid);
  return { keys: k2, publicKey: await exportApplicationServerKey(k2), secret: again.data.secret };
}

async function signedIn(admin: Db, req: Request): Promise<string | null> {
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await admin.auth.getUser(jwt);
  return data?.user?.id || null;
}

async function subsOf(admin: Db, owners: string[] | null): Promise<Sub[]> {
  let q = admin.from("push_subs").select("owner,endpoint,p256dh,auth,tz,updated_at");
  if (owners) q = q.in("owner", owners);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

/* send one message to each device; a device the push service says is gone is forgotten */
async function sendAll(admin: Db, conf: Conf, subs: Sub[], p: Push & { badge?: number; actions?: boolean }, owner: string | null): Promise<number> {
  const contact = Deno.env.get("PUSH_CONTACT") || "https://github.com/ian-drummond/tabula";
  let act: unknown = null;
  if (p.id && p.actions && owner) act = await signAct(conf.secret, owner, p.id, Date.now() + ACT_DAYS * 864e5);
  const api = Deno.env.get("SUPABASE_URL") + "/functions/v1/push";
  const msg = JSON.stringify({ title: p.title, body: p.body, tag: p.tag, url: p.url, badge: p.badge, act, api, recur: !!p.recur, actions: !!p.actions });
  let n = 0;
  for (const s of subs) {
    try {
      // a fresh sender key per message (RFC 8291)
      const server = await ApplicationServer.new({ contactInformation: contact, vapidKeys: conf.keys });
      await server.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } })
        .pushTextMessage(msg, { urgency: Urgency.High, ttl: 6 * 3600 });
      n++;
    } catch (e) {
      const st = e instanceof PushMessageError ? e.response.status : 0;
      if (st === 404 || st === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
      else console.error("push send", st, String(e));
    }
  }
  if (n) await admin.from("push_subs").update({ last_ok: new Date().toISOString() }).in("endpoint", subs.map((s) => s.endpoint));
  return n;
}

/* claim a key: true only for the first caller, so a message is never sent twice */
async function claim(admin: Db, owner: string, key: string): Promise<boolean> {
  const { data, error } = await admin.from("push_sent").upsert({ owner, key }, { onConflict: "owner,key", ignoreDuplicates: true }).select("key");
  if (error) throw error;
  return !!(data && data.length);
}

async function tick(admin: Db, conf: Conf) {
  // at most every 20 seconds, whoever calls
  const { data: ran } = await admin.rpc("push_tick_gate", { gap_seconds: 20 });
  if (!ran) return { ok: true, skipped: true };
  const subs = await subsOf(admin, null);
  const owners = [...new Set(subs.map((s) => s.owner))];
  const now = Date.now();
  let sent = 0;
  for (const owner of owners) {
    const mine = subs.filter((s) => s.owner === owner);
    const tz = mine.slice().sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]?.tz || "UTC";
    const today = localParts(now, tz).day;
    const { data: rows, error } = await admin.from("records").select("data").eq("owner", owner).eq("coll", "items").or("kind.is.null,kind.eq.task").or("status.is.null,status.eq.open").is("deleted_at", null);
    if (error) throw error;
    const tasks: Task[] = (rows || []).map((r: { data: Task }) => r.data);
    const since = new Date(now - 2 * 864e5).toISOString();
    const { data: sentRows } = await admin.from("push_sent").select("key").eq("owner", owner).gte("sent_at", since);
    const done = new Set<string>((sentRows || []).map((r: { key: string }) => r.key));
    const badge = badgeCount(tasks, today);
    for (const p of dueReminders(tasks, now, done)) {
      if (!(await claim(admin, owner, p.key))) continue;
      sent += await sendAll(admin, conf, mine, { ...p, badge, actions: true }, owner);
    }
    // the morning review
    const { data: pr } = await admin.from("records").select("data").eq("owner", owner).eq("coll", "meta").eq("id", "prefs").is("deleted_at", null).maybeSingle();
    const time = pr?.data?.bj_notify_morning?.v;
    const mk = morningDue(time, tz, now, done);
    if (mk && (await claim(admin, owner, mk))) {
      const events = await countEvents(admin, owner, today);
      const inbox = await countInbox(admin, owner);
      sent += await sendAll(admin, conf, mine, { key: mk, title: "Start the Day", body: morningBody({ events, due: badge, inbox }), tag: "morning", url: "/?open=morning-review", badge }, owner);
    }
    // Close the Day
    const ek = eveningDue(pr?.data?.bj_notify_evening?.v, tz, now, done);
    if (ek && (await claim(admin, owner, ek))) {
      const tomorrow = await countEvents(admin, owner, addDay(today));
      sent += await sendAll(admin, conf, mine, { key: ek, title: "Close the Day", body: eveningBody({ open: openToday(tasks, today), tomorrow }), tag: "evening", url: "/?open=close-the-day", badge }, owner);
    }
    // the Google connection: Google ends it (Testing mode, about every 7 days) and calendars stop coming in without a word
    const gk = googleCheckKey(now, tz);
    if (gk && (await claim(admin, owner, gk)) && (await googleEnded(admin, owner))) {
      const p = googleEndedPush(today);
      if (await claim(admin, owner, p.key)) sent += await sendAll(admin, conf, mine, { ...p, badge }, owner);
    }
  }
  // keep the sent list short
  await admin.from("push_sent").delete().lt("sent_at", new Date(now - 14 * 864e5).toISOString());
  return { ok: true, owners: owners.length, sent };
}

/* true when the owner's Google connection exists but Google refuses its refresh token; the row is then removed, as the `google`
   function does, so the app shows Reconnect and this is told once */
async function googleEnded(admin: Db, owner: string): Promise<boolean> {
  const id = Deno.env.get("GOOGLE_CLIENT_ID"), secret = Deno.env.get("GOOGLE_CLIENT_SECRET");
  if (!id || !secret) return false;
  const { data } = await admin.from("google_tokens").select("refresh_token").eq("owner", owner).maybeSingle();
  if (!data?.refresh_token) return false;
  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: data.refresh_token, grant_type: "refresh_token" }),
    }).then((x) => x.json());
    if (r.error !== "invalid_grant") return false;
  } catch { return false; }
  await admin.from("google_tokens").delete().eq("owner", owner);
  return true;
}

const addDay = (d: string) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
async function countEvents(admin: Db, owner: string, day: string): Promise<number> {
  const { count } = await admin.from("records").select("id", { count: "exact", head: true }).eq("owner", owner).eq("coll", "items").eq("kind", "event").eq("day", day).is("deleted_at", null);
  return count || 0;
}
/* the Inbox: captures and proposals still waiting (the app's own count may differ a little; this is a hint) */
async function countInbox(admin: Db, owner: string): Promise<number> {
  const { count } = await admin.from("records").select("id", { count: "exact", head: true }).eq("owner", owner).eq("coll", "props").eq("status", "pending").is("deleted_at", null);
  return count || 0;
}

/* Done or Snooze pressed on a notification */
async function act(admin: Db, conf: Conf, body: { action?: string; t?: { o: string; id: string; exp: number; sig: string } }) {
  if (!(await checkAct(conf.secret, body?.t, Date.now()))) return { error: "expired or not valid" };
  const owner = body.t!.o, id = body.t!.id;
  for (let tries = 0; tries < 3; tries++) {
    const { data: row } = await admin.from("records").select("data,updated_at").eq("owner", owner).eq("coll", "items").eq("id", id).is("deleted_at", null).maybeSingle();
    if (!row) return { error: "gone" };
    const it = row.data as Task & Record<string, unknown>;
    if ((it.status || "open") !== "open") return { ok: true, already: true };
    if (body.action === "done") {
      // a repeating task makes its next copy in the app, so the app does it
      if (it.recur) return { open: "/?act=done&id=" + encodeURIComponent(id) };
      const subs = await subsOf(admin, [owner]);
      const tz = subs.sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]?.tz || "UTC";
      it.status = "done"; it.doneAt = localIsoIn(Date.now(), tz);
    } else if (body.action === "snooze") {
      it.remindAt = Date.now() + SNOOZE_MS;
    } else return { error: "unknown action" };
    it.updated = Date.now();
    const { data: up } = await admin.from("records").update({ data: it }).eq("owner", owner).eq("coll", "items").eq("id", id).eq("updated_at", row.updated_at).select("id");
    if (up && up.length) return { ok: true };
  }
  return { error: "busy" };
}
