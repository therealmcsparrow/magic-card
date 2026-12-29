import { html } from 'lit';
import type { ModuleEditor } from '../../../contracts/module-editor';
import { LINE_SHAPE_LIMITS } from '../../../contracts/parts';
import type { LineShape, SeparatorModuleConfig } from '../../../types';
import { renderUnitField, renderSelectField, renderColorField, renderNumberField, renderToggleField } from '../../../utils/form-utils';
import { entityFor, buildSyncContext } from '../base-editor';
import { t } from '../../i18n';
import { entityOption } from '../../entity-colour-field';
import { renderPartsField } from '../../components/parts-field';
import '../../components/design-look-host';

/** The settings of `line_shape`; an empty one is removed. */
function lineShapeFields(c: SeparatorModuleConfig, onChange: (next: SeparatorModuleConfig) => void, syncCtx: ReturnType<typeof buildSyncContext>) {
  const s = c.line_shape ?? {};
  const set = (patch: LineShape): void => {
    const next = Object.fromEntries(Object.entries({ ...s, ...patch }).filter(([, v]) => v !== undefined));
    const rest = { ...c };
    delete rest.line_shape;
    onChange(Object.keys(next).length ? { ...rest, line_shape: next } : rest);
  };
  const num = (key: 'length' | 'dash' | 'gap', label: string) =>
    renderNumberField(label, s[key], (v) => set({ [key]: Number.isFinite(v) ? v : undefined }), { min: LINE_SHAPE_LIMITS[key][0], max: LINE_SHAPE_LIMITS[key][1], optional: true }, 'line_shape', syncCtx);
  return html`
    ${num('length', t('card-editor.separator-editor.length'))}
    ${renderSelectField(t('card-editor.separator-editor.align'), s.align ?? 'center', [
      { label: t('card-editor.separator-editor.start'), value: 'start' },
      { label: t('card-editor.separator-editor.center'), value: 'center' },
      { label: t('card-editor.separator-editor.end'), value: 'end' },
    ], (v) => set({ align: v === 'center' ? undefined : (v as LineShape['align']) }), 'line_shape', syncCtx)}
    ${num('dash', t('card-editor.separator-editor.dash'))}
    ${num('gap', t('card-editor.separator-editor.gap'))}
    ${renderToggleField(t('card-editor.separator-editor.round'), !!s.round, (v) => set({ round: v || undefined }), 'line_shape', syncCtx)}
    ${renderToggleField(t('card-editor.separator-editor.double'), !!s.double, (v) => set({ double: v || undefined }), 'line_shape', syncCtx)}
  `;
}

export const separatorEditor: ModuleEditor = {
  type: 'separator',
  tabs: ['general', 'conditions', 'design'],
  general(config, hass, onChange, template, scope) {
    const syncCtx = buildSyncContext(config, template);
    const c = config as SeparatorModuleConfig;
    return html`
      <div class="mc-tab-content">
        ${renderSelectField(t('card-editor.separator-editor.direction'), c.direction, [
          { label: t('card-editor.separator-editor.horizontal'), value: 'horizontal' },
          { label: t('card-editor.separator-editor.vertical'), value: 'vertical' },
        ], (v) => onChange({ ...c, direction: v as 'horizontal' | 'vertical' }), 'direction', syncCtx)}
        ${renderSelectField(t('card-editor.separator-editor.style'), c.separator_style, [
          { label: t('card-editor.separator-editor.solid'), value: 'solid' },
          { label: t('card-editor.separator-editor.dashed'), value: 'dashed' },
          { label: t('card-editor.separator-editor.dotted'), value: 'dotted' },
          { label: t('card-editor.separator-editor.none'), value: 'none' },
        ], (v) => onChange({ ...c, separator_style: v as SeparatorModuleConfig['separator_style'] }), 'separator_style', syncCtx)}
        ${renderColorField(t('card-editor.separator-editor.colour'), c.separator_color, (v) => onChange({ ...c, separator_color: v }), 'separator_color', syncCtx, '', '', entityOption({ ...c, entity: entityFor(c, scope) }, hass))}
        ${renderUnitField(t('card-editor.separator-editor.width'), c.separator_width, (v) => onChange({ ...c, separator_width: v || undefined }), 'separator_width', syncCtx, '1')}
        ${lineShapeFields(c, onChange, syncCtx)}
        ${renderPartsField(c, onChange)}
        <mc-design-look-host .config=${c} .hass=${hass} .template=${template} .entity=${entityFor(c, scope)} .onChange=${(next: typeof c) => onChange(next)}></mc-design-look-host>
      </div>
    `;
  },
};
