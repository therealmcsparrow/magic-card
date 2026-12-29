/**
 * Contract: the parts and own layers of the modules that can be designed. Magic Card Utils checks saved designs by the same rules (library.py).
 */
export { hasParts } from './parts.needs';

import { SLIDER_ANIMATION_PRESETS } from './slider-look';

/**
 * `parts` changes a part the module draws itself; `layers` adds drawings of its own. A module without them loads nothing.
 * Places and sizes are a percentage of the box of the control, so a design keeps its proportions at another size.
 * Reading order, focus order and touch areas stay; a layer never catches a tap and is hidden from screen readers.
 * A value outside its limits, an unknown part or an unknown kind of layer is left out; the rest is drawn.
 */
export const PARTS_CONTRACT_VERSION = '1.3.0';

export type PartsModule = 'button' | 'gauge' | 'slider' | 'bar' | 'graphs' | 'clock' | 'weather' | 'forecast' | 'separator' | 'light';

/** The parts of each module that can be changed. */
export const PART_NAMES = {
  button: ['icon', 'label', 'state', 'background'],
  gauge: ['arc', 'ranges', 'ticks', 'needle', 'value', 'unit', 'name', 'limits'],
  slider: ['track', 'fill', 'handle', 'handle_high', 'value', 'value_high', 'icon', 'ticks'],
  bar: ['track', 'fill', 'value'],
  graphs: ['line', 'area', 'points', 'name', 'meta'],
  clock: ['time', 'date', 'face', 'marks', 'hour', 'minute', 'second', 'background'],
  weather: ['icon', 'temperature', 'condition', 'forecast', 'background'],
  // every part stands for that piece in all days alike; `day` is the box of one day
  forecast: ['day', 'label', 'icon', 'temperature', 'low', 'rain', 'wind', 'range', 'background'],
  separator: ['line'],
  // `brightness` and `temperature` are the tracks; `value` the figures beside the sliders
  light: ['background', 'icon', 'name', 'state', 'brightness', 'brightness_fill', 'temperature', 'color', 'effect', 'value'],
} as const satisfies Record<PartsModule, readonly string[]>;

export type PartName = (typeof PART_NAMES)[PartsModule][number];

export const PART_SHADOWS = ['none', 'soft', 'strong', 'glow'] as const;
export const LAYER_KINDS = ['text', 'icon', 'svg'] as const;
export const LAYER_SHOWS = ['text', 'value', 'name', 'state'] as const;
export const LAYER_ANIMATIONS = ['pulse', 'spin', 'blink', 'float'] as const;

/** Effects that move a part; any part takes one. */
export const PART_MOVES = LAYER_ANIMATIONS;
/** Effects drawn over a filled part or a drawn line. */
export const FILL_EFFECTS = ['stripes', 'shine', 'wave', 'glow'] as const;
/** Animated backgrounds (a slider has `slider_animations` for its track and fill). */
export const PART_BACKGROUNDS = SLIDER_ANIMATION_PRESETS;
/** The parts of each module that take a fill effect. */
export const FILL_EFFECT_PARTS: Partial<Record<PartsModule, readonly string[]>> = {
  slider: ['fill'], gauge: ['arc'], bar: ['fill'], graphs: ['line', 'area'], separator: ['line'], light: ['brightness_fill'],
};
/** The parts of each module that take an animated background. */
export const BACKGROUND_EFFECT_PARTS: Partial<Record<PartsModule, readonly string[]>> = {
  button: ['background'], gauge: ['arc'], bar: ['track', 'fill'], graphs: ['area'],
  clock: ['background'], weather: ['background'], forecast: ['background'], light: ['background'],
};
/** Effects of one part, at most one move among them. */
export const EFFECTS_MAX = 3;
/** The settings a `background` part takes: the surface has no place, size, turn or text. Only the button's also takes a move. */
export const BACKGROUND_KEYS = ['color', 'background', 'border_width', 'border_color', 'radius', 'shadow', 'opacity', 'effects'] as const;
export const PLAY_MODES = ['always', 'on', 'above', 'below', 'change'] as const;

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
  // w and h stretch the part, in % of its own size
  w: [20, 400],
  h: [20, 400],
  skew_x: [-60, 60],
  skew_y: [-60, 60],
  blur: [0, 20],
  brightness: [0, 3],
  saturate: [0, 3],
  hue: [-180, 180],
} as const;

