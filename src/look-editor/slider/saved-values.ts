import { CORNER_TYPES, MAX_SHAPE_POINTS } from '../../contracts/custom-shape';
import { ENTITY_PAINT_RE } from '../../contracts/entity-colour';
import type { SliderValueKey } from '../../contracts/mcu-library';
import { SLIDER_ANIMATIONS_MAX, SLIDER_ANIMATION_PRESETS, type SliderAnimation } from '../../contracts/slider-look';
import { isPlayWhen } from '../../parts/values';
import { layerValues, partValues } from '../../parts/values';
import { cssTime, safeColor } from '../../utils/safe-css';

// Which values a saved slider may hold, for each of SLIDER_VALUE_KEYS. Used for a slider that is saved, applied or read
// from a file, so a value that is no plain setting (a template, an entity id) stops here. Plain code, no DOM.

type Raw = Record<string, unknown>;
type Check = (v: unknown) => boolean;

const hasOwn = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const bool: Check = (v) => typeof v === 'boolean';
const oneOf = (all: string): Check => (v) => typeof v === 'string' && all.split(' ').includes(v);
const icon: Check = (v) => typeof v === 'string' && /^[a-z0-9_-]+:[a-z0-9_.-]+$/i.test(v.trim());

/** Longest colour looked at (safeColor's limit), checked before any pattern runs on the text. */
const MAX_COLOUR_CHARS = 256;
/** `entity`, `entity 40%` and `entity.rgb_color` follow the entity of the card that uses the slider; an entity id names one. */
const colour: Check = (v) =>
  typeof v === 'string' && v.length <= MAX_COLOUR_CHARS && (ENTITY_PAINT_RE.test(v.trim()) || (!/[a-z_]\w*\.[a-z0-9_]/i.test(v) && safeColor(v) !== undefined));

/** A colour range of the slider: `from`, `color` and, when it does not run to the end, `to`. */
const colourRange: Check = (v) =>
  isObj(v) && num(v.from) && (v.to === undefined || num(v.to)) && colour(v.color) && Object.keys(v).every((k) => k === 'from' || k === 'to' || k === 'color');

/** A number, or a length or position as text: '16', '16px', '25%', '50%+8'. */
const size: Check = (v) => num(v) || (typeof v === 'string' && v.length <= 32 && /^\s*[+-]?[\d.]+\s*(?:%|px)?\s*(?:[+-]\s*[\d.]+\s*(?:px)?\s*)?$/.test(v));
const cornerType: Check = (v) => (CORNER_TYPES as readonly unknown[]).includes(v);
/** An object with nothing but these keys, each with a value that passes. */
const each = (checks: Record<string, Check>): Check => (v) => isObj(v) && Object.entries(v).every(([k, x]) => hasOwn(checks, k) && checks[k](x));
const orSize = (check: Check): Check => (v) => size(v) || check(v);
/** Blob: a number, or a short word the shape turns into one. */
const seed: Check = (v) => size(v) || (typeof v === 'string' && /^[\w -]{0,32}$/.test(v));
const pair: Check = (v) => Array.isArray(v) && v.length === 2 && v.every(num);
const point = each({ x: size, y: size, in: pair, out: pair, kind: oneOf('corner smooth symmetric') });
const corner: Check = (v) => cornerType(v) || size(v) || each({ type: cornerType, size })(v);

const SHAPE_OPTIONS: Record<string, Check> = {
  corner: size,
  corner_type: cornerType,
  corners: each({ tl: corner, tr: corner, br: corner, bl: corner }),
  smoothing: size,
  points: (v) => Array.isArray(v) && v.length <= MAX_SHAPE_POINTS && v.every(point),
  padding: orSize(each({ top: size, right: size, bottom: size, left: size })),
  edge: oneOf('top right bottom left all'),
  amplitude: size,
  waves: size,
  seed,
  wobble: size,
  animate: bool,
};

