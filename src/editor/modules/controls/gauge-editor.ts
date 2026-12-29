import { gaugeLayout } from '../../../modules/controls/gauge-arc';
import { html, nothing } from 'lit';
import type { ModuleEditor } from '../../../contracts/module-editor';
import type { CardModule, GaugeModuleConfig } from '../../../types';
import {
  renderToggleField,
  renderAttributeField,
  renderSelectField,
  renderSegField,
  renderNumberField,
  renderColorField,
  renderFieldHint,
} from '../../../utils/form-utils';
import { renderNumberFormatFields } from '../../components/number-format-fields';
import { renderColorRangesField } from '../../components/color-ranges-field';
import { entityFor, buildSyncContext } from '../base-editor';
import { renderPartsField } from '../../components/parts-field';
import { t } from '../../i18n';
import { entityOption } from '../../entity-colour-field';
import { attributeCaption, renderEntitySourceField } from '../../components/entity-source';

/** Keys of the Look group; the group opens by itself when one is set. */
const LOOK_KEYS = ['size', 'thickness', 'track_color', 'range_style', 'needle_style', 'needle_color', 'show_min_max', 'ticks', 'value_size', 'value_range_color', 'start_angle', 'end_angle', 'cap', 'range_gap', 'minor_ticks', 'value_position'] as const;

