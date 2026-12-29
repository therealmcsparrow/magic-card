import { html, type TemplateResult } from 'lit';
import { LINE_SHAPE_LIMITS } from '../../contracts/parts';
import type { LineShape } from '../../types';
import { switchRow } from '../../ui-kit/templates/field';
import type { Bag, DesignConfig } from '../plugin';
import { colourField, numberField, type PartPreset } from '../common/fields';
import { selectField } from '../common/layer-panel';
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
      line_shape: t('design-studio.separator.shape'),
      'line_shape.length': t('design-studio.separator.length'),
      'line_shape.align': t('design-studio.separator.align'),
      'line_shape.dash': t('design-studio.separator.dash'),
      'line_shape.gap': t('design-studio.separator.gap'),
      'line_shape.round': t('design-studio.separator.round'),
      'line_shape.double': t('design-studio.separator.double'),
    };
  }

  override field(patch: Bag, config: DesignConfig): string {
    if ('line_shape' in patch) {
      const before = (config.line_shape ?? {}) as Bag;
      const after = (patch.line_shape ?? {}) as Bag;
      const changed = Object.keys({ ...before, ...after }).filter((k) => before[k] !== after[k]);
      // only a number is one step while it is typed or dragged
      return changed.length === 1 && typeof after[changed[0]] === 'number' ? `line_shape.${changed[0]}` : '';
    }
    return super.field(patch, config);
  }

  private _shape(patch: LineShape): void {
    const next = Object.fromEntries(Object.entries({ ...(this.config.line_shape as LineShape | undefined), ...patch }).filter(([, v]) => v !== undefined));
    this.host.change({ line_shape: Object.keys(next).length ? next : undefined });
  }

  private _shapeFields(): TemplateResult {
    const s = (this.config.line_shape ?? {}) as LineShape;
    const num = (key: 'length' | 'dash' | 'gap', label: string, help: string, standard?: number): TemplateResult =>
      numberField({
        id: `dm-${key}`,
        label,
        help,
        min: LINE_SHAPE_LIMITS[key][0],
        max: LINE_SHAPE_LIMITS[key][1],
        standard,
        value: s[key],
        write: (v) => this._shape({ [key]: v === standard ? undefined : v }),
      });
    const flag = (key: 'round' | 'double', label: string): TemplateResult =>
      switchRow({ id: `dm-${key}`, label, checked: !!s[key], onChange: (v) => this._shape({ [key]: v || undefined }) });
    return html`
      ${num('length', t('design-studio.separator.length'), t('design-studio.separator.length-help'), 100)}
      ${selectField({
        id: 'dm-align',
        label: t('design-studio.separator.align'),
        value: s.align ?? 'center',
        options: [
          ['start', t('design-studio.separator.start')],
          ['center', t('design-studio.separator.center')],
          ['end', t('design-studio.separator.end')],
        ],
        write: (v) => this._shape({ align: v === 'center' ? undefined : (v as LineShape['align']) }),
      })}
      ${num('dash', t('design-studio.separator.dash'), t('design-studio.separator.dash-help'))}
      ${num('gap', t('design-studio.separator.gap'), t('design-studio.separator.gap-help'))}
      ${flag('round', t('design-studio.separator.round'))}
      ${flag('double', t('design-studio.separator.double'))}
    `;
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
      ${this._shapeFields()}
    `;
  }
}

export const { create, styles } = lookPartFile((host) => new SeparatorPart(host));
