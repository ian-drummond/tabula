import { describe, it, expect, vi, beforeEach } from "vitest";

const upload = vi.fn();
let user: { id: string } | null = { id: "u1" };
vi.mock("./supabase", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user } }) },
    storage: { from: () => ({ upload }) },
  },
}));
const { importZip } = await import("./importZip");

/* A minimal zip writer: local headers, central directory, end record. method 0 = stored, 8 = deflate. */
async function deflate(raw: Uint8Array): Promise<Uint8Array> {
  const cs = new Blob([raw as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(cs).arrayBuffer());
}
async function zip(files: Record<string, string | Uint8Array>, method: 0 | 8 = 0): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let off = 0;
  for (const [name, content] of Object.entries(files)) {
    const nm = enc.encode(name);
    const raw = typeof content === "string" ? enc.encode(content) : content;
    const data = method === 8 ? await deflate(raw) : raw;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(8, method, true);
    lh.setUint32(18, data.length, true); lh.setUint32(22, raw.length, true); lh.setUint16(26, nm.length, true);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(10, method, true);
    ch.setUint32(20, data.length, true); ch.setUint32(24, raw.length, true); ch.setUint16(28, nm.length, true);
    ch.setUint32(42, off, true);
    parts.push(new Uint8Array(lh.buffer), nm, data);
    central.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + data.length;
  }
  const cdSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, Object.keys(files).length, true); end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}
const asFile = (b: Uint8Array) => new File([b as BlobPart], "backup.zip");

const importBundle = vi.fn();
const toast = vi.fn();
const S = { busy: "" };
beforeEach(() => {
  upload.mockReset().mockResolvedValue({ error: null });
  importBundle.mockReset().mockResolvedValue(undefined);
  toast.mockReset();
  user = { id: "u1" };
  S.busy = "";
  vi.stubGlobal("window", { importBundle, toast, S, render: () => {} });
});

describe("importZip", () => {
  it("restores the bundle from a stored zip and uploads images", async () => {
    const bundle = { items: [{ id: "i1" }], imgs: [{ id: "img1" }, { id: "img2", data: "inline" }] };
    await importZip(asFile(await zip({ "data/second-thoughts-backup.json": JSON.stringify(bundle), "assets/images/img1.png": new Uint8Array([1, 2, 3]) })));
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload.mock.calls[0][0]).toBe("u1/img1.png");
    expect(importBundle).toHaveBeenCalledTimes(1);
    const [sent, msg] = importBundle.mock.calls[0];
    expect(sent.items).toEqual([{ id: "i1" }]);
    expect(sent.imgs[0].aid).toBe("img1.png");
    expect(msg).toBe("Imported (1 images)");
    expect(toast).not.toHaveBeenCalled();
    expect(S.busy).toBe("");
  });

  it("reads deflate-compressed zips and the older tabula-backup.json name inside a folder", async () => {
    await importZip(asFile(await zip({ "export/data/tabula-backup.json": JSON.stringify({ items: [1] }) }, 8)));
    expect(importBundle.mock.calls[0][0]).toEqual({ items: [1] });
  });

  it("counts images missing from the zip or failing to upload", async () => {
    upload.mockResolvedValueOnce({ error: { message: "nope" } });
    const bundle = { imgs: [{ id: "a" }, { id: "b" }, { id: "c" }] };
    await importZip(asFile(await zip({ "data/second-thoughts-backup.json": JSON.stringify(bundle), "assets/images/a.jpg": new Uint8Array([1]), "assets/images/b.jpg": new Uint8Array([2]) })));
    expect(importBundle.mock.calls[0][1]).toBe("Imported (1 images, 2 missing)");
  });

  it("fails with a message for a file that is not a zip", async () => {
    await importZip(asFile(new TextEncoder().encode("hello, not a zip at all")));
    expect(toast).toHaveBeenCalledWith("Import failed: Not a zip file", 8000);
    expect(importBundle).not.toHaveBeenCalled();
  });

  it("fails when the backup file is missing", async () => {
    await importZip(asFile(await zip({ "readme.txt": "hi" })));
    expect(toast.mock.calls[0][0]).toMatch(/No data\/second-thoughts-backup\.json/);
    expect(importBundle).not.toHaveBeenCalled();
  });

  it("fails when the backup is not valid JSON", async () => {
    await importZip(asFile(await zip({ "data/second-thoughts-backup.json": "{not json" })));
    expect(toast.mock.calls[0][0]).toMatch(/^Import failed: /);
    expect(importBundle).not.toHaveBeenCalled();
  });

  it("fails when not signed in", async () => {
    user = null;
    await importZip(asFile(await zip({ "data/second-thoughts-backup.json": "{}" })));
    expect(toast).toHaveBeenCalledWith("Import failed: Not signed in", 8000);
    expect(importBundle).not.toHaveBeenCalled();
  });

  it("fails when the zip is damaged: truncated directory", async () => {
    const good = await zip({ "data/second-thoughts-backup.json": "{}" });
    const bad = good.slice(0, good.length - 22 - 10); // cut into the central directory, no end record
    await importZip(asFile(bad));
    expect(toast.mock.calls[0][0]).toMatch(/^Import failed: /);
  });

  it("rejects unsupported compression", async () => {
    const z = await zip({ "data/second-thoughts-backup.json": "{}" });
    const dv = new DataView(z.buffer);
    dv.setUint16(8, 12, true); // local method
    const cd = dv.getUint32(z.length - 6, true);
    dv.setUint16(cd + 10, 12, true);
    await importZip(asFile(z));
    expect(toast.mock.calls[0][0]).toMatch(/Unsupported zip compression/);
  });
});
