/* Import a "Download all" zip from the original Tabula or from this app: restores every record from
   data/second-thoughts-backup.json (or the older data/tabula-backup.json) and uploads the images in assets/images/ to Supabase Storage. */
import { supabase } from "./supabase";
import { readEntries, readFile } from "./zip";

type W = { importBundle?: (b: unknown, msg: string) => Promise<void>; toast?: (m: string, ms?: number) => void; S?: { busy?: string }; render?: () => void };

export async function importZip(file: File) {
  const w = window as unknown as W;
  const say = (m: string) => { if (w.S && w.render) { w.S.busy = m; w.render(); } };
  try {
    say("Reading the zip…");
    const buf = new DataView(await file.arrayBuffer());
    const entries = readEntries(buf);
    const bk = entries.find((e) => /(^|\/)data\/(second-thoughts|tabula)-backup\.json$/.test(e.name));
    if (!bk) throw new Error("No data/second-thoughts-backup.json in this zip");
    const bundle = JSON.parse(new TextDecoder().decode(await readFile(buf, bk)));
    const files = new Map(entries.filter((e) => /assets\/images\//.test(e.name)).map((e) => [e.name.split("/").pop()!.replace(/\.\w+$/, ""), e]));
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id;
    if (!uid) throw new Error("Not signed in");
    const imgs: { id: string; aid?: string; data?: string }[] = bundle.imgs || [];
    let up = 0, missing = 0;
    for (let i = 0; i < imgs.length; i++) {
      const m = imgs[i];
      if (m.data) continue; // stored inline already
      const e = files.get(m.id);
      if (!e) { missing++; continue; }
      say(`Uploading images ${i + 1} of ${imgs.length}…`);
      const bytes = await readFile(buf, e);
      const ext = /\.png$/i.test(e.name) ? "png" : "jpg";
      const aid = `${m.id}.${ext}`;
      const { error } = await supabase.storage.from("images").upload(`${uid}/${aid}`, new Blob([bytes as BlobPart], { type: ext === "png" ? "image/png" : "image/jpeg" }), { upsert: true });
      if (error) { missing++; continue; }
      m.aid = aid;
      up++;
    }
    if (w.S) w.S.busy = "";
    if (!w.importBundle) throw new Error("App not ready");
    await w.importBundle(bundle, `Imported (${up} images${missing ? `, ${missing} missing` : ""})`);
  } catch (e) {
    if (w.S && w.render) { w.S.busy = ""; w.render(); }
    w.toast ? w.toast("Import failed: " + (e as Error).message, 8000) : alert("Import failed: " + (e as Error).message);
  }
}
