import { css, html, nothing, unsafeCSS, type TemplateResult } from 'lit';
import type { BarModuleConfig, HomeAssistant } from '../types';
import { rangeColor } from '../utils/color-ranges';
import { barRound, barRoundCss, type RangeStop } from './bar-round';

// A bar with options of its own (`bar_options`): segments, value place, scale, zero line and range style.

export interface BarDrawing {
  min: number;
  max: number;
  num: number | undefined;
  valueText: string;
  barColor: string;
  barBg: string;
  barHeight: string;
}

const clamp = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
const round = (v: number): number => Math.round(v * 1000) / 1000;

const isRtl = (hass: HomeAssistant | undefined): boolean => {
  const h = hass as { language?: string; translationMetadata?: { translations?: Record<string, { isRTL?: boolean }> } } | undefined;
  return !!h?.translationMetadata?.translations?.[h.language ?? '']?.isRTL || document.documentElement.dir === 'rtl';
};

/** The colour ranges over the whole scale: one stretch each, or one stop each when blended. */
function rangeStops(c: BarModuleConfig, d: BarDrawing, blend: boolean): RangeStop[] {
  const pct = (v: number): number => round(clamp(((v - d.min) / (d.max - d.min)) * 100, 0, 100, 0));
  const ranges = (c.severity ?? []).filter((r) => r && typeof r.color === 'string' && r.color && Number.isFinite(Number(r.from)));
  if (!ranges.length) return [];
  if (blend) return [...ranges].sort((a, b) => Number(a.from) - Number(b.from)).map((r) => [r.color, pct(Number(r.from))]);
  const at = [...new Set([0, 100, ...ranges.flatMap((r) => [r.from, r.to].filter((v) => v !== undefined && v !== null).map((v) => pct(Number(v))))])].sort((a, b) => a - b);
  return at.slice(1).map((end, i) => {
    const start = at[i];
    const mid = d.min + ((start + end) / 200) * (d.max - d.min);
    return [rangeColor(mid, ranges) || c.bar_color || 'var(--primary-color, #03a9f4)', start, end];
  });
}

/** Those stops as one linear gradient. */
function rangeGradient(stops: RangeStop[], to: string): string {
  const list = stops.map(([color, from, end]) => `${color} ${from}%${end === undefined ? '' : ` ${end}%`}`);
  return list.length ? `linear-gradient(${to},${list.length > 1 || stops[0][2] !== undefined ? list.join(',') : `${list[0]},${list[0]}`})` : '';
}