export const gaugeEditor: ModuleEditor = {
  type: 'gauge',
  entityField: true,
  general(config, hass, onChange, template, scope) {
    const syncCtx = buildSyncContext(config, template);
    const c = config as GaugeModuleConfig;
    const eid = entityFor(c, scope);
    const paint = entityOption({ ...c, entity: eid }, hass);
    const full = gaugeLayout(c).arc.sweep >= 360;
    const half = c.gauge_style !== 'full' && c.gauge_style !== 'three-quarter';
    // A cleared number field removes its key, so the gauge falls back to its default.
    const num = (key: 'size' | 'thickness' | 'ticks' | 'value_size' | 'start_angle' | 'end_angle' | 'range_gap' | 'minor_ticks') => (v: number) => onChange({ ...c, [key]: Number.isFinite(v) ? v : undefined });
    const lookSet = LOOK_KEYS.some((k) => c[k] !== undefined);
    return html`
      <div class="mc-tab-content">
        ${renderEntitySourceField(t('card-editor.gauge-editor.entity'), c, onChange, hass, scope, { syncCtx })}
        ${renderAttributeField(t('card-editor.gauge-editor.attribute'), c.attribute, (v) => onChange({ ...c, attribute: v }), hass, eid, 'attribute', syncCtx, attributeCaption(scope))}
        ${renderNumberField(t('card-editor.gauge-editor.min'), c.min, (v) => onChange({ ...c, min: v }), undefined, 'min', syncCtx)}
        ${renderNumberField(t('card-editor.gauge-editor.max'), c.max, (v) => onChange({ ...c, max: v }), undefined, 'max', syncCtx)}
        ${renderToggleField(t('card-editor.gauge-editor.interactive'), c.interactive === true, (v) => onChange({ ...c, interactive: v || undefined }), 'interactive', syncCtx)}
        ${renderFieldHint(t('card-editor.gauge-editor.drag-along-the-arc-or-use-the'))}
        ${c.interactive === true
          ? html`
              ${renderToggleField(t('card-editor.gauge-editor.update-while-dragging'), c.live === true, (v) => onChange({ ...c, live: v || undefined }), 'live', syncCtx)}
              ${renderNumberField(t('card-editor.gauge-editor.step'), c.step, (v) => onChange({ ...c, step: v > 0 ? v : undefined }), { min: 0, optional: true, placeholder: t('card-editor.number-format.automatic') }, 'step', syncCtx)}
            `
          : nothing}
        ${renderSelectField(
          t('card-editor.gauge-editor.gauge-style'),
          (c.gauge_style as string) === 'quarter' ? 'half' : c.gauge_style,
          [
            { label: t('card-editor.gauge-editor.half-semicircle'), value: 'half' },
            { label: t('card-editor.gauge-editor.full-circle'), value: 'full' },
            { label: t('card-editor.gauge-editor.three-quarter'), value: 'three-quarter' },
          ],
          (v) => onChange({ ...c, gauge_style: v as GaugeModuleConfig['gauge_style'] }),
          'gauge_style',
          syncCtx,
        )}
        ${renderToggleField(t('card-editor.gauge-editor.show-needle'), c.needle !== false, (v) => onChange({ ...c, needle: v }), 'needle', syncCtx)}
        ${renderToggleField(t('card-editor.gauge-editor.show-name'), c.show_name !== false, (v) => onChange({ ...c, show_name: v }), 'show_name', syncCtx)}
        ${renderToggleField(t('card-editor.gauge-editor.show-unit'), c.show_unit !== false, (v) => onChange({ ...c, show_unit: v }), 'show_unit', syncCtx)}
        ${renderNumberFormatFields(c, (patch) => onChange({ ...c, ...patch }), syncCtx, { unit: false })}
        ${renderColorRangesField(t('card-editor.gauge-editor.colour-ranges'), c.severity, (v) => onChange({ ...c, severity: v }), {
          min: c.min ?? 0, max: c.max ?? 100, propertyName: 'severity', syncCtx, entity: paint,
          help: t('card-editor.gauge-editor.the-arc-takes-the-colour-of-the-highest'),
        })}
        <mc-ui-disclosure level="5" .heading=${t('card-editor.gauge-editor.look')} .open=${lookSet}>
          <div class="mc-tab-content">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;">
              ${renderNumberField(t('card-editor.gauge-editor.size'), c.size, num('size'), { min: 40, max: 600, optional: true, placeholder: half ? '140' : '120' }, 'size', syncCtx)}
              ${renderNumberField(t('card-editor.gauge-editor.arc-thickness'), c.thickness, num('thickness'), { min: 2, max: 20, optional: true, placeholder: '8' }, 'thickness', syncCtx)}
            </div>
            ${renderFieldHint(t('card-editor.gauge-editor.size-is-the-width-in-pixels-thickness'))}
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;">
              ${renderNumberField(t('card-editor.gauge-editor.start-angle'), c.start_angle, num('start_angle'), { min: -360, max: 360, optional: true, placeholder: t('card-editor.number-format.automatic') }, 'start_angle', syncCtx)}
              ${renderNumberField(t('card-editor.gauge-editor.end-angle'), c.end_angle, num('end_angle'), { min: -360, max: 360, optional: true, placeholder: t('card-editor.number-format.automatic') }, 'end_angle', syncCtx)}
            </div>
            ${renderFieldHint(t('card-editor.gauge-editor.angles-help'))}
            ${renderSegField(
              t('card-editor.gauge-editor.ends'),
              c.cap,
              [
                { label: t('card-editor.gauge-editor.round'), value: 'round' },
                { label: t('card-editor.gauge-editor.flat'), value: 'flat' },
              ],
              (v) => onChange({ ...c, cap: v as GaugeModuleConfig['cap'] }),
              'cap',
              syncCtx,
            )}
            ${c.range_style === 'segments'
              ? renderNumberField(t('card-editor.gauge-editor.range-gap'), c.range_gap, num('range_gap'), { min: 0, max: 20, optional: true, placeholder: '0' }, 'range_gap', syncCtx)
              : nothing}
            ${(c.ticks ?? 0) > 0
              ? renderNumberField(t('card-editor.gauge-editor.minor-ticks'), c.minor_ticks, num('minor_ticks'), { min: 0, max: 10, optional: true, placeholder: t('card-editor.number-format.off') }, 'minor_ticks', syncCtx)
              : nothing}
            ${renderSelectField(
              t('card-editor.gauge-editor.value-position'),
              c.value_position ?? '',
              [
                { label: t('card-editor.number-format.automatic'), value: '' },
                { label: t('card-editor.gauge-editor.value-center'), value: 'center' },
                { label: t('card-editor.gauge-editor.value-below'), value: 'below' },
                { label: t('card-editor.gauge-editor.value-above'), value: 'above' },
                { label: t('card-editor.gauge-editor.value-hidden'), value: 'hidden' },
              ],
              (v) => onChange({ ...c, value_position: (v || undefined) as GaugeModuleConfig['value_position'] }),
              'value_position',
              syncCtx,
            )}
            ${renderColorField(t('card-editor.gauge-editor.track-colour'), c.track_color, (v) => onChange({ ...c, track_color: v || undefined }), 'track_color', syncCtx, '', '', paint)}
            ${renderSegField(
              t('card-editor.gauge-editor.colour-ranges-show-as'),
              c.range_style,
              [
                { label: t('card-editor.gauge-editor.one-colour'), value: 'solid' },
                { label: t('card-editor.gauge-editor.segments'), value: 'segments' },
                { label: t('card-editor.gauge-editor.gradient'), value: 'gradient' },
              ],
              (v) => onChange({ ...c, range_style: v === 'solid' ? undefined : (v as GaugeModuleConfig['range_style']) }),
              'range_style',
              syncCtx,
            )}
            ${c.needle !== false
              ? html`
                  ${renderSegField(
                    t('card-editor.gauge-editor.needle-style'),
                    c.needle_style,
                    [
                      { label: t('card-editor.gauge-editor.line'), value: 'line' },
                      { label: t('card-editor.gauge-editor.pointer'), value: 'pointer' },
                      { label: t('card-editor.gauge-editor.dot'), value: 'dot' },
                    ],
                    (v) => onChange({ ...c, needle_style: v === 'line' ? undefined : (v as GaugeModuleConfig['needle_style']) }),
                    'needle_style',
                    syncCtx,
                  )}
                  ${renderColorField(t('card-editor.gauge-editor.needle-colour'), c.needle_color, (v) => onChange({ ...c, needle_color: v || undefined }), 'needle_color', syncCtx, '', '', paint)}
                `
              : nothing}
            ${full
              ? nothing
              : renderToggleField(t('card-editor.gauge-editor.show-min-and-max'), c.show_min_max ?? half, (v) => onChange({ ...c, show_min_max: v }), 'show_min_max', syncCtx)}
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;">
              ${renderNumberField(t('card-editor.gauge-editor.tick-marks'), c.ticks, num('ticks'), { min: 0, max: 40, optional: true, placeholder: t('card-editor.number-format.off') }, 'ticks', syncCtx)}
              ${renderNumberField(t('card-editor.gauge-editor.value-size'), c.value_size, num('value_size'), { min: 6, max: 40, optional: true, placeholder: t('card-editor.number-format.automatic') }, 'value_size', syncCtx)}
            </div>
            ${renderToggleField(t('card-editor.gauge-editor.value-in-range-colour'), !!c.value_range_color, (v) => onChange({ ...c, value_range_color: v || undefined }), 'value_range_color', syncCtx)}
          </div>
        </mc-ui-disclosure>
        ${renderPartsField(c, onChange)}
        <mc-design-look-host .config=${c} .hass=${hass} .template=${template} .entity=${eid} .onChange=${(next: CardModule) => onChange(next)}></mc-design-look-host>
      </div>
    `;
  },
};
