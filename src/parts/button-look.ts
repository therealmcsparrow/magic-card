import { css, html, TemplateResult } from 'lit';
import type { ButtonModuleConfig, HomeAssistant } from '../types';
import { displayText } from '../utils/display-text';
import { formatEntityValue } from '../utils/entity-value';

/** What the extra settings of a button add to its drawing. */
export interface ButtonLook {
  press?: string;
  /** The second line, drawn under the label. */
  line?: TemplateResult;
}

export function buttonLook(c: ButtonModuleConfig, hass: HomeAssistant | undefined): ButtonLook {
  const o = c.button_options ?? {};
  const press = ['shrink', 'sink', 'glow'].find((p) => p === o.press);
  if (o.second_line !== true) return { press };
  const id = c.second_entity || c.entity;
  const entity = id && hass ? hass.states[id] : undefined;
  const words = o.second_text
    ? displayText(o.second_text, id)
    : entity
      ? formatEntityValue(hass, entity, o.second_attribute || undefined, c).text
      : '';
  return { press, line: words ? html`<span class="mc-button-second">${words}</span>` : undefined };
}

export const buttonLookStyles = css`
  .mc-button-second {
    display: block;
    font-size: 0.8em;
    font-weight: normal;
    opacity: 0.75;
  }
  .mc-button-inner[data-press] {
    transition: transform 0.1s, box-shadow 0.1s, filter 0.1s;
  }
  .mc-button:active > [data-press='shrink'] {
    transform: scale(0.95);
  }
  .mc-button:active > [data-press='sink'] {
    transform: translateY(2px);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35);
  }
  .mc-button:active > [data-press='glow'] {
    box-shadow: 0 0 12px var(--primary-color, #03a9f4);
  }
  @media (prefers-reduced-motion: reduce) {
    .mc-button-inner[data-press] {
      transition: none;
    }
    .mc-button:active > [data-press='shrink'],
    .mc-button:active > [data-press='sink'] {
      transform: none;
      filter: brightness(0.85);
    }
  }
`;
