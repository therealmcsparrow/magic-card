import { html, nothing } from 'lit';
import type { ModuleEditor } from '../../../contracts/module-editor';
import type { SliderModuleConfig } from '../../../types';
import {
  renderToggleField,
    renderSelectField,
  renderAttributeField,
  renderNumberField,
  renderColorField,
  renderFieldHint,
  renderEntityField,
} from '../../../utils/form-utils';
import { numericControl } from '../../../utils/entity-control';
import { entityFor, buildSyncContext } from '../base-editor';
import { renderPartsField } from '../../components/parts-field';
import { t } from '../../i18n';
import { colourSync, entityOption, pickColour, shownColour } from '../../entity-colour-field';
import { attributeCaption, renderEntitySourceField } from '../../components/entity-source';
import { renderNumberFormatFields } from '../../components/number-format-fields';
import { renderColorRangesField } from '../../components/color-ranges-field';
import '../../components/slider-look-host';

const optional = (v: number) => (Number.isFinite(v) ? v : undefined);

export const sliderEditor: ModuleEditor = {
  type: 'slider',
  entityField: true,
  general(config, hass, onChange, template, scope) {
    const syncCtx = buildSyncContext(config, template);
    const c = config as SliderModuleConfig;
    const eid = entityFor(c, scope);
    const stateObj = eid ? hass?.states[eid] : undefined;
    const at = { ...c, entity: eid };
    const paint = { ...entityOption(at, hass), attributes: stateObj?.attributes ?? {} };
    const own = stateObj ? numericControl(hass, stateObj, c.attribute) : undefined;
    return html`
      <div class="mc-tab-content">
        ${renderEntitySourceField(t('card-editor.slider-editor.entity'), c, onChange, hass, scope, { syncCtx })}
        ${renderAttributeField(t('card-editor.slider-editor.attribute'), c.attribute, (v) => onChange({ ...c, attribute: v || undefined }), hass, eid, 'attribute', syncCtx, attributeCaption(scope))}
        ${stateObj && own?.readOnly
          ? renderFieldHint(t('card-editor.slider-editor.this-value-can-only-be-shown-the-entity'))
          : nothing}
        ${renderToggleField(t('card-editor.slider-editor.two-handles'), c.range === true, (v) => onChange({ ...c, range: v || undefined }), 'range', syncCtx)}
        ${c.range === true
          ? html`
              ${renderEntityField(t('card-editor.slider-editor.upper-entity'), c.entity_high, (v) => onChange({ ...c, entity_high: v || undefined }), hass, undefined, 'entity_high', syncCtx)}
              ${renderFieldHint(t('card-editor.slider-editor.upper-entity-help'))}
              ${renderNumberField(t('card-editor.slider-editor.least-distance'), c.range_gap, (v) => onChange({ ...c, range_gap: optional(v) }), { optional: true, min: 0, placeholder: '0' }, 'range_gap', syncCtx)}
            `
          : nothing}
        ${renderNumberField(t('card-editor.slider-editor.min'), c.min, (v) => onChange({ ...c, min: optional(v) }), { optional: true, placeholder: own ? String(own.min) : '0' }, 'min', syncCtx)}
        ${renderNumberField(t('card-editor.slider-editor.max'), c.max, (v) => onChange({ ...c, max: optional(v) }), { optional: true, placeholder: own ? String(own.max) : '100' }, 'max', syncCtx)}
        ${renderNumberField(t('card-editor.slider-editor.step'), c.step, (v) => onChange({ ...c, step: optional(v) }), { optional: true, min: 0, placeholder: own ? String(own.step) : '1' }, 'step', syncCtx)}
        ${renderFieldHint(t("card-editor.slider-editor.empty-the-entity-s-own-range-and-step"))}
        ${renderToggleField(t('card-editor.slider-editor.show-value'), c.show_value !== false, (v) => onChange({ ...c, show_value: v }), 'show_value', syncCtx)}
        ${renderFieldHint(t('card-editor.slider-editor.same-as-where-in-look'))}
        ${renderNumberFormatFields(c, (patch) => onChange({ ...c, ...patch }), syncCtx)}
        ${renderSelectField(
          t('card-editor.slider-editor.direction'),
          c.direction,
          [
            { label: t('card-editor.slider-editor.horizontal'), value: 'horizontal' },
            { label: t('card-editor.slider-editor.vertical'), value: 'vertical' },
          ],
          (v) => onChange({ ...c, direction: v as SliderModuleConfig['direction'] }),
          'direction',
          syncCtx,
        )}
        ${renderColorField(t('card-editor.slider-editor.slider-colour'), shownColour(at, 'slider_color'), (v) => onChange(pickColour(c, 'slider_color', v, !!template, eid)), 'slider_color', colourSync(syncCtx, c.type, 'slider_color'), '', '', paint)}
        ${renderColorField(t('card-editor.slider-editor.track-colour'), c.track_color, (v) => onChange({ ...c, track_color: v || undefined }), 'track_color', syncCtx, '', '', paint)}
        ${renderColorRangesField(t('card-editor.slider-editor.colour-ranges'), c.severity, (v) => onChange({ ...c, severity: v }), {
          min: c.min ?? own?.min ?? 0, max: c.max ?? own?.max ?? 100, propertyName: 'severity', syncCtx, entity: paint,
          help: t('card-editor.slider-editor.colour-ranges-help'),
        })}
        ${c.severity?.length
          ? renderSelectField(
              t('card-editor.slider-editor.ranges-show-as'),
              c.range_style ?? 'solid',
              [
                { label: t('card-editor.slider-editor.ranges-solid'), value: 'solid' },
                { label: t('card-editor.slider-editor.ranges-segments'), value: 'segments' },
                { label: t('card-editor.slider-editor.ranges-gradient'), value: 'gradient' },
              ],
              (v) => onChange({ ...c, range_style: v === 'solid' ? undefined : (v as SliderModuleConfig['range_style']) }),
              'range_style',
              syncCtx,
            )
          : nothing}
        ${renderPartsField(c, onChange)}
        <mc-slider-look-host .config=${c} .hass=${hass} .template=${template} .entity=${eid} .onChange=${(next: SliderModuleConfig) => onChange(next)}></mc-slider-look-host>
      </div>
    `;
  },
};
