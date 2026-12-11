/*
  Notifications on this device: turning them on and off, the list of devices that have them, a test, the app icon's badge, and
  what a tap on a notification opens. The sending happens on the server (supabase/functions/push, every minute); the service
  worker (public/sw.js) shows each message and handles Done and Snooze. Handed to the legacy app as `window.tabulaNotify`.

  Where it works: Chrome, Edge and Firefox on a computer; Safari on a Mac (a tab, or the app added to the Dock); on an iPhone or
  iPad only once the app is added to the Home Screen (iOS 16.4 and later). The badge needs the installed app.
*/
import { supabase, configured, supabaseUrl } from "./supabase";
import { badgeFor } from "./reminders";

export const MORNING_KEY = "bj_notify_morning"; // "07:30", or empty / null for off (synced, src/prefs.ts)
export const EVENING_KEY = "bj_notify_evening"; // Close the Day: "20:00", or empty / null for off (synced)
export const DEFAULT_EVENING = "20:00";
export const BADGE_KEY = "bj_notify_badge"; // "off" turns the app icon's badge off (synced)
export const DEFAULT_MORNING = "07:30";

type Nav = Navigator & { standalone?: boolean; setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
const nav = (typeof navigator === "undefined" ? {} : navigator) as Nav;

export type Support = { ok: boolean; why: "" | "ios-install" | "no-push" | "no-worker" | "denied"; ios: boolean; installed: boolean };

/** Can this device get notifications, and if not, why (so Settings can say what to do). */
export function support(): Support {
  const ua = nav.userAgent || "", ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1);
  const installed = !!nav.standalone || (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches);
  const has = typeof window !== "undefined" && "PushManager" in window && "Notification" in window;
  if (ios && !installed && !has) return { ok: false, why: "ios-install", ios, installed };
  if (!("serviceWorker" in nav)) return { ok: false, why: "no-worker", ios, installed };
  if (!has) return { ok: false, why: ios ? "ios-install" : "no-push", ios, installed };
  if (Notification.permission === "denied") return { ok: false, why: "denied", ios, installed };
  return { ok: true, why: "", ios, installed };
}

const fn = supabaseUrl + "/functions/v1/push";
async function call(op: string, extra: Record<string, unknown> = {}) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch(fn, { method: "POST", headers: { "content-type": "application/json", ...(data.session ? { authorization: "Bearer " + data.session.access_token } : {}) }, body: JSON.stringify({ op, ...extra }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "The notification service didn't answer (" + r.status + ")");
  return j;
}

const b64uToBytes = (s: string) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
const bytesToB64u = (b: ArrayBuffer | null) => (b ? btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "");

/** A name for this device in the list: "iPhone", "Mac · Chrome". */
export function deviceLabel(ua = nav.userAgent || ""): string {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "This device";
  const br = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return br && os !== "iPhone" && os !== "iPad" ? os + " · " + br : os;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in nav)) return null;
  const r = await nav.serviceWorker.getRegistration();
  if (r) return r;
  if (!import.meta.env.PROD) return null; // the worker is only registered in a real build (src/main.ts)
  return Promise.race([nav.serviceWorker.ready, new Promise<null>((res) => setTimeout(() => res(null), 4000))]);
}

async function saveSub(sub: PushSubscription) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sign in first.");
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const row = { endpoint: sub.endpoint, owner: data.user.id, p256dh: bytesToB64u(sub.getKey("p256dh")), auth: bytesToB64u(sub.getKey("auth")), tz, label: deviceLabel() };
  const { error } = await supabase.from("push_subs").upsert(row, { onConflict: "endpoint" });
  if (error) throw new Error(/push_subs/.test(error.message) ? "The database isn't ready for notifications yet (its update hasn't been applied)." : error.message);
}

/** Is this device signed up for notifications now? */
export async function enabled(): Promise<boolean> {
  if (!support().ok || Notification.permission !== "granted") return false;
  const r = await registration();
  return !!(r && (await r.pushManager.getSubscription()));
}

/** Turn notifications on here. Must run from a tap (iOS asks for permission only then). */
export async function enable(): Promise<void> {
  if (!configured) throw new Error("Notifications need the real app, not this preview.");
  const s = support();
  if (!s.ok) throw new Error(s.why === "ios-install" ? "On an iPhone, add the app to your Home Screen first (Share › Add to Home Screen), then open it from there."
    : s.why === "denied" ? "Notifications are blocked for this app. Allow them in the browser's or the phone's settings, then try again."
    : "This browser can't show notifications.");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications weren't allowed.");
  const reg = await registration();
  if (!reg) throw new Error("The app's background worker isn't running yet. Reload the page and try again.");
  const { publicKey } = await call("key");
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    // made with another key (an older setup): start again
    const k = sub.options?.applicationServerKey ? bytesToB64u(sub.options.applicationServerKey as ArrayBuffer) : "";
    if (k && k !== publicKey) { await sub.unsubscribe().catch(() => {}); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(publicKey) });
  await saveSub(sub);
}

/** Turn them off here (other devices keep theirs). */
export async function disable(): Promise<void> {
  const reg = await registration(), sub = reg && (await reg.pushManager.getSubscription());
  if (sub) { await supabase.from("push_subs").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe().catch(() => {}); }
  await badge(0);
}

