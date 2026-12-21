import { html, TemplateResult } from 'lit';
import { BaseMagicModule } from '../base-module';
import { MagicModuleMetadata } from '../module-types';
import { CardModule, HassEntity, HomeAssistant, TextModuleConfig } from '../../types';
import { ModuleRegistry } from '../module-registry';
import { generateId } from '../../utils/id-generator';
import { timerCountdown } from '../../utils/timer';
import { countdown } from '../../utils/timer-countdown';
import { formatEntityValue } from '../../utils/entity-value';
import { displayText } from '../../utils/display-text';
import { t } from '../../card/i18n';
import { lm } from '../../i18n/labels/mark';

function entityName(hass: HomeAssistant, stateObj: HassEntity): string {
  const fmt = (hass as { formatEntityName?: (s: HassEntity) => string | undefined }).formatEntityName;
  const name = fmt?.(stateObj) || stateObj.attributes.friendly_name;
  return typeof name === 'string' && name ? name : stateObj.entity_id;
}

class TextModule extends BaseMagicModule {
  readonly metadata: MagicModuleMetadata = {
    type: 'text',
    name: lm('labels.text-module.text'),
    description: lm('labels.text-module.display-static-or-template-text'),
    category: 'content',
    icon: 'mdi:format-text',
  };

  createDefault(): TextModuleConfig {
    return {
      id: generateId('text'),
      type: 'text',
      text: 'Hello World',
    };
  }

  renderPreview(config: CardModule, hass?: HomeAssistant): TemplateResult {
    const textConfig = config as TextModuleConfig;
    if (textConfig.use_entity && textConfig.entity) {
      return html`<div class="mc-module mc-text" data-mc-part="name">${this._entityText(textConfig, hass)}</div>`;
    }
    if (textConfig.use_template) return html`<div class="mc-module mc-text" data-mc-part="name">${displayText(textConfig.text, textConfig.entity)}</div>`;
    return html`<div class="mc-module mc-text" data-mc-part="name">${textConfig.text || ''}</div>`;
  }

  /** One line: the state, the name, or "Name: state". A missing entity shows its id + "unavailable". */
  private _entityText(c: TextModuleConfig, hass?: HomeAssistant): TemplateResult | string {
    const id = c.entity!;
    const stateObj = hass?.states?.[id];
    if (!hass || !stateObj) return html`${id} <span class="mc-text-muted">${t('card.text-module.unavailable')}</span>`;
    const display = c.entity_display || 'state';
    if (display === 'name') return entityName(hass, stateObj);
    // a timer's live countdown; idle (and other entities) show the state
    if (display === 'remaining' && !c.attribute && timerCountdown(stateObj) !== undefined) return html`<span class="mc-text-countdown">${countdown(stateObj)}</span>`;
    const state = formatEntityValue(hass, stateObj, c.attribute || undefined, c).text;
    return display === 'name_state' ? `${entityName(hass, stateObj)}: ${state}` : state;
  }


  hints(config: CardModule): string[] {
    const textConfig = config as TextModuleConfig;
    if (textConfig.use_entity) return textConfig.entity ? [] : [t('card.text-module.entity-is-required')];
    if (textConfig.text) return [];
    return [textConfig.use_template ? t('card.text-module.template-is-required') : t('card.text-module.text-content-is-required')];
  }
}

ModuleRegistry.register(new TextModule());
