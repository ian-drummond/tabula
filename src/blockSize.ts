/* How wide a block on Today is (owner, 2026-12-11: "Allow blocks to be resized"). Today's blocks sit on a grid of six columns;
   a block takes a third, a half, two thirds or the full width. Dragging a block's right edge snaps to the nearest of those, and the
   width icon beside its … menu switches between half and full. Older layouts stored only `w` (1 = half, 2 = full). */

export const COLS = 6;
export const SPANS = [2, 3, 4, 6] as const;
export type Span = (typeof SPANS)[number];

const isSpan = (n: unknown): n is Span => typeof n === "number" && (SPANS as readonly number[]).includes(n);

/** the block's span out of six, from a stored block ({ s } or the older { w }) */
export function spanOf(b: { s?: unknown; w?: unknown } | null | undefined): Span {
  if (b && isSpan(b.s)) return b.s;
  return b && b.w === 2 ? 6 : 3;
}

/** the stored form: `s` plus the older `w` kept in step, so an older copy of the app still reads half or full */
export function withSpan<T extends object>(b: T, s: Span): T & { s: Span; w: 1 | 2 } {
  return { ...b, s, w: s === 6 ? 2 : 1 };
}

/** the width icon: full becomes half, anything else becomes full */
export function toggled(s: Span): Span {
  return s === 6 ? 3 : 6;
}

/** while dragging the right edge: the span nearest to where the edge is.
    left = the block's left edge, x = the pointer, grid = the grid's left and width, gap = the gap between columns (px) */
export function spanAt(left: number, x: number, grid: { left: number; width: number }, gap: number): Span {
  const col = (grid.width - gap * (COLS - 1)) / COLS;
  if (!(col > 0)) return 3;
  const startCol = Math.max(0, Math.round((left - grid.left) / (col + gap)));
  const room = COLS - startCol;
  const want = (x - left + gap) / (col + gap);
  let best: Span = 3,
    d = Infinity;
  for (const s of SPANS) {
    /* a block can't be wider than the room left on its row, except full width, which starts a row of its own */
    if (s !== 6 && s > room) continue;
    const dd = Math.abs(s - want);
    if (dd < d) {
      d = dd;
      best = s;
    }
  }
  return best;
}

/** words for the span, for the hint shown while dragging and for screen readers */
export function spanLabel(s: Span): string {
  return ({ 2: "A third", 3: "Half", 4: "Two thirds", 6: "Full width" } as const)[s];
}
