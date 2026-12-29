import { html, nothing, type TemplateResult } from 'lit';
import { GAUGE_VALUE_KEYS, type SavedDesign } from '../../contracts/mcu-library';
import { applySavedDesign, toSavedDesign } from '../../look-editor/designs/saved';
import { lookListStyles } from '../../look-editor/slider/look-list';
import type { DesignConfig as ModuleDesign, GaugeModuleConfig } from '../../types';
import { kitSlider } from '../../ui-kit/css/slider';
import { seg } from '../../ui-kit/templates/choice';
import { switchRow } from '../../ui-kit/templates/field';
import { slider } from '../../ui-kit/templates/slider';
import { previewHass } from '../common/card-preview';
import { colourField, designField, designFields, numberField, PartSections } from '../common/fields';
import { t } from '../i18n';
import type { PartName } from '../../contracts/parts';
import { PartPanel, partPanelStyles, type Undrawn, type PartGroups, BOX } from '../common/part-panel';
import { isContinuous, withKeys, type Bag, type DesignConfig, type StudioHost, type StudioPart } from '../plugin';
import { selectField } from '../common/layer-panel';
import { gaugeLayout } from '../../modules/controls/gauge-arc';
import { gaugePresets } from './presets';
import { GAUGE_ENTITY, GAUGE_PREVIEW_TAG, GaugePreview, THICKNESS, type GaugeEdit } from './preview';
import { addRange, MAX_RANGES, readRanges, type Range } from './ranges';

// The gauge in the design studio, on a sensor that does not exist.

if (!customElements.get(GAUGE_PREVIEW_TAG)) customElements.define(GAUGE_PREVIEW_TAG, GaugePreview);

const EMPTY: DesignConfig = { type: 'gauge' };
const KEYS = {
  arc: ['gauge_style', 'start_angle', 'end_angle', 'cap', 'size', 'thickness', 'track_color', 'ticks', 'minor_ticks'],
  ranges: ['severity', 'range_style', 'range_gap'],
  needle: ['needle', 'needle_style', 'needle_color'],
  value: ['value_position', 'show_name', 'show_unit', 'show_min_max', 'value_size', 'value_range_color'],
  design: ['design'],
};
const START_VALUE = 62;
/** Width of the gauge in the large preview, in px. */
const LARGE = 300;

type Config = GaugeModuleConfig;
type Style = NonNullable<Config['gauge_style']>;

/** Two lists of ranges that differ in one value that is typed or dragged, or in the ends that move together. */
function rangeField(before: Range[], after: Range[]): string {
  if (!before.length || before.length !== after.length) return '';
  const colours = after.flatMap((r, i) => (r.color === before[i].color ? [] : [i]));
  if (!colours.length) return 'severity';
  const [i] = colours;
  return colours.length === 1 && after.every((r, n) => r.from === before[n].from && r.to === before[n].to) && isContinuous('color', after[i].color) ? `severity.${i}.color` : '';
}

const GROUPS: PartGroups = { arc: ['background'], value: ['font'], unit: ['font'], name: BOX, limits: ['font'] };

/** The parts that the settings of a gauge leave out. */
function undrawn(name: PartName, c: Bag): Undrawn | undefined {
  switch (name) {
    case 'ranges':
      return readRanges(c.severity).length ? undefined : { why: t('design-studio.parts.no-ranges'), patch: { severity: addRange([]) } };
    case 'ticks':
      return (c.ticks as number) > 0 ? undefined : { why: t('design-studio.parts.no-ticks'), patch: { ticks: 10 } };
    case 'needle':
      return c.needle === false ? { why: t('design-studio.parts.needle-is-off'), patch: { needle: undefined } } : undefined;
    case 'unit':
      return c.show_unit === false ? { why: t('design-studio.parts.unit-is-off'), patch: { show_unit: undefined } } : undefined;
    case 'name':
      return c.show_name === false ? { why: t('design-studio.parts.name-is-off'), patch: { show_name: undefined } } : undefined;
    case 'value':
      return c.value_position === 'hidden' ? { why: t('design-studio.gauge.value-is-hidden'), patch: { value_position: undefined } } : undefined;
    case 'limits':
      if (gaugeLayout(c as unknown as Config).arc.sweep >= 360) return { why: t('design-studio.parts.no-limits-on-full'), patch: { gauge_style: undefined, start_angle: undefined, end_angle: undefined } };
      return ((c.show_min_max as boolean | undefined) ?? (c.gauge_style ?? 'half') === 'half') ? undefined : { why: t('design-studio.parts.limits-are-off'), patch: { show_min_max: true } };
    default:
      return undefined;
  }
}