export const BORDER_STYLES = ['solid', 'dashed', 'dotted', 'double'] as const;
export const BORDER_SIDES = ['top', 'right', 'bottom', 'left'] as const;
export const GRADIENT_TYPES = ['linear', 'radial', 'conic'] as const;
export const GRADIENT_STOPS = [2, 6] as const;
export const SHADOWS_MAX = 3;
export const LOOKS_MAX = 8;
export const LOOK_MODES = ['on', 'off', 'above', 'below', 'between', 'state'] as const;
export const EFFECT_LIMITS = {
  angle: [0, 360],
  at: [0, 100],
  offset: [-50, 50],
  shadow_blur: [0, 50],
  spread: [-20, 20],
  outline_width: [0, 6],
  corner: [0, 100],
  side_width: [0, 12],
} as const;

/**
 * How a part is drawn, which says what settings it takes. `box`: HTML with text. `icon`: an icon alone. `surface`: an
 * HTML surface. `background`: the surface of the whole control. `line`: the separator. `shape`: elements of a drawing.
 * `label`: a text in a drawing. `piece`: a piece of such a text.
 */
export type PartKind = 'box' | 'icon' | 'surface' | 'background' | 'line' | 'shape' | 'label' | 'piece';

/** The kind of every part. A new part is a name in PART_NAMES and a kind here. */
export const PART_KINDS: { [M in PartsModule]: Record<(typeof PART_NAMES)[M][number], PartKind> } = {
  button: { icon: 'icon', label: 'box', state: 'box', background: 'background' },
  gauge: { arc: 'shape', ranges: 'shape', ticks: 'shape', needle: 'shape', value: 'label', unit: 'piece', name: 'box', limits: 'shape' },
  slider: { track: 'surface', fill: 'surface', handle: 'surface', handle_high: 'surface', value: 'box', value_high: 'box', icon: 'icon', ticks: 'box' },
  bar: { track: 'surface', fill: 'surface', value: 'box' },
  graphs: { line: 'shape', area: 'shape', points: 'shape', name: 'box', meta: 'box' },
  clock: { time: 'box', date: 'box', face: 'shape', marks: 'shape', hour: 'shape', minute: 'shape', second: 'shape', background: 'background' },
  weather: { icon: 'icon', temperature: 'box', condition: 'box', forecast: 'box', background: 'background' },
  forecast: { day: 'box', label: 'box', icon: 'icon', temperature: 'box', low: 'box', rain: 'box', wind: 'box', range: 'box', background: 'background' },
  separator: { line: 'line' },
  light: { background: 'background', icon: 'icon', name: 'box', state: 'box', brightness: 'surface', brightness_fill: 'surface', temperature: 'surface', color: 'surface', effect: 'box', value: 'box' },
};

const BASE = ['x', 'y', 'scale', 'rotate', 'hidden', 'opacity', 'color', 'font_size', 'font_weight', 'font_family', 'letter_spacing', 'background', 'border_width', 'border_color', 'radius', 'padding', 'shadow', 'effects'] as const;
const SHAPE = ['w', 'h', 'skew_x', 'skew_y'] as const;
const FILTERS = ['shadows', 'blur', 'brightness', 'saturate', 'hue', 'looks'] as const;
const FRAME = ['corners', 'border_style', 'borders'] as const;

/** The settings every part but a background takes: all of parts 1.2. A background takes BACKGROUND_KEYS of those. */
export const COMMON_KEYS: readonly string[] = BASE;

/** The settings added to them, and to a background, by the kind of the part. */
export const KIND_KEYS: Record<PartKind, readonly (keyof PartLook)[]> = {
  box: [...SHAPE, ...FRAME, 'gradient', 'text_outline', ...FILTERS],
  icon: [...SHAPE, ...FRAME, ...FILTERS],
  surface: [...SHAPE, ...FRAME, 'gradient', ...FILTERS],
  background: [...FRAME, 'gradient', ...FILTERS],
  line: [...SHAPE, 'corners', 'border_style', 'gradient', ...FILTERS],
  shape: [...SHAPE, 'gradient', ...FILTERS],
  label: [...SHAPE, 'gradient', 'text_outline', ...FILTERS],
  piece: ['text_outline', 'looks'],
};
/** Settings of PART_LIMITS a layer takes too; its own `w` and `h` are in LAYER_LIMITS. */
export const LAYER_EFFECT_KEYS = ['skew_x', 'skew_y', 'blur', 'brightness', 'saturate', 'hue'] as const;
/** What a rule of `looks` may change of a layer. */
export const LAYER_LOOK_KEYS = ['x', 'y', 'w', 'h', 'rotate', 'opacity', 'color', 'hidden', 'font_size', 'font_weight', 'font_family', ...LAYER_EFFECT_KEYS, 'gradient', 'shadows', 'text_outline'] as const;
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
  duration: [0.2, 20],
} as const;

