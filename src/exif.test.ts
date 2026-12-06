import { describe, expect, it } from "vitest";
import { photoDay, readExif } from "./exif";

/** A tiny JPEG holding only an EXIF block, built the way a camera writes it (little endian). */
function jpegWithExif(o: { dt?: string; off?: string; gps?: boolean; inIfd0?: boolean }) {
  const b: number[] = [];
  const u16 = (v: number) => b.push(v & 255, v >> 8), u32 = (v: number) => b.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24);
  const tiff: number[] = [];
  // layout: header 8 · IFD0 at 8 · Exif IFD · GPS IFD · data area
  const dt = (o.dt || "") + "\0", off = (o.off || "") + "\0";
  const n0 = o.inIfd0 ? 1 : 1 + (o.gps ? 1 : 0), ifd0 = 8, ifd0Len = 2 + n0 * 12 + 4;
  const exif = ifd0 + ifd0Len, exifN = o.off ? 2 : 1, exifLen = o.inIfd0 ? 0 : 2 + exifN * 12 + 4;
  const gps = exif + exifLen, gpsLen = o.gps ? 2 + 4 * 12 + 4 : 0;
  let data = gps + gpsLen;
  const dtAt = data; data += dt.length; const offAt = data; data += off.length;
  const latAt = data; data += 24; const lngAt = data; data += 24;
  const save = b.length; b.length = 0;
  b.push(0x49, 0x49); u16(42); u32(8);
  const entry = (tag: number, type: number, count: number, val: number) => { u16(tag); u16(type); u32(count); u32(val); };
  const inline = (tag: number, ch: string) => { u16(tag); u16(2); u32(2); b.push(ch.charCodeAt(0), 0, 0, 0); };
  u16(n0);
  if (o.inIfd0) entry(0x0132, 2, dt.length, dtAt); else { entry(0x8769, 4, 1, exif); if (o.gps) entry(0x8825, 4, 1, gps); }
  u32(0);
  if (!o.inIfd0) { u16(exifN); entry(0x9003, 2, dt.length, dtAt); if (o.off) entry(0x9011, 2, off.length, offAt); u32(0); }
  if (o.gps) { u16(4); inline(1, "N"); entry(2, 5, 3, latAt); inline(3, "W"); entry(4, 5, 3, lngAt); u32(0); }
  for (const c of dt) b.push(c.charCodeAt(0)); for (const c of off) b.push(c.charCodeAt(0));
  [42, 1, 30, 1, 0, 1].forEach(u32); [70, 1, 54, 1, 36, 1].forEach(u32); // 42°30'0" N, 70°54'36" W
  tiff.push(...b); b.length = save;
  const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, (app1.length + 2) >> 8, (app1.length + 2) & 255, ...app1, 0xff, 0xda, 0, 2]);
}

describe("readExif", () => {
  it("reads when a photo was taken, with its offset", () => {
    expect(readExif(jpegWithExif({ dt: "2026:12:04 14:30:05", off: "-05:00" }))).toEqual({ taken: "2026-12-04T14:30:05-05:00" });
  });
  it("reads where it was taken", () => {
    expect(readExif(jpegWithExif({ dt: "2026:07:01 09:00:00", gps: true }))).toEqual({ taken: "2026-07-01T09:00:00", lat: 42.5, lng: -70.91 });
  });
  it("falls back to the file's own date", () => {
    expect(readExif(jpegWithExif({ dt: "2025:01:02 03:04:05", inIfd0: true }))).toEqual({ taken: "2025-01-02T03:04:05" });
  });
  it("gives nothing for other files or a blank date", () => {
    expect(readExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toEqual({});
    expect(readExif(new Uint8Array([0xff, 0xd8, 0xff]))).toEqual({});
    expect(readExif(jpegWithExif({ dt: "0000:00:00 00:00:00" }))).toEqual({});
  });
});

describe("photoDay", () => {
  it("prefers the day taken, then the fallback, then when it was added", () => {
    expect(photoDay({ taken: "2026-12-04T14:30:05", at: "2026-12-06T01:00" }, "2026-12-01")).toBe("2026-12-04");
    expect(photoDay({ at: "2026-12-06T01:00" }, "2026-12-01")).toBe("2026-12-01");
    expect(photoDay({ at: "2026-12-06T01:00" })).toBe("2026-12-06");
  });
});
