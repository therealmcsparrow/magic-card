import { html, nothing } from 'lit';
import type { ModuleEditor } from '../../../contracts/module-editor';
import type { ButtonModuleConfig, CardModule, HomeAssistant } from '../../../types';
import {
  renderTextField,
  renderToggleField,
  renderAttributeField,
  renderSegField,
  renderIconField,
  renderColorField,
  renderSelectField,
  renderEntityField,
} from '../../../utils/form-utils';
import { defaultButtonActions } from '../../../utils/entity-control';
import { entityIcon } from '../../../utils/entity-icon';
import { renderIconFxEditor } from '../../components/icon-fx-editor';
import { renderNumberFormatFields } from '../../components/number-format-fields';
import { entityFor, buildSyncContext } from '../base-editor';
import { renderPartsField } from '../../components/parts-field';
import { t } from '../../i18n';
import { colourSync, entityOption, pickColour, shownColour } from '../../entity-colour-field';
import { jinjaHelp } from '../../components/jinja-hint';
import { skipField } from '../../../utils/modified-only';
import '../../components/button-states-editor';
import '../../components/design-look-host';
import type { ButtonOptions } from '../../../types';
import { attributeCaption, renderEntitySourceField, withEntityKey } from '../../components/entity-source';

/**
 * The first entity picked for a new button (no entity, no actions yet) writes default actions into the config,
 * like HA's button card; existing buttons keep their (possibly empty) actions.
 */
function withEntity(config: CardModule, entity: string | undefined, current: string | undefined): CardModule {
  const c = config as ButtonModuleConfig;
  const isNew = !current && c.actions === undefined;
  return isNew && entity && entity !== 'none' ? { ...c, entity, actions: defaultButtonActions(entity) } : withEntityKey(c, entity);
}

/** Press effect and the second line under the label. */
function renderOptions(c: ButtonModuleConfig, onChange: (next: ButtonModuleConfig) => void, hass: HomeAssistant | undefined, syncCtx: ReturnType<typeof buildSyncContext>) {
  const o = c.button_options ?? {};
  const set = (patch: Partial<ButtonOptions>): void => {
    const next = Object.fromEntries(Object.entries({ ...o, ...patch }).filter(([, v]) => v !== undefined && v !== ''));
    onChange({ ...c, button_options: Object.keys(next).length ? next : undefined });
  };
  const entity = c.second_entity || c.entity;
  return html`
    ${renderSelectField(
      t('card-editor.button-editor.press'),
      o.press ?? '',
      [
        { label: t('card-editor.button-editor.press-none'), value: '' },
        { label: t('card-editor.button-editor.press-shrink'), value: 'shrink' },
        { label: t('card-editor.button-editor.press-sink'), value: 'sink' },
        { label: t('card-editor.button-editor.press-glow'), value: 'glow' },
      ],
      (v) => set({ press: (v || undefined) as ButtonOptions['press'] }),
      'button_options',
      syncCtx,
    )}
    ${c.button_style === 'icon-only'
      ? nothing
      : html`
          ${renderToggleField(t('card-editor.button-editor.second-line'), o.second_line === true, (v) => set({ second_line: v || undefined }), 'button_options', syncCtx, t('card-editor.button-editor.second-line-help'))}
          ${o.second_line
            ? html`
                ${renderEntityField(t('card-editor.button-editor.second-entity'), c.second_entity, (v) => onChange({ ...c, second_entity: v || undefined }), hass, undefined, 'second_entity', syncCtx)}
                ${renderTextField(t('card-editor.button-editor.second-text'), o.second_text, (v) => set({ second_text: v || undefined }), 'button_options', syncCtx, { help: jinjaHelp() })}
                ${renderAttributeField(t('card-editor.button-editor.second-attribute'), o.second_attribute, (v) => set({ second_attribute: v || undefined }), hass, entity, 'button_options', syncCtx)}
              `
            : nothing}
        `}
  `;
}