class GaugePart implements StudioPart {
  readonly empty = EMPTY;
  /** What a drag on the preview changes until it ends. */
  private _draft?: Bag;
  private _large = true;
  private _value = START_VALUE;
  private _away = false;
  private readonly _sections: PartSections;
  private readonly _panel: PartPanel;

  constructor(private readonly _host: StudioHost) {
    this._sections = new PartSections(_host, EMPTY, KEYS, ['arc', 'ranges']);
    this._panel = new PartPanel(_host, 'gauge', undrawn, GROUPS);
  }

  private get _config(): Config {
    return this._panel.config(this._draft ? withKeys(this._host.config, this._draft) : this._host.config) as unknown as Config;
  }

  get name(): string {
    return t('design-studio.gauge.name');
  }

  get about(): string {
    return this._panel.about(t('design-studio.gauge.about-the-preview'));
  }

  open(item: SavedDesign | undefined, dropped: string[]): DesignConfig {
    return this._panel.open(item ? applySavedDesign(EMPTY, item, dropped) : EMPTY);
  }

  stored(): void {
    // nothing is kept from the stored design
  }

  toInput(config: DesignConfig, name: string, dropped: string[]): ReturnType<typeof toSavedDesign> {
    return toSavedDesign('gauge', config, name, dropped);
  }

  reset(): void {
    this._draft = undefined;
    this._panel.reset();
  }

  field(patch: Bag, config: DesignConfig): string {
    const keys = Object.keys(patch);
    const [key] = keys;
    if (keys.length !== 1) return '';
    if (key === 'parts' || key === 'layers') return this._panel.field(patch, config);
    if (key === 'severity') return rangeField(readRanges(config.severity), readRanges(patch.severity));
    if (key === 'design') return designField(config.design, patch.design);
    return isContinuous(key, patch[key]) ? key : '';
  }

  settingName(path: string): string {
    const part = this._panel.settingName(path);
    if (part) return part;
    const own: Record<string, string> = {
      start_angle: t('design-studio.gauge.start-angle'),
      end_angle: t('design-studio.gauge.end-angle'),
      cap: t('design-studio.gauge.ends'),
      range_gap: t('design-studio.gauge.range-gap'),
      minor_ticks: t('design-studio.gauge.minor-ticks'),
      value_position: t('design-studio.gauge.value-position'),
    };
    if (own[path]) return own[path];
    if (path.startsWith('severity')) return t('design-studio.gauge.colour-ranges');
    if (path === 'track_color') return t('design-studio.gauge.track-colour');
    if (path === 'needle_color') return t('design-studio.gauge.needle-colour');
    return path.startsWith('design') ? t('design-studio.common.design-setting', { name: path.replace(/^design\.?/, '').replace(/_/g, ' ') }) : path;
  }

  notices(): typeof nothing {
    return nothing;
  }

  switches(): TemplateResult {
    return html`${this._panel.modeSwitch()}<div data-role="zoom">
      ${seg({
        role: 'radiogroup',
        label: t('design-studio.gauge.size-of-the-preview'),
        items: [
          { value: 'large', label: t('design-studio.gauge.enlarged') },
          { value: 'real', label: t('design-studio.gauge.real-size') },
        ],
        value: this._large ? 'large' : 'real',
        onChange: (v) => {
          this._large = v === 'large';
          this._host.update();
        },
      })}
    </div>`;
  }

  private _hass(): ReturnType<typeof previewHass> {
    return previewHass(this._host.hass, GAUGE_ENTITY, {
      state: this._away ? 'unavailable' : String(this._value),
      attributes: { friendly_name: t('design-studio.gauge.test-value'), unit_of_measurement: '%' },
    });
  }

  preview(): TemplateResult {
    const c = this._config;
    const module = { ...c, id: 'gauge', entity: GAUGE_ENTITY, tap_action: { action: 'none' }, hold_action: { action: 'none' }, ...(this._large ? { size: LARGE } : {}) };
    return html`<mc-design-gauge-preview
        .config=${c}
        .module=${module}
        .hass=${this._hass()}
        .dark=${this._host.dark}
        .handles=${this._large}
        .edit=${this._panel.editing}
        .selected=${this._panel.selected}
        @mc-part-select=${this._panel.onSelect}
        @mc-part-edit=${this._panel.onEdit}
        @mc-gauge-edit=${(e: CustomEvent<GaugeEdit>) => {
          const { patch, done } = e.detail;
          this._draft = done ? undefined : (patch as Bag | undefined);
          if (done && patch) this._host.change(patch as Bag);
          this._host.update();
        }}
      ></mc-design-gauge-preview>
      <div class="look" data-role="test">
        ${slider({
          id: 'dg-test',
          label: t('design-studio.gauge.test-value'),
          min: 0,
          max: 100,
          step: 1,
          value: this._value,
          unit: '%',
          disabled: this._away,
          onInput: (v) => this._test(v),
          onChange: (v) => this._test(v),
        })}
        ${switchRow({
          id: 'dg-away',
          label: t('design-studio.common.unavailable'),
          checked: this._away,
          onChange: (v) => {
            this._away = v;
            this._host.update();
          },
        })}
      </div>`;
  }

