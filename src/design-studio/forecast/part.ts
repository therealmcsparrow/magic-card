import { html, type TemplateResult } from 'lit';
import { switchRow } from '../../ui-kit/templates/field';
import type { ForecastType } from '../../utils/weather';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import { numberField, type PartPreset } from '../common/fields';
import { BOX, SURFACE, type Undrawn } from '../common/part-panel';
import { CONDITIONS, conditionName, newSample, sampleHass, WEATHER_ENTITY } from '../common/sample-weather';
import { t } from '../i18n';
import type { Bag, StudioHost } from '../plugin';
import { forecastPresets } from './presets';

// The forecast in the design studio, on made-up weather. A part stands for that piece in all days alike.

definePreview('mc-design-forecast-preview', 'forecast');

class ForecastPart extends LookPart {
  private readonly _sample = newSample();

  constructor(host: StudioHost) {
    super(host, 'forecast', { day: BOX, label: BOX, icon: BOX, temperature: BOX, low: BOX, rain: BOX, wind: BOX, range: BOX, background: SURFACE });
  }

  get name(): string {
    return t('design-studio.forecast.name');
  }

  protected get sentence(): string {
    return t('design-studio.forecast.about-the-preview');
  }

  protected get heading(): string {
    return t('design-studio.forecast.what-it-shows');
  }

  protected presets(): PartPreset[] {
    return forecastPresets();
  }

  protected undrawn(name: string, c: Bag): Undrawn | undefined {
    if ((name === 'temperature' || name === 'low') && c.show_temperature === false) return { why: t('design-studio.forecast.temperature-is-off'), patch: { show_temperature: undefined } };
    if (name === 'low' && this._sample.type === 'hourly') return { why: t('design-studio.forecast.low-is-daily') };
    if (name === 'rain' && c.show_precipitation === false) return { why: t('design-studio.forecast.rain-is-off'), patch: { show_precipitation: undefined } };
    if (name === 'wind' && !c.show_wind) return { why: t('design-studio.forecast.wind-is-off'), patch: { show_wind: true } };
    if (name === 'range' && this._sample.type === 'hourly') return { why: t('design-studio.forecast.range-is-daily') };
    if (name === 'range' && !c.temp_bar) return { why: t('design-studio.forecast.range-is-off'), patch: { temp_bar: true } };
    return undefined;
  }

  protected settingWords(): Record<string, string> {
    return {
      animated_icons: t('design-studio.forecast.animated-icons'),
      num_forecasts: t('design-studio.forecast.count'),
      show_temperature: t('design-studio.forecast.show-temperature'),
      show_precipitation: t('design-studio.forecast.show-rain'),
      show_wind: t('design-studio.forecast.show-wind'),
      forecast_layout: t('design-studio.forecast.layout'),
      item_gap: t('design-studio.forecast.item-gap'),
      day_names: t('design-studio.forecast.day-names'),
      temp_bar: t('design-studio.forecast.temp-bar'),
    };
  }

  protected fields(): TemplateResult {
    return html`${numberField({ id: 'dm-num_forecasts', label: t('design-studio.forecast.count'), min: 1, max: 14, standard: 5, value: this.config.num_forecasts as number | undefined, write: (v) => this.host.change({ num_forecasts: v }) })}
      ${this.toggle('animated_icons', t('design-studio.forecast.animated-icons'), true)}
      ${this.toggle('show_temperature', t('design-studio.forecast.show-temperature'), true)}
      ${this.toggle('show_precipitation', t('design-studio.forecast.show-rain'), true)}
      ${this.toggle('show_wind', t('design-studio.forecast.show-wind'), false)}
      ${this.choice('forecast_layout', t('design-studio.forecast.layout'), 'row', [
        ['row', t('design-studio.forecast.row')],
        ['list', t('design-studio.forecast.list')],
      ])}
      ${numberField({ id: 'dm-item_gap', label: t('design-studio.forecast.item-gap'), min: 0, max: 40, value: this.config.item_gap as number | undefined, write: (v) => this.host.change({ item_gap: v }) })}
      ${this.choice('day_names', t('design-studio.forecast.day-names'), 'short', [
        ['narrow', t('design-studio.forecast.narrow')],
        ['short', t('design-studio.forecast.short')],
        ['long', t('design-studio.forecast.long')],
      ])}
      ${switchRow({ id: 'dm-temp_bar', label: t('design-studio.forecast.temp-bar'), help: t('design-studio.forecast.temp-bar-help'), checked: this.config.temp_bar === true, onChange: (v) => this.host.change({ temp_bar: v || undefined }) })}`;
  }

  preview(): TemplateResult {
    const s = this._sample;
    const module = { ...this.config, id: 'forecast', entity: WEATHER_ENTITY, forecast_type: s.type, tap_action: { action: 'none' }, hold_action: { action: 'none' } };
    return html`<mc-design-forecast-preview
        .module=${module}
        .hass=${sampleHass(this.host.hass, s)}
        .dark=${this.host.dark}
        .edit=${this.panel.editing}
        .selected=${this.panel.selected}
        @mc-part-select=${this.panel.onSelect}
        @mc-part-edit=${this.panel.onEdit}
      ></mc-design-forecast-preview>
      <div class="look" data-role="test">
        ${this.testSelect('dm-hourly', t('design-studio.forecast.kind'), s.type, [['daily', t('design-studio.forecast.daily')], ['hourly', t('design-studio.forecast.hourly')]], (v) => (s.type = v as ForecastType))}
        ${this.testSelect('dm-condition', t('design-studio.forecast.condition'), s.condition, CONDITIONS.map((c) => [c, conditionName(this.host.hass, c)] as const), (v) => (s.condition = v))}
        ${this.testSwitch('dm-night', t('design-studio.forecast.night'), s.night, (v) => (s.night = v))}
        ${this.testSwitch('dm-away', t('design-studio.common.unavailable'), s.away, (v) => (s.away = v))}
      </div>`;
  }
}

export const { create, styles } = lookPartFile((host) => new ForecastPart(host));
