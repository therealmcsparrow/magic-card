import type { ColorRange } from '../../types';

// The colour ranges of a gauge on the scale of a saved design, 0 to 100.

export type Range = ColorRange & { to: number };
export const RANGE_COLOURS = ['#4caf50', '#ff9800', '#f44336', '#2196f3'];
export const MAX_RANGES = 12;
/** The least room between two ends that are dragged. */
const GAP = 1;

export const readRanges = (v: unknown): Range[] => (Array.isArray(v) ? (v as Range[]) : []);

/** The ends that can be dragged: every place where a range starts or stops, but not the ends of the gauge. */
export function edges(ranges: readonly Range[]): number[] {
  return [...new Set(ranges.flatMap((r) => [r.from, r.to]))].filter((v) => v > 0 && v < 100).sort((a, b) => a - b);
}

/** The room an end has: up to the ends next to it. */
export function edgeRoom(ranges: readonly Range[], at: number): { min: number; max: number } {
  const all = ranges.flatMap((r) => [r.from, r.to]);
  return { min: Math.max(0, ...all.filter((v) => v < at)) + GAP, max: Math.min(100, ...all.filter((v) => v > at)) - GAP };
}

/** Moves an end, with every range that touches it. */
export function moveEdge(ranges: readonly Range[], at: number, to: number): Range[] {
  const { min, max } = edgeRoom(ranges, at);
  if (min > max) return [...ranges];
  const v = Math.max(min, Math.min(max, Math.round(to)));
  return ranges.map((r) => ({ ...r, from: r.from === at ? v : r.from, to: r.to === at ? v : r.to }));
}

/** The colour at an end: that of the range that starts there, or else of the one that stops there. */
export const edgeColour = (ranges: readonly Range[], at: number): string => (ranges.find((r) => r.from === at) ?? ranges.find((r) => r.to === at))?.color ?? '';

/** One range more: after the last one, or in the second half of it when that reaches the end of the gauge. The same list when there is no room. */
export function addRange(ranges: readonly Range[]): readonly Range[] {
  const color = RANGE_COLOURS[ranges.length % RANGE_COLOURS.length];
  if (!ranges.length) return [{ from: 0, to: 100, color }];
  const last = ranges.reduce((a, b) => (b.to > a.to ? b : a));
  if (last.to < 100) return [...ranges, { from: last.to, to: 100, color }];
  const half = Math.round((last.from + last.to) / 2);
  if (half <= last.from || half >= last.to) return ranges;
  return [...ranges.map((r) => (r === last ? { ...r, to: half } : r)), { from: half, to: 100, color }];
}
