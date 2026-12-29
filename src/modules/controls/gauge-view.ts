import { html, nothing, svg, TemplateResult } from 'lit';
import type { ModuleView } from '../../contracts/lazy-module';
import { CardModule, ColorRange, HomeAssistant, GaugeModuleConfig } from '../../types';
import { entityDisplayName, entityNumber, formatEntityValue } from '../../utils/entity-value';
import { rangeColor } from '../../utils/color-ranges';
import { safeColor } from '../../utils/safe-css';
import { numericControl } from '../../utils/entity-control';
import { stopControlEvent } from '../../utils/slider-track';
import { currentRenderContext } from '../../services/render-context';
import { ARCS, gaugeLayout } from './gauge-arc';
import { gaugeDial } from './gauge-dial';
import { t } from '../../card/i18n';

type SvgPart = TemplateResult | typeof nothing;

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

/** What the gauge shows: the value as a number (none: an empty arc with a text) and its ends. */
export interface GaugeReading {
  num: number | undefined;
  valueText: string;
  unit: string;
  min: number;
  max: number;
}

/** Keeps the page still under a finger on the arc: browsers skip `touch-action` on a shape inside an svg. */
const HOLD_TOUCH = { handleEvent: (e: Event): void => void (e.cancelable && e.preventDefault()), passive: false };

/** The gauge as a control: what the arc and the keys do. */
export interface GaugeControls {
  dragging: boolean;
  down: (e: PointerEvent) => void;
  key: (e: KeyboardEvent) => void;
}

export class GaugeView implements ModuleView {
  renderPreview(config: CardModule, hass?: HomeAssistant): TemplateResult {
    const c = config as GaugeModuleConfig;
    const entity = c.entity && hass ? hass.states[c.entity] : undefined;
    if (c.interactive === true && entity && hass) {
      const ctrl = numericControl(hass, entity, c.attribute || undefined, { min: c.min, max: c.max, step: c.step });
      if (!ctrl.readOnly) return html`${gaugeDial(c, hass, entity, ctrl, currentRenderContext()?.requestUpdate)}`;
    }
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
    return drawGauge(c, hass, { num, valueText, unit, min, max });
  }
}

/** True when the unit is moved, sized, turned or given a shadow apart from the value. */
const hasOwnPlace = (parts: unknown): boolean => {
  const u = (parts as { unit?: Record<string, unknown> } | undefined)?.unit;
  return !!u && ['x', 'y', 'scale', 'rotate', 'shadow', 'effects'].some((k) => u[k] !== undefined);
};

