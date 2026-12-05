import { describe, it, expect, beforeEach } from "vitest";
import { mergePrefs, readPrefs, toRecord, localPrefs, setPref, installPrefs, changedKeys, emptyPrefs, _testing, type PrefsDb } from "./prefs";

function memStore() {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: (k: string) => { m.delete(k); },
  };
}
/* a fake meta/prefs record shared by "devices" */
function fakeDb(shared: { rec: Record<string, unknown> | null }): PrefsDb {
  return {
    doc: () => ({
      get: async () => ({ exists: !!shared.rec, data: () => JSON.parse(JSON.stringify(shared.rec || {})) }),
      set: async (d) => { shared.rec = JSON.parse(JSON.stringify(d)); },
    }),
  };
}

beforeEach(() => _testing.reset());

describe("mergePrefs", () => {
  it("takes the later setting key by key", () => {
    const a = { v: { bj_prio_cap: "5", bj_dash: "A" }, t: { bj_prio_cap: 20, bj_dash: 10 } };
    const b = { v: { bj_prio_cap: "2", bj_dash: "B" }, t: { bj_prio_cap: 15, bj_dash: 30 } };
    expect(mergePrefs(a, b)).toEqual({ v: { bj_prio_cap: "5", bj_dash: "B" }, t: { bj_prio_cap: 20, bj_dash: 30 } });
  });
  it("lets the stored record win a tie, and keeps a cleared setting", () => {
    const a = { v: { bj_dash: "A" }, t: { bj_dash: 1 } }, b = { v: { bj_dash: null }, t: { bj_dash: 1 } };
    expect(mergePrefs(a, b).v.bj_dash).toBeNull();
  });
});

describe("readPrefs and toRecord", () => {
  it("round-trip, and drop unknown keys and bad values", () => {
    const p = { v: { bj_prio_cap: "4", bj_swipe_cfg: null }, t: { bj_prio_cap: 5, bj_swipe_cfg: 6 } };
    expect(readPrefs(toRecord(p))).toEqual(p);
    expect(readPrefs({ theme: { v: "dark", t: 1 }, bj_dash: { v: 3, t: 1 }, bj_prio_cap: { v: "2" } })).toEqual(emptyPrefs());
    expect(readPrefs(null)).toEqual(emptyPrefs());
  });
  it("lists the keys whose value changed", () => {
    expect(changedKeys({ v: { bj_dash: "A" }, t: { bj_dash: 1 } }, { v: { bj_dash: "A", bj_prio_cap: "3" }, t: { bj_dash: 2, bj_prio_cap: 2 } })).toEqual(["bj_prio_cap"]);
  });
});

describe("this device", () => {
  it("counts a setting made before syncing as very old", () => {
    const s = memStore(); s.setItem("bj_prio_cap", "5");
    expect(localPrefs(s)).toEqual({ v: { bj_prio_cap: "5" }, t: { bj_prio_cap: 1 } });
  });
  it("stamps a change and writes unsynced keys straight through", () => {
    const s = memStore();
    // installPrefs with no db just remembers the store
    installPrefs(null, s);
    setPref("bj_prio_cap", "4", 1000);
    setPref("bj_kimgoff", "1", 1000);
    expect(s.getItem("bj_prio_cap")).toBe("4");
    expect(JSON.parse(s.getItem("bj_prefs_t")!)).toEqual({ bj_prio_cap: 1000 });
    expect(s.getItem("bj_kimgoff")).toBe("1");
  });
});

describe("two devices", () => {
  it("an older device's own value is offered once, then a newer setting from another device replaces it", async () => {
    const shared: { rec: Record<string, unknown> | null } = { rec: null };
    const phone = memStore(); phone.setItem("bj_prio_cap", "5"); phone.setItem("bj_dash", "phone-layout");
    await installPrefs(fakeDb(shared), phone);
    expect(readPrefs(shared.rec).v).toEqual({ bj_prio_cap: "5", bj_dash: "phone-layout" });

    _testing.reset();
    const mac = memStore(); mac.setItem("bj_prio_cap", "2");
    await installPrefs(fakeDb(shared), mac);
    // both were set before syncing: the stored one wins, so the two devices agree
    expect(mac.getItem("bj_prio_cap")).toBe("5");
    expect(mac.getItem("bj_dash")).toBe("phone-layout");

    setPref("bj_dash", "mac-layout", 5000);
    await _testing.sync();
    expect(readPrefs(shared.rec).v.bj_dash).toBe("mac-layout");

    _testing.reset();
    await installPrefs(fakeDb(shared), phone);
    expect(phone.getItem("bj_dash")).toBe("mac-layout");
    expect(phone.getItem("bj_prio_cap")).toBe("5");
  });
  it("a cleared setting is cleared on the other device", async () => {
    const shared: { rec: Record<string, unknown> | null } = { rec: toRecord({ v: { bj_dash: null }, t: { bj_dash: 50 } }) };
    const d = memStore(); d.setItem("bj_dash", "old");
    await installPrefs(fakeDb(shared), d);
    expect(d.getItem("bj_dash")).toBeNull();
  });
});