export const buttonEditor: ModuleEditor = {
  type: 'button',
  entityField: true,
  general(config, hass, onChange, template, scope) {
    const syncCtx = buildSyncContext(config, template);
    const c = config as ButtonModuleConfig;
    const eid = entityFor(c, scope);
    const at = { ...c, entity: eid };
    return html`
      <div class="mc-tab-content">
        ${renderEntitySourceField(t('card-editor.button-editor.entity'), c, onChange, hass, scope, { syncCtx, write: (m, e) => withEntity(m, e, eid) })}
        ${renderTextField(t('card-editor.button-editor.label'), c.label, (v) => onChange({ ...c, label: v }), 'label', syncCtx, { help: jinjaHelp() })}
        ${eid
          ? renderToggleField(t('card-editor.button-editor.use-entity-icon'), c.use_entity_icon, (v) => onChange({ ...c, use_entity_icon: v }), 'use_entity_icon', syncCtx)
          : nothing}
        ${!(c.use_entity_icon && eid) && c.icon !== 'svg'
          ? renderIconField(t('card-editor.button-editor.icon'), c.icon, (v) => onChange({ ...c, icon: v }), hass, 'icon', syncCtx, { module: c, onModule: onChange })
          : nothing}
        ${renderIconFxEditor(c, hass, onChange, {
          entity: eid,
          icon: c.use_entity_icon && eid ? entityIcon(hass, eid) || c.icon || 'mdi:gesture-tap' : c.icon,
          allowSvg: !(c.use_entity_icon && eid),
          allowStateIcons: !!eid,
          syncCtx,
        })}
        ${renderColorField(t('card-editor.button-editor.icon-colour'), shownColour(at, 'icon_color'), (v) => onChange(pickColour(c, 'icon_color', v, !!template, eid)), 'icon_color', colourSync(syncCtx, c.type, 'icon_color'), '', '', entityOption(at, hass))}
        ${renderSegField(
          t('card-editor.button-editor.button-style'),
          c.button_style,
          [
            { label: t('card-editor.button-editor.default'), value: 'default' },
            { label: t('card-editor.button-editor.outline'), value: 'outline' },
            { label: t('card-editor.button-editor.flat'), value: 'flat' },
            { label: t('card-editor.button-editor.icon-only'), value: 'icon-only' },
          ],
          (v) => onChange({ ...c, button_style: v as ButtonModuleConfig['button_style'] }),
          'button_style',
          syncCtx,
        )}
        ${renderToggleField(
          t('card-editor.button-editor.show-state'),
          c.show_state,
          (v) => onChange({ ...c, show_state: v }),
          'show_state',
          syncCtx,
          t("card-editor.button-editor.shows-the-entity-s-state-or-the"),
        )}
        ${c.show_state
          ? renderAttributeField(t('card-editor.button-editor.attribute'), c.attribute, (v) => onChange({ ...c, attribute: v || undefined }), hass, eid, 'attribute', syncCtx, attributeCaption(scope))
          : nothing}
        ${c.show_state
          ? renderNumberFormatFields(c, (p) => onChange(Object.fromEntries(Object.entries({ ...c, ...p }).filter(([, v]) => v !== undefined)) as ButtonModuleConfig), syncCtx)
          : nothing}
        ${renderOptions(c, onChange, hass, syncCtx)}
        ${skipField(t('card-editor.button-states.look-per-state'), c.states ?? c.feedback)
          ? nothing
          : html`<mc-button-states-editor .config=${c} .hass=${hass} .entity=${eid} .syncCtx=${syncCtx} .onChange=${(next: ButtonModuleConfig) => onChange(next)}></mc-button-states-editor>`}
        ${renderPartsField(c, onChange)}
        <mc-design-look-host .config=${c} .hass=${hass} .template=${template} .entity=${eid} .onChange=${(next: CardModule) => onChange(next)}></mc-design-look-host>
      </div>
    `;
  },
};
