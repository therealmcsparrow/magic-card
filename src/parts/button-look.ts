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

let watching = false;

/** :active follows a pointer only: Enter and Space mark the button for as long as they are held. */
function watchKeys(): void {
  if (watching) return;
  watching = true;
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      // the focused element is the module's wrapper, in a card's shadow tree
      const focused = e.composedPath()[0];
      const button = focused instanceof Element ? focused.querySelector(':scope > .mc-button') : null;
      if (!focused || !button) return;
      button.setAttribute('data-key', '');
      const release = (): void => {
        button.removeAttribute('data-key');
        focused.removeEventListener('keyup', release);
        focused.removeEventListener('blur', release);
      };
      focused.addEventListener('keyup', release);
      focused.addEventListener('blur', release);
    },
    true,
  );
}

export function buttonLook(c: ButtonModuleConfig, hass: HomeAssistant | undefined): ButtonLook {
  const o = c.button_options ?? {};
  const press = ['shrink', 'sink', 'glow'].find((p) => p === o.press);
  if (press) watchKeys();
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
  .mc-button:is(:active, [data-key]) > [data-press='shrink'] {
    transform: scale(0.95);
  }
  .mc-button:is(:active, [data-key]) > [data-press='sink'] {
    transform: translateY(2px);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35);
  }
  .mc-button:is(:active, [data-key]) > [data-press='glow'] {
    box-shadow: 0 0 12px var(--primary-color, #03a9f4);
  }
  @media (prefers-reduced-motion: reduce) {
    .mc-button-inner[data-press] {
      transition: none;
    }
    .mc-button:is(:active, [data-key]) > [data-press='shrink'],
    .mc-button:is(:active, [data-key]) > [data-press='sink'] {
      transform: none;
      filter: brightness(0.85);
    }
  }
`;
