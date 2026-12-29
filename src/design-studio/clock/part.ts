import { html, type TemplateResult } from 'lit';
import { formatClockDate } from '../../modules/advanced/clock-format';
import type { HomeAssistant } from '../../types';
import { previewHass } from '../common/card-preview';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import type { PartPreset } from '../common/fields';
import { BOX, SURFACE, type Undrawn } from '../common/part-panel';
import { t } from '../i18n';
import type { Bag, StudioHost } from '../plugin';
import { clockPresets } from './presets';

// The clock in the design studio: the card's own clock, which ticks by itself.

definePreview('mc-design-clock-preview', 'clock');

const DATE_FORMATS = ['short', 'medium', 'long', 'numeric', 'iso'];

class ClockPart extends LookPart {
  constructor(host: StudioHost) {
    super(host, 'clock', { time: BOX, date: BOX, background: SURFACE });
  }

  get name(): string {
    return t('design-studio.clock.name');
  }

  protected get sentence(): string {
    return t('design-studio.clock.about-the-preview');
  }

  protected get heading(): string {
    return t('design-studio.clock.time-and-date');
  }

  protected presets(): PartPreset[] {
    return clockPresets();
  }

  protected undrawn(name: string, c: Bag): Undrawn | undefined {
    return name === 'date' && c.show_date === false ? { why: t('design-studio.clock.date-is-off'), patch: { show_date: undefined } } : undefined;
  }

  protected settingWords(): Record<string, string> {
    return { show_seconds: t('design-studio.clock.show-seconds'), show_date: t('design-studio.clock.show-date'), date_format: t('design-studio.clock.date-format') };
  }

  /** Each date format is named by today's date in it. */
  protected fields(): TemplateResult {
    const hass = this.host.hass as HomeAssistant | undefined;
    return html`${this.toggle('show_seconds', t('design-studio.clock.show-seconds'), false)}
      ${this.toggle('show_date', t('design-studio.clock.show-date'), true)}
      ${this.config.show_date === false
        ? ''
        : this.choice('date_format', t('design-studio.clock.date-format'), 'short', DATE_FORMATS.map((f) => [f, formatClockDate(new Date(), f, hass)] as const))}`;
  }

  preview(): TemplateResult {
    const module = { ...this.config, id: 'clock' };
    const hass = previewHass(this.host.hass, 'sensor.magic_card_design_studio', { state: '0', attributes: {} });
    return html`<mc-design-clock-preview
      .module=${module}
      .hass=${hass}
      .dark=${this.host.dark}
      .edit=${this.panel.editing}
      .selected=${this.panel.selected}
      @mc-part-select=${this.panel.onSelect}
      @mc-part-edit=${this.panel.onEdit}
    ></mc-design-clock-preview>`;
  }
}

export const { create, styles } = lookPartFile((host) => new ClockPart(host));
