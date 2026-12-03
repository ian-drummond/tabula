// Which addresses the `fetch-doc` function may fetch. Pure functions (no Deno calls) so they are tested with vitest
// (guard.test.ts). The function only fetches on the owner's behalf; it must never reach the machine it runs on or a private network.

/* an IPv4 or IPv6 address that is not on the public internet */
export function isPrivateIp(ip: string): boolean {
  const s = String(ip || "").trim().toLowerCase();
  const v4 = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [+v4[1], +v4[2]];
    if (v4.slice(1).some((x) => +x > 255)) return true;
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  if (s.includes(":")) {
    const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    if (s === "::" || s === "::1") return true;
    const first = s.split(":")[0];
    const n = first === "" ? 0 : parseInt(first, 16);
    if (Number.isNaN(n)) return true;
    return (n & 0xfe00) === 0xfc00 /* fc00::/7 */ || (n & 0xffc0) === 0xfe80 /* fe80::/10 */ || (n & 0xff00) === 0xff00 /* multicast */ || n === 0 /* ::/8, includes 64:ff9b via 0064 no */;
  }
  return true; // not an address at all: treat as unsafe
}

export type Checked = { ok: true; url: URL } | { ok: false; reason: "bad_url" | "blocked" };

/* an address the function may fetch: https, the usual port, no login in it, a real host name (never an address or a local name) */
export function checkUrl(raw: string): Checked {
  let u: URL;
  try { u = new URL(String(raw || "").trim()); } catch { return { ok: false, reason: "bad_url" }; }
  if (u.protocol !== "https:") return { ok: false, reason: u.protocol === "http:" ? "blocked" : "bad_url" };
  if (u.username || u.password) return { ok: false, reason: "blocked" };
  if (u.port && u.port !== "443") return { ok: false, reason: "blocked" };
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!h || h.startsWith("[") || /^[\d.]+$/.test(h) || !h.includes(".")) return { ok: false, reason: "blocked" };
  if (h === "localhost" || /\.(local|localhost|internal|localdomain|lan|home|corp|intranet)$/.test(h)) return { ok: false, reason: "blocked" };
  return { ok: true, url: u };
}

/* what the function will read, and the most bytes it takes */
export const TEXT_CAP = 3 * 1024 * 1024;
export const PDF_CAP = 10 * 1024 * 1024;
export function kindOf(contentType: string): "text" | "pdf" | null {
  const ct = String(contentType || "").toLowerCase().split(";")[0].trim();
  if (ct === "application/pdf") return "pdf";
  if (ct.startsWith("text/") || ct === "application/xhtml+xml" || ct === "application/json" || ct.endsWith("+json") || ct === "application/xml" || ct.endsWith("+xml")) return "text";
  return null;
}