  private _test(v: number): void {
    this._value = v;
    this._host.update();
  }

  private _switch(key: keyof Config, label: string, standard: boolean): TemplateResult {
    const on = (this._config[key] as boolean | undefined) ?? standard;
    return switchRow({ id: `dg-${key}`, label, checked: on, onChange: (v) => this._host.change({ [key]: v === standard ? undefined : v }) });
  }

  private _choice<V extends string>(key: keyof Config, label: string, standard: V, items: { value: V; label: string }[], also?: Bag): TemplateResult {
    return html`<div class="field" data-field=${key}>
      <div class="field-head"><span class="label">${label}</span></div>
      ${seg({ role: 'radiogroup', label, items, full: true, value: (this._config[key] as V | undefined) ?? standard, onChange: (v) => this._host.change({ [key]: v === standard ? undefined : v, ...also }) })}
    </div>`;
  }

  private _colour(key: 'track_color' | 'needle_color', label: string): TemplateResult {
    return colourField({ id: `dg-${key}`, label, value: this._config[key], write: (v) => this._host.change({ [key]: v }) });
  }

  private _number(key: keyof Config, label: string, min: number, max: number, standard: number, help?: string): TemplateResult {
    return numberField({ id: `dg-${key}`, label, min, max, standard, help, value: this._config[key] as number | undefined, write: (v) => this._host.change({ [key]: v }) });
  }