export function barLook(c: BarModuleConfig, hass: HomeAssistant | undefined, d: BarDrawing): TemplateResult {
  const o = c.bar_options ?? {};
  const vertical = c.direction === 'vertical';
  const rtl = isRtl(hass);
  const span = d.max - d.min;
  const pct = (v: number): number => (span > 0 ? round(clamp(((v - d.min) / span) * 100, 0, 100, 0)) : 0);
  if (o.shape && o.shape !== 'line') {
    const stops = o.range_style === 'segments' || o.range_style === 'gradient' ? rangeStops(c, d, o.range_style === 'gradient') : [];
    return barRound(c, hass, d, { rtl, pct, stops });
  }
  const zero = typeof o.zero === 'number' && Number.isFinite(o.zero) ? pct(o.zero) : undefined;
  const value = d.num === undefined ? undefined : pct(d.num);
  const from = value === undefined ? 0 : Math.min(zero ?? 0, value);
  const size = value === undefined ? 0 : round(Math.max(zero ?? 0, value) - from);

  let paint = `background: ${d.barColor}`;
  const style = o.range_style;
  if ((style === 'segments' || style === 'gradient') && size > 0) {
    const gradient = rangeGradient(rangeStops(c, d, style === 'gradient'), vertical ? 'to top' : rtl ? 'to left' : 'to right');
    if (gradient) {
      const whole = round(10000 / size);
      // the gradient lies over the whole track, the fill shows the stretch it covers; percentages of a position count from the left and the top
      const start = vertical || rtl ? 100 - from - size : from;
      const place = size >= 100 ? 0 : round((start / (100 - size)) * 100);
      paint = `background: ${gradient}; background-size:${vertical ? `100% ${whole}%` : `${whole}% 100%`}; background-position:${vertical ? `0 ${place}%` : `${place}% 0`}; background-repeat:no-repeat`;
    }
  }
  const fill = vertical ? `bottom:${from}%;height:${size}%` : zero === undefined ? `width:${size}%` : `margin-inline-start:${from}%;width:${size}%`;

  const segments = Math.round(clamp(o.segments, 2, 40, 0));
  const cut = segments ? `;--mc-bar-segments:${segments};--mc-bar-gap:${clamp(o.segment_gap, 0, 20, 2)}px` : '';
  const track = `${vertical ? `width: ${d.barHeight}; height: 100%` : `height: ${d.barHeight}`}; background: ${d.barBg}${cut}`;

  const position = c.show_value === false ? 'hidden' : (o.value_position ?? (vertical ? 'above' : 'end'));
  const ticks = Math.round(clamp(o.ticks, 0, 40, 0));
  const number = new Intl.NumberFormat(hass?.language || undefined, { maximumFractionDigits: 3 });
  const along = vertical ? 'bottom' : 'inset-inline-start';

  return html`<div
    class="mc-module mc-bar mc-bar--opts ${vertical ? 'mc-bar-vertical' : 'mc-bar-horizontal'}${d.num === undefined && c.entity ? ' mc-bar--unavailable' : ''}${segments ? ' mc-bar--segments' : ''}"
    data-value=${position}
    ?data-limits=${!!o.show_min_max}
    role="meter"
    aria-valuemin=${d.min}
    aria-valuemax=${d.max}
    aria-valuenow=${d.num === undefined ? nothing : clamp(d.num, d.min, d.max, d.min)}
    aria-valuetext=${d.valueText}
  >
    <div class="mc-bar-track" data-mc-part="background" style=${track}>
      <div class="mc-bar-fill" style="${fill}; ${paint};"></div>
      ${zero === undefined ? nothing : html`<i class="mc-bar-zero" style="${along}:${zero}%"></i>`}
    </div>
    ${position === 'hidden' ? nothing : html`<span class="mc-bar-value" data-mc-part="state">${d.valueText}</span>`}
    ${ticks || o.show_min_max
      ? html`<div class="mc-bar-scale" aria-hidden="true">
          ${Array.from({ length: ticks ? ticks + 1 : 0 }, (_, i) => html`<i class="mc-bar-tick" style="${along}:${round((i / ticks) * 100)}%"></i>`)}
          ${o.show_min_max ? html`<span class="mc-bar-limit">${number.format(d.min)}</span><span class="mc-bar-limit">${number.format(d.max)}</span>` : nothing}
        </div>`
      : nothing}
  </div>`;
}

