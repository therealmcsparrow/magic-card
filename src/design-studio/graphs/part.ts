import { html, type TemplateResult } from 'lit';
import { colourField, numberField, type PartPreset } from '../common/fields';
import { previewHass } from '../common/card-preview';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import type { Undrawn } from '../common/part-panel';
import { t } from '../i18n';
import type { Bag } from '../plugin';
import type { HomeAssistant } from '../../types';
import { madeUpHistory } from './history';
import { graphPresets } from './presets';

// The graph in the design studio, on a sensor that does not exist, with made-up history.

const TAG = 'mc-design-graphs-preview';
definePreview(TAG, 'graphs');

const ENTITY = 'sensor.magic_design_graph';
/** Without history: another name, so the history of the other one is not used for it. */
const EMPTY_ENTITY = 'sensor.magic_design_graph_empty';

class GraphsPart extends LookPart {
  private _value = 21;
  private _none = false;

  constructor(host: ConstructorParameters<typeof LookPart>[0]) {
    super(host, 'graphs', { name: ['font'], meta: ['font'] });
  }

  get name(): string {
    return t('design-studio.graphs.name');
  }

  protected get sentence(): string {
    return t('design-studio.graphs.about-the-preview');
  }

  protected get heading(): string {
    return t('design-studio.graphs.drawing');
  }

  protected presets(): PartPreset[] {
    return graphPresets();
  }

  protected undrawn(name: string, c: Bag): Undrawn | undefined {
    if (name === 'area' && c.fill === false) return { why: t('design-studio.graphs.fill-is-off'), patch: { fill: undefined } };
    if (name === 'points' && c.show_points !== true) return { why: t('design-studio.graphs.points-are-off'), patch: { show_points: true } };
    if ((name === 'name' || name === 'meta') && c.show_labels === false) return { why: t('design-studio.graphs.labels-are-off'), patch: { show_labels: undefined } };
    return undefined;
  }

  protected settingWords(): Record<string, string> {
    return {
      line_color: t('design-studio.graphs.line-colour'),
      line_width: t('design-studio.graphs.line-width'),
      fill: t('design-studio.graphs.fill'),
      fill_color: t('design-studio.graphs.fill-colour'),
      show_points: t('design-studio.graphs.show-points'),
      show_labels: t('design-studio.graphs.show-labels'),
      curve: t('design-studio.graphs.curve'),
      line_style: t('design-studio.graphs.line-style'),
      grid_lines: t('design-studio.graphs.grid-lines'),
      show_extremes: t('design-studio.graphs.show-extremes'),
      show_last: t('design-studio.graphs.show-last'),
      lower_bound: t('design-studio.graphs.lower-bound'),
      upper_bound: t('design-studio.graphs.upper-bound'),
      severity: t('design-studio.graphs.colour-ranges'),
    };
  }

  previewHass(): HomeAssistant {
    const id = this._none ? EMPTY_ENTITY : ENTITY;
    const hass = previewHass(this.host.hass, id, {
      state: this._none ? 'unavailable' : String(this._value),
      attributes: { friendly_name: t('design-studio.graphs.test-sensor'), unit_of_measurement: '°C' },
    });
    // answered here: nothing reaches Home Assistant
    const callWS = async (): Promise<unknown> => ({ [id]: this._none ? [] : madeUpHistory(Date.now()) });
    return { ...hass, callWS } as unknown as HomeAssistant;
  }

  preview(): TemplateResult {
    const module = { ...this.config, id: 'graphs', entity: this._none ? EMPTY_ENTITY : ENTITY, tap_action: { action: 'none' }, hold_action: { action: 'none' } };
    return html`<mc-design-graphs-preview
        .module=${module}
        .hass=${this.previewHass()}
        .dark=${this.host.dark}
        .edit=${this.panel.editing}
        .selected=${this.panel.selected}
        @mc-part-select=${this.panel.onSelect}
        @mc-part-edit=${this.panel.onEdit}
      ></mc-design-graphs-preview>
      <div class="look" data-role="test">
        ${numberField({ id: 'dm-test', label: t('design-studio.graphs.test-value'), min: -50, max: 100, value: this._value, standard: 21, write: (v) => this._set(v ?? 21, this._none) })}
        ${this.testSwitch('dm-empty', t('design-studio.graphs.no-history'), this._none, (v) => (this._none = v))}
      </div>`;
  }

  private _set(value: number, none: boolean): void {
    this._value = value;
    this._none = none;
    this.host.update();
  }

  protected fields(): TemplateResult {
    const c = this.config;
    const colour = (key: 'line_color' | 'fill_color', label: string): TemplateResult =>
      colourField({ id: `dm-${key}`, label, value: c[key] as string | undefined, write: (v) => this.host.change({ [key]: v }) });
    return html`
      ${colour('line_color', t('design-studio.graphs.line-colour'))}
      ${numberField({ id: 'dm-line_width', label: t('design-studio.graphs.line-width'), min: 0.5, max: 20, step: 0.5, standard: 2, value: c.line_width as number | undefined, write: (v) => this.host.change({ line_width: v }) })}
      ${this.toggle('fill', t('design-studio.graphs.fill'), true)}
      ${c.fill === false ? '' : colour('fill_color', t('design-studio.graphs.fill-colour'))}
      ${this.toggle('show_points', t('design-studio.graphs.show-points'), false)}
      ${this.toggle('show_labels', t('design-studio.graphs.show-labels'), true)}
      ${this.choice('curve', t('design-studio.graphs.curve'), 'straight', [
        ['straight', t('design-studio.graphs.straight')],
        ['smooth', t('design-studio.graphs.smooth')],
        ['step', t('design-studio.graphs.step')],
      ])}
      ${this.choice('line_style', t('design-studio.graphs.line-style'), 'solid', [
        ['solid', t('design-studio.graphs.solid')],
        ['dashed', t('design-studio.graphs.dashed')],
        ['dotted', t('design-studio.graphs.dotted')],
      ])}
      ${numberField({ id: 'dm-grid_lines', label: t('design-studio.graphs.grid-lines'), min: 0, max: 10, standard: 0, value: c.grid_lines as number | undefined, write: (v) => this.host.change({ grid_lines: v || undefined }) })}
      ${this.toggle('show_extremes', t('design-studio.graphs.show-extremes'), false)}
      ${this.toggle('show_last', t('design-studio.graphs.show-last'), false)}
      ${(['lower_bound', 'upper_bound'] as const).map((key) =>
        numberField({ id: `dm-${key}`, label: key === 'lower_bound' ? t('design-studio.graphs.lower-bound') : t('design-studio.graphs.upper-bound'), min: -1e9, max: 1e9, value: c[key] as number | undefined, write: (v) => this.host.change({ [key]: v }) }),
      )}
    `;
  }
}

export const { create, styles } = lookPartFile((host) => new GraphsPart(host));