/** `line_shape` of a separator: `length` in % of the space, `dash` and `gap` in px. */
export const LINE_SHAPE_LIMITS = { length: [5, 100], dash: [1, 60], gap: [1, 60] } as const;

export const MAX_LAYERS = 20;
/** One drawing of a layer, and all drawings of a module's layers together. UTF-8. */
export const LAYER_SVG_MAX_BYTES = 32 * 1024;
export const LAYERS_SVG_MAX_BYTES = 32 * 1024;
export const LAYER_TEXT_MAX_CHARS = 80;
/** The states in `when`, and the longest of them. */
export const LAYER_STATES_MAX = 10;
export const LAYER_STATE_MAX_CHARS = 64;
export const PART_FONT_MAX_CHARS = 200;
/** A layer's own id, unique in the module. */
export const LAYER_ID_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/;

/**
 * When an animation plays; absent is always. `on`: the entity is active. `above` / `below`: the value is a number
 * past `value`. `change`: one round, at least a second, after the value changes; not at the first draw.
 */
export interface PlayWhen {
  mode: (typeof PLAY_MODES)[number];
  /** Needed for above and below. */
  value?: number;
}

export interface PartEffect {
  /** One of PART_MOVES, FILL_EFFECTS or PART_BACKGROUNDS. */
  type: string;
  /** Seconds one round takes (default 2; a background has its own). */
  duration?: number;
  /** A colour, or `entity`; a move has none. */
  color?: string;
  play?: PlayWhen;
}

export interface Gradient {
  type: (typeof GRADIENT_TYPES)[number];
  /** Degrees; used by linear and conic. */
  angle?: number;
  stops: { color: string; at: number }[];
}

export interface PartShadow {
  x: number;
  y: number;
  blur?: number;
  spread?: number;
  color: string;
  inset?: boolean;
}

export interface BorderSide {
  width?: number;
  color?: string;
  style?: (typeof BORDER_STYLES)[number];
}

/** When a rule of `looks` applies. `value` for above, below and between, `to` for between, `states` for state. */
export interface LookCondition {
  mode: (typeof LOOK_MODES)[number];
  value?: number;
  to?: number;
  states?: string[];
}

export interface LookRule<L> {
  if: LookCondition;
  /** Laid over the look while the condition holds; of two that hold, the later one wins. */
  look: L;
}

export interface PartLook {
  w?: number;
  h?: number;
  skew_x?: number;
  skew_y?: number;
  /** Top left, top right, bottom right, bottom left in px; beats `radius`. Left and right stay so in right-to-left. */
  corners?: number[];
  border_style?: (typeof BORDER_STYLES)[number];
  /** A side here beats the border of all sides. */
  borders?: Partial<Record<(typeof BORDER_SIDES)[number], BorderSide>>;
  /** The fill of a surface, the colour of a line or a text. */
  gradient?: Gradient;
  /** Beats `shadow`. A text or drawing has no spread and no inset. */
  shadows?: PartShadow[];
  text_outline?: { width: number; color: string };
  /** px */
  blur?: number;
  brightness?: number;
  saturate?: number;
  /** Degrees the colours are turned. */
  hue?: number;
  looks?: LookRule<PartLook>[];
  effects?: PartEffect[];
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
  skew_x?: number;
  skew_y?: number;
  blur?: number;
  brightness?: number;
  saturate?: number;
  hue?: number;
  /** The colour of a text or a drawing. */
  gradient?: Gradient;
  shadows?: PartShadow[];
  text_outline?: { width: number; color: string };
  looks?: LookRule<Partial<Pick<OwnLayer, (typeof LAYER_LOOK_KEYS)[number]>>>[];
  animate?: (typeof LAYER_ANIMATIONS)[number];
  /** When `animate` plays. */
  play?: PlayWhen;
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

/** Every setting a part takes: the one list the panels and the check follow. */
export function partSettings(module: PartsModule, part: string): string[] {
  const kind = (PART_KINDS[module] as Record<string, PartKind>)[part];
  return kind ? [...COMMON_KEYS.filter((k) => kind !== 'background' || (BACKGROUND_KEYS as readonly string[]).includes(k)), ...KIND_KEYS[kind]] : [];
}