export const barLookStyles = css`
  .mc-bar.mc-bar--opts {
    display: grid;
    align-items: center;
    column-gap: var(--mc-gap-sm);
  }
  .mc-bar--opts > .mc-bar-track {
    grid-area: track;
  }
  .mc-bar--opts > .mc-bar-value {
    grid-area: value;
  }
  .mc-bar--opts > .mc-bar-scale {
    grid-area: scale;
  }
  .mc-bar--opts.mc-bar-horizontal {
    grid-template: 'track' 'scale' / minmax(0, 1fr);
  }
  .mc-bar--opts.mc-bar-horizontal[data-value='end'] {
    grid-template: 'track value' 'scale .' / minmax(0, 1fr) auto;
  }
  .mc-bar--opts.mc-bar-horizontal[data-value='above'] {
    grid-template: 'value' 'track' 'scale' / minmax(0, 1fr);
  }
  .mc-bar--opts.mc-bar-vertical {
    height: 100%;
    justify-content: center;
    row-gap: var(--mc-gap-xs);
    grid-template: 'track scale' minmax(0, 1fr) / auto auto;
  }
  .mc-bar--opts.mc-bar-vertical[data-value='above'] {
    grid-template: 'value value' auto 'track scale' minmax(0, 1fr) / auto auto;
  }
  .mc-bar--opts.mc-bar-vertical[data-value='end'] {
    grid-template: 'track scale' minmax(0, 1fr) 'value value' auto / auto auto;
  }
  .mc-bar--opts.mc-bar-vertical > .mc-bar-track {
    height: 100%;
    justify-self: end;
  }
  .mc-bar--opts.mc-bar-vertical > .mc-bar-value,
  .mc-bar--opts[data-value='above'] > .mc-bar-value,
  .mc-bar--opts[data-value='inside'] > .mc-bar-value {
    justify-self: center;
    margin: 0;
  }
  .mc-bar--opts[data-value='inside'] > .mc-bar-value {
    grid-area: track;
    position: relative;
    z-index: 1;
    color: var(--mc-design-color, var(--primary-text-color, #212121));
    text-shadow: 0 0 3px var(--card-background-color, #fff), 0 0 3px var(--card-background-color, #fff);
    pointer-events: none;
  }
  .mc-bar--opts.mc-bar-horizontal[data-value='inside'] > .mc-bar-track {
    min-height: 1.5em;
  }
  .mc-bar--opts.mc-bar-vertical[data-value='inside'] > .mc-bar-track {
    min-width: 3.5em;
  }
  .mc-bar--opts > .mc-bar-track {
    position: relative;
  }
  .mc-bar--segments > .mc-bar-track {
    --mc-bar-block: calc((100% - (var(--mc-bar-segments) - 1) * var(--mc-bar-gap)) / var(--mc-bar-segments));
    -webkit-mask-image: repeating-linear-gradient(90deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
    mask-image: repeating-linear-gradient(90deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
  }
  .mc-bar--segments.mc-bar-vertical > .mc-bar-track {
    -webkit-mask-image: repeating-linear-gradient(0deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
    mask-image: repeating-linear-gradient(0deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
  }
  .mc-bar-zero {
    position: absolute;
    inset-block: 0;
    width: 2px;
    margin-inline-start: -1px;
    background: var(--primary-text-color, #212121);
  }
  .mc-bar-vertical .mc-bar-zero {
    inset-block: auto;
    inset-inline: 0;
    width: auto;
    height: 2px;
    margin: 0 0 -1px;
  }
  .mc-bar-scale {
    position: relative;
    height: 6px;
    color: var(--mc-design-color, var(--mc-text-secondary));
    font-size: var(--mc-font-size-sm, 12px);
  }
  .mc-bar--opts.mc-bar-horizontal[data-limits] > .mc-bar-scale {
    height: 1.9em;
  }
  .mc-bar-tick {
    position: absolute;
    top: 0;
    width: 1px;
    height: 6px;
    background: currentColor;
    opacity: 0.6;
  }
  .mc-bar-limit {
    position: absolute;
    top: 6px;
    inset-inline-start: 0;
    line-height: 1.2;
    white-space: nowrap;
  }
  .mc-bar-limit + .mc-bar-limit {
    inset-inline: auto 0;
  }
  .mc-bar-vertical .mc-bar-scale {
    align-self: stretch;
    justify-self: start;
    width: 3em;
    height: auto;
  }
  .mc-bar-vertical .mc-bar-tick {
    top: auto;
    inset-inline-start: 0;
    width: 6px;
    height: 1px;
  }
  .mc-bar-vertical .mc-bar-limit {
    top: auto;
    bottom: 0;
    inset-inline-start: 9px;
  }
  .mc-bar-vertical .mc-bar-limit + .mc-bar-limit {
    top: 0;
    bottom: auto;
    inset-inline: 9px auto;
  }
  @media (prefers-reduced-motion: reduce) {
    .mc-bar--opts .mc-bar-fill {
      transition: none;
    }
  }
  ${unsafeCSS(barRoundCss)}
`;
