import { ENTITY_PAINT_RE } from '../../contracts/entity-colour';
import { DESIGN_VALUE_KEYS, type SavedDesignModule } from '../../contracts/mcu-library';
import { LINE_SHAPE_LIMITS } from '../../contracts/parts';
import { LIGHT_COLOR_CONTROLS, LIGHT_CONTROLS, LIGHT_ICON_SHAPES, LIGHT_LAYOUTS, LIGHT_SLIDER_HEIGHT, LIGHT_SLIDER_STYLES, LIGHT_SWATCH_KELVIN, LIGHT_SWATCHES_MAX, LIGHT_TEXTS } from '../../contracts/light-look';
import { layerValues, partValues } from '../../parts/values';
import { parseLook } from '../../look-kit/parse-look';
import { safeColor } from '../../utils/safe-css';
import type { LeftOut } from '../slider/saved-values';

// Which values a saved design of a button or gauge may hold. Used for a design that is saved, applied or read from a file, so
// a value that is no plain setting (a template, an entity id) stops here. What passes, validate_design of Magic Card Utils
// takes too. Plain code, no DOM.

type Raw = Record<string, unknown>;
type Check = (v: unknown) => boolean;
export type { LeftOut };

const hasOwn = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
export const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const within = (lo: number, hi: number): Check => (v) => num(v) && (v as number) >= lo && (v as number) <= hi;
const bool: Check = (v) => typeof v === 'boolean';
const oneOf = (all: string): Check => (v) => typeof v === 'string' && all.split(' ').includes(v);
const icon: Check = (v) => typeof v === 'string' && /^[a-z0-9_-]+:[a-z0-9_.-]+$/i.test(v.trim());
/** Longest colour looked at (safeColor's limit), checked before any pattern runs on the text. */
const MAX_COLOUR_CHARS = 256;
const plainColour: Check = (v) => typeof v === 'string' && v.length <= MAX_COLOUR_CHARS && !/[a-z_]\w*\.[a-z0-9_]/i.test(v) && safeColor(v) !== undefined;
/** `entity` and `entity 40%` follow the entity of the card that uses the design; an entity id names one. */
const colour: Check = (v) => {
  if (plainColour(v)) return true;
  const paint = typeof v === 'string' && v.length <= MAX_COLOUR_CHARS ? ENTITY_PAINT_RE.exec(v.trim()) : null;
  return paint !== null && paint[1] === undefined;
};
/** The longest text a button shows in one state. */
export const MAX_LABEL_CHARS = 80;
/** Free text: no template, and no half of a character pair, which is no valid UTF-8. */
const text: Check = (v) => typeof v === 'string' && v.length <= MAX_LABEL_CHARS && !/\{[{%#]|\p{Cs}/u.test(v);

export const BUTTON_STATE_NAMES = ['off', 'on', 'unavailable', 'pressed', 'busy', 'done', 'failed'] as const;
const STATE: Record<string, Check> = { icon, icon_color: colour, label: text };
const FEEDBACK: Record<string, Check> = { enabled: bool, wait: within(1, 60), show: within(0.5, 10) };

const among = (all: readonly string[]): Check => (v) => typeof v === 'string' && all.includes(v);
/** A height or width as CSS. */
const length: Check = (v) => typeof v === 'string' && /^\d{1,4}(\.\d{1,2})?(px|em|rem|%)?$/.test(v);
const direction = oneOf('horizontal vertical');

/** Every setting of the object passes its own check. */
const object = (checks: Record<string, Check>): Check => (v) => isObj(v) && defined(v).every(([k, x]) => hasOwn(checks, k) && checks[k](x));
const whole = (lo: number, hi: number): Check => (v) => Number.isInteger(v) && within(lo, hi)(v);

const BAR_OPTIONS = object({
  segments: whole(2, 40),
  segment_gap: within(0, 20),
  value_position: oneOf('inside end above hidden'),
  ticks: whole(0, 40),
  show_min_max: bool,
  zero: within(-1e9, 1e9),
  range_style: oneOf('solid segments gradient'),
  shape: oneOf('line circle half three_quarter'),
  size: within(40, 600),
  thickness: within(2, 30),
  cap: oneOf('round flat'),
  start_angle: within(-180, 180),
});

const swatch: Check = (v) =>
  typeof v === 'string' ? /^#[0-9a-f]{6}$/i.test(v) : whole(...LIGHT_SWATCH_KELVIN)(v);
/** Without `effects`: that list belongs to a card. */
const LIGHT_OPTIONS: Record<string, Check> = {
  layout: among(LIGHT_LAYOUTS),
  controls: among(LIGHT_CONTROLS),
  collapse_off: bool,
  light_color: bool,
  primary: among(LIGHT_TEXTS),
  secondary: among(LIGHT_TEXTS),
  icon_shape: among(LIGHT_ICON_SHAPES),
  slider_style: among(LIGHT_SLIDER_STYLES),
  slider_height: within(...LIGHT_SLIDER_HEIGHT),
  color_control: among(LIGHT_COLOR_CONTROLS),
  swatches: (v) => Array.isArray(v) && v.length > 0 && v.length <= LIGHT_SWATCHES_MAX && v.every(swatch),
  temperature_track: bool,
  show_values: bool,
  show_icons: bool,
  power: bool,
};

const LINE_SHAPE = object({
  length: within(...LINE_SHAPE_LIMITS.length),
  align: oneOf('start center end'),
  dash: within(...LINE_SHAPE_LIMITS.dash),
  gap: within(...LINE_SHAPE_LIMITS.gap),
  round: bool,
  double: bool,
});

const VALUES: Record<SavedDesignModule, Record<string, Check>> = {
  // `light_options` is judged setting by setting in designValues
  light: { show_brightness: bool, show_color_temp: bool, show_color: bool, show_effect: bool, compact: bool },
  button: { button_options: object({ press: oneOf('shrink sink glow'), second_line: bool, second_attribute: text, second_text: text }), button_style: oneOf('default outline flat icon-only'), icon, icon_color: colour, use_entity_color: bool, show_state: bool },
  gauge: {
    gauge_style: oneOf('half full three-quarter'),
    start_angle: within(-360, 360),
    end_angle: within(-360, 360),
    cap: oneOf('round flat'),
    range_gap: within(0, 20),
    minor_ticks: whole(0, 10),
    value_position: oneOf('center below above hidden'),
    needle: bool,
    needle_style: oneOf('line pointer dot'),
    needle_color: colour,
    track_color: colour,
    range_style: oneOf('solid segments gradient'),
    show_name: bool,
    show_unit: bool,
    show_min_max: bool,
    ticks: within(0, 40),
    thickness: within(2, 20),
    size: within(40, 600),
    value_size: within(6, 40),
    value_range_color: bool,
  },
  bar: { bar_height: length, bar_color: colour, bar_background: colour, show_value: bool, direction, bar_options: BAR_OPTIONS },
  graphs: { line_color: colour, line_width: within(0, 20), fill: bool, fill_color: colour, show_points: bool, show_labels: bool,
    curve: oneOf('straight smooth step'), line_style: oneOf('solid dashed dotted'), grid_lines: within(0, 10),
    show_extremes: bool, show_last: bool, lower_bound: within(-1e9, 1e9), upper_bound: within(-1e9, 1e9),
  },
  clock: { show_seconds: bool, show_date: bool, date_format: text, format_12h: bool, clock_face: oneOf('digital analogue'), marks: oneOf('none quarters hours minutes'),
    numerals: oneOf('none quarters all'), second_hand: oneOf('smooth tick'), leading_zero: bool, date_place: oneOf('above below start end') },
  weather: { animated_icons: bool, show_temperature: bool, show_condition: bool, show_forecast: bool, forecast_days: within(1, 14),
    weather_layout: oneOf('row column'), item_gap: within(0, 40), day_names: oneOf('narrow short long'),
  },
  forecast: { animated_icons: bool, num_forecasts: within(1, 48), show_temperature: bool, show_precipitation: bool, show_wind: bool,
    forecast_layout: oneOf('row list'), item_gap: within(0, 40), day_names: oneOf('narrow short long'), temp_bar: bool,
  },
  separator: { separator_style: oneOf('solid dashed dotted none'), separator_color: colour, separator_width: length, direction, line_shape: LINE_SHAPE },
};

/** The design settings that may be shared, judged by the rules of the looks in the card picker; undefined when none is left. */
export function sharedDesign(module: SavedDesignModule, raw: Raw, path: string, left: LeftOut[]): Raw | undefined {
  const rest = { ...raw };
  // an unusable value refuses the whole look: leave its setting out and judge the others again
  while (Object.keys(rest).length) {
    let source: string;
    try {
      source = JSON.stringify({ grammar: 1, modules: { [module]: { design: rest } } });
    } catch {
      break;
    }
    const got = parseLook(source);
    const start = `/modules/${module}/design/`;
    if (got.ok) {
      for (const d of got.dropped) {
        const at = d.path.slice(start.length).replace(/\//g, '.');
        left.push({ path: `${path}.${at}`, key: at.split('.').filter((p) => !/^\d+$/.test(p)).pop() ?? at, unknown: true });
      }
      return (got.look.modules as Raw as Record<string, { design?: Raw }> | undefined)?.[module]?.design;
    }
    const key = got.path.startsWith(start) ? got.path.slice(start.length).split('/')[0].replace(/~1/g, '/').replace(/~0/g, '~') : '';
    if (!hasOwn(rest, key)) {
      // nothing readable is left, or all of it is too large
      if (got.code !== 'empty') left.push({ path, key: 'design', unknown: false });
      else for (const k of Object.keys(rest)) left.push({ path: `${path}.${k}`, key: k, unknown: true });
      return undefined;
    }
    delete rest[key];
    left.push({ path: `${path}.${key}`, key, unknown: false });
  }
  return undefined;
}

const defined = (v: Raw): [string, unknown][] => Object.entries(v).filter(([, x]) => x !== undefined);

function pick(raw: Raw, checks: Record<string, Check>, path: string, left: LeftOut[]): Raw {
  const out: Raw = {};
  for (const [key, v] of defined(raw)) {
    const known = hasOwn(checks, key);
    if (known && checks[key](v)) out[key] = v;
    else left.push({ path: `${path}${key}`, key, unknown: !known });
  }
  return out;
}

function states(module: SavedDesignModule, raw: Raw, left: LeftOut[]): Raw {
  const out: Raw = {};
  for (const [name, v] of defined(raw)) {
    const path = `states.${name}`;
    if (!(BUTTON_STATE_NAMES as readonly string[]).includes(name) || !isObj(v)) {
      left.push({ path, key: name, unknown: isObj(v) });
      continue;
    }
    const { design, ...rest } = v;
    const look = pick(rest, STATE, `${path}.`, left);
    if (isObj(design)) {
      const d = sharedDesign(module, design, `${path}.design`, left);
      if (d) look.design = d;
    } else if (design !== undefined) left.push({ path: `${path}.design`, key: 'design', unknown: false });
    if (Object.keys(look).length) out[name] = look;
  }
  return out;
}

/** The usable colour ranges; one without an end is not usable, because only a card knows where it stops. */
function ranges(raw: unknown[], left: LeftOut[]): Raw[] {
  const out: Raw[] = [];
  raw.forEach((r, i) => {
    if (isObj(r) && num(r.from) && num(r.to) && colour(r.color) && Object.keys(r).length === 3) out.push({ from: r.from, to: r.to, color: r.color });
    else left.push({ path: `severity.${i}`, key: 'severity', unknown: false });
  });
  return out;
}

/** A new object with the settings of `raw` a saved design of this module may hold; `left` gets the rest. Never throws. */
export function designValues(module: SavedDesignModule, raw: unknown, left: LeftOut[] = []): Raw {
  const out: Raw = {};
  for (const [key, v] of isObj(raw) ? defined(raw) : []) {
    if (!(DESIGN_VALUE_KEYS[module] as readonly string[]).includes(key)) left.push({ path: key, key, unknown: true });
    else if (key === 'design' && isObj(v)) {
      const d = sharedDesign(module, v, 'design', left);
      if (d) out.design = d;
    } else if (key === 'states' && isObj(v)) {
      const s = states(module, v, left);
      if (Object.keys(s).length) out.states = s;
    } else if (key === 'light_options' && isObj(v)) {
      const o = pick(v, LIGHT_OPTIONS, 'light_options.', left);
      if (Object.keys(o).length) out.light_options = o;
    } else if (key === 'feedback' && isObj(v)) {
      const f = pick(v, FEEDBACK, 'feedback.', left);
      if (Object.keys(f).length) out.feedback = f;
    } else if (key === 'parts' || key === 'layers') {
      const p = key === 'parts' ? partValues(module, v, left) : layerValues(v, left);
      if (p) out[key] = p;
    } else if (key === 'severity' && Array.isArray(v)) {
      const r = ranges(v, left);
      if (r.length) out.severity = r;
    } else if (hasOwn(VALUES[module], key) && VALUES[module][key](v)) out[key] = v;
    else left.push({ path: key, key, unknown: false });
  }
  return out;
}
