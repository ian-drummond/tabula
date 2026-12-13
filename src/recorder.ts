/* Recording a voice note in the browser (owner, 2026-12-13; rules in src/voice.ts).

   The microphone is recorded in pieces of PIECE_SECS: the next piece starts on the same microphone before the last one stops, so
   there is no gap, and every piece is a whole audio file of its own that can be stored and transcribed while the owner keeps
   talking. While a piece records, what it has so far is kept on the device (IndexedDB) every few seconds, so a crash, a reload or
   a lost connection loses a few seconds at most; the app sends what was kept the next time it opens (`leftovers`).

   An iPhone web app loses the microphone when the screen locks or another app takes it (a call). The track is then muted or ends:
   the piece so far is finished and kept, the state becomes "locked", and when the app is shown again recording carries on in a new
   piece (or, when Safari won't give the microphone back without a tap, the state is "paused" and the owner taps to carry on). The
   screen is kept awake while recording, so this happens only when the owner locks it. */
import { PIECE_SECS } from "./voice";

export type RecPiece = { key: string; rec: string; n: number; blob: Blob; secs: number; mime: string };
export type RecState = "idle" | "starting" | "rec" | "locked" | "paused";
type Kept = { key: string; rec: string; n: number; mime: string; chunks: Blob[]; secs: number; done?: boolean };

const SLICE_MS = 4000;

/** The best audio type this browser records: mp4 (AAC) plays everywhere, webm (Opus) is Chrome's and Firefox's fallback. */
export function pickMime(): string {
  const MR = (globalThis as { MediaRecorder?: { isTypeSupported?: (t: string) => boolean } }).MediaRecorder;
  if (!MR || !MR.isTypeSupported) return "";
  return ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find((t) => MR.isTypeSupported!(t)) || "";
}
export const canRecord = () =>
  typeof navigator !== "undefined" && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined";

