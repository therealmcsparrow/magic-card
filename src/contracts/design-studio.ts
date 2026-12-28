import type { SavedDesign, SavedDesignInput, SavedSlider, SavedSliderInput } from './mcu-library';

/** Contract: design studio. Version 1.0.0. The full-screen editor for a saved design of a slider, button or gauge, shipped
 * with Magic Card Utils as its own file. It needs magic-card.js on the page: the colour, icon and shape fields come with
 * window.MagicCard.loadEditor(), and the button and gauge are drawn by <magic-card> itself.
 * The element covers the page while it is connected and removes nothing itself: the host takes it away on `mc-design-close`. */

export const DESIGN_STUDIO_CONTRACT = '1.0.0';
export const DESIGN_STUDIO_CONTRACT_REVISION = 1;
export const DESIGN_STUDIO_FILE = 'magic-card-design-studio.js';
export const DESIGN_STUDIO_TAG = 'magic-card-design-studio';

export const DESIGN_MODULES = ['slider', 'button', 'gauge'] as const;
export type DesignModule = (typeof DESIGN_MODULES)[number];

export type StudioItem = SavedSlider | SavedDesign;
export type StudioInput = SavedSliderInput | SavedDesignInput;

export interface DesignStudioBackend {
  /**
   * Stores the design and gives back what was stored. `baseUpdatedAt` is the `updated_at` the work started from; it is
   * left out for a new design and for a copy. A failure rejects with a `code` (LibraryErrorCode) or a `problem`
   * (SliderLibraryError); the studio keeps the work and says why.
   */
  save(module: DesignModule, input: StudioInput, baseUpdatedAt?: string): Promise<StudioItem>;
  /** Lets the user choose a saved image: its SVG text, or undefined when they chose none. */
  pickImage?(): Promise<string | undefined>;
}

export interface DesignStudioElement extends HTMLElement {
  hass?: unknown;
  /** What is designed. Set it together with `item`; a new value is ignored while there are unsaved changes. */
  module: DesignModule;
  /** The design to edit; without it the studio starts empty. A new value is ignored while there are unsaved changes. */
  item?: StudioItem;
  backend?: DesignStudioBackend;
}

/** detail of `mc-design-saved` (bubbles, composed). `mc-design-close` has no detail: the user is done, or gave up the changes. */
export interface DesignSavedDetail {
  module: DesignModule;
  item: StudioItem;
}
export const DESIGN_SAVED_EVENT = 'mc-design-saved';
export const DESIGN_CLOSE_EVENT = 'mc-design-close';