/** The drawing of a gauge; with `controls` it is a dial the user can turn. */
export function drawGauge(c: GaugeModuleConfig, hass: HomeAssistant | undefined, reading: GaugeReading, controls?: GaugeControls): TemplateResult {
  const { num, valueText, unit, min, max } = reading;
  const entity = c.entity && hass ? hass.states[c.entity] : undefined;
  const unavailable = num === undefined;
  const value = unavailable ? min : Math.max(min, Math.min(max, num!));
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  // Ranges see the clamped value, so a value past max (or below min) keeps the edge range's colour.
  const color = rangeColor(unavailable ? undefined : value, c.severity) || 'var(--primary-color, #03a9f4)';
  const name = c.show_name === false ? '' : entity ? entityDisplayName(hass, entity) : c.entity || '';
  const label = `${name ? `${name}: ` : ''}${valueText}${unit ? ` ${unit}` : ''}`;

  const style = c.gauge_style && ARCS[c.gauge_style] ? c.gauge_style : 'half';
  const { arc, height: vbH, ty, textSize, ends } = gaugeLayout(c, unavailable);
  const full = arc.sweep >= 360;
  const flat = c.cap === 'flat';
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
  // the name of a drawn element for the parts of the config; a gauge without them carries none
  const look = (name: string) => (c.parts ? name : nothing);
  const trackShape = (stroke: string, opacity?: number, part = false): TemplateResult =>
    full
      ? svg`<circle data-mc-part=${part ? 'background' : nothing} data-mc-look=${part ? look('arc') : nothing} cx=${cx} cy=${cy} r=${r} fill="none" stroke=${stroke} stroke-opacity=${opacity ?? nothing} stroke-width=${thick} />`
      : svg`<path data-mc-part=${part ? 'background' : nothing} data-mc-look=${part ? look('arc') : nothing} d=${path(arc.a0, arc.a0 + arc.sweep)} fill="none" stroke=${stroke} stroke-opacity=${opacity ?? nothing} stroke-width=${thick} stroke-linecap=${arc.round ? 'round' : nothing} />`;
  const valueShape = (stroke: string, cap: string | typeof nothing = flat ? nothing : 'round', part = true): SvgPart =>
    pct > 0 ? svg`<path data-mc-look=${part ? look('arc') : nothing} d=${path(arc.a0, end)} fill="none" stroke=${stroke} stroke-width=${thick} stroke-linecap=${cap} />` : nothing;

  // Colour ranges drawn along the arc: faint on the track, full up to the value (one mask does both).
  const mode = c.range_style === 'segments' || c.range_style === 'gradient' ? c.range_style : '';
  const { slices, gaps } = mode ? rangeSlices(c.severity, min, max, mode === 'gradient') : { slices: [], gaps: false };
  let arcs: SvgPart;
  if (slices.length) {
    const maskId = `mc-gauge-${String(c.id ?? '').replace(/[^\w-]/g, '_')}`;
    // The pieces reach under the round caps at both ends of the track. The value ends flat, exactly on its
    // colour: a round end would show a piece of the next range.
    const cap = arc.round && !full ? ((thick / 2 / r) * 180) / Math.PI + 1 : 0;
    const space = mode === 'segments' ? clamp(c.range_gap, 0, 20, 0) / 2 : 0;
    const [sx, sy] = point(arc.a0);
    arcs = svg`
      ${trackShape(track, undefined, true)}
      ${gaps && !unavailable && pct > 0 ? svg`${valueShape(color, nothing)}${arc.round ? svg`<circle data-mc-look=${look('arc')} cx=${sx} cy=${sy} r=${thick / 2} fill=${color} />` : nothing}` : nothing}
      <mask id=${maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">
        ${trackShape('#fff', 0.3)}
        ${unavailable ? nothing : valueShape('#fff', nothing, false)}
        ${arc.round && pct > 0 && !unavailable ? svg`<circle cx=${sx} cy=${sy} r=${thick / 2} fill="#fff" />` : nothing}
      </mask>
      <g data-mc-look=${look('ranges')} mask="url(#${maskId})">
        ${slices.map((s, i) => {
          const first = !i && !full;
          const last = i === slices.length - 1 && !full;
          const from = arc.a0 + s.from * arc.sweep + (first ? -cap : space);
          const to = Math.min(arc.a0 + s.to * arc.sweep + (last ? cap : space ? -space : 0.6), arc.a0 + (full ? 359.99 : arc.sweep + cap + 0.6));
          // a range narrower than the gap leaves only the gap
          return to > from
            ? svg`<path d=${path(from, to)} fill="none" stroke=${s.color} style=${s.mix ? `stroke: ${s.mix}` : nothing} stroke-width=${thick} />`
            : nothing;
        })}
      </g>`;
  } else {
    arcs = svg`${trackShape(track, undefined, true)}${valueShape(color)}`;
  }

  // The part of the arc that can be held: a little wider than the arc. A touch that starts anywhere else scrolls the page.
  const grip = (on: GaugeControls): TemplateResult => svg`<path
    class="mc-gauge-grip${on.dragging ? ' mc-dragging' : ''}"
    d=${full ? `${path(arc.a0, arc.a0 + 180)} ${path(arc.a0 + 180, arc.a0 + 360)}` : path(arc.a0, arc.a0 + arc.sweep)}
    fill="none" stroke="transparent" stroke-width=${thick + 12} stroke-linecap=${arc.round ? 'round' : nothing}
    @touchstart=${HOLD_TOUCH} @pointerdown=${on.down} @pointerup=${stopControlEvent} @click=${stopControlEvent} />`;

  const ticks = Math.round(clamp(c.ticks, 0, 40, 0));
  const minor = Math.round(clamp(c.minor_ticks, 0, 10, 0));
  const tickMarks = ticks
    ? svg`<g data-mc-look=${look('ticks')} stroke="currentColor" stroke-opacity="0.5" stroke-width="1">
        ${Array.from({ length: full ? ticks : ticks + 1 }, (_, i) => {
          const a = arc.a0 + (arc.sweep * i) / ticks;
          const [x1, y1] = point(a, r - thick / 2 - 2);
          const [x2, y2] = point(a, r - thick / 2 - 5);
          return svg`<line x1=${x1} y1=${y1} x2=${x2} y2=${y2} />`;
        })}
        ${Array.from({ length: ticks * minor }, (_, i) => {
          const a = arc.a0 + (arc.sweep * (Math.floor(i / minor) + ((i % minor) + 1) / (minor + 1))) / ticks;
          const [x1, y1] = point(a, r - thick / 2 - 2);
          const [x2, y2] = point(a, r - thick / 2 - 3.5);
          return svg`<line class="mc-gauge-minor" stroke-width="0.6" x1=${x1} y1=${y1} x2=${x2} y2=${y2} />`;
        })}
      </g>`
    : nothing;

  const needleColor = c.needle_color || color;
  let needle: SvgPart = nothing;
  if (needleOn) {
    const [x, y] = point(end, dot ? r : arc.hand);
    if (dot) {
      needle = svg`<circle data-mc-look=${look('needle')} cx=${x} cy=${y} r=${thick / 2 + 2} fill=${needleColor} stroke="var(--card-background-color, #fff)" stroke-width="1.5" />`;
    } else if (c.needle_style === 'pointer') {
      const [ax, ay] = point(end + 90, 3);
      const [bx, by] = point(end - 90, 3);
      needle = svg`<polygon data-mc-look=${look('needle')} points="${ax},${ay} ${x},${y} ${bx},${by}" fill=${needleColor} />
        <circle data-mc-look=${look('needle')} cx=${cx} cy=${cy} r="4" fill=${needleColor} />`;
    } else {
      needle = svg`<line data-mc-look=${look('needle')} x1=${cx} y1=${cy} x2=${x} y2=${y} stroke=${needleColor} stroke-width="2" stroke-linecap="round" />
        <circle data-mc-look=${look('needle')} cx=${cx} cy=${cy} r="3" fill=${needleColor} />`;
    }
  }

  // Digits are about 0.71 em tall, so half of that puts their middle on a point.
  const half = style === 'half';
  const font = clamp(c.value_size, 6, 40, arc.font);
  const fill = c.value_range_color && !unavailable ? color : 'currentColor';
  const words = (show: string | typeof nothing = nothing) => svg`${valueText}${unit ? svg`<tspan class="mc-gauge-unit" visibility=${show} font-size=${Math.round(font * 0.55)} font-weight="400" dx="1">${unit}</tspan>` : nothing}`;
  // A piece of a text cannot be moved: a unit with a place, size, turn or shadow of its own is a second copy of the same
  // text that shows only the unit, so it starts exactly where it stood.
  const text = c.value_position === 'hidden'
    ? nothing
    : unit && hasOwnPlace(c.parts)
    ? svg`<g class="mc-gauge-text" data-mc-part="state" text-anchor="middle" font-size=${textSize} font-weight="600" fill=${fill}>
        <text class="mc-gauge-digits" x="50" y=${ty}>${words('hidden')}</text>
        <text class="mc-gauge-unit-own" aria-hidden="true" visibility="hidden" x="50" y=${ty}>${words('visible')}</text>
      </g>`
    : svg`
    <text class="mc-gauge-text" data-mc-part="state" x="50" y=${ty} text-anchor="middle" font-size=${textSize} font-weight="600" fill=${fill}>
      ${words()}
    </text>`;

  // Min and max at the ends of the arc; a full circle has no ends to label.
  const endLabel = (deg: number, value: number) => {
    const [x, y] = point(deg);
    return svg`<text data-mc-look=${look('limits')} x=${Math.max(8, Math.min(92, x))} y=${r2(y + thick / 2 + 9)} text-anchor="middle" font-size="8" fill="currentColor" opacity="0.6">${value}</text>`;
  };
  const endLabels = ends ? svg`${endLabel(arc.a0, min)}${endLabel(arc.a0 + arc.sweep, max)}` : nothing;

  const size = clamp(c.size, 40, 600, 0);
  const width = size || (half ? 140 : 120);
  const own = c.start_angle !== undefined || c.end_angle !== undefined || c.value_position !== undefined;
  const height = half && !own && !size && thick <= 8 ? (hand ? 109 : 100) : Math.round((width * vbH) / 100);

  return html`
    <div
      class="mc-module mc-gauge mc-gauge--${style}${unavailable && c.entity ? ' mc-gauge--unavailable' : ''}"
      style="text-align: center;"
      role=${controls ? 'slider' : 'meter'}
      tabindex=${controls ? 0 : nothing}
      aria-label=${controls ? entityDisplayName(hass, entity!) : nothing}
      aria-valuemin=${min}
      aria-valuemax=${max}
      aria-valuenow=${unavailable ? nothing : value}
      aria-valuetext=${controls ? `${valueText}${unit ? ` ${unit}` : ''}` : label}
      @keydown=${controls ? controls.key : nothing}
    >
      <svg data-mc-flow-end viewBox="0 0 100 ${vbH}" width=${width} height=${height} style=${c.parts ? `--mc-vbh:${vbH}px` : nothing}>
        ${arcs}${tickMarks}${needle}${text}${endLabels}${controls ? grip(controls) : nothing}
      </svg>
      ${name ? html`<div class="mc-gauge-name" data-mc-part="name">${name}</div>` : nothing}
    </div>
  `;
}
