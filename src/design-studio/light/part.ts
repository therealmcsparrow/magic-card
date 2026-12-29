import { html, type TemplateResult } from 'lit';
import { LIGHT_SLIDER_HEIGHT, LIGHT_SWATCHES_MAX, LIGHT_SWATCH_KELVIN, type LightOptions } from '../../contracts/light-look';
import { previewHass } from '../common/card-preview';
import { field, switchRow } from '../../ui-kit/templates/field';
import { numberField, type PartPreset } from '../common/fields';
import { selectField } from '../common/layer-panel';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import { BOX, SURFACE, type Undrawn } from '../common/part-panel';
import { t } from '../i18n';
import type { Bag, StudioHost } from '../plugin';
import { lightPresets } from './presets';

// The light in the design studio, on a made-up light that supports everything.

definePreview('mc-design-light-preview', 'light');

const LIGHT_ENTITY = 'light.magic_card_design_studio';

/** `"#ff0000, 3000"` as swatches; what is no colour or temperature is dropped. */
export function parseSwatches(text: string): (string | number)[] | undefined {
  const [min, max] = LIGHT_SWATCH_KELVIN;
  const out = text
    .split(/[\s,;]+/)
    .map((s) => (/^#[0-9a-f]{6}$/i.test(s) ? s : /^\d+$/.test(s) && +s >= min && +s <= max ? +s : undefined))
    .filter((s): s is string | number => s !== undefined)
    .slice(0, LIGHT_SWATCHES_MAX);
  return out.length ? out : undefined;
}

class LightPart extends LookPart {
  private _on = true;

  constructor(host: StudioHost) {
    super(host, 'light', {
      background: SURFACE, icon: BOX, name: BOX, state: BOX, brightness: SURFACE, brightness_fill: SURFACE,
      temperature: SURFACE, color: SURFACE, effect: BOX, value: BOX,
    });
  }

  get name(): string {
    return t('design-studio.light.name');
  }

  protected get sentence(): string {
    return t('design-studio.light.about-the-preview');
  }

  protected get heading(): string {
    return t('design-studio.light.what-it-shows');
  }

  private get _options(): LightOptions {
    return (this.config.light_options as LightOptions | undefined) ?? {};
  }

  /** `light_options` with that setting; undefined when nothing is left. */
  private _with<K extends keyof LightOptions>(key: K, value: LightOptions[K] | undefined): LightOptions | undefined {
    const next = { ...this._options, [key]: value };
    if (value === undefined) delete next[key];
    return Object.keys(next).length ? next : undefined;
  }

  private _set<K extends keyof LightOptions>(key: K, value: LightOptions[K] | undefined): void {
    this.host.change({ light_options: this._with(key, value) });
  }

  protected presets(): PartPreset[] {
    // the effect list belongs to the card, not to a look
    const { effects } = this._options;
    const list = lightPresets();
    return effects ? list.map((p) => ({ ...p, values: { ...p.values, light_options: { ...(p.values.light_options as LightOptions | undefined), effects } } })) : list;
  }

  protected undrawn(name: string, c: Bag): Undrawn | undefined {
    const o = this._options;
    const off = (why: string, patch: Bag) => ({ why, patch });
    if ((name === 'brightness' || name === 'brightness_fill') && c.show_brightness === false) return off(t('design-studio.light.brightness-is-off'), { show_brightness: undefined });
    if (name === 'temperature' && !c.show_color_temp) return off(t('design-studio.light.temperature-is-off'), { show_color_temp: true });
    if (name === 'color' && !c.show_color) return off(t('design-studio.light.colour-is-off'), { show_color: true });
    if (name === 'effect' && !c.show_effect) return off(t('design-studio.light.effect-is-off'), { show_effect: true });
    if (name === 'state' && c.compact) return off(t('design-studio.light.compact-is-on'), { compact: undefined });
    if (name === 'state' && o.secondary === 'none') return off(t('design-studio.light.second-text-is-off'), { light_options: this._with('secondary', undefined) });
    if (name === 'name' && o.primary === 'none') return off(t('design-studio.light.first-text-is-off'), { light_options: this._with('primary', undefined) });
    if (name === 'value' && o.show_values === false) return off(t('design-studio.light.figures-are-off'), { light_options: this._with('show_values', undefined) });
    return undefined;
  }

  protected settingWords(): Record<string, string> {
    return {
      show_brightness: t('design-studio.light.show-brightness'),
      show_color_temp: t('design-studio.light.show-temperature'),
      show_color: t('design-studio.light.show-colour'),
      show_effect: t('design-studio.light.show-effect'),
      compact: t('design-studio.light.compact'),
      light_options: t('design-studio.light.extras'),
    };
  }

  private _switch(key: 'collapse_off' | 'light_color' | 'temperature_track' | 'show_values' | 'show_icons' | 'power', label: string, standard = false): TemplateResult {
    return switchRow({ id: `dm-${key}`, label, checked: this._options[key] ?? standard, onChange: (v) => this._set(key, v === standard ? undefined : v) });
  }

  private _select<K extends 'layout' | 'controls' | 'primary' | 'secondary' | 'icon_shape' | 'slider_style' | 'color_control'>(key: K, label: string, standard: string, options: readonly (readonly [string, string])[]): TemplateResult {
    const value = String(this._options[key] ?? standard);
    return selectField({ id: `dm-${key}`, label, value, options, write: (v) => this._set(key, (v === standard ? undefined : v) as LightOptions[K]) });
  }

  private _texts(standard: 'name' | 'state'): (readonly [string, string])[] {
    const all = [
      ['name', t('design-studio.light.text-name')],
      ['state', t('design-studio.light.text-state')],
      ['brightness', t('design-studio.light.text-brightness')],
      ['last_changed', t('design-studio.light.text-last-changed')],
      ['last_updated', t('design-studio.light.text-last-updated')],
      ['none', t('design-studio.light.none')],
    ] as const;
    return [...all].sort(([a], [b]) => Number(b === standard) - Number(a === standard));
  }

  private _swatches(): TemplateResult {
    const value = this._options.swatches?.join(', ');
    return field({
      id: 'dm-swatches',
      label: t('design-studio.light.swatches'),
      help: t('design-studio.light.swatches-help'),
      onReset: value === undefined ? undefined : () => this._set('swatches', undefined),
      resetLabel: t('design-studio.light.remove-swatches'),
      control: html`<input id="dm-swatches" type="text" .value=${value ?? ''} @change=${(e: Event) => this._set('swatches', parseSwatches((e.target as HTMLInputElement).value))} />`,
    });
  }

  protected fields(): TemplateResult {
    const o = this._options;
    return html`${this.toggle('show_brightness', t('design-studio.light.show-brightness'), true)}
      ${this.toggle('show_color_temp', t('design-studio.light.show-temperature'), false)}
      ${this.toggle('show_color', t('design-studio.light.show-colour'), false)}
      ${this.toggle('show_effect', t('design-studio.light.show-effect'), false)}
      ${this.toggle('compact', t('design-studio.light.compact'), false)}
      ${this._select('layout', t('design-studio.light.layout'), 'horizontal', [
        ['horizontal', t('design-studio.light.horizontal')],
        ['vertical', t('design-studio.light.vertical')],
      ])}
      ${this._select('controls', t('design-studio.light.controls'), 'rows', [
        ['rows', t('design-studio.light.rows')],
        ['tabs', t('design-studio.light.tabs')],
        ['inline', t('design-studio.light.inline')],
      ])}
      ${this._switch('collapse_off', t('design-studio.light.collapse-off'))}
      ${this._switch('power', t('design-studio.light.power'))}
      ${this._select('primary', t('design-studio.light.first-text'), 'name', this._texts('name'))}
      ${this._select('secondary', t('design-studio.light.second-text'), '', [['', t('design-studio.light.automatic')], ...this._texts('state')])}
      ${this._select('icon_shape', t('design-studio.light.icon-shape'), 'none', [
        ['none', t('design-studio.light.none')],
        ['circle', t('design-studio.light.circle')],
        ['rounded', t('design-studio.light.rounded')],
        ['square', t('design-studio.light.square')],
      ])}
      ${this._switch('light_color', t('design-studio.light.light-colour'))}
      ${this._select('slider_style', t('design-studio.light.slider-style'), 'thin', [
        ['thin', t('design-studio.light.thin')],
        ['thick', t('design-studio.light.thick')],
      ])}
      ${numberField({ id: 'dm-slider_height', label: t('design-studio.light.slider-height'), min: LIGHT_SLIDER_HEIGHT[0], max: LIGHT_SLIDER_HEIGHT[1], value: o.slider_height, write: (v) => this._set('slider_height', v) })}
      ${this._switch('show_values', t('design-studio.light.show-figures'), true)}
      ${this._switch('show_icons', t('design-studio.light.show-icons'), true)}
      ${this._switch('temperature_track', t('design-studio.light.temperature-track'))}
      ${this._select('color_control', t('design-studio.light.colour-control'), 'picker', [
        ['picker', t('design-studio.light.picker')],
        ['hue', t('design-studio.light.hue')],
        ['saturation', t('design-studio.light.saturation')],
        ['hue_saturation', t('design-studio.light.hue-saturation')],
      ])}
      ${this._swatches()}`;
  }

  preview(): TemplateResult {
    const module = { ...this.config, id: 'light', entity: LIGHT_ENTITY, tap_action: { action: 'none' }, hold_action: { action: 'none' } };
    const hass = previewHass(this.host.hass, LIGHT_ENTITY, {
      state: this._on ? 'on' : 'off',
      attributes: {
        friendly_name: t('design-studio.light.sample-name'),
        supported_color_modes: ['color_temp', 'hs'],
        color_mode: 'hs',
        brightness: 180,
        color_temp_kelvin: 3200,
        min_color_temp_kelvin: 2000,
        max_color_temp_kelvin: 6500,
        rgb_color: [255, 170, 60],
        hs_color: [34, 76],
        effect_list: this._options.effects ?? ['Rainbow', 'Pulse', 'Candle'],
        supported_features: 4,
      },
    });
    return html`<mc-design-light-preview
        .module=${module}
        .hass=${hass}
        .dark=${this.host.dark}
        .edit=${this.panel.editing}
        .selected=${this.panel.selected}
        @mc-part-select=${this.panel.onSelect}
        @mc-part-edit=${this.panel.onEdit}
      ></mc-design-light-preview>
      <div class="look" data-role="test">
        ${this.testSwitch('dm-on', t('design-studio.light.on'), this._on, (v) => (this._on = v))}
      </div>`;
  }
}

export const { create, styles } = lookPartFile((host) => new LightPart(host));
