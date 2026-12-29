import { html, nothing, type TemplateResult } from 'lit';
import { slider } from '../../ui-kit/templates/slider';
import { kitSlider } from '../../ui-kit/css/slider';
import { colourField, numberField, type PartPreset } from '../common/fields';
import { selectField } from '../common/layer-panel';
import { switchRow } from '../../ui-kit/templates/field';
import type { BarOptions } from '../../types';
import { previewHass } from '../common/card-preview';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import type { Undrawn } from '../common/part-panel';
import { addRange, MAX_RANGES, readRanges, type Range } from '../gauge/ranges';
import { t } from '../i18n';
import { isContinuous, type Bag, type DesignConfig } from '../plugin';
import { barPresets } from './presets';

// The bar in the design studio, on a sensor that does not exist.

const TAG = 'mc-design-bar-preview';
definePreview(TAG, 'bar');

const ENTITY = 'sensor.magic_design_bar';

class BarPart extends LookPart {
  private _value = 62;
  private _away = false;

  constructor(host: ConstructorParameters<typeof LookPart>[0]) {
    super(host, 'bar', { track: ['frame'], fill: ['frame'], value: ['font'] });
  }

  get name(): string {
    return t('design-studio.bar.name');
  }

  protected get sentence(): string {
    return t('design-studio.bar.about-the-preview');
  }

  protected get heading(): string {
    return t('design-studio.bar.bar');
  }

  protected presets(): PartPreset[] {
    return barPresets();
  }

  protected undrawn(name: string, c: Bag): Undrawn | undefined {
    return name === 'value' && (c.show_value === false || (c.bar_options as BarOptions | undefined)?.value_position === 'hidden') ? { why: t('design-studio.bar.value-is-off'), patch: { show_value: undefined, bar_options: this._merged({ value_position: undefined }) } } : undefined;
  }

  protected settingWords(): Record<string, string> {
    return {
      bar_height: t('design-studio.bar.thickness'),
      bar_color: t('design-studio.bar.colour'),
      bar_background: t('design-studio.bar.track-colour'),
      show_value: t('design-studio.bar.show-value'),
      direction: t('design-studio.bar.direction'),
      severity: t('design-studio.gauge.colour-ranges'),
      'bar_options.segments': t('design-studio.bar.segments'),
      'bar_options.segment_gap': t('design-studio.bar.segment-gap'),
      'bar_options.value_position': t('design-studio.bar.value-position'),
      'bar_options.ticks': t('design-studio.bar.ticks'),
      'bar_options.show_min_max': t('design-studio.bar.show-limits'),
      'bar_options.zero': t('design-studio.bar.zero'),
      'bar_options.range_style': t('design-studio.bar.range-style'),
      'bar_options.shape': t('design-studio.bar.shape'),
      'bar_options.size': t('design-studio.bar.size'),
      'bar_options.thickness': t('design-studio.bar.arc-thickness'),
      'bar_options.cap': t('design-studio.bar.cap'),
      'bar_options.start_angle': t('design-studio.bar.start-angle'),
    };
  }

