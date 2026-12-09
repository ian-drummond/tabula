/* Second Thoughts service worker: keeps the app's own files on the device so it opens fast and with no signal.
   Pages: network first, the cached copy when offline. Built assets (hashed names) and the legacy script (versioned
   by ?v=build): cache first. Your data never goes through here: Supabase is another origin and is not cached. */
const CACHE = "st-shell-v1";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/manifest.webmanifest", "/apple-touch-icon.png"]).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/* the page sends the files it loaded before this worker was in charge (the first visit), so they are kept too and the app opens
   offline from then on (src/main.ts) */
self.addEventListener("message", (e) => {
  const t = e.data && e.data.type;
  // a page asks whether a notification tap is waiting for it (it opened or woke up after the tap), or says it handled one
  if (t === "st-take") { e.waitUntil(takePending().then((p) => { if (p && e.source) e.source.postMessage({ type: "st-open", url: p.url, id: p.id }); })); return; }
  if (t === "st-took") { e.waitUntil(takePending(e.data.id)); return; }
  const urls = (e.data && e.data.keep) || [];
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map(async (href) => {
    const u = new URL(href, location.origin);
    if (u.origin !== location.origin || !(u.pathname.startsWith("/assets/") || u.pathname.startsWith("/legacy/"))) return;
    if (await c.match(u.href, { ignoreVary: true })) return;
    try {
      const res = await fetch(u.href);
      if (!res.ok) return;
      if (u.pathname.startsWith("/legacy/")) for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) await c.delete(k); }
      await c.put(u.href, res);
    } catch { /* try again next visit */ }
  }))));
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("/", copy)); return res; }).catch(() => caches.match("/", { ignoreVary: true })));
    return;
  }
  if (u.pathname.startsWith("/assets/") || u.pathname.startsWith("/legacy/") || /\.(png|svg|webmanifest)$/.test(u.pathname)) {
    e.respondWith(caches.match(r, { ignoreVary: true }).then((hit) => hit || fetch(r).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(async (c) => {
          // keep one copy of the legacy script: drop builds older than this one
          if (u.pathname.startsWith("/legacy/")) for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) c.delete(k); }
          c.put(r, copy);
        });
      }
      return res;
    })));
  }
});

/* ---------- notifications (supabase/functions/push sends them; src/notify.ts turns them on) ----------
   Each message is JSON: { title, body, tag, url, badge, act, api, actions }. A task reminder has Done and Snooze 1 Hour where the
   platform shows buttons (not on iPhone); they call the push function with the signed `act` token, so no sign-in is needed here.
   A tap opens `url` in the app's window (or a new one). */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "Second Thoughts", body: e.data ? e.data.text() : "" }; }
  const opts = { body: d.body || "", tag: d.tag || undefined, data: d, icon: "/icon-192.png", timestamp: Date.now() };
  if (d.actions && d.act) opts.actions = [{ action: "done", title: "Done" }, { action: "snooze", title: "Snooze 1 Hour" }];
  const nb = self.navigator;
  const badge = typeof d.badge === "number" && nb && nb.setAppBadge ? (d.badge > 0 ? nb.setAppBadge(d.badge) : nb.clearAppBadge()).catch(() => {}) : null;
  e.waitUntil(Promise.all([self.registration.showNotification(d.title || "Second Thoughts", opts), badge]));
});
/* What a tap opens. On an iPhone the Home Screen app often never gets the message (it was asleep, or focus() failed), and
   openWindow() opens the app at its start page whatever the address (WebKit bugs 252544, 259212). So the tap is also kept here
   for two minutes, and the page asks for it when it opens or comes back to the front (src/notify.ts); whichever arrives first
   wins and the other is dropped by its id. */
const PENDING = "/__st-open";
async function takePending(onlyId) {
  try {
    const c = await caches.open(CACHE), r = await c.match(PENDING);
    if (!r) return null;
    const p = await r.json();
    if (onlyId && p.id !== onlyId) return null;
    await c.delete(PENDING);
    return Date.now() - p.at < 120e3 ? p : null;
  } catch { return null; }
}
async function stOpen(url) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  try { await (await caches.open(CACHE)).put(PENDING, new Response(JSON.stringify({ url, id, at: Date.now() }))); } catch { /* the message still goes */ }
  const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const c = all.find((w) => new URL(w.url).origin === location.origin);
  if (c) {
    try { c.postMessage({ type: "st-open", url, id }); } catch { /* the page asks when it wakes */ }
    try { await c.focus(); } catch { /* iPhone can refuse */ }
    return;
  }
  try { await self.clients.openWindow(url); } catch { /* the page asks when it opens */ }
}
self.addEventListener("notificationclick", (e) => {
  const n = e.notification, d = n.data || {};
  n.close();
  if ((e.action === "done" || e.action === "snooze") && d.act && d.api) {
    e.waitUntil(fetch(d.api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "act", action: e.action, t: d.act }) })
      .then((r) => r.json())
      .then((r) => (r && r.open ? stOpen(r.open) : r && r.ok ? null : stOpen(d.url || "/")))
      .catch(() => stOpen(d.url || "/")));
    return;
  }
  e.waitUntil(stOpen(d.url || "/"));
});
