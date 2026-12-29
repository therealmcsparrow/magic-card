import { ENTITY_PAINT_RE } from '../contracts/entity-colour';
import {
  BACKGROUND_EFFECT_PARTS, BORDER_SIDES, BORDER_STYLES, EFFECT_LIMITS, EFFECTS_MAX, GRADIENT_STOPS, GRADIENT_TYPES, LAYER_EFFECT_KEYS, LAYER_LOOK_KEYS, LOOK_MODES, LOOKS_MAX, SHADOWS_MAX, partSettings, FILL_EFFECT_PARTS, FILL_EFFECTS, PART_BACKGROUNDS, PART_MOVES, PLAY_MODES, LAYER_ANIMATIONS, LAYER_ID_RE, LAYER_KINDS, LAYER_LIMITS, LAYER_SHOWS, LAYER_STATES_MAX, LAYER_STATE_MAX_CHARS, LAYER_SVG_MAX_BYTES,
  LAYER_TEXT_MAX_CHARS, LAYERS_SVG_MAX_BYTES, MAX_LAYERS, PART_FONT_MAX_CHARS, PART_LIMITS, PART_NAMES, PART_SHADOWS,
  type OwnLayer, type PartEffect, type PartLook, type PartName, type PartsModule,
} from '../contracts/parts';
import { usableDrawings } from '../slider-look/drawings';
import { safeColor } from '../utils/safe-css';

// Which values `parts` and `layers` may hold: for a card that draws them, and for a design that is saved, applied or read
// from a file. What passes, validate_design and validate_slider of Magic Card Utils take too. Plain code, no DOM.

type Raw = Record<string, unknown>;
type Check = (v: unknown) => boolean;

/** What was left out: `unknown` is no setting of a part or layer, otherwise the value is not usable. */
export interface PartLeftOut {
  path: string;
  key: string;
  unknown: boolean;
}

