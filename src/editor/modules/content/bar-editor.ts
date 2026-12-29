import { html, nothing, type TemplateResult } from 'lit';
import type { ModuleEditor } from '../../../contracts/module-editor';
import type { BarModuleConfig, BarOptions } from '../../../types';
import {
  renderUnitField,
  renderToggleField,
    renderAttributeField,
  renderSelectField,
  renderNumberField,
  renderColorField,
} from '../../../utils/form-utils';
import { renderColorRangesField } from '../../components/color-ranges-field';
import { renderNumberFormatFields } from '../../components/number-format-fields';
import { entityFor, buildSyncContext } from '../base-editor';
import { t } from '../../i18n';
import { entityOption } from '../../entity-colour-field';
import { attributeCaption, renderEntitySourceField } from '../../components/entity-source';
import { renderPartsField } from '../../components/parts-field';
import '../../components/design-look-host';

/** The settings of `bar_options`; an empty one is removed. */
function barOptions(c: BarModuleConfig, onChange: (next: BarModuleConfig) => void, syncCtx: ReturnType<typeof buildSyncContext>): TemplateResult {
  const o = c.bar_options ?? {};
  const set = (patch: BarOptions): void => {
    const next = Object.fromEntries(Object.entries({ ...o, ...patch }).filter(([, v]) => v !== undefined && !Number.isNaN(v)));
    const rest = { ...c };
    delete rest.bar_options;
    onChange(Object.keys(next).length ? { ...rest, bar_options: next as BarOptions } : rest);
  };
  const vertical = c.direction === 'vertical';
  const num = (key: 'segments' | 'segment_gap' | 'ticks' | 'zero', label: string) => renderNumberField(label, o[key], (v) => set({ [key]: v }), { optional: true }, 'bar_options', syncCtx);
  return html`
    ${renderSelectField(t('card-editor.bar-editor.value-position'), o.value_position ?? (vertical ? 'above' : 'end'), [
      { label: t('card-editor.bar-editor.value-inside'), value: 'inside' },
      { label: t('card-editor.bar-editor.value-end'), value: 'end' },
      { label: t('card-editor.bar-editor.value-above'), value: 'above' },
      { label: t('card-editor.bar-editor.value-hidden'), value: 'hidden' },
    ], (v) => set({ value_position: v as BarOptions['value_position'] }), 'bar_options', syncCtx)}
    ${num('segments', t('card-editor.bar-editor.segments'))}
    ${o.segments ? num('segment_gap', t('card-editor.bar-editor.segment-gap')) : nothing}
    ${num('ticks', t('card-editor.bar-editor.ticks'))}
    ${renderToggleField(t('card-editor.bar-editor.show-limits'), !!o.show_min_max, (v) => set({ show_min_max: v || undefined }), 'bar_options', syncCtx)}
    ${num('zero', t('card-editor.bar-editor.zero-line'))}
    ${c.severity?.length
      ? renderSelectField(t('card-editor.bar-editor.range-style'), o.range_style ?? 'solid', [
          { label: t('card-editor.bar-editor.range-solid'), value: 'solid' },
          { label: t('card-editor.bar-editor.range-segments'), value: 'segments' },
          { label: t('card-editor.bar-editor.range-gradient'), value: 'gradient' },
        ], (v) => set({ range_style: v as BarOptions['range_style'] }), 'bar_options', syncCtx)
      : nothing}
  `;
}

export const barEditor: ModuleEditor = {
  type: 'bar',
  entityField: true,
  general(config, hass, onChange, template, scope) {
    const c = config as BarModuleConfig;
    const eid = entityFor(c, scope);
    const paint = entityOption({ ...c, entity: eid }, hass);
    const syncCtx = buildSyncContext(config, template);
    return html`
      <div class="mc-tab-content">
        ${renderEntitySourceField(t('card-editor.bar-editor.entity'), c, onChange, hass, scope, { syncCtx })}
        ${renderAttributeField(t('card-editor.bar-editor.attribute'), c.attribute, (v) => onChange({ ...c, attribute: v }), hass, eid, 'attribute', syncCtx, attributeCaption(scope))}
        ${renderNumberField(t('card-editor.bar-editor.min'), c.min, (v) => onChange({ ...c, min: v }), undefined, 'min', syncCtx)}
        ${renderNumberField(t('card-editor.bar-editor.max'), c.max, (v) => onChange({ ...c, max: v }), undefined, 'max', syncCtx)}
        ${renderUnitField(t('card-editor.bar-editor.bar-height'), c.bar_height, (v) => onChange({ ...c, bar_height: v || undefined }), 'bar_height', syncCtx, '8')}
        ${renderColorField(t('card-editor.bar-editor.bar-colour'), c.bar_color, (v) => onChange({ ...c, bar_color: v }), 'bar_color', syncCtx, '', '', paint)}
        ${renderColorField(t('card-editor.bar-editor.bar-background'), c.bar_background, (v) =>
          onChange({ ...c, bar_background: v }), 'bar_background', syncCtx, '', '', paint)}
        ${renderColorRangesField(t('card-editor.bar-editor.colour-ranges'), c.severity, (v) => onChange({ ...c, severity: v }), {
          min: c.min ?? 0, max: c.max ?? 100, propertyName: 'severity', syncCtx, entity: paint,
          help: t('card-editor.bar-editor.the-bar-takes-the-colour-of-the-highest'),
        })}
        ${renderToggleField(t('card-editor.bar-editor.show-value'), c.show_value !== false, (v) => onChange({ ...c, show_value: v }), 'show_value', syncCtx)}
        ${c.show_value !== false
          ? renderNumberFormatFields(c, (p) => onChange(Object.fromEntries(Object.entries({ ...c, ...p }).filter(([, v]) => v !== undefined)) as BarModuleConfig), syncCtx)
          : nothing}
        ${renderSelectField(
          t('card-editor.bar-editor.direction'),
          c.direction,
          [
            { label: t('card-editor.bar-editor.horizontal'), value: 'horizontal' },
            { label: t('card-editor.bar-editor.vertical'), value: 'vertical' },
          ],
          (v) => onChange({ ...c, direction: v as BarModuleConfig['direction'] }), 'direction', syncCtx)}
        ${barOptions(c, onChange, syncCtx)}
        ${renderPartsField(c, onChange)}
        <mc-design-look-host .config=${c} .hass=${hass} .template=${template} .entity=${eid} .onChange=${(next: typeof c) => onChange(next)}></mc-design-look-host>
      </div>
    `;
  },
};
