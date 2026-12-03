/* A small zip reader (stored and deflated entries only), shared by the backup import and the Word-document reader. */
export type Entry = { name: string; method: number; csize: number; offset: number };

export function readEntries(buf: DataView): Entry[] {
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
    if (buf.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("Not a zip file");
  const n = buf.getUint16(eocd + 10, true);
  let p = buf.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const out: Entry[] = [];
  for (let k = 0; k < n; k++) {
    if (buf.getUint32(p, true) !== 0x02014b50) throw new Error("Bad zip directory");
    const method = buf.getUint16(p + 10, true), csize = buf.getUint32(p + 20, true);
    const nl = buf.getUint16(p + 28, true), xl = buf.getUint16(p + 30, true), cl = buf.getUint16(p + 32, true);
    const offset = buf.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buf.buffer, buf.byteOffset + p + 46, nl));
    out.push({ name, method, csize, offset });
    p += 46 + nl + xl + cl;
  }
  return out;
}
export async function readFile(buf: DataView, e: Entry): Promise<Uint8Array> {
  const nl = buf.getUint16(e.offset + 26, true), xl = buf.getUint16(e.offset + 28, true);
  const start = e.offset + 30 + nl + xl;
  const raw = new Uint8Array(buf.buffer, buf.byteOffset + start, e.csize);
  if (e.method === 0) return raw.slice();
  if (e.method === 8) {
    const ds = new Blob([raw as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(ds).arrayBuffer());
  }
  throw new Error("Unsupported zip compression in " + e.name);
}