const hasOwn = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const bool: Check = (v) => typeof v === 'boolean';
const oneOf = (all: readonly string[]): Check => (v) => all.includes(v as string);
const icon: Check = (v) => typeof v === 'string' && v.length <= 128 && /^[a-z0-9_-]+:[a-z0-9_.-]+$/i.test(v);
/** A colour, or `entity` with an optional strength; an entity id belongs to one card. Printable ASCII. */
const colour: Check = (v) => {
  if (typeof v !== 'string' || v.length > 256 || !/^[ -~]*$/.test(v)) return false;
  const paint = ENTITY_PAINT_RE.exec(v.trim());
  if (paint) return paint[1] === undefined;
  return !/[a-z_]\w*\.[a-z0-9_]/i.test(v) && safeColor(v) !== undefined;
};
/** Free text: no template, and no half of a character pair, which is no valid UTF-8. */
const text = (max: number): Check => (v) => typeof v === 'string' && v.length <= max && !/\{[{%#]|\p{Cs}/u.test(v);
const font: Check = (v) => typeof v === 'string' && v.length <= PART_FONT_MAX_CHARS && /^(?:[A-Za-z0-9 _-]+|"[A-Za-z0-9 _-]+"|'[A-Za-z0-9 _-]+')(?:, *(?:[A-Za-z0-9 _-]+|"[A-Za-z0-9 _-]+"|'[A-Za-z0-9 _-]+')){0,3}$/.test(v);

export const isPlayWhen: Check = (v) =>
  isObj(v) &&
  oneOf(PLAY_MODES)(v.mode) &&
  Object.entries(v).every(([k, x]) => k === 'mode' || (k === 'value' && num(x))) &&
  (!/^(above|below)$/.test(v.mode as string) || num(v.value));

/** The effects a part can have. */
export const effectTypes = (module: PartsModule, part: string): string[] => [
  // of the backgrounds, only the button's moves
  ...(part === 'background' && module !== 'button' ? [] : PART_MOVES),
  ...(FILL_EFFECT_PARTS[module]?.includes(part) ? FILL_EFFECTS : []),
  ...(BACKGROUND_EFFECT_PARTS[module]?.includes(part) ? PART_BACKGROUNDS : []),
];

const limits = (all: Record<string, readonly [number, number]>): Record<string, Check> =>
  Object.fromEntries(Object.entries(all).map(([key, [lo, hi]]) => [key, (v: unknown) => num(v) && (v as number) >= lo && (v as number) <= hi]));

const within = ([lo, hi]: readonly [number, number]): Check => (v) => num(v) && (v as number) >= lo && (v as number) <= hi;
/** An object with these keys only, each usable, and the needed ones present. */
const shape = (checks: Record<string, Check>, needed: string[] = []): Check => (v) =>
  isObj(v) && Object.entries(v).every(([k, x]) => hasOwn(checks, k) && checks[k](x)) && needed.every((k) => v[k] !== undefined);
const list = (min: number, max: number, each: Check): Check => (v) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(each);

const E = EFFECT_LIMITS;
const side = shape({ width: within(E.side_width), color: colour, style: oneOf(BORDER_STYLES) });
const EFFECT_CHECKS = {
  gradient: shape(
    { type: oneOf(GRADIENT_TYPES), angle: within(E.angle), stops: list(GRADIENT_STOPS[0], GRADIENT_STOPS[1], shape({ color: colour, at: within(E.at) }, ['color', 'at'])) },
    ['type', 'stops'],
  ),
  shadows: list(0, SHADOWS_MAX, shape(
    { x: within(E.offset), y: within(E.offset), blur: within(E.shadow_blur), spread: within(E.spread), color: colour, inset: bool },
    ['x', 'y', 'color'],
  )),
  text_outline: shape({ width: within(E.outline_width), color: colour }, ['width', 'color']),
};
const PART: Record<string, Check> = {
  ...limits(PART_LIMITS), ...EFFECT_CHECKS, hidden: bool, color: colour, font_family: font, background: colour, border_color: colour, shadow: oneOf(PART_SHADOWS),
  corners: list(4, 4, within(E.corner)), border_style: oneOf(BORDER_STYLES), borders: shape(Object.fromEntries(BORDER_SIDES.map((s) => [s, side]))),
};

const condition: Check = (v) => {
  if (!shape({ mode: oneOf(LOOK_MODES), value: num, to: num, states: list(1, LAYER_STATES_MAX, text(LAYER_STATE_MAX_CHARS)) }, ['mode'])(v)) return false;
  const { mode, value, to, states } = v as Raw;
  if (mode === 'state') return states !== undefined;
  return !/^(above|below|between)$/.test(mode as string) || (value !== undefined && (mode !== 'between' || to !== undefined));
};

const { font_size, font_weight, ...box } = limits(LAYER_LIMITS);
const when: Check = (v) =>
  isObj(v) &&
  Object.entries(v).every(([k, x]) =>
    k === 'states'
      ? Array.isArray(x) && x.length <= LAYER_STATES_MAX && x.every(text(LAYER_STATE_MAX_CHARS))
      : (k === 'above' || k === 'below') && num(x));
const svg: Check = (v) =>
  typeof v === 'string' && v.length <= LAYER_SVG_MAX_BYTES && new TextEncoder().encode(v).length <= LAYER_SVG_MAX_BYTES && !!usableDrawings({ track: { svg: v } });
const LAYER: Record<string, Check> = {
  ...box, ...Object.fromEntries(LAYER_EFFECT_KEYS.map((k) => [k, PART[k]])), ...EFFECT_CHECKS, id: (v) => typeof v === 'string' && LAYER_ID_RE.test(v), kind: oneOf(LAYER_KINDS), name: text(LAYER_TEXT_MAX_CHARS), color: colour, hidden: bool, locked: bool,
  behind: bool, when, animate: oneOf(LAYER_ANIMATIONS), play: isPlayWhen,
};
const KIND: Record<OwnLayer['kind'], Record<string, Check>> = {
  text: { text: text(LAYER_TEXT_MAX_CHARS), show: oneOf(LAYER_SHOWS), font_size, font_weight, font_family: font },
  icon: { icon },
  svg: { svg },
};

function pick(raw: Raw, checks: Record<string, Check>, path: string, left: PartLeftOut[]): Raw {
  const out: Raw = {};
  for (const [key, v] of Object.entries(raw)) {
    if (v === undefined) continue;
    const known = hasOwn(checks, key);
    if (known && checks[key](v)) out[key] = typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    else left.push({ path: `${path}${key}`, key, unknown: !known });
  }
  return out;
}

const EFFECT: Record<string, Check> = {
  type: (v) => typeof v === 'string', duration: (v) => num(v) && (v as number) >= 0.2 && (v as number) <= 20, color: colour, play: isPlayWhen,
};

/** The usable effects of one part; an entry with anything unusable is left out whole. */
function effects(module: PartsModule, part: string, raw: unknown, path: string, left: PartLeftOut[]): PartEffect[] {
  const out: PartEffect[] = [];
  const leave = (at: string, unknown: boolean): void => void left.push({ path: at, key: 'effects', unknown });
  if (!Array.isArray(raw)) {
    leave(path, false);
    return out;
  }
  const types = effectTypes(module, part);
  const moves = PART_MOVES as readonly string[];
  const known = [...moves, ...FILL_EFFECTS, ...PART_BACKGROUNDS] as string[];
  raw.forEach((e: unknown, i) => {
    const at = `${path}.${i}`;
    const inner: PartLeftOut[] = [];
    if (!isObj(e) || typeof e.type !== 'string') return leave(at, false);
    if (!types.includes(e.type)) return leave(at, !known.includes(e.type));
    const entry = pick(e, EFFECT, `${at}.`, inner) as unknown as PartEffect;
    if (inner.length) return leave(at, inner.some((l) => l.unknown));
    if (out.length >= EFFECTS_MAX || (moves.includes(entry.type) && out.some((o) => moves.includes(o.type)))) return leave(at, false);
    out.push(entry);
  });
  return out;
}

/** The usable rules of `looks`; a rule with anything unusable is left out whole. `read` gives the usable look. */
function rules(raw: unknown, path: string, left: PartLeftOut[], read: (look: Raw, at: string, left: PartLeftOut[]) => Raw): Raw[] {
  const out: Raw[] = [];
  const leave = (at: string, unknown: boolean): void => void left.push({ path: at, key: 'looks', unknown });
  if (!Array.isArray(raw)) {
    leave(path, false);
    return out;
  }
  raw.forEach((r: unknown, i) => {
    const at = `${path}.${i}`;
    if (out.length >= LOOKS_MAX || !shape({ if: condition, look: isObj }, ['if', 'look'])(r)) return leave(at, false);
    const rule = r as { if: Raw; look: Raw };
    const inner: PartLeftOut[] = [];
    const look = read(rule.look, `${at}.look.`, inner);
    if (inner.length || !Object.keys(look).length) return leave(at, inner.some((l) => l.unknown));
    out.push({ if: JSON.parse(JSON.stringify(rule.if)), look });
  });
  return out;
}

/** The usable look of one part; `ruled` for the look of a rule, which has no rules of its own and no timing of effects. */
function lookValues(module: PartsModule, name: string, v: Raw, path: string, left: PartLeftOut[], ruled = false): Raw {
  const { effects: fx, looks, ...rest } = v;
  const taken = partSettings(module, name);
  const checks = Object.fromEntries(taken.filter((k) => hasOwn(PART, k)).map((k) => [k, PART[k]]));
  const look = pick(rest, checks, path, left);
  if (fx !== undefined) {
    const usableFx = effects(module, name, fx, `${path}effects`, left);
    if (ruled && usableFx.some((e) => e.play)) left.push({ path: `${path}effects`, key: 'effects', unknown: false });
    else if (usableFx.length) look.effects = usableFx;
  }
  if (looks !== undefined) {
    if (ruled || !taken.includes('looks')) left.push({ path: `${path}looks`, key: 'looks', unknown: !ruled });
    else {
      const usableRules = rules(looks, `${path}looks`, left, (l, at, inner) => lookValues(module, name, l, at, inner, true));
      if (usableRules.length) look.looks = usableRules;
    }
  }
  return look;
}

/** The usable part settings of `raw`, or undefined when none is left. Never throws. */
export function partValues(module: PartsModule, raw: unknown, left: PartLeftOut[] = []): Partial<Record<PartName, PartLook>> | undefined {
  const out: Raw = {};
  if (!isObj(raw)) {
    if (raw !== undefined) left.push({ path: 'parts', key: 'parts', unknown: false });
    return undefined;
  }
  for (const [name, v] of Object.entries(raw)) {
    if (v === undefined) continue;
    const path = `parts.${name}`;
    const known = (PART_NAMES[module] as readonly string[]).includes(name);
    if (!known || !isObj(v)) left.push({ path, key: name, unknown: !known });
    else {
      const look = lookValues(module, name, v, `${path}.`, left);
      if (Object.keys(look).length) out[name] = look;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

/** The usable layers of `raw`, or undefined when none is left. Never throws. */
export function layerValues(raw: unknown, left: PartLeftOut[] = []): OwnLayer[] | undefined {
  if (!Array.isArray(raw)) {
    if (raw !== undefined) left.push({ path: 'layers', key: 'layers', unknown: false });
    return undefined;
  }
  const out: Raw[] = [];
  let bytes = 0;
  raw.forEach((v: unknown, i) => {
    const path = `layers.${i}`;
    if (out.length >= MAX_LAYERS || !isObj(v) || !LAYER.kind(v.kind)) return left.push({ path, key: 'layers', unknown: false });
    const checks: Record<string, Check> = { ...LAYER, ...KIND[v.kind as OwnLayer['kind']] };
    if (v.kind !== 'text') delete checks.text_outline;
    const { looks, ...rest } = v;
    const layer = pick(rest, checks, `${path}.`, left);
    if (looks !== undefined) {
      const ruled = Object.fromEntries(LAYER_LOOK_KEYS.filter((k) => hasOwn(checks, k)).map((k) => [k, checks[k]]));
      const usableRules = rules(looks, `${path}.looks`, left, (l, at, inner) => pick(l, ruled, at, inner));
      if (usableRules.length) layer.looks = usableRules;
    }
    if (typeof layer.svg === 'string') {
      const size = new TextEncoder().encode(layer.svg).length;
      if (bytes + size > LAYERS_SVG_MAX_BYTES) return left.push({ path, key: 'layers', unknown: false });
      bytes += size;
    }
    return out.push(layer);
  });
  return out.length ? (out as unknown as OwnLayer[]) : undefined;
}
