import type { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import type { ButtonState } from '../../types';
import { CardPreview, type CardElement } from '../common/card-preview';

// A button on a card: in one state that does not change, or free to be tried.

export const BUTTON_PREVIEW_TAG = 'mc-design-button-preview';
export const BUTTON_ENTITY = 'light.magic_card_design_studio';

export class ButtonPreview extends CardPreview {
  /** The state to stay in; without one the button follows its entity and taps. */
  @property({ attribute: false }) buttonState?: ButtonState;

  constructor() {
    super();
    this.selectable('button');
  }

  protected willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const card = this._card as (CardElement & { buttonState?: ButtonState; requestUpdate(): void }) | undefined;
    if (!card || card.buttonState === this.buttonState) return;
    card.buttonState = this.buttonState;
    card.requestUpdate();
  }
}
