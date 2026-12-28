/**
 * Contract: the parts and own layers of a slider, button or gauge. Version 1.0.0.
 *
 * `parts` moves, turns, sizes, hides or styles a part the module draws itself; `layers` adds text, icons, shapes and
 * drawings over or behind it. Both are optional: a module without them draws as it always did and loads nothing.
 *
 * - Places and sizes are a percentage of the box of the control: the button, the dial of the gauge or the slider. So a
 *   design keeps its proportions on a control of another size.
 * - Only the drawing changes. Reading order, focus order and the touch areas stay, and a layer never catches a tap and is
 *   hidden from screen readers.
 * - A value outside its limits, an unknown part and an unknown kind of layer are left out; the rest is drawn.
 * - Magic Card Utils checks saved designs by the same rules (library.py). Change both together.
 */
export { hasParts } from './parts.needs';

export const PARTS_CONTRACT_VERSION = '1.0.0';

export type PartsModule = 'button' | 'gauge' | 'slider';

/** The parts of each module that can be changed. */
export const PART_NAMES = {
  button: ['icon', 'label', 'state'],
  gauge: ['arc', 'ranges', 'ticks', 'needle', 'value', 'unit', 'name', 'limits'],
  slider: ['track', 'fill', 'handle', 'value', 'icon', 'ticks'],
} as const satisfies Record<PartsModule, readonly string[]>;

export type PartName = (typeof PART_NAMES)[PartsModule][number];

export const PART_SHADOWS = ['none', 'soft', 'strong', 'glow'] as const;
export const LAYER_KINDS = ['text', 'icon', 'shape', 'svg'] as const;
export const LAYER_SHOWS = ['text', 'value', 'name', 'state'] as const;
export const LAYER_SHAPES = ['rect', 'circle', 'line'] as const;
export const LAYER_ANIMATIONS = ['pulse', 'spin', 'blink', 'float'] as const;

/** Smallest and largest value of every number. */
export const PART_LIMITS = {
  x: [-100, 100],
  y: [-100, 100],
  scale: [0.2, 4],
  rotate: [-180, 180],
  opacity: [0, 1],
  font_size: [6, 96],
  font_weight: [100, 900],
  letter_spacing: [-5, 20],
  border_width: [0, 12],
  radius: [0, 100],
  padding: [0, 40],
} as const;
/** As PART_LIMITS; `x` and `y` are the left and top edge of a layer. */
export const LAYER_LIMITS = {
  x: [-100, 200],
  y: [-100, 200],
  w: [1, 300],
  h: [1, 300],
  rotate: [-180, 180],
  opacity: [0, 1],
  font_size: [6, 96],
  font_weight: [100, 900],
  radius: [0, 100],
  border_width: [0, 12],
  duration: [0.2, 20],
} as const;

export const MAX_LAYERS = 20;
/** One drawing of a layer, and all drawings of a module's layers together. UTF-8. */
export const LAYER_SVG_MAX_BYTES = 8 * 1024;
export const LAYERS_SVG_MAX_BYTES = 12 * 1024;
export const LAYER_TEXT_MAX_CHARS = 80;
/** The states in `when`, and the longest of them. */
export const LAYER_STATES_MAX = 10;
export const LAYER_STATE_MAX_CHARS = 64;
export const PART_FONT_MAX_CHARS = 200;
/** A layer's own id, unique in the module. */
export const LAYER_ID_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/;

export interface PartLook {
  /** Moved from its own place, in % of the width and height of the box. */
  x?: number;
  y?: number;
  scale?: number;
  /** Degrees, clockwise. */
  rotate?: number;
  hidden?: boolean;
  opacity?: number;
  color?: string;
  font_size?: number;
  font_weight?: number;
  font_family?: string;
  letter_spacing?: number;
  background?: string;
  border_width?: number;
  border_color?: string;
  radius?: number;
  padding?: number;
  shadow?: (typeof PART_SHADOWS)[number];
}

/** When a layer is shown; every rule that is set must hold. */
export interface LayerWhen {
  /** The state of the entity is one of these. */
  states?: string[];
  /** The value is a number above, or below, this one. A state that is no number hides the layer. */
  above?: number;
  below?: number;
}

export interface OwnLayer {
  id?: string;
  kind: (typeof LAYER_KINDS)[number];
  /** What the list of layers calls it. */
  name?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  rotate?: number;
  opacity?: number;
  /** A colour, or `entity` for the colour of the entity. */
  color?: string;
  hidden?: boolean;
  /** Not to be moved in the studio; means nothing on a card. */
  locked?: boolean;
  /** Behind the control instead of over it. */
  behind?: boolean;
  when?: LayerWhen;
  animate?: (typeof LAYER_ANIMATIONS)[number];
  /** Seconds one round of the animation takes (default 2). */
  duration?: number;
  /** kind text: the text, and what is shown in its place. */
  text?: string;
  show?: (typeof LAYER_SHOWS)[number];
  font_size?: number;
  font_weight?: number;
  font_family?: string;
  /** kind icon */
  icon?: string;
  /** kind shape */
  shape?: (typeof LAYER_SHAPES)[number];
  radius?: number;
  border_width?: number;
  border_color?: string;
  /** kind svg: cleaned like the drawings of a slider. */
  svg?: string;
}

/** The two settings a module gets. */
export interface PartsConfig {
  parts?: Partial<Record<PartName, PartLook>>;
  layers?: OwnLayer[];
}

/** Where a new layer sits while its place is not set. */
export const LAYER_BOX = { x: 35, y: 35, w: 30, h: 30 } as const;
