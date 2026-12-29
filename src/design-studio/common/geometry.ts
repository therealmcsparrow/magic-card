// The maths of the selection on a preview: rectangles that may be turned, sizing, turning and snapping. No DOM.
// Coordinates are px with y downwards, angles degrees clockwise.

export interface Point {
  x: number;
  y: number;
}

/** A rectangle by its middle, turned about that middle. */
export interface Rect {
  cx: number;
  cy: number;
  w: number;
  h: number;
  rotate: number;
}

export interface Bounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** A line at `at` px across the axis: `x` is an upright line. */
export interface Guide {
  axis: 'x' | 'y';
  at: number;
}

export type Corner = 'nw' | 'ne' | 'se' | 'sw';
export const CORNER_SIGNS: Record<Corner, readonly [1 | -1, 1 | -1]> = { nw: [-1, -1], ne: [1, -1], se: [1, 1], sw: [-1, 1] };

export const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

export function roundTo(n: number, digits: number): number {
  const f = 10 ** digits;
  // no -0
  return Math.round(n * f) / f || 0;
}

/** `n` rounded and kept within [lowest, highest]. */
export const limited = (n: number, limits: readonly [number, number], digits: number): number => clamp(roundTo(n, digits), limits[0], limits[1]);

export function rotatePoint(p: Point, deg: number, about: Point = { x: 0, y: 0 }): Point {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const x = p.x - about.x;
  const y = p.y - about.y;
  return { x: about.x + x * cos - y * sin, y: about.y + x * sin + y * cos };
}

export function cornerOf(r: Rect, corner: Corner): Point {
  const [sx, sy] = CORNER_SIGNS[corner];
  return rotatePoint({ x: r.cx + (sx * r.w) / 2, y: r.cy + (sy * r.h) / 2 }, r.rotate, { x: r.cx, y: r.cy });
}

/** The upright box around a rectangle. */
export function boundsOf(r: Rect): Bounds {
  const all = (Object.keys(CORNER_SIGNS) as Corner[]).map((c) => cornerOf(r, c));
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

export function unionBounds(all: Bounds[]): Bounds | undefined {
  if (!all.length) return undefined;
  const left = Math.min(...all.map((b) => b.left));
  const top = Math.min(...all.map((b) => b.top));
  return { left, top, width: Math.max(...all.map((b) => b.left + b.width)) - left, height: Math.max(...all.map((b) => b.top + b.height)) - top };
}

export const rectOf = (b: Bounds, rotate = 0): Rect => ({ cx: b.left + b.width / 2, cy: b.top + b.height / 2, w: b.width, h: b.height, rotate });

/** True when the point lies on the rectangle; a side shorter than `min` counts as `min`. */
export function contains(r: Rect, p: Point, min = 0): boolean {
  const local = rotatePoint(p, -r.rotate, { x: r.cx, y: r.cy });
  return Math.abs(local.x - r.cx) <= Math.max(r.w, min) / 2 && Math.abs(local.y - r.cy) <= Math.max(r.h, min) / 2;
}

/** The rectangle with one corner moved by `d`, the opposite corner staying where it is. */
export function resizeRect(r: Rect, corner: Corner, d: Point, min: { w: number; h: number }, max: { w: number; h: number }): Rect {
  const [sx, sy] = CORNER_SIGNS[corner];
  const local = rotatePoint(d, -r.rotate);
  const w = clamp(r.w + sx * local.x, min.w, max.w);
  const h = clamp(r.h + sy * local.y, min.h, max.h);
  const shift = rotatePoint({ x: (sx * (w - r.w)) / 2, y: (sy * (h - r.h)) / 2 }, r.rotate);
  return { cx: r.cx + shift.x, cy: r.cy + shift.y, w, h, rotate: r.rotate };
}

/** How much larger a thing gets about `pivot` when a handle goes from `from` to `to`. */
export function scaleFactor(pivot: Point, from: Point, to: Point): number {
  const before = Math.hypot(from.x - pivot.x, from.y - pivot.y);
  return before < 1 ? 1 : Math.hypot(to.x - pivot.x, to.y - pivot.y) / before;
}

/** An angle within -180 to 180. */
export function wrapDegrees(deg: number): number {
  const n = (((deg % 360) + 360) % 360) || 0;
  return n > 180 ? n - 360 : n;
}

/** The turn of a thing whose handle goes from `from` to `to` about `pivot`; with `step` it lands on multiples of it. */
export function turned(rotate: number, pivot: Point, from: Point, to: Point, step = 0): number {
  const angle = (p: Point): number => (Math.atan2(p.y - pivot.y, p.x - pivot.x) * 180) / Math.PI;
  const next = rotate + angle(to) - angle(from);
  return Math.round(wrapDegrees(step ? Math.round(next / step) * step : next)) || 0;
}

const lines = (start: number, size: number): number[] => [start, start + size / 2, start + size];

/** The smallest shift that puts one of `own` on one of `others`, within `threshold`. */
function nearest(own: number[], others: number[], threshold: number): { d: number; at: number } | undefined {
  let best: { d: number; at: number } | undefined;
  for (const at of others)
    for (const value of own) {
      const d = at - value;
      if (Math.abs(d) <= threshold && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, at };
    }
  return best;
}

function snap(xs: number[], ys: number[], targets: Bounds[], threshold: number): { dx: number; dy: number; guides: Guide[] } {
  const x = nearest(xs, targets.flatMap((t) => lines(t.left, t.width)), threshold);
  const y = nearest(ys, targets.flatMap((t) => lines(t.top, t.height)), threshold);
  const guides: Guide[] = [];
  if (x) guides.push({ axis: 'x', at: x.at });
  if (y) guides.push({ axis: 'y', at: y.at });
  return { dx: x?.d ?? 0, dy: y?.d ?? 0, guides };
}

/** What to add to a moved box so that its edges or middle meet those of the targets. */
export const snapMove = (moving: Bounds, targets: Bounds[], threshold: number): { dx: number; dy: number; guides: Guide[] } =>
  snap(lines(moving.left, moving.width), lines(moving.top, moving.height), targets, threshold);

/** As snapMove, for one corner that is dragged. */
export const snapPoint = (p: Point, targets: Bounds[], threshold: number): { dx: number; dy: number; guides: Guide[] } => snap([p.x], [p.y], targets, threshold);
