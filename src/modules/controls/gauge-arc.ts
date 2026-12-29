import type { GaugeModuleConfig } from '../../types';

/** The arc of one gauge style in a 100 wide viewBox: centre, radius, start angle and sweep in degrees (clockwise, 0 = east). */
export interface Arc {
  cx: number;
  cy: number;
  r: number;
  a0: number;
  sweep: number;
  /** The track ends in round caps. */
  round: boolean;
  /** Needle length. */
  hand: number;
  /** Default font size of the value. */
  font: number;
}

export const ARCS: Record<NonNullable<GaugeModuleConfig['gauge_style']>, Arc> = {
  half: { cx: 50, cy: 55, r: 40, a0: 180, sweep: 180, round: true, hand: 40, font: 14 },
  full: { cx: 50, cy: 50, r: 40, a0: -90, sweep: 360, round: false, hand: 30, font: 16 },
  'three-quarter': { cx: 50, cy: 52, r: 40, a0: 135, sweep: 270, round: true, hand: 30, font: 16 },
};

/** Where a point of the drawing lies along the arc, 0 to 1. A point in the gap between the ends counts as the nearest end. */
export function angleToFraction(arc: Pick<Arc, 'cx' | 'cy' | 'a0' | 'sweep'>, x: number, y: number): number {
  const deg = (Math.atan2(y - arc.cy, x - arc.cx) * 180) / Math.PI;
  const along = (((deg - arc.a0) % 360) + 360) % 360;
  if (along <= arc.sweep) return along / arc.sweep;
  return along - arc.sweep < 360 - along ? 1 : 0;
}

/** The height of the drawing, which is 100 wide: the half gauge is as tall as its arc, needle text and labels need. */
export function drawingHeight(c: GaugeModuleConfig, unavailable: boolean): number {
  if (c.gauge_style && c.gauge_style !== 'half' && ARCS[c.gauge_style]) return 100;
  const hand = c.needle !== false && !unavailable && c.needle_style !== 'dot';
  return (hand ? 76 : 70) + Math.max(0, (Math.max(2, Math.min(20, Number(c.thickness) || 8)) - 8) / 2);
}
