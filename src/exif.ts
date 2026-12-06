/*
  The few EXIF facts the app keeps from a photo before it is shrunk (shrinking through a canvas drops them): when it was
  taken and, when the camera recorded it, where. A small reader for JPEG files only (iPhone shares JPEG once converted;
  HEIC and PNG simply give nothing). Never throws.
*/
export type PhotoFacts = { taken?: string; lat?: number; lng?: number };

/** "2026:12:04 14:30:05" (+ optional "-05:00") → "2026-12-04T14:30:05" or with the offset. */
function isoOf(dt: string, off?: string): string | undefined {
  const m = dt.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m || m[1] === "0000") return undefined;
  const o = off && /^[+-]\d{2}:\d{2}$/.test(off) ? off : "";
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${o}`;
}

export function readExif(buf: ArrayBuffer | Uint8Array): PhotoFacts {
  try {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (dv.getUint16(0) !== 0xffd8) return {};
    let p = 2;
    while (p + 4 <= dv.byteLength) {
      const mark = dv.getUint16(p), len = dv.getUint16(p + 2);
      if ((mark & 0xff00) !== 0xff00 || mark === 0xffda) return {}; // start of image data: no EXIF before it
      if (mark === 0xffe1 && dv.getUint32(p + 4) === 0x45786966) return readTiff(dv, p + 10); // "Exif\0\0"
      p += 2 + len;
    }
  } catch { /* a cut or odd file */ }
  return {};
}

function readTiff(dv: DataView, t: number): PhotoFacts {
  const le = dv.getUint16(t) === 0x4949;
  const u16 = (o: number) => dv.getUint16(t + o, le), u32 = (o: number) => dv.getUint32(t + o, le);
  const ascii = (o: number, n: number) => { let s = ""; for (let i = 0; i < n; i++) { const c = dv.getUint8(t + o + i); if (!c) break; s += String.fromCharCode(c); } return s; };
  /** the tags of one directory: tag → { type, count, value offset (or the inline value's offset) } */
  const ifd = (o: number) => {
    const out = new Map<number, { type: number; count: number; at: number }>();
    const n = u16(o);
    for (let i = 0; i < n; i++) {
      const e = o + 2 + i * 12, type = u16(e + 2), count = u32(e + 4);
      const size = ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 } as Record<number, number>)[type] || 1;
      out.set(u16(e), { type, count, at: size * count > 4 ? u32(e + 8) : e + 8 });
    }
    return out;
  };
  const str = (d: Map<number, { count: number; at: number }>, tag: number) => { const x = d.get(tag); return x ? ascii(x.at, x.count) : ""; };
  const ifd0 = ifd(u32(4)), facts: PhotoFacts = {};
  const exifAt = ifd0.get(0x8769);
  if (exifAt) {
    const ex = ifd(u32(exifAt.at));
    facts.taken = isoOf(str(ex, 0x9003) || str(ifd0, 0x0132), str(ex, 0x9011));
  } else {
    facts.taken = isoOf(str(ifd0, 0x0132));
  }
  const gpsAt = ifd0.get(0x8825);
  if (gpsAt) {
    const g = ifd(u32(gpsAt.at));
    const deg = (tag: number) => {
      const x = g.get(tag);
      if (!x || x.type !== 5 || x.count < 3) return undefined;
      const r = (k: number) => { const d = u32(x.at + k * 8 + 4); return d ? u32(x.at + k * 8) / d : 0; };
      return r(0) + r(1) / 60 + r(2) / 3600;
    };
    const lat = deg(2), lng = deg(4);
    if (lat !== undefined && lng !== undefined && (lat || lng)) {
      facts.lat = +(str(g, 1) === "S" ? -lat : lat).toFixed(5);
      facts.lng = +(str(g, 3) === "W" ? -lng : lng).toFixed(5);
    }
  }
  if (!facts.taken) delete facts.taken;
  return facts;
}

/** The day a photo belongs to: when it was taken, else a fallback (its item's day, or when it was added). */
export function photoDay(m: { taken?: string; at?: string }, fallback = ""): string {
  return String(m.taken || "").slice(0, 10) || fallback || String(m.at || "").slice(0, 10);
}
