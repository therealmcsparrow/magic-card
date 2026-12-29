import { nothing, svg, type TemplateResult } from 'lit';
import type { ColorRange, GraphsModuleConfig } from '../../types';
import { safeColor } from '../../utils/safe-css';

/* Chunk-only: the line and the extras of a graph, in the units of its 200 by 60 drawing. */

export interface Point {
  x: number;
  y: number;
}

const at = (p: Point): string => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

/** Control points of a curve that never leaves the values of the two points it joins (monotone cubic). */
function smooth(pts: Point[]): string {
  const slope = pts.slice(1).map((p, i) => (p.y - pts[i].y) / (p.x - pts[i].x || 1));
  const tangent = pts.map((_, i) => {
    const a = slope[i - 1] ?? slope[i];
    const b = slope[i] ?? a;
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  return pts.slice(1).map((p, i) => {
    const from = pts[i];
    const third = (p.x - from.x) / 3;
    const one = { x: from.x + third, y: from.y + tangent[i] * third };
    const two = { x: p.x - third, y: p.y - tangent[i + 1] * third };
    return ` C${at(one)} ${at(two)} ${at(p)}`;
  }).join('');
}

export function linePath(pts: Point[], curve: string | undefined): string {
  const start = `M${at(pts[0])}`;
  if (curve === 'smooth') return start + smooth(pts);
  const rest = pts.slice(1).map((p) => (curve === 'step' ? `H${p.x.toFixed(1)} V${p.y.toFixed(1)}` : `L${at(p)}`));
  return [start, ...rest].join(' ');
}

/** The lowest and highest value of the drawing: the fixed bounds, else those of the data. */
export function scaleBounds(c: GraphsModuleConfig, min: number, max: number): [number, number] {
  const fixed = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const low = fixed(c.lower_bound);
  const high = fixed(c.upper_bound);
  const lo = low ?? (high === undefined ? min : Math.min(min, high - 1));
  const hi = high ?? (low === undefined ? max : Math.max(max, low + 1));
  return hi < lo ? [hi, lo] : [lo, hi];
}

export function dashOf(style: string | undefined, width: number): string | undefined {
  if (style === 'dashed') return `${width * 4} ${width * 3}`;
  return style === 'dotted' ? `0 ${width * 2.5}` : undefined;
}

export function gridLines(count: unknown, top: number, height: number): TemplateResult[] {
  const n = Math.min(10, Math.max(0, Math.round(Number(count) || 0)));
  return Array.from({ length: n }, (_, i) => {
    const y = (top + (height * (i + 1)) / (n + 1)).toFixed(1);
    return svg`<path class="mc-graphs-grid" d=${`M0,${y} H200`} fill="none" stroke="var(--mc-border)" stroke-width="1" vector-effect="non-scaling-stroke" />`;
  });
}

/** A dot that stays round in the stretched drawing. */
export const dot = (name: string, p: Point, size: number, color: string, title?: string): TemplateResult =>
  svg`<path class=${name} d=${`M${at(p)} h0`} fill="none" stroke=${color} stroke-width=${size} stroke-linecap="round" vector-effect="non-scaling-stroke">${title ? svg`<title>${title}</title>` : nothing}</path>`;

interface Range {
  from: number;
  to: number;
  color: string;
}

function rangesOf(raw: ColorRange[] | undefined, top: number): Range[] {
  if (!Array.isArray(raw)) return [];
  const list = raw
    .slice(0, 20)
    .map((r) => ({ from: Number(r?.from), to: r?.to === undefined ? NaN : Number(r.to), color: safeColor(r?.color) }))
    .filter((r): r is Range => Number.isFinite(r.from) && !!r.color)
    .sort((a, b) => a.from - b.from);
  // without an end a range runs up to the next one
  return list.map((r, i) => ({ ...r, to: Number.isFinite(r.to) ? r.to : (list[i + 1]?.from ?? Math.max(top, r.from)) }));
}

export interface LinePaint {
  stroke: string;
  defs: TemplateResult | typeof nothing;
  colorOf: (value: number) => string;
}

/** The colour of the line: its own, or bands of the colour ranges from the top of the drawing to the bottom. */
export function linePaint(c: GraphsModuleConfig, own: string, lo: number, hi: number, yOf: (v: number) => number): LinePaint {
  const list = rangesOf(c.severity, hi);
  const colorOf = (v: number): string => list.find((r) => v >= r.from && v <= r.to)?.color ?? own;
  if (!list.length || hi === lo) return { stroke: list.length ? colorOf(lo) : own, defs: nothing, colorOf };
  const edges = [...new Set([lo, hi, ...list.flatMap((r) => [r.from, r.to]).filter((v) => v > lo && v < hi)])].sort((a, b) => b - a);
  const stops = edges.slice(1).flatMap((low, i) => {
    const color = colorOf((low + edges[i]) / 2);
    return [edges[i], low].map((v) => svg`<stop offset=${(yOf(v) / 60).toFixed(4)} stop-color=${color} />`);
  });
  const id = `mc-graph-ranges-${String(c.id).replace(/[^\w-]/g, '')}`;
  return {
    stroke: `url(#${id})`,
    defs: svg`<defs><linearGradient id=${id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="60">${stops}</linearGradient></defs>`,
    colorOf,
  };
}
