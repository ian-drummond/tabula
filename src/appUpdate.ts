/*
  Picks up a new deploy without the owner closing the app (owner, 2026-12-15: "I don't see a difference on the phone" after a
  merge: the Home Screen app had kept the old page in memory). When the app comes back to the screen, at most once a minute,
  it fetches the page fresh and compares its main script (a new name on every build) with the one running. If they differ and
  nothing is in progress (a box being typed in, an open sheet, a recording), it reloads; otherwise it waits for the next return.
*/

/** The built page's main script, e.g. "/assets/index-AbC123.js"; null when there is none (dev server, odd answer). */
export function entryOf(html: string): string | null {
  const m = /<script[^>]*type="module"[^>]*src="(\/assets\/[^"]+\.js)"/.exec(html) || /<script[^>]*src="(\/assets\/[^"]+\.js)"[^>]*type="module"/.exec(html);
  return m ? m[1] : null;
}

/** Reload only for a real, different build, and never twice in a row for the same one (a stale CDN answer would loop). */
export function shouldReload(running: string | null, latest: string | null, lastTried: string | null): boolean {
  return !!running && !!latest && running !== latest && latest !== lastTried;
}

const busy = () => {
  const a = document.activeElement as HTMLElement | null;
  if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable)) return true;
  if (document.querySelector("#modal.on")) return true;
  return document.body.classList.contains("vrec-on");
};

export function installAppUpdate() {
  const running = entryOf(document.documentElement.outerHTML);
  if (!running) return; // dev server or demo build: nothing to compare
  let last = 0;
  const check = async () => {
    if (document.visibilityState !== "visible" || navigator.onLine === false || Date.now() - last < 60_000) return;
    last = Date.now();
    try {
      const res = await fetch("/", { cache: "no-store" });
      if (!res.ok) return;
      const latest = entryOf(await res.text());
      let tried: string | null = null;
      try { tried = sessionStorage.getItem("st-upd"); } catch { /* private mode */ }
      if (!shouldReload(running, latest, tried) || busy()) return;
      try { sessionStorage.setItem("st-upd", latest as string); } catch { /* private mode */ }
      location.reload();
    } catch { /* offline or blocked: try on the next return */ }
  };
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", (e) => { if ((e as PageTransitionEvent).persisted) check(); });
}