  private _range(r: Range, i: number, list: Range[]): TemplateResult {
    const write = (patch: Partial<Range>): void => this._host.change({ severity: list.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
    const n = i + 1;
    return html`<div class="cond" data-range=${i}>
      <div class="cond-head">
        <span class="n">${t('design-studio.gauge.range-n', { n })}</span>
        <button
          type="button"
          class="icon-btn sm danger"
          aria-label=${t('design-studio.gauge.delete-range-n', { n })}
          title=${t('design-studio.gauge.delete-range-n', { n })}
          @click=${() => {
            const rest = list.filter((_, j) => j !== i);
            this._host.change({ severity: rest.length ? rest : undefined });
          }}
        >
          <ha-icon icon="mdi:delete-outline"></ha-icon>
        </button>
      </div>
      <div class="two">
        ${numberField({ id: `dg-from-${i}`, label: t('design-studio.gauge.from-percent'), required: true, min: 0, max: r.to, value: r.from, write: (from) => write({ from }) })}
        ${numberField({ id: `dg-to-${i}`, label: t('design-studio.gauge.to-percent'), required: true, min: r.from, max: 100, value: r.to, write: (to) => write({ to }) })}
      </div>
      ${colourField({ id: `dg-range-${i}`, label: t('design-studio.gauge.colour-of-range-n', { n }), value: r.color, plain: true, write: (color) => color && write({ color }) })}
    </div>`;
  }

  get menu(): PartPanel['menu'] {
    return this._panel.menu;
  }

  drawer(): TemplateResult {
    return this._panel.drawer(() => this._settings());
  }

  private _settings(): TemplateResult {
    const c = this._config;
    const s = this._sections;
    const all = !this._host.modifiedOnly;
    const style: Style = c.gauge_style ?? 'half';
    const half = style === 'half';
    const needle = c.needle !== false;
    const full = gaugeLayout(c).arc.sweep >= 360;
    // the angles of the shape, counted from the top
    const [from, to] = style === 'full' ? [0, 360] : style === 'half' ? [-90, 90] : [-135, 135];
    const ranges = readRanges(c.severity);
    const fold = (name: keyof typeof KEYS, heading: string, body: () => TemplateResult): TemplateResult | typeof nothing => (s.shows(name) ? s.fold({ name, heading, body }) : nothing);
    return html`<div class="look">
      ${all ? html`${s.presets(gaugePresets(), GAUGE_VALUE_KEYS, ['design'])} ${s.startEmpty()}` : nothing}
      ${fold(
        'arc',
        t('design-studio.gauge.arc'),
        () => html`
          ${this._choice<Style>('gauge_style', t('design-studio.gauge.shape'), 'half', [
            { value: 'half', label: t('design-studio.gauge.half') },
            { value: 'three-quarter', label: t('design-studio.gauge.three-quarter') },
            { value: 'full', label: t('design-studio.gauge.full') },
          ], { start_angle: undefined, end_angle: undefined })}
          <div class="two">
            ${this._number('start_angle', t('design-studio.gauge.start-angle'), -360, 360, from)}
            ${this._number('end_angle', t('design-studio.gauge.end-angle'), -360, 360, to)}
          </div>
          <p class="help">${t('design-studio.gauge.angles-help')}</p>
          ${this._choice<'round' | 'flat'>('cap', t('design-studio.gauge.ends'), 'round', [
            { value: 'round', label: t('design-studio.gauge.round') },
            { value: 'flat', label: t('design-studio.gauge.flat') },
          ])}
          <div class="two">
            ${this._number('thickness', t('design-studio.gauge.arc-thickness'), THICKNESS.min, THICKNESS.max, THICKNESS.standard)}
            ${this._number('size', t('design-studio.gauge.size-px'), 40, 600, half ? 140 : 120)}
          </div>
          ${this._colour('track_color', t('design-studio.gauge.track-colour'))}
          ${this._number('ticks', t('design-studio.gauge.tick-marks'), 0, 40, 0, t('design-studio.gauge.tick-marks-help'))}
          ${(c.ticks ?? 0) > 0 ? this._number('minor_ticks', t('design-studio.gauge.minor-ticks'), 0, 10, 0) : nothing}
        `,
      )}
      ${fold(
        'ranges',
        t('design-studio.gauge.colour-ranges'),
        () => html`
          <p class="help">${t('design-studio.gauge.colour-ranges-help')}</p>
          ${this._choice('range_style', t('design-studio.gauge.show-as'), 'solid', [
            { value: 'solid', label: t('design-studio.gauge.one-colour') },
            { value: 'segments', label: t('design-studio.gauge.segments') },
            { value: 'gradient', label: t('design-studio.gauge.gradient') },
          ])}
          ${c.range_style === 'segments' ? this._number('range_gap', t('design-studio.gauge.range-gap'), 0, 20, 0) : nothing}
          ${ranges.map((r, i) => this._range(r, i, ranges))}
          <div>
            <button type="button" class="btn btn-text btn-sm" data-role="add-range" ?disabled=${ranges.length >= MAX_RANGES || addRange(ranges) === ranges} @click=${() => this._host.change({ severity: addRange(ranges) })}>
              <ha-icon icon="mdi:plus"></ha-icon>${t('design-studio.gauge.add-range')}
            </button>
          </div>
        `,
      )}
      ${fold(
        'needle',
        t('design-studio.gauge.needle'),
        () => html`
          ${this._switch('needle', t('design-studio.gauge.show-needle'), true)}
          ${needle
            ? html`${this._choice('needle_style', t('design-studio.gauge.needle-style'), 'line', [
                { value: 'line', label: t('design-studio.gauge.line') },
                { value: 'pointer', label: t('design-studio.gauge.pointer') },
                { value: 'dot', label: t('design-studio.gauge.dot') },
              ])}
              ${this._colour('needle_color', t('design-studio.gauge.needle-colour'))}`
            : nothing}
        `,
      )}
      ${fold(
        'value',
        t('design-studio.gauge.value-and-text'),
        () => html`
          ${this._switch('show_name', t('design-studio.gauge.show-name'), true)} ${this._switch('show_unit', t('design-studio.gauge.show-unit'), true)}
          ${selectField({
            id: 'dg-value_position',
            label: t('design-studio.gauge.value-position'),
            value: c.value_position ?? '',
            options: [
              ['', t('design-studio.gauge.value-default')],
              ['center', t('design-studio.gauge.value-center')],
              ['below', t('design-studio.gauge.value-below')],
              ['above', t('design-studio.gauge.value-above')],
              ['hidden', t('design-studio.gauge.value-hidden')],
            ],
            write: (v) => this._host.change({ value_position: v || undefined }),
          })}
          ${full ? nothing : this._switch('show_min_max', t('design-studio.gauge.show-min-and-max'), half)}
          ${this._switch('value_range_color', t('design-studio.gauge.value-in-range-colour'), false)}
          ${this._number('value_size', t('design-studio.gauge.value-size'), 6, 40, half ? 14 : 16)}
        `,
      )}
      ${fold('design', t('design-studio.common.design'), () =>
        designFields({ hass: this._hass(), design: c.design as ModuleDesign | undefined, entity: GAUGE_ENTITY, moduleType: 'gauge', write: (design) => this._host.change({ design }) }),
      )}
      ${!all && !this._panel.used && !Object.keys(KEYS).some((name) => s.shows(name)) ? s.noneModified() : nothing}
    </div>`;
  }
}

export const styles = [kitSlider, lookListStyles, partPanelStyles];
export const create = (host: StudioHost): StudioPart => new GaugePart(host);

declare global {
  interface HTMLElementTagNameMap {
    'mc-design-gauge-preview': GaugePreview;
  }
}