export type Device = { endpoint: string; label: string; here: boolean; since: string; lastOk: string | null };
/** Every device that gets notifications, this one marked. */
export async function devices(): Promise<Device[]> {
  if (!configured) return [];
  const reg = await registration().catch(() => null), sub = reg && (await reg.pushManager.getSubscription().catch(() => null));
  const { data, error } = await supabase.from("push_subs").select("endpoint,label,created_at,last_ok").order("created_at");
  if (error) return [];
  return (data || []).map((d: { endpoint: string; label: string | null; created_at: string; last_ok: string | null }) =>
    ({ endpoint: d.endpoint, label: d.label || "A device", here: !!sub && sub.endpoint === d.endpoint, since: d.created_at, lastOk: d.last_ok }));
}

export async function removeDevice(endpoint: string): Promise<void> {
  const reg = await registration().catch(() => null), sub = reg && (await reg.pushManager.getSubscription().catch(() => null));
  if (sub && sub.endpoint === endpoint) return disable();
  await supabase.from("push_subs").delete().eq("endpoint", endpoint);
}

/** A test notification to this device (or every device). */
export async function test(everywhere = false): Promise<number> {
  const reg = await registration(), sub = reg && (await reg.pushManager.getSubscription());
  const r = await call("test", everywhere || !sub ? {} : { endpoint: sub.endpoint });
  return r.sent || 0;
}

/** The app icon's badge: a number, or 0 to clear. Quietly does nothing where badges aren't supported or are turned off. */
export async function badge(n: number): Promise<void> {
  try {
    if (localStorage.getItem(BADGE_KEY) === "off") n = 0;
    if (n > 0 && nav.setAppBadge) await nav.setAppBadge(n);
    else if (nav.clearAppBadge) await nav.clearAppBadge();
  } catch { /* not supported here */ }
}
let lastBadge = -1;
/** Set the badge from the tasks' due days, only when the count changed. */
export function badgeFromDays(days: (string | null | undefined)[], today: string): void {
  const n = badgeFor(days, today);
  if (n === lastBadge) return;
  lastBadge = n;
  void badge(n);
}

/* What a tapped notification opens. The morning review and Close the Day belong to their own module (window.tabulaMorning.open /
   openClose, or the ?open=morning-review / close-the-day link it reads on load); a task opens its details; "act=done" (Done on a repeating task, which the app
   must complete so the next copy is made) completes it here. */
type Bridge = { itemById?: (id: string) => unknown; completeTask?: (it: unknown) => Promise<void> };
const bridge = () => (window as unknown as { tabulaBridge?: Bridge }).tabulaBridge;
export function route(url: string, onLoad = false): void {
  let u: URL;
  try { u = new URL(url, location.origin); } catch { return; }
  const open = u.searchParams.get("open"), act = u.searchParams.get("act"), id = u.searchParams.get("id");
  if (open === "morning-review" || open === "close-the-day") {
    // the page says it was opened from the notification (app.js mrFrom)
    try { sessionStorage.setItem("st-from", JSON.stringify({ view: open === "morning-review" ? "morning" : "evening", at: Date.now() })); } catch { /* private mode */ }
    const m = (window as unknown as { tabulaMorning?: { open?: () => void; openClose?: () => void } }).tabulaMorning;
    const fn = open === "morning-review" ? m?.open : m?.openClose;
    if (fn) fn.call(m); else if (!onLoad) location.href = u.pathname + u.search;
    return;
  }
  if (act === "done" && id) {
    let tries = 0;
    const go = () => {
      const b = bridge(), it = b?.itemById?.(id);
      if (it && b?.completeTask) { void b.completeTask(it); return; }
      if (++tries < 120) setTimeout(go, 250); // up to 30 seconds while the app loads
    };
    go();
    if (onLoad) history.replaceState(null, "", location.pathname + location.hash);
    return;
  }
  if (u.hash && u.hash !== location.hash) location.hash = u.hash;
  if (/^#item:/.test(u.hash)) say("Opened from your task reminder.");
  if (u.hash === "#data" && u.searchParams.get("why") === "google") say("Google ended the connection. Press Reconnect Google below.");
}
/* a short note once the app can show it (it may still be loading after a tap) */
function say(m: string, tries = 0): void {
  const t = (window as unknown as { toast?: (m: string, ms?: number) => void }).toast;
  if (typeof t === "function" && document.getElementById("toast")) { t(m, 5000); return; }
  if (tries < 60) setTimeout(() => say(m, tries + 1), 250);
}

/** Keep this device's row current (its time zone, and a subscription the browser renewed), and listen for taps. */
export function install(): void {
  if (typeof window === "undefined") return;
  if ("serviceWorker" in nav) {
    const sw = nav.serviceWorker, seen = new Set<string>();
    sw.addEventListener("message", (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.type !== "st-open" || typeof d.url !== "string") return;
      if (d.id) { if (seen.has(d.id)) return; seen.add(d.id); sw.controller?.postMessage({ type: "st-took", id: d.id }); }
      route(d.url);
    });
    // a tap the page never heard about (an iPhone often opens or wakes the app without it): ask the worker (public/sw.js)
    const take = () => { sw.ready.then((r) => (sw.controller || r.active)?.postMessage({ type: "st-take" })).catch(() => {}); };
    take();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") take(); });
  }
  if (new URLSearchParams(location.search).get("act") === "done") route(location.href, true);
  if (!configured) return;
  setTimeout(async () => {
    try {
      if (!(await enabled())) return;
      const reg = await registration(), sub = reg && (await reg.pushManager.getSubscription());
      if (sub) await saveSub(sub);
    } catch { /* offline or not set up: try next time */ }
  }, 5000);
}
