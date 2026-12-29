/**
 * Contract: the extra settings of a light (`light_options`). Magic Card Utils checks saved designs by the same rules.
 * A light without them looks as before and loads nothing extra. `effects` belongs to a card and is never part of a design.
 */
export const LIGHT_LOOK_CONTRACT_VERSION = '1.0.0';
export const LIGHT_LOOK_CHUNK_FILE = 'magic-card-light-look.js';

export const LIGHT_LAYOUTS = ['horizontal', 'vertical'] as const;
export const LIGHT_CONTROLS = ['rows', 'tabs', 'inline'] as const;
export const LIGHT_TEXTS = ['name', 'state', 'brightness', 'last_changed', 'last_updated', 'none'] as const;
export const LIGHT_ICON_SHAPES = ['none', 'circle', 'rounded', 'square'] as const;
export const LIGHT_SLIDER_STYLES = ['thin', 'thick'] as const;
export const LIGHT_COLOR_CONTROLS = ['picker', 'hue', 'saturation', 'hue_saturation'] as const;

/** Smallest and largest height of the sliders, in px. */
export const LIGHT_SLIDER_HEIGHT = [4, 60] as const;
/** Smallest and largest colour temperature of a swatch, in kelvin. */
export const LIGHT_SWATCH_KELVIN = [1000, 40000] as const;
export const LIGHT_SWATCHES_MAX = 8;

export interface LightOptions {
  layout?: (typeof LIGHT_LAYOUTS)[number];
  /** `tabs` shows one control at a time; `inline` puts the brightness beside the name. */
  controls?: (typeof LIGHT_CONTROLS)[number];
  collapse_off?: boolean;
  /** The brightness bar and the icon take the colour of the light. */
  light_color?: boolean;
  primary?: (typeof LIGHT_TEXTS)[number];
  secondary?: (typeof LIGHT_TEXTS)[number];
  icon_shape?: (typeof LIGHT_ICON_SHAPES)[number];
  slider_style?: (typeof LIGHT_SLIDER_STYLES)[number];
  slider_height?: number;
  color_control?: (typeof LIGHT_COLOR_CONTROLS)[number];
  /** Up to 8 colours as `#rrggbb` or a colour temperature in kelvin. */
  swatches?: (string | number)[];
  temperature_track?: boolean;
  show_values?: boolean;
  show_icons?: boolean;
  power?: boolean;
  /** The effects offered, in this order. Card only. */
  effects?: string[];
}
