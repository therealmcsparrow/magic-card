import { CORNER_TYPES, MAX_SHAPE_POINTS } from '../../contracts/custom-shape';
import { ENTITY_PAINT_RE } from '../../contracts/entity-colour';
import type { SliderValueKey } from '../../contracts/mcu-library';
import { safeColor } from '../../utils/safe-css';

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

const VALUES: Record<Exclude<SliderValueKey, 'track_shape_options'>, Check> = {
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
      } else if (!unknown && checks[key](v)) out[key] = typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
      else left.push({ path: path + key, key, unknown: unknown && key !== 'track_shape_options' });
    }
    return out;
  };
  return pick(raw, VALUES, '');
}