/* ---------- what is kept on the device ---------- */
let dbp: Promise<IDBDatabase> | null = null;
function idb(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open("st-voice", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("pieces", { keyPath: "key" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  try {
    const db = await idb();
    return await new Promise<T | undefined>((res, rej) => {
      const t = db.transaction("pieces", mode), s = t.objectStore("pieces"), q = run(s);
      t.oncomplete = () => res(q ? (q as IDBRequest<T>).result : undefined);
      t.onerror = () => rej(t.error);
    });
  } catch {
    return undefined;
  }
}
const keep = (k: Kept) => tx("readwrite", (s) => { s.put(k); });
/** Forget a piece once it is stored in the account. */
export const dropLocal = (key: string) => tx("readwrite", (s) => { s.delete(key); });
/** Pieces kept on the device and not yet stored in the account (from a crash, a reload, or no connection), oldest first. */
export async function leftovers(): Promise<RecPiece[]> {
  const all = ((await tx<Kept[]>("readonly", (s) => s.getAll() as IDBRequest<Kept[]>)) || []) as Kept[];
  return all
    .filter((k) => k.chunks && k.chunks.length)
    .map((k) => ({ key: k.key, rec: k.rec, n: k.n, mime: k.mime, secs: k.secs, blob: new Blob(k.chunks, { type: k.mime.split(";")[0] }) }))
    .sort((a, b) => (a.rec === b.rec ? a.n - b.n : a.rec < b.rec ? -1 : 1));
}

/* ---------- the recorder ---------- */
export function makeRecorder(o: { onPiece: (p: RecPiece) => void; onState: (s: RecState, why?: string) => void; onTick?: (secs: number) => void }) {
  let state: RecState = "idle", rec = "", n = 0, stream: MediaStream | null = null, mime = "";
  let cur: { mr: MediaRecorder; k: Kept; t0: number; last: number } | null = null;
  let done = 0, timer = 0, wake: { release: () => Promise<void> } | null = null;
  const set = (s: RecState, why?: string) => { state = s; o.onState(s, why); };
  const elapsed = () => done + (cur ? (Date.now() - cur.t0) / 1000 : 0);

  async function lockScreen(on: boolean) {
    try {
      if (on && !wake && "wakeLock" in navigator) wake = await (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock.request("screen");
      else if (!on && wake) { await wake.release(); wake = null; }
    } catch { wake = null; }
  }
  async function mic(): Promise<MediaStream> {
    const live = stream && stream.getAudioTracks().some((t) => t.readyState === "live" && !t.muted);
    if (live) return stream!;
    stopStream();
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    stream.getAudioTracks().forEach((t) => { t.onended = interrupted; t.onmute = interrupted; });
    return stream;
  }
  function stopStream() { if (stream) stream.getTracks().forEach((t) => { t.onended = null; t.onmute = null; t.stop(); }); stream = null; }

  /** a new piece on the microphone; the one before (if any) stops after it starts, so nothing falls between them */
  function piece(s: MediaStream) {
    const mr = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : undefined);
    if (!mime) mime = mr.mimeType || "audio/webm";
    const k: Kept = { key: rec + ":" + n, rec, n, mime, chunks: [], secs: 0 };
    n++;
    const p = { mr, k, t0: Date.now(), last: Date.now() };
    mr.ondataavailable = (e) => {
      if (!e.data || !e.data.size) return;
      k.chunks.push(e.data); p.last = Date.now(); k.secs = (p.last - p.t0) / 1000;
      keep(k);
    };
    mr.onstop = () => {
      k.secs = Math.max(k.secs, (Date.now() - p.t0) / 1000); k.done = true; keep(k);
      if (k.chunks.length) o.onPiece({ key: k.key, rec: k.rec, n: k.n, mime: k.mime, secs: Math.round(k.secs * 10) / 10, blob: new Blob(k.chunks, { type: k.mime.split(";")[0] }) });
    };
    mr.start(SLICE_MS);
    const before = cur;
    cur = p;
    if (before) finish(before);
  }
  function finish(p: { mr: MediaRecorder; t0: number }) {
    done += (Date.now() - p.t0) / 1000;
    try { if (p.mr.state !== "inactive") { p.mr.requestData(); p.mr.stop(); } } catch { /* already stopped */ }
  }
  function tick() {
    if (!cur) return;
    if (o.onTick) o.onTick(elapsed());
    if ((Date.now() - cur.t0) / 1000 >= PIECE_SECS && stream) piece(stream);
  }
  /** the microphone was taken away (screen locked, a call): keep what there is and wait to be shown again */
  function interrupted() {
    if (state !== "rec") return;
    if (cur) { finish(cur); cur = null; }
    stopStream();
    set(document.visibilityState === "visible" ? "paused" : "locked", "interrupted");
  }
  async function shown() {
    if (document.visibilityState !== "visible") return;
    if (state === "locked") { try { await resume(); } catch { set("paused", "resume"); } }
    else if (state === "rec") { lockScreen(true); if (cur && Date.now() - cur.last > SLICE_MS * 3 && stream) piece(stream); }
  }

  async function start(recId: string) {
    if (state !== "idle") return;
    rec = recId; n = 0; done = 0; mime = pickMime();
    set("starting");
    try { piece(await mic()); }
    catch (e) { set("idle", (e as { name?: string })?.name === "NotAllowedError" ? "denied" : "nomic"); throw e; }
    timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", shown);
    lockScreen(true);
    set("rec");
  }
  async function resume() {
    if (state !== "locked" && state !== "paused") return;
    piece(await mic());
    lockScreen(true);
    set("rec");
  }
  /** stop for good; the last piece is handed on through onPiece */
  async function stop() {
    if (state === "idle") return;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", shown);
    if (cur) { finish(cur); cur = null; }
    await new Promise((r) => setTimeout(r, 120));
    stopStream();
    lockScreen(false);
    set("idle", "stopped");
  }
  /** throw it all away, here and on the device */
  async function cancel() {
    const r = rec, pieces = n;
    if (cur) { cur.mr.ondataavailable = null; cur.mr.onstop = null; try { cur.mr.stop(); } catch { /* */ } cur = null; }
    await stop();
    for (let i = 0; i < pieces; i++) await dropLocal(r + ":" + i);
  }
  return { start, stop, cancel, resume, elapsed, get state() { return state; }, get rec() { return rec; } };
}
export type Recorder = ReturnType<typeof makeRecorder>;
