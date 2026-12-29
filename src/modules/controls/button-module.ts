import { html, TemplateResult, nothing } from 'lit';
import { BaseMagicModule } from '../base-module';
import { MagicModuleMetadata } from '../module-types';
import { CardModule, HomeAssistant, ButtonModuleConfig } from '../../types';
import { ModuleRegistry } from '../module-registry';
import { generateId } from '../../utils/id-generator';
import { entityStateColor } from '../../utils/entity-color';
import { renderIcon } from '../../icons/render-icon';
import { stateIcon } from '../../utils/entity-icon';
import { formatEntityValue } from '../../utils/entity-value';
import { displayString, displayText } from '../../utils/display-text';
import { t } from '../../card/i18n';
import { lm } from '../../i18n/labels/mark';
import { truncates } from '../../utils/button-parts';
import { safeColor } from '../../utils/safe-css';
import { lazyChunks } from '../../utils/lazy-chunks';
import type { PartsModule } from '../../card/parts-seam';

class ButtonModule extends BaseMagicModule {
  readonly metadata: MagicModuleMetadata = {
    type: 'button',
    name: lm('labels.button-module.button'),
    description: lm('labels.button-module.interactive-button-with-icon-label-and'),
    category: 'controls',
    icon: 'mdi:gesture-tap',
  };

  createDefault(): ButtonModuleConfig {
    return {
      id: generateId('button'),
      type: 'button',
      label: 'Button',
      icon: 'mdi:power',
      show_state: false,
      button_style: 'default',
    };
  }

  renderPreview(config: CardModule, hass?: HomeAssistant): TemplateResult {
    const c = config as ButtonModuleConfig;
    const entity = c.entity && hass ? hass.states[c.entity] : undefined;
    // the attribute (formatted by HA, with its unit) or the state
    const state = entity && c.show_state ? formatEntityValue(hass, entity, c.attribute || undefined, c).text : undefined;
    const raw = c.label || t('card.button-module.button');
    const isIconOnly = c.button_style === 'icon-only';
    const icon = c.icon || '';
    const iconFx = { hass, className: 'mc-anim-icon', part: 'icon', fx: c.icon_fx, iconOn: c.icon_on, iconOff: c.icon_off, svg: c.svg, fallbackIcon: 'mdi:gesture-tap' };
    const iconEl = c.use_entity_icon && c.entity
      ? renderIcon({ ...iconFx, icon: icon || 'mdi:gesture-tap', entity: c.entity, useEntityIcon: true })
      : // No `icon`: only the state icon for the current side, else nothing (not an empty <ha-icon>).
        icon || stateIcon(hass, c.entity, c.icon_on, c.icon_off)
        ? renderIcon({ ...iconFx, icon, entity: c.entity })
        : nothing;
    // use_entity_color > icon_color > the button's own colour (inherited)
    const iconColor = (c.use_entity_color && entityStateColor(entity)) || safeColor(c.icon_color);

    const more = c.button_options && (lazyChunks.parts.module() as PartsModule | undefined)?.buttonLook(c, hass);

    // The wrapper is the interactive element (role button, actions, focus); the inner button is its look.
    return html`
      <div class="mc-module mc-button mc-button--${c.button_style || 'default'}">
        <button
          type="button"
          tabindex="-1"
          class="mc-button-inner mc-button-inner--${c.button_style || 'default'} ${isIconOnly ? 'mc-button-inner--icon-only' : ''}"
          data-press=${more?.press ?? nothing}
          title=${isIconOnly || truncates(c.design) ? displayString(raw, c.entity) : nothing}
        >
          ${iconColor && iconEl !== nothing ? html`<span class="mc-button-icon" style="color: ${iconColor}">${iconEl}</span>` : iconEl}
          ${!isIconOnly ? html`<span data-mc-part="name">${displayText(raw, c.entity)}${more?.line ?? nothing}</span>` : nothing}
          ${state
            ? html`<span class="mc-button-state" data-mc-part="state">${state}</span>`
            : nothing}
        </button>
      </div>
    `;
  }
}

ModuleRegistry.register(new ButtonModule());
