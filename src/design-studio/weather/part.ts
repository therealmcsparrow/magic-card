import { html, type TemplateResult } from 'lit';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import { numberField, type PartPreset } from '../common/fields';
import { BOX, SURFACE, type Undrawn } from '../common/part-panel';
import { CONDITIONS, conditionName, newSample, sampleHass, WEATHER_ENTITY } from '../common/sample-weather';
import { t } from '../i18n';
import type { Bag, StudioHost } from '../plugin';
import { weatherPresets } from './presets';

// The weather in the design studio, on made-up weather.

definePreview('mc-design-weather-preview', 'weather');

const OFF: Record<string, readonly [string, () => string]> = {
  temperature: ['show_temperature', () => t('design-studio.weather.temperature-is-off')],
  condition: ['show_condition', () => t('design-studio.weather.condition-is-off')],
};

class WeatherPart extends LookPart {
  private readonly _sample = newSample();

  constructor(host: StudioHost) {
    super(host, 'weather', { icon: BOX, temperature: BOX, condition: BOX, forecast: BOX, background: SURFACE });
  }

  get name(): string {
    return t('design-studio.weather.name');
  }

  protected get sentence(): string {
    return t('design-studio.weather.about-the-preview');
  }

  protected get heading(): string {
    return t('design-studio.weather.what-it-shows');
  }

  protected presets(): PartPreset[] {
    return weatherPresets();
  }

  protected undrawn(name: string, c: Bag): Undrawn | undefined {
    if (name === 'forecast') return c.show_forecast ? undefined : { why: t('design-studio.weather.forecast-is-off'), patch: { show_forecast: true } };
    const off = OFF[name];
    return off && c[off[0]] === false ? { why: off[1](), patch: { [off[0]]: undefined } } : undefined;
  }

  protected settingWords(): Record<string, string> {
    return {
      animated_icons: t('design-studio.weather.animated-icons'),
      show_temperature: t('design-studio.weather.show-temperature'),
      show_condition: t('design-studio.weather.show-condition'),
      show_forecast: t('design-studio.weather.show-forecast'),
      forecast_days: t('design-studio.weather.days'),
      weather_layout: t('design-studio.weather.layout'),
      item_gap: t('design-studio.weather.item-gap'),
      day_names: t('design-studio.weather.day-names'),
    };
  }

  protected fields(): TemplateResult {
    return html`${this.toggle('animated_icons', t('design-studio.weather.animated-icons'), true)}
      ${this.toggle('show_temperature', t('design-studio.weather.show-temperature'), true)}
      ${this.toggle('show_condition', t('design-studio.weather.show-condition'), true)}
      ${this.toggle('show_forecast', t('design-studio.weather.show-forecast'), false)}
      ${this.choice('weather_layout', t('design-studio.weather.layout'), 'row', [
        ['row', t('design-studio.weather.row')],
        ['column', t('design-studio.weather.column')],
      ])}
      ${this.config.show_forecast
        ? html`${numberField({ id: 'dm-forecast_days', label: t('design-studio.weather.days'), min: 1, max: 14, standard: 5, value: this.config.forecast_days as number | undefined, write: (v) => this.host.change({ forecast_days: v }) })}
            ${numberField({ id: 'dm-item_gap', label: t('design-studio.weather.item-gap'), min: 0, max: 40, value: this.config.item_gap as number | undefined, write: (v) => this.host.change({ item_gap: v }) })}
            ${this.choice('day_names', t('design-studio.weather.day-names'), 'short', [
              ['narrow', t('design-studio.weather.narrow')],
              ['short', t('design-studio.weather.short')],
              ['long', t('design-studio.weather.long')],
            ])}`
        : ''}`;
  }

  preview(): TemplateResult {
    const s = this._sample;
    const module = { ...this.config, id: 'weather', entity: WEATHER_ENTITY, tap_action: { action: 'none' }, hold_action: { action: 'none' } };
    return html`<mc-design-weather-preview
        .module=${module}
        .hass=${sampleHass(this.host.hass, s)}
        .dark=${this.host.dark}
        .edit=${this.panel.editing}
        .selected=${this.panel.selected}
        @mc-part-select=${this.panel.onSelect}
        @mc-part-edit=${this.panel.onEdit}
      ></mc-design-weather-preview>
      <div class="look" data-role="test">
        ${this.testSelect('dm-condition', t('design-studio.weather.condition'), s.condition, CONDITIONS.map((c) => [c, conditionName(this.host.hass, c)] as const), (v) => (s.condition = v))}
        ${this.testSwitch('dm-night', t('design-studio.weather.night'), s.night, (v) => (s.night = v))}
        ${this.testSwitch('dm-away', t('design-studio.common.unavailable'), s.away, (v) => (s.away = v))}
      </div>`;
  }
}

export const { create, styles } = lookPartFile((host) => new WeatherPart(host));
