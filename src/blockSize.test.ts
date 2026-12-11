import { describe, expect, it } from "vitest";
import { spanAt, spanLabel, spanOf, toggled, withSpan } from "./blockSize";

describe("blockSize", () => {
  it("reads the older w and the new s", () => {
    expect(spanOf({ w: 1 })).toBe(3);
    expect(spanOf({ w: 2 })).toBe(6);
    expect(spanOf({ s: 4, w: 1 })).toBe(4);
    expect(spanOf({ s: 5 })).toBe(3);
    expect(spanOf(null)).toBe(3);
  });
  it("keeps w in step", () => {
    expect(withSpan({ id: "tasks" }, 6)).toEqual({ id: "tasks", s: 6, w: 2 });
    expect(withSpan({ id: "tasks", w: 2 }, 2)).toEqual({ id: "tasks", s: 2, w: 1 });
  });
  it("toggles between half and full", () => {
    expect(toggled(6)).toBe(3);
    expect(toggled(3)).toBe(6);
    expect(toggled(2)).toBe(6);
  });
  /* a 6-column grid 600 wide with no gap: 100 a column */
  const grid = { left: 0, width: 600 };
  it("snaps the dragged edge to the nearest span", () => {
    expect(spanAt(0, 190, grid, 0)).toBe(2);
    expect(spanAt(0, 310, grid, 0)).toBe(3);
    expect(spanAt(0, 420, grid, 0)).toBe(4);
    expect(spanAt(0, 490, grid, 0)).toBe(4);
    expect(spanAt(0, 520, grid, 0)).toBe(6);
    expect(spanAt(0, 580, grid, 0)).toBe(6);
    expect(spanAt(0, 20, grid, 0)).toBe(2);
  });
  it("never gives more than the room left on the row, except full width", () => {
    expect(spanAt(300, 600, grid, 0)).toBe(3);
    expect(spanAt(300, 900, grid, 0)).toBe(6);
    expect(spanAt(400, 560, grid, 0)).toBe(2);
  });
  it("counts the gaps", () => {
    /* 6 columns of 90 with 12 gaps: 600 = 6*90 + 5*12 */
    expect(spanAt(0, 3 * 90 + 2 * 12, grid, 12)).toBe(3);
  });
  it("has words for each span", () => {
    expect(spanLabel(4)).toBe("Two thirds");
  });
});
