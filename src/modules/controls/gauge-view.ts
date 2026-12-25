import { html, nothing, svg, TemplateResult } from 'lit';
import type { ModuleView } from '../../contracts/lazy-module';
import { CardModule, ColorRange, HomeAssistant, GaugeModuleConfig } from '../../types';
import { entityDisplayName, entityNumber, formatEntityValue } from '../../utils/entity-value';
import { rangeColor } from '../../utils/color-ranges';
import { safeColor } from '../../utils/safe-css';
import { t } from '../../card/i18n';

type SvgPart = TemplateResult | typeof nothing;

/** The arc of one gauge style in a 100 wide viewBox: centre, radius, start angle and sweep in degrees (clockwise, 0 = east). */
interface Arc {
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

const ARCS: Record<NonNullable<GaugeModuleConfig['gauge_style']>, Arc> = {
  half: { cx: 50, cy: 55, r: 40, a0: 180, sweep: 180, round: true, hand: 40, font: 14 },
  full: { cx: 50, cy: 50, r: 40, a0: -90, sweep: 360, round: false, hand: 30, font: 16 },
  quarter: { cx: 10, cy: 90, r: 44, a0: -90, sweep: 90, round: false, hand: 34, font: 18 },
  'three-quarter': { cx: 50, cy: 52, r: 40, a0: 135, sweep: 270, round: true, hand: 30, font: 16 },
};

/** Slices a gradient arc is drawn in. */
const GRADIENT_SLICES = 36;

const clamp = (v: unknown, lo: number, hi: number, fallback: number): number => {
  const n = Number(v);
  return v === undefined || v === null || v === '' || !Number.isFinite(n) ? fallback : Math.max(lo, Math.min(hi, n));
};
const r2 = (n: number): number => Math.round(n * 100) / 100;

/** A piece of the arc in one colour, from fraction `from` to `to` of the range. */
interface Slice {
  from: number;
  to: number;
  color: string;
  /** Gradient: the colour as a mix, for browsers that know color-mix (the plain colour is the fallback). */
  mix?: string;
}

/** The colour ranges as arc pieces, one per range (`segments`) or blended from range to range (`gradient`). */
function rangeSlices(ranges: ColorRange[] | undefined, min: number, max: number, gradient: boolean): { slices: Slice[]; gaps: boolean } {
  const span = max - min;
  const valid = (Array.isArray(ranges) ? ranges : [])
    .map((r) => ({ from: Number(r?.from), to: Number(r?.to), color: safeColor(r?.color) }))
    .filter((r): r is { from: number; to: number; color: string } => Number.isFinite(r.from) && !!r.color)
    .sort((a, b) => a.from - b.from);
  if (!valid.length || span <= 0) return { slices: [], gaps: false };
  const slices: Slice[] = [];
  if (gradient) {
    for (let i = 0; i < GRADIENT_SLICES; i++) {
      const v = min + ((i + 0.5) / GRADIENT_SLICES) * span;
      let k = 0;
      while (k < valid.length - 1 && valid[k + 1].from <= v) k++;
      const a = valid[k];
      const b = valid[k + 1];
      const p = b && v > a.from ? Math.round(((v - a.from) / (b.from - a.from)) * 100) : 0;
      slices.push({ from: i / GRADIENT_SLICES, to: (i + 1) / GRADIENT_SLICES, color: a.color, mix: p ? `color-mix(in srgb, ${b.color} ${p}%, ${a.color})` : undefined });
    }
    return { slices, gaps: false };
  }
  const points = [min, max];
  for (const r of valid) for (const p of [r.from, r.to]) if (p > min && p < max) points.push(p);
  points.sort((a, b) => a - b);
  let gaps = false;
  for (let i = 0; i < points.length - 1; i++) {
    if (points[i + 1] <= points[i]) continue;
    const color = safeColor(rangeColor((points[i] + points[i + 1]) / 2, ranges));
    if (color) slices.push({ from: (points[i] - min) / span, to: (points[i + 1] - min) / span, color });
    else gaps = true;
  }
  return { slices, gaps };
}

export class GaugeView implements ModuleView {
  renderPreview(config: CardModule, hass?: HomeAssistant): TemplateResult {
    const c = config as GaugeModuleConfig;
    const entity = c.entity && hass ? hass.states[c.entity] : undefined;
    const min = Number.isFinite(Number(c.min)) ? Number(c.min) : 0;
    const max = Number.isFinite(Number(c.max)) ? Number(c.max) : 100;
    const attribute = c.attribute || undefined;

    // No entity yet: a preview at the midpoint. An entity without a number (unavailable, "on", a
    // missing attribute): an empty arc with the entity's state as text.
    let num: number | undefined;
    let valueText: string;
    let unit = '';
    if (!c.entity) {
      num = Math.round((min + max) / 2);
      valueText = String(num);
    } else if (!entity) {
      num = undefined;
      valueText = '—';
    } else {
      num = entityNumber(entity, attribute);
      if (num === undefined && attribute && entity.attributes[attribute] === undefined) {
        valueText = hass!.formatEntityState?.(entity, 'unavailable') || t('card.gauge-view.unavailable');
      } else {
        const v = formatEntityValue(hass, entity, attribute, c);
        valueText = num === undefined ? v.text : v.value;
        unit = num === undefined || c.show_unit === false ? '' : v.unit;
      }
    }
    const unavailable = num === undefined;
    const value = unavailable ? min : Math.max(min, Math.min(max, num!));
    const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
    // Ranges see the clamped value, so a value past max (or below min) keeps the edge range's colour.
    const color = rangeColor(unavailable ? undefined : value, c.severity) || 'var(--primary-color, #03a9f4)';
    const name = c.show_name === false ? '' : entity ? entityDisplayName(hass, entity) : c.entity || '';
    const label = `${name ? `${name}: ` : ''}${valueText}${unit ? ` ${unit}` : ''}`;

    const style = c.gauge_style && ARCS[c.gauge_style] ? c.gauge_style : 'half';
    const arc = ARCS[style];
    const full = style === 'full';
    const { cx, cy, r } = arc;
    const thick = clamp(c.thickness, 2, 20, 8);
    const track = c.track_color || 'var(--divider-color, #e0e0e0)';
    const dot = c.needle_style === 'dot';
    const needleOn = c.needle !== false && !unavailable;
    // A line or pointer needle takes the middle, so the value moves out of its way; a dot rides on the arc.
    const hand = needleOn && !dot;

    const point = (deg: number, radius = r): [number, number] => {
      const rad = (deg * Math.PI) / 180;
      return [r2(cx + radius * Math.cos(rad)), r2(cy + radius * Math.sin(rad))];
    };
    const path = (from: number, to: number): string => {
      const [x1, y1] = point(from);
      const [x2, y2] = point(to);
      return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
    };
    const end = arc.a0 + Math.min((pct / 100) * arc.sweep, full ? 359.99 : arc.sweep);
    const trackShape = (stroke: string, opacity?: number, part = false): TemplateResult =>
      full
        ? svg`<circle data-mc-part=${part ? 'background' : nothing} cx=${cx} cy=${cy} r=${r} fill="none" stroke=${stroke} stroke-opacity=${opacity ?? nothing} stroke-width=${thick} />`
        : svg`<path data-mc-part=${part ? 'background' : nothing} d=${path(arc.a0, arc.a0 + arc.sweep)} fill="none" stroke=${stroke} stroke-opacity=${opacity ?? nothing} stroke-width=${thick} stroke-linecap=${arc.round ? 'round' : nothing} />`;
    const valueShape = (stroke: string, cap: string | typeof nothing = 'round'): SvgPart =>
      pct > 0 ? svg`<path d=${path(arc.a0, end)} fill="none" stroke=${stroke} stroke-width=${thick} stroke-linecap=${cap} />` : nothing;

    // Colour ranges drawn along the arc: faint on the track, full up to the value (one mask does both).
    const mode = c.range_style === 'segments' || c.range_style === 'gradient' ? c.range_style : '';
    const { slices, gaps } = mode ? rangeSlices(c.severity, min, max, mode === 'gradient') : { slices: [], gaps: false };
    let arcs: SvgPart;
    if (slices.length) {
      const maskId = `mc-gauge-${String(c.id ?? '').replace(/[^\w-]/g, '_')}`;
      // The pieces reach under the round caps at both ends of the track. The value ends flat, exactly on its
      // colour: a round end would show a piece of the next range.
      const cap = arc.round ? ((thick / 2 / r) * 180) / Math.PI + 1 : 0;
      const [sx, sy] = point(arc.a0);
      arcs = svg`
        ${trackShape(track, undefined, true)}
        ${gaps && !unavailable && pct > 0 ? svg`${valueShape(color, nothing)}${arc.round ? svg`<circle cx=${sx} cy=${sy} r=${thick / 2} fill=${color} />` : nothing}` : nothing}
        <mask id=${maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">
          ${trackShape('#fff', 0.3)}
          ${unavailable ? nothing : valueShape('#fff', nothing)}
          ${arc.round && pct > 0 && !unavailable ? svg`<circle cx=${sx} cy=${sy} r=${thick / 2} fill="#fff" />` : nothing}
        </mask>
        <g mask="url(#${maskId})">
          ${slices.map(
            (s, i) => svg`<path
              d=${path(arc.a0 + s.from * arc.sweep - (i ? 0 : cap), Math.min(arc.a0 + s.to * arc.sweep + (i === slices.length - 1 ? cap : 0.6), arc.a0 + (full ? 359.99 : arc.sweep + cap + 0.6)))}
              fill="none" stroke=${s.color} style=${s.mix ? `stroke: ${s.mix}` : nothing} stroke-width=${thick} />`,
          )}
        </g>`;
    } else {
      arcs = svg`${trackShape(track, undefined, true)}${valueShape(color)}`;
    }

    const ticks = Math.round(clamp(c.ticks, 0, 40, 0));
    const tickMarks = ticks
      ? svg`<g stroke="currentColor" stroke-opacity="0.5" stroke-width="1">
          ${Array.from({ length: full ? ticks : ticks + 1 }, (_, i) => {
            const a = arc.a0 + (arc.sweep * i) / ticks;
            const [x1, y1] = point(a, r - thick / 2 - 2);
            const [x2, y2] = point(a, r - thick / 2 - 5);
            return svg`<line x1=${x1} y1=${y1} x2=${x2} y2=${y2} />`;
          })}
        </g>`
      : nothing;

    const needleColor = c.needle_color || color;
    let needle: SvgPart = nothing;
    if (needleOn) {
      const [x, y] = point(end, dot ? r : arc.hand);
      if (dot) {
        needle = svg`<circle cx=${x} cy=${y} r=${thick / 2 + 2} fill=${needleColor} stroke="var(--card-background-color, #fff)" stroke-width="1.5" />`;
      } else if (c.needle_style === 'pointer') {
        const [ax, ay] = point(end + 90, 3);
        const [bx, by] = point(end - 90, 3);
        needle = svg`<polygon points="${ax},${ay} ${x},${y} ${bx},${by}" fill=${needleColor} />
          <circle cx=${cx} cy=${cy} r="4" fill=${needleColor} />`;
      } else {
        needle = svg`<line x1=${cx} y1=${cy} x2=${x} y2=${y} stroke=${needleColor} stroke-width="2" stroke-linecap="round" />
          <circle cx=${cx} cy=${cy} r="3" fill=${needleColor} />`;
      }
    }

    // Where the value sits: in the middle, or clear of a line or pointer needle.
    const half = style === 'half';
    const [tx, ty, anchor] = half
      ? [50, hand ? 75 : 50, 'middle']
      : full
        ? [50, hand ? 74 : 54, 'middle']
        : style === 'quarter'
          ? [hand ? 60 : 20, hand ? 40 : 80, 'start']
          : [50, hand ? 84 : 56, 'middle'];
    const font = clamp(c.value_size, 6, 40, arc.font);
    const text = svg`
      <text class="mc-gauge-text" data-mc-part="state" x=${tx} y=${ty} text-anchor=${anchor} font-size=${unavailable ? Math.min(font, 10) : font} font-weight="600" fill=${c.value_range_color && !unavailable ? color : 'currentColor'}>
        ${valueText}${unit ? svg`<tspan class="mc-gauge-unit" font-size=${Math.round(font * 0.55)} font-weight="400" dx="1">${unit}</tspan>` : nothing}
      </text>`;

    // Min and max at the ends of the arc; a full circle has no ends to label.
    const ends = !full && (c.show_min_max ?? half);
    const endLabel = (x: number, y: number, value: number, at = 'middle') =>
      svg`<text x=${x} y=${y} text-anchor=${at} font-size="8" fill="currentColor" opacity="0.6">${value}</text>`;
    const labelY = r2(point(arc.a0)[1] + thick / 2 + 9);
    const endLabels = !ends
      ? nothing
      : style === 'quarter'
        ? svg`${endLabel(cx - thick / 2, r2(cy - r - thick / 2 - 3), min, 'start')}${endLabel(cx + r + thick / 2 + 3, cy + 3, max, 'start')}`
        : svg`${endLabel(point(arc.a0)[0], labelY, min)}${endLabel(point(arc.a0 + arc.sweep)[0], labelY, max)}`;

    // The drawing is 100 wide; the half gauge is as tall as its arc, needle text and labels need.
    const vbH = half ? (hand ? 76 : 70) + Math.max(0, (thick - 8) / 2) : 100;
    const size = clamp(c.size, 40, 600, 0);
    const width = size || (half ? 140 : 120);
    const height = half && !size && thick <= 8 ? (hand ? 109 : 100) : Math.round((width * vbH) / 100);

    return html`
      <div
        class="mc-module mc-gauge mc-gauge--${style}${unavailable && c.entity ? ' mc-gauge--unavailable' : ''}"
        style="text-align: center;"
        role="meter"
        aria-valuemin=${min}
        aria-valuemax=${max}
        aria-valuenow=${unavailable ? nothing : value}
        aria-valuetext=${label}
      >
        <svg data-mc-flow-end viewBox="0 0 100 ${vbH}" width=${width} height=${height}>
          ${arcs}${tickMarks}${needle}${text}${endLabels}
        </svg>
        ${name ? html`<div class="mc-gauge-name" data-mc-part="name">${name}</div>` : nothing}
      </div>
    `;
  }
}
