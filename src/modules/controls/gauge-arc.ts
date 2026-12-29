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

const set = (v: unknown): v is number | string => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v));
const limit = (v: unknown, lo: number, hi: number, fallback: number): number => (set(v) ? Math.max(lo, Math.min(hi, Number(v))) : fallback);
const r2 = (n: number): number => Math.round(n * 100) / 100;

/** The arc of a gauge as it is drawn, the height of the 100 wide drawing and where the value's baseline lies. */
export interface GaugeLayout {
  arc: Arc;
  height: number;
  ty: number;
  /** Font size of the value. */
  textSize: number;
  /** Min and max stand at the ends of the arc. */
  ends: boolean;
}

/** Sine of the points that bound the arc from above and below: its ends and the top and bottom of the circle inside it. */
export function reach(a0: number, sweep: number): number[] {
  const degs = [a0, a0 + sweep, ...[90, 270].filter((d) => (((d - a0) % 360) + 360) % 360 <= sweep)];
  return degs.map((d) => Math.sin((d * Math.PI) / 180));
}

export function gaugeLayout(c: GaugeModuleConfig, unavailable = false): GaugeLayout {
  const style = c.gauge_style && ARCS[c.gauge_style] ? c.gauge_style : 'half';
  const base = ARCS[style];
  const custom = set(c.start_angle) || set(c.end_angle);
  let { a0, sweep } = base;
  if (custom) {
    // the config counts from the top, clockwise
    const start = limit(c.start_angle, -360, 360, base.a0 + 90);
    const end = limit(c.end_angle, -360, 360, base.a0 + 90 + base.sweep);
    sweep = Math.max(30, (((end - start) % 360) + 360) % 360 || 360);
    a0 = start - 90;
  }
  const round = c.cap === 'round' || (c.cap !== 'flat' && (custom ? sweep < 360 : base.round));
  const arc: Arc = { ...base, a0, sweep, round };
  const font = limit(c.value_size, 6, 40, base.font);
  const textSize = unavailable ? Math.min(font, 10) : font;
  const thick = limit(c.thickness, 2, 20, 8);
  const dot = c.needle_style === 'dot';
  const hand = c.needle !== false && !unavailable && !dot;
  const ends = sweep < 360 && (c.show_min_max ?? style === 'half');
  const position = c.value_position;

  let height: number;
  let ty: number;
  if (custom) {
    const pad = thick / 2 + (dot ? 3 : 1);
    const sines = reach(a0, sweep);
    // the centre always lies inside the drawing: the needle turns about it and the value stands by it
    arc.cy = r2(Math.max(pad - arc.r * Math.min(0, ...sines), font * 0.8 + 2));
    const needle = c.needle !== false && !dot;
    ty = r2(hand ? arc.cy + font + 6 : arc.cy + textSize * 0.355);
    let bottom = arc.cy + arc.r * Math.max(0, ...sines) + pad;
    if (ends) bottom = Math.max(bottom, arc.cy + arc.r * Math.max(Math.sin((a0 * Math.PI) / 180), Math.sin(((a0 + sweep) * Math.PI) / 180)) + thick / 2 + 11);
    if (position !== 'below' && position !== 'above' && position !== 'hidden') bottom = Math.max(bottom, needle && position !== 'center' ? arc.cy + font * 1.25 + 7 : arc.cy + font * 0.6);
    height = Math.ceil(bottom);
  } else {
    const needle = c.needle !== false && !unavailable && !dot;
    height = style === 'half' ? (needle ? 76 : 70) + Math.max(0, (thick - 8) / 2) : 100;
    ty = hand ? (style === 'half' ? 75 : style === 'full' ? 74 : 84) : r2(style === 'half' ? arc.cy + thick / 2 : arc.cy + textSize * 0.355);
  }
  if (position === 'center') ty = r2(arc.cy + textSize * 0.355);
  else if (position === 'below') {
    ty = r2(height + textSize * 0.8);
    height = Math.ceil(ty + textSize * 0.25);
  } else if (position === 'above') {
    const lift = Math.ceil(font + 2);
    arc.cy += lift;
    height += lift;
    ty = r2(textSize * 0.85);
  }
  return { arc, height, ty, textSize, ends };
}

/** The height of the drawing, which is 100 wide. */
export function drawingHeight(c: GaugeModuleConfig, unavailable: boolean): number {
  return gaugeLayout(c, unavailable).height;
}