  /** A colour of one range that is dragged counts as one step. */
  field(patch: Bag, config: DesignConfig): string {
    if ('bar_options' in patch) {
      const before = (config.bar_options ?? {}) as Bag;
      const after = (patch.bar_options ?? {}) as Bag;
      const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => before[k] !== after[k]);
      return changed.length === 1 && typeof after[changed[0]] === 'number' ? `bar_options.${changed[0]}` : '';
    }
    if (!('severity' in patch)) return super.field(patch, config);
    const before = readRanges(config.severity);
    const after = readRanges(patch.severity);
    const i = after.findIndex((r, n) => r.color !== before[n]?.color);
    return before.length === after.length && i >= 0 && isContinuous('color', after[i].color) ? `severity.${i}.color` : '';
  }

  settingName(path: string): string {
    if (path.startsWith('severity')) return t('design-studio.gauge.colour-ranges');
    return this.settingWords()[path] ?? super.settingName(path);
  }

  private _merged(patch: BarOptions): BarOptions | undefined {
    const next = Object.fromEntries(Object.entries({ ...(this.config.bar_options as BarOptions | undefined), ...patch }).filter(([, v]) => v !== undefined));
    return Object.keys(next).length ? (next as BarOptions) : undefined;
  }

  private get _round(): 'circle' | 'half' | 'three_quarter' | undefined {
    const shape = (this.config.bar_options as BarOptions | undefined)?.shape;
    return shape === 'line' ? undefined : shape;
  }

  /** The shape, and what only an arc has. */
  private _shape(): TemplateResult {
    const o = (this.config.bar_options ?? {}) as BarOptions;
    const shape = this._round;
    const set = (patch: BarOptions): void => this.host.change({ bar_options: this._merged(patch) });
    const num = (key: 'size' | 'thickness' | 'start_angle', label: string, min: number, max: number, standard: number): TemplateResult =>
      numberField({ id: `dm-bar-${key}`, label, min, max, standard, value: o[key], write: (v) => set({ [key]: v }) });
    return html`
      ${selectField({
        id: 'dm-bar-shape',
        label: t('design-studio.bar.shape'),
        value: o.shape ?? 'line',
        options: [
          ['line', t('design-studio.bar.shape-line')],
          ['circle', t('design-studio.bar.shape-circle')],
          ['half', t('design-studio.bar.shape-half')],
          ['three_quarter', t('design-studio.bar.shape-three-quarter')],
        ],
        write: (v) => set({ shape: v === 'line' ? undefined : (v as BarOptions['shape']) }),
      })}
      ${shape
        ? html`${num('size', t('design-studio.bar.size'), 40, 600, 160)} ${num('thickness', t('design-studio.bar.arc-thickness'), 2, 30, 8)}
          ${selectField({
            id: 'dm-bar-cap',
            label: t('design-studio.bar.cap'),
            value: o.cap ?? 'round',
            options: [
              ['round', t('design-studio.bar.cap-round')],
              ['flat', t('design-studio.bar.cap-flat')],
            ],
            write: (v) => set({ cap: v === 'flat' ? 'flat' : undefined }),
          })}
          ${shape === 'half' ? nothing : num('start_angle', t('design-studio.bar.start-angle'), -180, 180, shape === 'circle' ? 0 : -135)}`
        : nothing}
    `;
  }

  private _options(): TemplateResult {
    const o = (this.config.bar_options ?? {}) as BarOptions;
    const set = (patch: BarOptions): void => this.host.change({ bar_options: this._merged(patch) });
    const num = (key: 'segments' | 'segment_gap' | 'ticks' | 'zero', label: string, min: number, max: number, standard?: number, help?: string): TemplateResult =>
      numberField({ id: `dm-bar-${key}`, label, help, min, max, standard, value: o[key], write: (v) => set({ [key]: v }) });
    const pick = (key: 'value_position' | 'range_style', label: string, standard: string, options: readonly (readonly [string, string])[]): TemplateResult =>
      selectField({ id: `dm-bar-${key}`, label, value: o[key] ?? standard, options, write: (v) => set({ [key]: v === standard ? undefined : v }) });
    const vertical = this.config.direction === 'vertical';
    const shape = this._round;
    return html`
      ${pick('value_position', t('design-studio.bar.value-position'), shape ? 'inside' : vertical ? 'above' : 'end', [
        ['inside', shape ? t('design-studio.bar.value-centre') : t('design-studio.bar.value-inside')],
        ['end', shape ? t('design-studio.bar.value-below') : t('design-studio.bar.value-end')],
        ['above', t('design-studio.bar.value-above')],
        ['hidden', t('design-studio.bar.value-hidden')],
      ])}
      ${num('segments', t('design-studio.bar.segments'), 2, 40)}
      ${o.segments ? num('segment_gap', t('design-studio.bar.segment-gap'), 0, 20, 2) : nothing}
      ${num('ticks', t('design-studio.bar.ticks'), 0, 40, 0)}
      ${shape === 'circle' ? nothing : switchRow({ id: 'dm-bar-show_min_max', label: t('design-studio.bar.show-limits'), checked: !!o.show_min_max, onChange: (v) => set({ show_min_max: v || undefined }) })}
      ${num('zero', t('design-studio.bar.zero'), -1e9, 1e9, undefined, t('design-studio.bar.zero-help'))}
      ${readRanges(this.config.severity).length
        ? pick('range_style', t('design-studio.bar.range-style'), 'solid', [
            ['solid', t('design-studio.bar.range-solid')],
            ['segments', t('design-studio.bar.range-segments')],
            ['gradient', t('design-studio.bar.range-gradient')],
          ])
        : nothing}
    `;
  }

  preview(): TemplateResult {
    const c = this.config;
    const design = (c.design ?? {}) as Bag;
    // a vertical bar is as tall as what holds it
    const tall = c.direction === 'vertical' && !this._round && design.height === undefined ? { design: { ...design, height: '160px' } } : {};
    const module = { ...c, ...tall, id: 'bar', entity: ENTITY, tap_action: { action: 'none' }, hold_action: { action: 'none' } };
    const hass = previewHass(this.host.hass, ENTITY, {
      state: this._away ? 'unavailable' : String(this._value),
      attributes: { friendly_name: t('design-studio.bar.test-value'), unit_of_measurement: '%' },
    });
    const test = (v: number): void => {
      this._value = v;
      this.host.update();
    };
    return html`<mc-design-bar-preview
        .module=${module}
        .hass=${hass}
        .dark=${this.host.dark}
        .edit=${this.panel.editing}
        .selected=${this.panel.selected}
        @mc-part-select=${this.panel.onSelect}
        @mc-part-edit=${this.panel.onEdit}
      ></mc-design-bar-preview>
      <div class="look" data-role="test">
        ${slider({ id: 'dm-test', label: t('design-studio.bar.test-value'), min: 0, max: 100, step: 1, value: this._value, unit: '%', disabled: this._away, onInput: test, onChange: test })}
        ${this.testSwitch('dm-away', t('design-studio.common.unavailable'), this._away, (v) => (this._away = v))}
      </div>`;
  }

  private _range(r: Range, i: number, list: Range[]): TemplateResult {
    const write = (patch: Partial<Range>): void => this.host.change({ severity: list.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
    const n = i + 1;
    const remove = t('design-studio.gauge.delete-range-n', { n });
    return html`<div class="cond" data-range=${i}>
      <div class="cond-head">
        <span class="n">${t('design-studio.gauge.range-n', { n })}</span>
        <button
          type="button"
          class="icon-btn sm danger"
          aria-label=${remove}
          title=${remove}
          @click=${() => {
            const rest = list.filter((_, j) => j !== i);
            this.host.change({ severity: rest.length ? rest : undefined });
          }}
        >
          <ha-icon icon="mdi:delete-outline"></ha-icon>
        </button>
      </div>
      <div class="two">
        ${numberField({ id: `dm-from-${i}`, label: t('design-studio.gauge.from-percent'), required: true, min: 0, max: r.to, value: r.from, write: (from) => write({ from }) })}
        ${numberField({ id: `dm-to-${i}`, label: t('design-studio.gauge.to-percent'), required: true, min: r.from, max: 100, value: r.to, write: (to) => write({ to }) })}
      </div>
      ${colourField({ id: `dm-range-${i}`, label: t('design-studio.gauge.colour-of-range-n', { n }), value: r.color, plain: true, write: (color) => color && write({ color }) })}
    </div>`;
  }

  protected fields(): TemplateResult {
    const c = this.config;
    const height = parseFloat(String(c.bar_height ?? ''));
    const ranges = readRanges(c.severity);
    const colour = (key: 'bar_color' | 'bar_background', label: string): TemplateResult =>
      colourField({ id: `dm-${key}`, label, value: c[key] as string | undefined, write: (v) => this.host.change({ [key]: v }) });
    const round = this._round;
    return html`
      ${this._shape()}
      ${round
        ? nothing
        : html`${this.choice('direction', t('design-studio.bar.direction'), 'horizontal', [
        ['horizontal', t('design-studio.bar.horizontal')],
        ['vertical', t('design-studio.bar.vertical')],
      ])}
      ${numberField({
        id: 'dm-bar_height',
        label: t('design-studio.bar.thickness'),
        min: 1,
        max: 80,
        standard: 8,
        value: Number.isFinite(height) ? height : undefined,
        write: (v) => this.host.change({ bar_height: v === undefined ? undefined : `${v}px` }),
      })}`}
      ${colour('bar_color', t('design-studio.bar.colour'))} ${colour('bar_background', t('design-studio.bar.track-colour'))}
      ${this.toggle('show_value', t('design-studio.bar.show-value'), true)} ${this._options()}
      <p class="help">${t('design-studio.bar.colour-ranges-help')}</p>
      ${ranges.map((r, i) => this._range(r, i, ranges))}
      <div>
        <button type="button" class="btn btn-text btn-sm" data-role="add-range" ?disabled=${ranges.length >= MAX_RANGES || addRange(ranges) === ranges} @click=${() => this.host.change({ severity: addRange(ranges) })}>
          <ha-icon icon="mdi:plus"></ha-icon>${t('design-studio.gauge.add-range')}
        </button>
      </div>
    `;
  }
}

const file = lookPartFile((host) => new BarPart(host));
export const create = file.create;
export const styles = [kitSlider, ...file.styles];
