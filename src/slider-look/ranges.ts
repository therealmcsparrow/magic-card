import type { ColorRange } from '../types';
import { rangeColor } from '../utils/color-ranges';
import { safeColor } from '../utils/safe-css';

/** At most this many colour ranges are drawn. */
const MAX_RANGES = 12;

const usable = (ranges: ColorRange[] | undefined): ColorRange[] =>
  (Array.isArray(ranges) ? ranges : [])
    .filter((r) => !!r && Number.isFinite(Number(r.from)) && typeof r.color === 'string' && !!safeColor(r.color))
    .slice(0, MAX_RANGES)
    .map((r) => ({ ...r, from: Number(r.from), color: safeColor(r.color)! }));

/** The colour of the range that holds `value`: what a solid fill is painted with. */
export const rangeFill = (ranges: ColorRange[] | undefined, value: number | undefined): string | undefined =>
  rangeColor(value, usable(ranges));

/** The ranges laid along the whole track, from `min` to `max`: hard edges ('segments') or blended ('gradient'). */
export function rangeGradient(
  ranges: ColorRange[] | undefined,
  min: number,
  max: number,
  style: 'segments' | 'gradient',
  dir: string,
): string | undefined {
  const list = usable(ranges).sort((a, b) => a.from - b.from);
  if (!list.length || !(max > min)) return undefined;
  const pct = (v: number) => Math.round(Math.min(1, Math.max(0, (v - min) / (max - min))) * 1000) / 10;
  if (style === 'gradient') {
    const stops = list.map((r) => `${r.color} ${pct(r.from)}%`);
    return `linear-gradient(${dir}, ${(stops.length > 1 ? stops : [stops[0], stops[0]]).join(', ')})`;
  }
  const ends = list.map((r) => Number(r.to)).filter(Number.isFinite);
  const edges = [...new Set([min, max, ...list.map((r) => r.from), ...ends])]
    .filter((v) => v >= min && v <= max)
    .sort((a, b) => a - b);
  const bands = edges.slice(1).map((to, i) => `${rangeColor((edges[i] + to) / 2, list) ?? 'transparent'} ${pct(edges[i])}% ${pct(to)}%`);
  return `linear-gradient(${dir}, ${bands.join(', ')})`;
}
