import { html, nothing, svg, type TemplateResult } from 'lit';
import { reach } from '../modules/controls/gauge-arc';
import type { BarModuleConfig, HomeAssistant } from '../types';
import type { BarDrawing } from './bar-look';

// A bar round a circle, half of it or three quarters. Track and fill are surfaces cut to their arc, so the settings of
// the parts work on them as on a straight bar. The drawing is 100 wide.

/** A stretch of the colour ranges in percent of the scale; without `to` it is one stop of a blend. */
export type RangeStop = [color: string, from: number, to?: number];

export interface RoundInput {
  rtl: boolean;
  /** Where a value lies on the scale, in percent. */
  pct: (v: number) => number;
  /** The colour ranges, when they lie over the whole scale. */
  stops: RangeStop[];
}

const clamp = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
const n = (v: number): number => Math.round(v * 100) / 100;
const DEG = 180 / Math.PI;

export function barRound(c: BarModuleConfig, hass: HomeAssistant | undefined, d: BarDrawing, { rtl, pct, stops }: RoundInput): TemplateResult {
  const o = c.bar_options ?? {};
  const size = clamp(o.size, 40, 600, 160);
  const t = clamp(o.thickness, 2, 30, 8);
  const half = o.shape === 'half';
  const sweep = half ? 180 : o.shape === 'three_quarter' ? 270 : 360;
  const full = sweep === 360;
  const a0 = half ? 180 : clamp(o.start_angle, -180, 180, full ? 0 : -135) - 90;
  const round = o.cap !== 'flat';
  const r = 49 - t / 2;
  const capDeg = round ? (t / 2 / r) * DEG : 0;
  const limits = !!o.show_min_max && !full;

  // the two ends of the scale stand just past the ends of the arc
  const off = Math.asin(Math.min(1, (t / 2 + 7) / r)) * DEG;
  const places = limits ? [-off, sweep + off].map((deg) => ({ x: Math.cos((a0 + deg) / DEG) * r, y: Math.sin((a0 + deg) / DEG) * r })) : [];
  const sines = reach(a0, sweep);
  const cy = n(Math.max(t / 2 + 1 - r * Math.min(0, ...sines), ...places.map((p) => 5 - p.y)));
  const height = Math.ceil(Math.max(cy, cy + r * Math.max(0, ...sines) + t / 2 + 1, ...places.map((p) => cy + p.y + 5)));

  /** A point `deg` along the arc; right to left the drawing is mirrored. */
  const at = (radius: number, deg: number): [number, number] => {
    const a = (a0 + deg) / DEG;
    const x = 50 + radius * Math.cos(a);
    return [n(rtl ? 100 - x : x), n(cy + radius * Math.sin(a))];
  };
  const turn = rtl ? 0 : 1;
  const arc = (radius: number, to: number, long: boolean, way = turn): string => `A${n(radius)} ${n(radius)} 0 ${long ? 1 : 0} ${way} ${at(radius, to).join(' ')}`;
  /** The outline of the stretch from `a` to `b` degrees. */
  const band = (a: number, b: number): string => {
    if (!(b > a)) return '';
    const outer = r + t / 2;
    const inner = r - t / 2;
    if (b - a >= 359.99) {
      const ring = (radius: number): string => `M${at(radius, a).join(' ')}${arc(radius, a + 180, false)}${arc(radius, a + 360, false)}Z`;
      return ring(outer) + ring(inner);
    }
    const long = b - a > 180;
    const cap = (radius: number, deg: number): string => (round ? arc(t / 2, deg, false).replace(/[\d.-]+ [\d.-]+$/, at(radius, deg).join(' ')) : `L${at(radius, deg).join(' ')}`);
    return `M${at(outer, a).join(' ')}${arc(outer, b, long)}${cap(inner, b)}${arc(inner, a, long, 1 - turn)}${cap(outer, a)}Z`;
  };

  const count = Math.round(clamp(o.segments, 2, 40, 0));
  let blocks: [number, number][] = [[0, sweep]];
  if (count) {
    const gap = (((clamp(o.segment_gap, 0, 20, 2) * 100) / size / r) * DEG);
    const block = (sweep - (full ? count : count - 1) * gap) / count;
    blocks = Array.from({ length: count }, (_, i) => {
      // round ends stay inside their block, so the gaps stay open
      const from = i * (block + gap) + (full || i ? capDeg : 0);
      return [from, Math.max(from + 0.01, i * (block + gap) + block - (full || i < count - 1 ? capDeg : 0))];
    });
  }
  const zero = typeof o.zero === 'number' && Number.isFinite(o.zero) ? pct(o.zero) : undefined;
  const value = d.num === undefined ? undefined : pct(d.num);
  const from = value === undefined ? 0 : (Math.min(zero ?? 0, value) / 100) * sweep;
  const to = value === undefined ? 0 : (Math.max(zero ?? 0, value) / 100) * sweep;
  const trackD = blocks.map(([a, b]) => band(a, b)).join('');
  const fillD = to > from ? blocks.map(([a, b]) => band(Math.max(a, from), Math.min(b, to))).join('') : '';

  /** Where the stretch lies in the drawing, as shares of it, for a frame round the arc and not round its whole box. */
  const frame = (a: number, b: number): string => {
    if (!(b > a)) return '';
    const degs = [a, b];
    for (let deg = a + ((((-(a0 + a)) % 90) + 90) % 90); deg < b; deg += 90) degs.push(deg);
    const points = degs.map((deg) => at(r, deg));
    const span = (i: 0 | 1): [number, number] => {
      const all = points.map((p) => p[i]);
      return [Math.min(...all) - t / 2, Math.max(...all) + t / 2];
    };
    const [left, right] = span(0);
    const [top, bottom] = span(1);
    return [left / 100, top / height, (right - left) / 100, (bottom - top) / height].map((v) => Math.round(v * 10000) / 10000).join(' ');
  };
  const box = `0 0 100 ${height}`;
  const cut = (path: string): string => {
    const image = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="none"><path d="${path}" fill-rule="evenodd"/></svg>`)}") 0 0/100% 100% no-repeat`;
    return `-webkit-mask:${image};mask:${image}`;
  };
  const edge = (path: string): TemplateResult => html`<svg class="mc-bar-edge" viewBox=${box} preserveAspectRatio="none" aria-hidden="true">${svg`<path d=${path} />`}</svg>`;

  let paint = d.barColor;
  if (stops.length) {
    const pad = full ? 0 : capDeg;
    const deg = (p: number): string => `${n(pad + ((rtl ? 100 - p : p) / 100) * sweep)}deg`;
    const list = (rtl ? [...stops].reverse() : stops).map(([color, a, b]) => (b === undefined ? `${color} ${deg(a)}` : `${color} ${deg(rtl ? b : a)} ${deg(rtl ? a : b)}`));
    const start = n((rtl ? 360 - (a0 + 90) - sweep : a0 + 90) - pad);
    paint = `conic-gradient(from ${start}deg at 50% ${n((cy / height) * 100)}%,${list.length > 1 ? list.join(',') : `${list[0]},${list[0]}`})`;
  }

  const ticks = Math.round(clamp(o.ticks, 0, 40, 0));
  const number = new Intl.NumberFormat(hass?.language || undefined, { maximumFractionDigits: 3 });
  const line = (cls: string, deg: number, a: number, b: number): TemplateResult => {
    const [x1, y1] = at(a, deg);
    const [x2, y2] = at(b, deg);
    return svg`<line class=${cls} x1=${x1} y1=${y1} x2=${x2} y2=${y2} />`;
  };
  const inner = r - t / 2;
  const marks = [
    ...(zero === undefined ? [] : [line('mc-bar-zero', (zero / 100) * sweep, inner, r + t / 2)]),
    // a full circle ends where it starts
    ...Array.from({ length: ticks ? ticks + (full ? 0 : 1) : 0 }, (_, i) => line('mc-bar-tick', (i / ticks) * sweep, inner - 1.5, inner - 5)),
    ...places.map((p, i) => svg`<text class="mc-bar-limit" x=${n(Math.min(92, Math.max(8, 50 + (rtl ? -p.x : p.x))))} y=${n(cy + p.y + 3)}>${number.format(i ? d.max : d.min)}</text>`),
  ];

  const position = c.show_value === false ? 'hidden' : (o.value_position ?? 'inside');

  return html`<div
    class="mc-module mc-bar mc-bar--opts mc-bar--round${half ? ' mc-bar--half' : ''}${d.num === undefined && c.entity ? ' mc-bar--unavailable' : ''}"
    style="--mc-bar-size:${size}px;--mc-bar-cy:${cy}%"
    data-value=${position}
    role="meter"
    aria-valuemin=${d.min}
    aria-valuemax=${d.max}
    aria-valuenow=${d.num === undefined ? nothing : clamp(d.num, d.min, d.max, d.min)}
    aria-valuetext=${d.valueText}
  >
    <div class="mc-bar-ring" style="aspect-ratio:100 / ${height}">
      <div class="mc-bar-cast" data-of="track">
        <div class="mc-bar-track" data-mc-part="background" data-arc=${frame(0, sweep)} style="background:${d.barBg};${cut(trackD)}">${edge(trackD)}</div>
      </div>
      <div class="mc-bar-cast" data-of="fill">
        <div class="mc-bar-fill" data-arc=${frame(from, to)} style="background:${paint};${cut(fillD)}">${edge(fillD)}</div>
      </div>
      ${marks.length ? html`<svg class="mc-bar-dial" viewBox=${box} aria-hidden="true">${marks}</svg>` : nothing}
    </div>
    ${position === 'hidden' ? nothing : html`<span class="mc-bar-value" data-mc-part="state">${d.valueText}</span>`}
  </div>`;
}

