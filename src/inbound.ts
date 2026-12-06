/*
  Capture from outside the app: the owner's forwarding address, forwarded email turned into capture text, and links that
  open the capture sheet (the manifest's Quick Capture shortcut and share target, or any bookmark to `/?capture`).
  iPhone gives home-screen web apps no long-press menu and no place in the Share sheet; there an iPhone Shortcut posts to the
  `capture-in` function instead (docs/product/guide-iphone-shortcut.md). Pure functions, tested; `app.js` does the work.
*/

/** The plus tag of the forwarding address: mail to name+capture@… reaches the owner's own inbox and becomes a capture. */
export const CAPTURE_TAG = "capture";

/** name@example.com → name+capture@example.com (an existing plus tag is replaced). Empty when it isn't an address. */
export function captureAddress(email: string | null | undefined, tag = CAPTURE_TAG): string {
  const m = String(email || "").trim().toLowerCase().match(/^([^\s@+]+)(?:\+[^\s@]*)?@([^\s@]+\.[^\s@]+)$/);
  return m ? `${m[1]}+${tag}@${m[2]}` : "";
}

/** The Gmail search for mail sent or forwarded to that address (any folder but Spam and Trash). */
export function forwardedQuery(addr: string, days = 30): string {
  return `deliveredto:${addr} newer_than:${days}d`;
}

/** What the regular mail pull leaves out, so forwarded mail is read once, as a capture. */
export function notForwarded(addr: string): string {
  return addr ? ` -deliveredto:${addr}` : "";
}

export type MailMessage = { subject?: string; from?: string; date?: string; body?: string; snippet?: string };

const FWD_SUBJECT = /^\s*((fwd?|fw|tr|wg|rv|re)\s*:\s*)+/i;
const FWD_RULE = /^-{3,}\s*(Forwarded message|Original Message)\s*-{3,}\s*$|^Begin forwarded message:\s*$/im;

/** A forwarded email as capture text: its subject as the first line, then whatever the owner wrote above it, then the
 *  forwarded message itself (sender, date, text). Gmail's quoted forward header is kept short, since the AI needs only
 *  who sent it and when. */
export function forwardedText(m: MailMessage, max = 20_000): string {
  const subject = String(m.subject || "").replace(FWD_SUBJECT, "").trim();
  const body = String(m.body || m.snippet || "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const cut = body.search(FWD_RULE);
  let text: string;
  if (cut >= 0) {
    const note = body.slice(0, cut).trim();
    const rest = body.slice(cut).replace(FWD_RULE, "").trim();
    // the header block (From:, Date:, Subject:, To:, Cc:) up to the first blank line; keep From and Date
    const [head, ...after] = rest.split(/\n\s*\n/);
    const keep = head.split("\n").filter((l) => /^\s*(from|date|sent)\s*:/i.test(l)).map((l) => l.trim());
    const fwd = [keep.join("\n"), after.join("\n\n").trim()].filter(Boolean).join("\n\n");
    text = [subject, note, fwd ? "Forwarded email\n" + fwd : ""].filter(Boolean).join("\n\n");
  } else {
    text = [subject, body].filter(Boolean).join("\n\n");
  }
  return text.length > max ? text.slice(0, max).trimEnd() + "…" : text;
}

/** Shared title, text and link as one capture: no line twice (Safari often puts the link in text as well). */
export function sharedText(p: { title?: string | null; text?: string | null; url?: string | null }): string {
  const parts: string[] = [];
  for (const v of [p.title, p.text, p.url]) {
    const s = String(v || "").trim();
    if (!s || parts.some((x) => x.includes(s))) continue;
    for (let i = parts.length - 1; i >= 0; i--) if (s.includes(parts[i])) parts.splice(i, 1); // the longer one wins
    parts.push(s);
  }
  return parts.join("\n");
}

/** `/?capture`, `/?capture=some text`, or the share target's `?title=…&text=…&url=…`: open a capture, with that text. */
export function launchIntent(href: string): { text: string; clean: string } | null {
  let u: URL;
  try { u = new URL(href); } catch { return null; }
  const q = u.searchParams, keys = ["capture", "title", "text", "url"];
  if (!keys.some((k) => q.has(k))) return null;
  const text = sharedText({ title: q.get("title"), text: [q.get("capture"), q.get("text")].filter(Boolean).join("\n"), url: q.get("url") });
  const rest = u.search.slice(1).split("&").filter((p) => p && !keys.includes(decodeURIComponent(p.split("=")[0]))).join("&");
  return { text, clean: u.pathname + (rest ? "?" + rest : "") + u.hash };
}
