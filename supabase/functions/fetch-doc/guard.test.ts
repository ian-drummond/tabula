import { describe, it, expect } from "vitest";
import { checkUrl, isPrivateIp, kindOf } from "./guard";

describe("fetch-doc: private and local addresses are refused", () => {
  it("knows the private IPv4 ranges", () => {
    for (const ip of ["10.0.0.1", "127.0.0.1", "169.254.169.254", "172.16.0.5", "172.31.255.255", "192.168.1.1", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "300.1.1.1"]) expect(isPrivateIp(ip), ip).toBe(true);
  });
  it("lets public IPv4 addresses through", () => {
    for (const ip of ["8.8.8.8", "93.184.216.34", "172.15.0.1", "172.32.0.1", "100.63.0.1", "1.1.1.1"]) expect(isPrivateIp(ip), ip).toBe(false);
  });
  it("knows the private IPv6 ranges, including IPv4 written inside IPv6", () => {
    for (const ip of ["::1", "::", "fc00::1", "fd12:3456::1", "fe80::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:10.1.2.3"]) expect(isPrivateIp(ip), ip).toBe(true);
    for (const ip of ["2606:4700:4700::1111", "2001:4860:4860::8888", "::ffff:8.8.8.8"]) expect(isPrivateIp(ip), ip).toBe(false);
  });
  it("treats something that is not an address as unsafe", () => {
    expect(isPrivateIp("")).toBe(true);
    expect(isPrivateIp("example.com")).toBe(true);
  });
});

describe("fetch-doc: which addresses may be fetched", () => {
  it("accepts a plain https address", () => {
    const c = checkUrl("https://www.example.com/a/b?x=1");
    expect(c.ok).toBe(true);
  });
  it("refuses http, other schemes and junk", () => {
    expect(checkUrl("http://example.com/")).toEqual({ ok: false, reason: "blocked" });
    for (const s of ["", "nope", "ftp://example.com/", "file:///etc/passwd", "javascript:alert(1)"]) expect(checkUrl(s), s).toEqual({ ok: false, reason: "bad_url" });
  });
  it("refuses a login in the address, an odd port, an IP address and local names", () => {
    for (const s of ["https://user:pw@example.com/", "https://example.com:8443/", "https://127.0.0.1/", "https://[::1]/", "https://2130706433/", "https://localhost/", "https://intranet/", "https://printer.local/", "https://db.internal/", "https://a.localhost/"]) expect(checkUrl(s), s).toEqual({ ok: false, reason: "blocked" });
  });
  it("accepts the standard port written out", () => {
    expect(checkUrl("https://example.com:443/x").ok).toBe(true);
  });
});

describe("fetch-doc: what it reads", () => {
  it("reads web pages, text and PDFs, and nothing else", () => {
    expect(kindOf("text/html; charset=utf-8")).toBe("text");
    expect(kindOf("text/plain")).toBe("text");
    expect(kindOf("application/json")).toBe("text");
    expect(kindOf("application/pdf")).toBe("pdf");
    expect(kindOf("image/png")).toBeNull();
    expect(kindOf("application/octet-stream")).toBeNull();
    expect(kindOf("")).toBeNull();
  });
});