// The checks of a background animation match _slider_animations_error of Magic Card Utils: what one takes, the other takes too.
/** Free text: no template, and no half of a character pair, which is no valid UTF-8. */
const text: Check = (v) => typeof v === 'string' && !/\{[{%#]|\p{Cs}/u.test(v);
/** `check` for a text of printable ASCII, so that a space is the only white space; other types go to `check` as they are. */
const ascii = (check: Check): Check => (v) => (typeof v !== 'string' || /^[ -~]*$/.test(v)) && check(v);
const time = ascii((v) => cssTime(v) !== undefined);
const amount: Check = (v) => num(v) && Math.abs(v as number) <= MAX_AMOUNT;
/** The entities of an animation belong to one card: they are left out, and the slider's own entity decides. */
const ENTITY_KEYS = ['trigger_entity', 'entity'] as const;
/** The settings of one background animation. On tap is missing, because a slider never plays it. */
const ANIMATION: Partial<Record<Exclude<keyof SliderAnimation, (typeof ENTITY_KEYS)[number]>, Check>> = {
  id: text,
  preset: (v) => SLIDER_ANIMATION_PRESETS.includes(v as string),
  target: oneOf('track fill'),
  trigger: oneOf('always entity_on state'),
  state: text,
  color: ascii(colour),
  duration: time,
  delay: time,
  // the names of EASINGS (src/utils/animation-presets.ts) and the functions that cssEasing (src/anim-studio/entries.ts) reads
  easing: (v) =>
    typeof v === 'string' &&
    /^(?:linear|ease|ease-in|ease-out|ease-in-out|spring|smooth|snap|cubic-bezier\( *-?(?:\d+(?:\.\d+)?|\.\d+) *(?:, *-?(?:\d+(?:\.\d+)?|\.\d+) *){3}\)|steps\( *\d+ *(?:, *(?:start|end|jump-(?:start|end|none|both)) *)?\))$/.test(v),
  iterations: (v) => v === 'infinite' || (num(v) && (v as number) > 0),
  direction: oneOf('normal reverse alternate alternate-reverse'),
  intensity: amount,
  strength: amount,
  // trigger says always and on; `play` only what it cannot
  play: (v) => isPlayWhen(v) && /^(above|below|change)$/.test((v as { mode: string }).mode),
};
/** The longest text in a background animation. */
export const MAX_TEXT_CHARS = 64;
const MAX_AMOUNT = 100000;

/** A copy of one background animation, or undefined when anything in it is not usable. */
function animation(raw: unknown): Raw | undefined {
  if (!isObj(raw)) return undefined;
  const out: Raw = {};
  for (const [key, v] of Object.entries(raw)) {
    if (v === undefined || (ENTITY_KEYS as readonly string[]).includes(key)) continue;
    if (!hasOwn(ANIMATION, key) || (typeof v === 'string' && v.length > MAX_TEXT_CHARS) || !(ANIMATION as Record<string, Check>)[key](v)) return undefined;
    out[key] = v;
  }
  return out.preset ? out : undefined;
}

/**
 * The first background animations that are usable; `left` gets the others, those past the most a slider plays, and the
 * entity a play condition read. `entity` is not listed: only custom animations read it, and a slider plays none.
 */
function animations(list: unknown[], key: string, left: LeftOut[]): Raw[] {
  const out: Raw[] = [];
  list.forEach((raw, i) => {
    const e = out.length < SLIDER_ANIMATIONS_MAX ? animation(raw) : undefined;
    if (e) {
      out.push(e);
      if ((raw as Raw).trigger_entity) left.push({ path: `${key}.${i}.trigger_entity`, key: 'trigger_entity', unknown: true });
    } else left.push({ path: `${key}.${i}`, key, unknown: false });
  });
  return out;
}

const VALUES: Record<Exclude<SliderValueKey, 'track_shape_options' | 'slider_animations' | 'parts' | 'layers'>, Check> = {
  track_style: oneOf('standard thin pill segmented glass big-fill'),
  track_thickness: num,
  track_radius: num,
  segments: num,
  segment_gap: num,
  glass_blur: bool,
  fill_mode: oneOf('solid gradient auto'),
  slider_color_to: colour,
  use_entity_color: bool,
  show_icon: bool,
  icon,
  icon_position: oneOf('start center'),
  thumb: oneOf('line circle pill square none'),
  thumb_size: num,
  thumb_border: num,
  thumb_border_color: colour,
  thumb_glow: num,
  thumb_icon: icon,
  value_position: oneOf('beside bubble track hidden'),
  ticks: bool,
  show_limits: bool,
  track_shape: oneOf('custom squircle hexagon octagon blob wave notch ticket pill circle none'),
  slider_color: colour,
  track_color: colour,
  show_value: bool,
  severity: (v) => Array.isArray(v) && v.length > 0 && v.every(colourRange),
  range_style: oneOf('solid segments gradient'),
  range: bool,
  range_gap: (v) => num(v) && (v as number) >= 0,
  min: num,
  max: num,
  step: (v) => num(v) && (v as number) > 0,
};

/** What `sliderValues` left out: `unknown` is no setting of a saved slider, otherwise the value is not usable. */
export interface LeftOut {
  path: string;
  key: string;
  unknown: boolean;
}

/** A new object with the settings of `raw` a saved slider may hold; `left` gets the rest. Never throws. */
export function sliderValues(raw: unknown, left: LeftOut[] = []): Partial<Record<SliderValueKey, unknown>> {
  const pick = (from: unknown, checks: Record<string, Check>, path: string): Raw => {
    const out: Raw = {};
    for (const [key, v] of isObj(from) ? Object.entries(from) : []) {
      if (v === undefined) continue;
      const unknown = !hasOwn(checks, key);
      if (!path && key === 'track_shape_options' && isObj(v)) {
        const options = pick(v, SHAPE_OPTIONS, `${key}.`);
        if (Object.keys(options).length) out[key] = options;
      } else if (!path && key === 'slider_animations' && Array.isArray(v)) {
        const list = animations(v, key, left);
        if (list.length) out[key] = list;
      } else if (!path && (key === 'parts' || key === 'layers')) {
        const p = key === 'parts' ? partValues('slider', v, left) : layerValues(v, left);
        if (p) out[key] = p;
      } else if (!unknown && checks[key](v)) out[key] = typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
      else left.push({ path: path + key, key, unknown: unknown && key !== 'track_shape_options' && key !== 'slider_animations' });
    }
    return out;
  };
  return pick(raw, VALUES, '');
}