export const barRoundCss = `
  .mc-bar.mc-bar--opts.mc-bar--round {
    grid-template: 'ring' / minmax(0, var(--mc-bar-size));
    height: auto;
    background: none;
    border-radius: 0;
    overflow: visible;
    justify-content: center;
    row-gap: var(--mc-gap-xs);
  }
  .mc-bar.mc-bar--opts.mc-bar--round[data-value='above'] {
    grid-template: 'value' 'ring' / minmax(0, var(--mc-bar-size));
  }
  .mc-bar.mc-bar--opts.mc-bar--round[data-value='end'] {
    grid-template: 'ring' 'value' / minmax(0, var(--mc-bar-size));
  }
  .mc-bar--round > .mc-bar-ring {
    grid-area: ring;
    position: relative;
    direction: ltr;
  }
  .mc-bar.mc-bar--opts.mc-bar--round > .mc-bar-value {
    justify-self: center;
    margin: 0;
    line-height: 1.2;
  }
  .mc-bar.mc-bar--opts.mc-bar--round[data-value='inside'] > .mc-bar-value {
    grid-area: ring;
    align-self: start;
    margin-top: calc(var(--mc-bar-cy) - 0.6em);
    position: relative;
    text-shadow: none;
  }
  .mc-bar.mc-bar--opts.mc-bar--half[data-value='inside'] > .mc-bar-value {
    margin-top: calc(var(--mc-bar-cy) - 1.2em);
  }
  .mc-bar--round .mc-bar-cast,
  .mc-bar--round .mc-bar-cast > .mc-bar-track,
  .mc-bar--round .mc-bar-cast > .mc-bar-fill,
  .mc-bar--round .mc-bar-edge,
  .mc-bar--round .mc-bar-dial {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    border-radius: 0;
    overflow: visible;
  }
  .mc-bar--round .mc-bar-edge,
  .mc-bar--round .mc-bar-dial {
    pointer-events: none;
  }
  .mc-bar-edge path {
    fill: none;
    vector-effect: non-scaling-stroke;
  }
  .mc-bar-dial line {
    stroke: var(--mc-design-color, var(--mc-text-secondary, #727272));
    stroke-width: 0.8;
  }
  .mc-bar-dial line.mc-bar-zero {
    stroke: var(--primary-text-color, #212121);
    stroke-width: 1.5;
  }
  .mc-bar-dial text {
    fill: var(--mc-design-color, var(--mc-text-secondary, #727272));
    font-size: 8px;
    text-anchor: middle;
  }
  .mc-bar--round i[data-mc-fill='glow'] {
    box-shadow: none;
    background: color-mix(in srgb, var(--c, var(--l, #fff)) 55%, transparent);
  }
`;
