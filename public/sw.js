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
