import { html, type TemplateResult } from 'lit';
import { formatClockDate } from '../../modules/advanced/clock-format';
import type { HomeAssistant } from '../../types';
import { previewHass } from '../common/card-preview';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import type { PartPreset } from '../common/fields';
import { selectField } from '../common/layer-panel';
import { BOX, SURFACE, type Undrawn } from '../common/part-panel';
import { t } from '../i18n';
import type { Bag, StudioHost } from '../plugin';
import { clockPresets } from './presets';

// The clock in the design studio: the card's own clock, which ticks by itself.

definePreview('mc-design-clock-preview', 'clock');

const DATE_FORMATS = ['short', 'medium', 'long', 'numeric', 'iso'];

class ClockPart extends LookPart {
  constructor(host: StudioHost) {
    super(host, 'clock', { time: BOX, date: BOX, face: [], marks: [], hour: [], minute: [], second: [], background: SURFACE });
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
    if (name === 'date') return c.show_date === false ? { why: t('design-studio.clock.date-is-off'), patch: { show_date: undefined } } : undefined;
    if (name === 'background') return undefined;
    const analogue = c.clock_face === 'analogue';
    if (name === 'time') return analogue ? { why: t('design-studio.clock.face-is-analogue'), patch: { clock_face: undefined } } : undefined;
    if (!analogue) return { why: t('design-studio.clock.face-is-digital'), patch: { clock_face: 'analogue' } };
    if (name === 'second' && !c.show_seconds) return { why: t('design-studio.clock.seconds-are-off'), patch: { show_seconds: true } };
    if (name === 'marks' && c.marks === 'none' && (c.numerals ?? 'none') === 'none') return { why: t('design-studio.clock.marks-are-off'), patch: { marks: undefined } };
    return undefined;
  }

  protected settingWords(): Record<string, string> {
    return {
      show_seconds: t('design-studio.clock.show-seconds'),
      show_date: t('design-studio.clock.show-date'),
      date_format: t('design-studio.clock.date-format'),
      format_12h: t('design-studio.clock.time-format'),
      clock_face: t('design-studio.clock.clock-face'),
      marks: t('design-studio.clock.marks'),
      numerals: t('design-studio.clock.numerals'),
      second_hand: t('design-studio.clock.second-hand'),
      leading_zero: t('design-studio.clock.leading-zero'),
      date_place: t('design-studio.clock.date-place'),
    };
  }

  /** Each date format is named by today's date in it. */
  protected fields(): TemplateResult {
    const hass = this.host.hass as HomeAssistant | undefined;
    const analogue = this.config.clock_face === 'analogue';
    return html`${this.choice('clock_face', t('design-studio.clock.clock-face'), 'digital', [
        ['digital', t('design-studio.clock.digital')],
        ['analogue', t('design-studio.clock.analogue')],
      ])}
      ${this._flag('format_12h', t('design-studio.clock.time-format'), [t('design-studio.clock.follow-card'), t('design-studio.clock.12-hour'), t('design-studio.clock.24-hour')])}
      ${analogue
        ? html`${this.choice('marks', t('design-studio.clock.marks'), 'hours', [
            ['none', t('design-studio.clock.none')],
            ['quarters', t('design-studio.clock.quarters')],
            ['hours', t('design-studio.clock.hours')],
            ['minutes', t('design-studio.clock.minutes')],
          ])}
          ${this.choice('numerals', t('design-studio.clock.numerals'), 'none', [
            ['none', t('design-studio.clock.none')],
            ['quarters', t('design-studio.clock.quarters')],
            ['all', t('design-studio.clock.hours')],
          ])}`
        : this._flag('leading_zero', t('design-studio.clock.leading-zero'), [t('design-studio.clock.automatic'), t('design-studio.clock.yes'), t('design-studio.clock.no')])}
      ${this.toggle('show_seconds', t('design-studio.clock.show-seconds'), false)}
      ${analogue && this.config.show_seconds
        ? this.choice('second_hand', t('design-studio.clock.second-hand'), 'tick', [
            ['tick', t('design-studio.clock.tick')],
            ['smooth', t('design-studio.clock.smooth')],
          ])
        : ''}
      ${this.toggle('show_date', t('design-studio.clock.show-date'), true)}
      ${this.config.show_date === false
        ? ''
        : this.choice('date_place', t('design-studio.clock.date-place'), 'below', [
            ['below', t('design-studio.clock.below')],
            ['above', t('design-studio.clock.above')],
            ['start', t('design-studio.clock.start')],
            ['end', t('design-studio.clock.end')],
          ])}
      ${this.config.show_date === false
        ? ''
        : this.choice('date_format', t('design-studio.clock.date-format'), 'short', DATE_FORMATS.map((f) => [f, formatClockDate(new Date(), f, hass)] as const))}`;
  }

  /** A setting that is on, off or not set; `names` in that order: not set, on, off. */
  private _flag(key: 'format_12h' | 'leading_zero', label: string, [unset, on, off]: string[]): TemplateResult {
    const now = this.config[key] as boolean | undefined;
    return selectField({
      id: `dm-${key}`,
      label,
      value: now === undefined ? 'unset' : now ? 'on' : 'off',
      options: [['unset', unset], ['on', on], ['off', off]],
      write: (v) => this.host.change({ [key]: v === 'unset' ? undefined : v === 'on' }),
    });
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
