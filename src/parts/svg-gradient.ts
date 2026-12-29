import { svg, type TemplateResult } from 'lit';
import type { Gradient } from '../contracts/parts';
import type { HassEntity } from '../types';
import { stopsOf } from './shape';

/**
 * A gradient of a drawing, measured on the drawing: a straight line has no box of its own to measure it on. A drawing has
 * no conic gradient, so that one is drawn as linear.
 */
export function svgGradient(id: string, g: Gradient, stateObj: HassEntity | undefined, width: number, height: number): TemplateResult {
  const stops = stopsOf(g, stateObj).map((s) => svg`<stop offset=${`${s.at}%`} style=${`stop-color:${s.color}`}></stop>`);
  const cx = width / 2;
  const cy = height / 2;
  if (g.type === 'radial') {
    return svg`<radialGradient id=${id} gradientUnits="userSpaceOnUse" cx=${cx} cy=${cy} r=${Math.max(cx, cy)}>${stops}</radialGradient>`;
  }
  // as in CSS: 0 runs upwards, 90 to the right
  const a = ((g.angle ?? 180) * Math.PI) / 180;
  const half = Math.abs(cx * Math.sin(a)) + Math.abs(cy * Math.cos(a));
  const n = (v: number): number => Math.round(v * 100) / 100;
  return svg`<linearGradient id=${id} gradientUnits="userSpaceOnUse" x1=${n(cx - half * Math.sin(a))} y1=${n(cy + half * Math.cos(a))} x2=${n(cx + half * Math.sin(a))} y2=${n(cy - half * Math.cos(a))}>${stops}</linearGradient>`;
}
