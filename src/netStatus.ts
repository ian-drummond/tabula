/* The quiet connection status (docs/DESIGN.md › Feedback › Offline): a pill at the top centre, styled like the progress pill,
   that says "Offline", "Offline · 3 changes waiting" or "Syncing 3 changes…", and is gone when there's nothing to say. The
   progress pill wins while it shows. When queued changes have been sent, a toast says so. Told by src/platform.ts. */
import { netWords, type NetState } from "./offline";

function pill(): HTMLElement {
  let p = document.getElementById("net");
  if (!p) {
    p = document.createElement("div");
    p.id = "net";
    p.setAttribute("role", "status");
    p.setAttribute("aria-live", "polite");
    document.body.appendChild(p);
  }
  return p;
}
function toast(text: string, ms: number) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = text; t.style.display = "block";
  setTimeout(() => { if (t.textContent === text) t.style.display = "none"; }, ms);
}

export function installNetStatus() {
  window.addEventListener("tabula:net", (e) => {
    const w = netWords((e as CustomEvent<NetState>).detail), p = pill();
    if (w) p.textContent = w;
    p.classList.toggle("on", !!w);
  });
  window.addEventListener("tabula:synced", (e) => {
    const { sent, failed } = (e as CustomEvent<{ sent: number; failed: number }>).detail;
    const ch = (n: number) => (n === 1 ? "1 change" : n + " changes");
    if (failed) toast(ch(failed) + " made offline couldn't be saved" + (sent ? "; " + ch(sent) + " synced" : "") + ".", 7000);
    else toast("Back online. " + ch(sent) + " synced.", 3000);
  });
}
