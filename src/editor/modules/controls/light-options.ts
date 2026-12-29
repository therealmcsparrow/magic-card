import { html, type TemplateResult } from 'lit';
import { LIGHT_SLIDER_HEIGHT, type LightOptions } from '../../../contracts/light-look';
import type { LightModuleConfig } from '../../../types';
import { renderFieldHead, renderNumberField, renderSelectField, renderToggleField } from '../../../utils/form-utils';
import { parseSwatches } from '../../../utils/light-swatches';
import type { buildSyncContext } from '../base-editor';
import { t } from '../../i18n';

type Choice = 'layout' | 'controls' | 'primary' | 'secondary' | 'icon_shape' | 'slider_style' | 'color_control';

/** The fields of `light_options`; a setting at its standard is removed. */
export function lightOptionsFields(c: LightModuleConfig, onChange: (next: LightModuleConfig) => void, syncCtx: ReturnType<typeof buildSyncContext>): TemplateResult {
  const o = c.light_options ?? {};
  const set = <K extends keyof LightOptions>(key: K, value: LightOptions[K] | undefined): void => {
    const next: LightOptions = { ...o, [key]: value };
    if (value === undefined) delete next[key];
    const rest = { ...c };
    delete rest.light_options;
    onChange(Object.keys(next).length ? { ...rest, light_options: next } : rest);
  };
  const select = <K extends Choice>(key: K, label: string, standard: string, options: Array<{ label: string; value: string }>) =>
    renderSelectField(label, o[key] ?? standard, options, (v) => set(key, (v === standard ? undefined : v) as LightOptions[K]), 'light_options', syncCtx);
  const toggle = (key: 'collapse_off' | 'light_color' | 'temperature_track' | 'show_values' | 'show_icons' | 'power', label: string, standard = false) =>
    renderToggleField(label, o[key] ?? standard, (v) => set(key, v === standard ? undefined : v), 'light_options', syncCtx);
  // on change, not on input: the parsed text must not rewrite what is being typed
  const text = (label: string, value: string, help: string, write: (v: string) => void) => html`
    <div class="mc-field">
      ${renderFieldHead(label, 'light_options', syncCtx)}
      <input class="input" type="text" aria-label=${label} .value=${value} @change=${(e: Event) => write((e.target as HTMLInputElement).value)} />
      <p class="help">${help}</p>
    </div>
  `;
  const texts = [
    { label: t('card-editor.light-editor.text-name'), value: 'name' },
    { label: t('card-editor.light-editor.text-state'), value: 'state' },
    { label: t('card-editor.light-editor.brightness'), value: 'brightness' },
    { label: t('card-editor.light-editor.text-last-changed'), value: 'last_changed' },
    { label: t('card-editor.light-editor.text-last-updated'), value: 'last_updated' },
    { label: t('card-editor.light-editor.none'), value: 'none' },
  ];
  return html`
    ${select('layout', t('card-editor.light-editor.layout'), 'horizontal', [
      { label: t('card-editor.light-editor.horizontal'), value: 'horizontal' },
      { label: t('card-editor.light-editor.vertical'), value: 'vertical' },
    ])}
    ${select('controls', t('card-editor.light-editor.controls'), 'rows', [
      { label: t('card-editor.light-editor.rows'), value: 'rows' },
      { label: t('card-editor.light-editor.tabs'), value: 'tabs' },
      { label: t('card-editor.light-editor.inline'), value: 'inline' },
    ])}
    ${toggle('collapse_off', t('card-editor.light-editor.collapse-off'))}
    ${toggle('power', t('card-editor.light-editor.power'))}
    ${select('primary', t('card-editor.light-editor.first-text'), 'name', texts)}
    ${select('secondary', t('card-editor.light-editor.second-text'), '', [{ label: t('card-editor.light-editor.automatic'), value: '' }, ...texts])}
    ${select('icon_shape', t('card-editor.light-editor.icon-shape'), 'none', [
      { label: t('card-editor.light-editor.none'), value: 'none' },
      { label: t('card-editor.light-editor.circle'), value: 'circle' },
      { label: t('card-editor.light-editor.rounded'), value: 'rounded' },
      { label: t('card-editor.light-editor.square'), value: 'square' },
    ])}
    ${toggle('light_color', t('card-editor.light-editor.light-colour'))}
    ${select('slider_style', t('card-editor.light-editor.slider-style'), 'thin', [
      { label: t('card-editor.light-editor.thin'), value: 'thin' },
      { label: t('card-editor.light-editor.thick'), value: 'thick' },
    ])}
    ${renderNumberField(t('card-editor.light-editor.slider-height'), o.slider_height, (v) => set('slider_height', Number.isNaN(v) ? undefined : v), { optional: true, min: LIGHT_SLIDER_HEIGHT[0], max: LIGHT_SLIDER_HEIGHT[1] }, 'light_options', syncCtx)}
    ${toggle('show_values', t('card-editor.light-editor.show-figures'), true)}
    ${toggle('show_icons', t('card-editor.light-editor.show-icons'), true)}
    ${toggle('temperature_track', t('card-editor.light-editor.temperature-track'))}
    ${select('color_control', t('card-editor.light-editor.colour-control'), 'picker', [
      { label: t('card-editor.light-editor.picker'), value: 'picker' },
      { label: t('card-editor.light-editor.hue'), value: 'hue' },
      { label: t('card-editor.light-editor.saturation'), value: 'saturation' },
      { label: t('card-editor.light-editor.hue-saturation'), value: 'hue_saturation' },
    ])}
    ${text(t('card-editor.light-editor.swatches'), o.swatches?.join(', ') ?? '', t('card-editor.light-editor.swatches-help'), (v) => set('swatches', parseSwatches(v)))}
    ${text(t('card-editor.light-editor.effect-list'), o.effects?.join(', ') ?? '', t('card-editor.light-editor.effect-list-help'), (v) => {
      const list = v.split(',').map((s) => s.trim()).filter(Boolean);
      set('effects', list.length ? list : undefined);
    })}
  `;
}
