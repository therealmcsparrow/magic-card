import type { SavedSlider, SavedSliderInput } from './mcu-library';

/** Contract: slider builder. Version 1.0.0. A full-screen editor for a saved slider, shipped with Magic Card Utils as its own
 * file. It needs magic-card.js on the page: the colour, icon and shape fields come with window.MagicCard.loadEditor().
 * The element covers the page while it is connected and removes nothing itself: the host takes it away on `mc-slider-close`. */

export const SLIDER_BUILDER_CONTRACT = '1.0.0';
export const SLIDER_BUILDER_CONTRACT_REVISION = 1;
export const SLIDER_BUILDER_FILE = 'magic-card-slider-builder.js';
export const SLIDER_BUILDER_TAG = 'magic-card-slider-builder';

export interface SliderBuilderBackend {
  /**
   * Stores the slider and gives back what was stored. `baseUpdatedAt` is the `updated_at` the work started from; it is
   * left out for a new slider and for a copy. A failure rejects with a `code` (LibraryErrorCode) or a `problem`
   * (SliderLibraryError); the builder keeps the work and says why.
   */
  save(input: SavedSliderInput, baseUpdatedAt?: string): Promise<SavedSlider>;
  /** Lets the user choose a saved image: its SVG text, or undefined when they chose none. */
  pickImage(): Promise<string | undefined>;
}

export interface SliderBuilderElement extends HTMLElement {
  hass?: unknown;
  /** The slider to edit; without it the builder starts empty. A new value is ignored while there are unsaved changes. */
  slider?: SavedSlider;
  backend?: SliderBuilderBackend;
}

/** detail of `mc-slider-saved` (bubbles, composed). `mc-slider-close` has no detail: the user is done, or gave up the changes. */
export interface SliderSavedDetail {
  slider: SavedSlider;
}
export const SLIDER_SAVED_EVENT = 'mc-slider-saved';
export const SLIDER_CLOSE_EVENT = 'mc-slider-close';
