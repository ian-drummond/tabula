import { describe, it, expect } from "vitest";
import { entryOf, shouldReload } from "./appUpdate";

describe("app update check", () => {
  it("finds the built page's main script", () => {
    expect(entryOf(`<head><script type="module" crossorigin src="/assets/index-Ab1.js"></script></head>`)).toBe("/assets/index-Ab1.js");
    expect(entryOf(`<script src="/assets/index-Zz9.js" type="module"></script>`)).toBe("/assets/index-Zz9.js");
    expect(entryOf(`<script type="module" src="/src/main.ts"></script>`)).toBeNull();
  });
  it("reloads only for a different build, once", () => {
    expect(shouldReload("/assets/a.js", "/assets/b.js", null)).toBe(true);
    expect(shouldReload("/assets/a.js", "/assets/a.js", null)).toBe(false);
    expect(shouldReload("/assets/a.js", "/assets/b.js", "/assets/b.js")).toBe(false);
    expect(shouldReload("/assets/a.js", null, null)).toBe(false);
  });
});
