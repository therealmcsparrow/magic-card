import { html, nothing, type TemplateResult } from 'lit';
import { switchRow } from '../../ui-kit/templates/field';
import { seg } from '../../ui-kit/templates/choice';
import type { ColorRange, SliderModuleConfig } from '../../types';
import { colourField, numberField } from '../common/fields';
import { t } from '../i18n';

// The settings of a slider that are not its look: two handles, minimum, maximum, step and colour ranges.

export const LIMIT_KEYS = ['range', 'range_gap', 'min', 'max', 'step', 'severity', 'range_style'] as const;

const MAX_RANGES = 12;
const COLOURS = ['#4caf50', '#ff9800', '#f44336', '#2196f3'];
const WIDE = 1_000_000;

/** Whole designs to start from: unlike the looks, these also set ranges, limits or the second handle. */
export const STARTS = [
  {
    id: 'temperature',
    label: () => t('design-studio.slider.start-temperature'),
    values: {
      min: 10,
      max: 30,
      step: 0.5,
      severity: [{ from: 10, color: '#2196f3' }, { from: 18, color: '#4caf50' }, { from: 23, color: '#ff9800' }, { from: 27, color: '#f44336' }],
      range_style: 'gradient',
      track_thickness: 10,
      thumb: 'circle',
      thumb_size: 22,
      value_position: 'bubble',
    },
  },
  {
    id: 'traffic',
    label: () => t('design-studio.slider.start-traffic'),
    values: {
      severity: [{ from: 0, color: COLOURS[0] }, { from: 50, color: COLOURS[1] }, { from: 80, color: COLOURS[2] }],
      range_style: 'segments',
      track_thickness: 12,
      thumb: 'circle',
      thumb_size: 22,
      thumb_border: 2,
    },
  },
  {
    id: 'two-handles',
    label: () => t('design-studio.slider.two-handles'),
    values: { range: true, range_gap: 5, track_thickness: 8, thumb: 'circle', thumb_size: 22, value_position: 'bubble' },
  },
] as const;

export type Start = (typeof STARTS)[number];

export function startFields(pick: (start: Start) => void): TemplateResult {
  return html`<section class="colours" data-section="starts" aria-labelledby="sb-starts">
    <h2 id="sb-starts">${t('design-studio.slider.starting-designs')}</h2>
    <div>${STARTS.map((s) => html`<button type="button" class="btn btn-secondary btn-sm" data-role="start-${s.id}" @click=${() => pick(s)}>${s.label()}</button> `)}</div>
  </section>`;
}

type Change = (patch: Record<string, unknown>) => void;

/** One range more, a quarter of the scale above the last one. */
function withRange(list: ColorRange[], min: number, max: number): ColorRange[] {
  const last = list.length ? Number(list[list.length - 1].from) : NaN;
  const from = Number.isFinite(last) ? Math.min(max, last + Math.max(1, Math.round((max - min) / 4))) : min;
  return [...list, { from, color: COLOURS[list.length % COLOURS.length] }];
}

function rangeRow(list: ColorRange[], i: number, change: Change): TemplateResult {
  const r = list[i];
  const n = i + 1;
  const write = (patch: Partial<ColorRange>): void => change({ severity: list.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return html`<div class="cond" data-range=${i}>
    <div class="cond-head">
      <span class="n">${t('design-studio.slider.range-n', { n })}</span>
      <button
        type="button"
        class="icon-btn sm danger"
        aria-label=${t('design-studio.slider.delete-range-n', { n })}
        title=${t('design-studio.slider.delete-range-n', { n })}
        @click=${() => {
          const rest = list.filter((_, j) => j !== i);
          change({ severity: rest.length ? rest : undefined });
        }}
      >
        <ha-icon icon="mdi:delete-outline"></ha-icon>
      </button>
    </div>
    ${numberField({ id: `ds-from-${i}`, label: t('design-studio.slider.range-from'), required: true, min: -WIDE, max: WIDE, step: 0.1, value: Number(r.from), write: (from) => write({ from }) })}
    ${colourField({ id: `ds-range-${i}`, label: t('design-studio.slider.colour-of-range-n', { n }), value: r.color, plain: true, write: (color) => color && write({ color }) })}
  </div>`;
}

export function limitFields(c: SliderModuleConfig, change: Change): TemplateResult {
  const ranges = Array.isArray(c.severity) ? c.severity : [];
  const style = c.range_style ?? 'solid';
  const num = (key: 'min' | 'max' | 'step' | 'range_gap', label: string, min: number): TemplateResult =>
    numberField({ id: `ds-${key}`, label, min, max: WIDE, step: 0.1, value: c[key], write: (v) => change({ [key]: key === 'step' && v === 0 ? undefined : v }) });
  return html`<section class="colours" data-section="limits" aria-labelledby="sb-limits">
    <h2 id="sb-limits">${t('design-studio.slider.values-and-ranges')}</h2>
    ${switchRow({ id: 'ds-range', label: t('design-studio.slider.two-handles'), checked: c.range === true, onChange: (v) => change({ range: v || undefined }) })}
    ${c.range === true ? num('range_gap', t('design-studio.slider.least-distance'), 0) : nothing}
    <p class="help">${t('design-studio.slider.limits-help')}</p>
    ${num('min', t('design-studio.slider.minimum'), -WIDE)} ${num('max', t('design-studio.slider.maximum'), -WIDE)} ${num('step', t('design-studio.slider.step'), 0)}
    <p class="help">${t('design-studio.slider.colour-ranges-help')}</p>
    ${ranges.map((_, i) => rangeRow(ranges, i, change))}
    <div>
      <button type="button" class="btn btn-text btn-sm" data-role="add-range" ?disabled=${ranges.length >= MAX_RANGES} @click=${() => change({ severity: withRange(ranges, c.min ?? 0, c.max ?? 100) })}>
        <ha-icon icon="mdi:plus"></ha-icon>${t('design-studio.slider.add-range')}
      </button>
    </div>
    ${ranges.length
      ? html`<div class="field" data-field="range_style">
          <div class="field-head"><span class="label">${t('design-studio.slider.ranges-show-as')}</span></div>
          ${seg({
            role: 'radiogroup',
            label: t('design-studio.slider.ranges-show-as'),
            full: true,
            items: [
              { value: 'solid', label: t('design-studio.slider.ranges-solid') },
              { value: 'segments', label: t('design-studio.slider.ranges-segments') },
              { value: 'gradient', label: t('design-studio.slider.ranges-gradient') },
            ],
            value: style,
            onChange: (v) => change({ range_style: v === 'solid' ? undefined : v }),
          })}
        </div>`
      : nothing}
  </section>`;
}
