import { html, type TemplateResult } from 'lit';
import type { Bag } from '../plugin';
import { colourField, numberField, type PartPreset } from '../common/fields';
import { definePreview, LookPart, lookPartFile } from '../common/look-part';
import { previewHass } from '../common/card-preview';
import type { Undrawn } from '../common/part-panel';
import { t } from '../i18n';
import { separatorPresets } from './presets';

// The separator in the design studio. It has no entity.

const TAG = 'mc-design-separator-preview';
definePreview(TAG, 'separator');

class SeparatorPart extends LookPart {
  constructor(host: ConstructorParameters<typeof LookPart>[0]) {
    super(host, 'separator', {});
  }

  get name(): string {
    return t('design-studio.separator.name');
  }

  protected get sentence(): string {
    return t('design-studio.separator.about-the-preview');
  }

  protected get heading(): string {
    return t('design-studio.separator.line');
  }

  protected presets(): PartPreset[] {
    return separatorPresets();
  }

  protected undrawn(name: string, c: Bag): Undrawn | undefined {
    return name === 'line' && c.separator_style === 'none' ? { why: t('design-studio.separator.line-is-off'), patch: { separator_style: undefined } } : undefined;
  }

  protected settingWords(): Record<string, string> {
    return {
      separator_style: t('design-studio.separator.style'),
      separator_color: t('design-studio.separator.colour'),
      separator_width: t('design-studio.separator.thickness'),
      direction: t('design-studio.separator.direction'),
    };
  }

  preview(): TemplateResult {
    const c = this.config;
    const design = (c.design ?? {}) as Bag;
    // a vertical line is as tall as what holds it, which here is only itself
    const tall = c.direction === 'vertical' && design.height === undefined ? { design: { ...design, height: '120px' } } : {};
    const module = { ...c, ...tall, id: 'separator' };
    return html`<mc-design-separator-preview
      .module=${module}
      .hass=${previewHass(this.host.hass, 'sensor.magic_design', { state: '0', attributes: {} })}
      .dark=${this.host.dark}
      .edit=${this.panel.editing}
      .selected=${this.panel.selected}
      @mc-part-select=${this.panel.onSelect}
      @mc-part-edit=${this.panel.onEdit}
    ></mc-design-separator-preview>`;
  }

  protected fields(): TemplateResult {
    const c = this.config;
    const width = parseFloat(String(c.separator_width ?? ''));
    return html`
      ${this.choice('direction', t('design-studio.separator.direction'), 'horizontal', [
        ['horizontal', t('design-studio.separator.horizontal')],
        ['vertical', t('design-studio.separator.vertical')],
      ])}
      ${this.choice('separator_style', t('design-studio.separator.style'), 'solid', [
        ['solid', t('design-studio.separator.solid')],
        ['dashed', t('design-studio.separator.dashed')],
        ['dotted', t('design-studio.separator.dotted')],
        ['none', t('design-studio.separator.none')],
      ])}
      ${colourField({ id: 'dm-separator_color', label: t('design-studio.separator.colour'), value: c.separator_color as string | undefined, write: (v) => this.host.change({ separator_color: v }) })}
      ${numberField({
        id: 'dm-separator_width',
        label: t('design-studio.separator.thickness'),
        min: 1,
        max: 40,
        standard: 1,
        value: Number.isFinite(width) ? width : undefined,
        write: (v) => this.host.change({ separator_width: v === undefined ? undefined : `${v}px` }),
      })}
    `;
  }
}

export const { create, styles } = lookPartFile((host) => new SeparatorPart(host));
