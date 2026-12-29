import type { PartLook, PartName, PartsModule } from '../contracts/parts';
import { ARCS } from '../modules/controls/gauge-arc';
import type { CardModule, GaugeModuleConfig, HassEntity } from '../types';
import { entityPaint } from '../utils/entity-color';

// The settings of the parts as CSS rules under the mark of one module. Every value has passed partValues(). Places,
// sizes and turns are the separate translate, scale and rotate properties, so a part keeps the `transform` of its own.

/** How a part takes a colour and a move. */
type Kind =
  /** HTML with text or an icon. */
  | 'box'
  /** HTML that is a surface: its colour is its fill. */
  | 'surface'
  /** Elements of the gauge's drawing that move together about the middle of the dial. */
  | 'dial'
  /** A text in the gauge's drawing, moving about itself. */
  | 'text'
  /** A piece of a text in the drawing: it cannot be moved on its own. */
  | 'piece'
  /** The copy of that text which shows only the piece: it takes the move and the shadow, the piece takes the rest. */
  | 'copy';

export interface Target {
  kind: Kind;
  /** Under the mark. */
  sel: string;
  /** Declarations for this colour, and for the background when it is not the background of a box. */
  color?: (c: string) => string[];
  background?: (c: string) => string[];
  /** Elements of the drawing that take the colour (as stroke or fill) or the background (as stroke) in place of `sel`. */
  paint?: [string, 'stroke' | 'fill' | 'background'][];
  /** Elements that have their own opacity, hidden until they are used. */
  faded?: boolean;
}

const BUTTON = (part: string): string => `.mc-button-inner>${part}`;
const SLIDER = (part: string): string => `.mc-slider-container ${part}`;
const DIAL = (name: string): string => `.mc-gauge svg [data-mc-look='${name}']`;
const ARC = "[data-mc-look='arc']";

const own = (prop: string) => (c: string): string[] => [`${prop}:${c}`];
const surface = (name: string) => (c: string): string[] => [`${name}:${c}`, `background-color:${c}`];
const target = (kind: Kind, sel: string, extra: Partial<Target> = {}): Target => ({ kind, sel, ...extra });
const boxes = (...sels: string[]): Target[] => sels.map((s) => target('box', s));

const BUTTON_PARTS: Partial<Record<PartName, Target[]>> = {
  icon: boxes(BUTTON('.mc-button-icon'), BUTTON('.mc-anim-icon')),
  label: boxes(BUTTON("[data-mc-part='name']")),
  state: boxes(BUTTON('.mc-button-state')),
};

BUTTON_PARTS.background = [target('surface', '.mc-button-inner', { color: (c) => [`background-color:${c}`] })];

const GAUGE_PARTS: Partial<Record<PartName, Target[]>> = {
  arc: [
    target('dial', DIAL('arc'), {
      paint: [
        [`path${ARC}:not([data-mc-part])`, 'stroke'],
        // the round end of the value arc is a disc of its colour
        [`circle${ARC}:not([data-mc-part])`, 'fill'],
        [`${ARC}[data-mc-part='background']`, 'background'],
      ],
    }),
  ],
  ranges: [target('dial', DIAL('ranges'), { paint: [["[data-mc-look='ranges'] path", 'stroke']] })],
  ticks: [target('dial', DIAL('ticks'), { color: own('stroke') })],
  needle: [
    target('dial', DIAL('needle'), {
      paint: [
        ["line[data-mc-look='needle']", 'stroke'],
        ["polygon[data-mc-look='needle']", 'fill'],
        ["circle[data-mc-look='needle']", 'fill'],
      ],
    }),
  ],
  limits: [target('dial', DIAL('limits'), { color: own('fill') })],
  value: [target('text', '.mc-gauge svg .mc-gauge-text', { color: own('fill') })],
  unit: [target('piece', '.mc-gauge svg .mc-gauge-unit', { color: own('fill') }), target('copy', '.mc-gauge svg .mc-gauge-unit-own', { color: () => [] })],
  name: boxes('.mc-gauge>.mc-gauge-name'),
};

const fill = (c: string): string[] => [`--mc-slider-color:${c}`, `--sl-grad:linear-gradient(${c},${c})`, `background-color:${c}`];
const surfaces = (color: (c: string) => string[], ...sels: string[]): Target[] => sels.map((s) => target('surface', SLIDER(s), { color }));
const SLIDER_PARTS: Partial<Record<PartName, Target[]>> = {
  track: surfaces(surface('--mc-slider-background'), '.mc-tile-slider-background', '.mc-sl-t', '.mc-sl-dt'),
  fill: surfaces(fill, '.mc-tile-slider-bar', '.mc-sl-f', '.mc-sl-segs', '.mc-sl-df'),
  handle: surfaces(surface('--sl-face'), '.mc-sl-th', '.mc-sl-g', '.mc-sl-dh'),
  value: [...boxes(SLIDER('.mc-slider-value'), SLIDER('.mc-sl-v')), target('box', SLIDER('.mc-sl-b'), { faded: true })],
  icon: boxes(SLIDER('.mc-sl-i')),
  ticks: boxes(SLIDER('.mc-sl-k'), SLIDER('.mc-sl-l')),
};

/** The elements of each part, under the wrapper of the module. */
export const PART_TARGETS: Record<PartsModule, Partial<Record<PartName, Target[]>>> = { button: BUTTON_PARTS, gauge: GAUGE_PARTS, slider: SLIDER_PARTS };

const SHADOWS: Record<string, string> = {
  none: 'none',
  soft: 'drop-shadow(0 1px 3px rgba(0,0,0,.3))',
  strong: 'drop-shadow(0 3px 8px rgba(0,0,0,.55))',
  glow: 'drop-shadow(0 0 6px currentColor)',
};

const round = (n: number): number => Math.round(n * 10000) / 10000;
/** A colour as configured; `entity` becomes the colour of the entity, or nothing when it has none. */
export const paintOf = (value: string | undefined, stateObj: HassEntity | undefined): string | undefined =>
  value === undefined ? undefined : /^\s*entity\b/.test(value) ? entityPaint(value, stateObj) : value;

export function move(look: PartLook, t: Target, mod: CardModule): string[] {
  const { x, y, scale, rotate } = look;
  if (t.kind === 'piece') return [];
  const out: string[] = [];
  const placed = x !== undefined || y !== undefined;
  const fx = round((x ?? 0) / 100);
  const fy = round((y ?? 0) / 100);
  // the drawing is 100 wide, so a percentage of its width is that many units
  if (placed) {
    out.push(
      t.kind === 'dial' || t.kind === 'text' || t.kind === 'copy'
        ? `translate:${round(x ?? 0)}px calc(var(--mc-vbh,0px) * ${fy})`
        : `translate:calc(var(--mc-pw,0px) * ${fx}) calc(var(--mc-ph,0px) * ${fy})`,
    );
  }
  if (scale !== undefined) out.push(`scale:${scale}`);
  if (rotate !== undefined) out.push(`rotate:${rotate}deg`);
  if (!out.length && !look.effects) return out;
  if (t.kind === 'dial') {
    const style = (mod as GaugeModuleConfig).gauge_style;
    const arc = ARCS[style && ARCS[style] ? style : 'half'];
    out.push('transform-box:view-box', `transform-origin:${arc.cx}px ${arc.cy}px`);
  } else if (t.kind === 'text') out.push('transform-box:fill-box', 'transform-origin:center');
  // the box of the copy is that of the whole text, so the middle of the unit is measured
  else if (t.kind === 'copy') out.push('transform-box:view-box', 'transform-origin:var(--mc-ux,50px) var(--mc-uy,50px)');
  return out;
}

/** The declarations of one part apart from its colours. */
function declare(look: PartLook, t: Target, mod: CardModule): string[] {
  const out = move(look, t, mod);
  const { hidden, opacity, font_size, font_weight, font_family, letter_spacing, border_width, border_color, radius, padding, shadow } = look;
  const filters: string[] = [];
  if (t.kind === 'copy') return shadow && shadow !== 'none' ? [...out, `filter:${SHADOWS[shadow]}`] : out;
  // hidden and seen through, never removed: a hidden label or value still names the control
  const alpha = hidden ? 0 : opacity;
  if (alpha !== undefined) {
    if (t.kind === 'piece') out.push(`fill-opacity:${alpha}`, `stroke-opacity:${alpha}`);
    else if (t.faded && !hidden) filters.push(`opacity(${alpha})`);
    else out.push(`opacity:${alpha}`);
  }
  if (font_size !== undefined) out.push(`font-size:${font_size}px`, `--mdc-icon-size:${font_size}px`);
  if (font_weight !== undefined) out.push(`font-weight:${font_weight}`);
  if (font_family !== undefined) out.push(`font-family:${font_family}`);
  if (letter_spacing !== undefined) out.push(`letter-spacing:${letter_spacing}px`);
  if (t.kind === 'box' || t.kind === 'surface') {
    if (border_width !== undefined || border_color !== undefined) out.push('border-style:solid', 'box-sizing:border-box');
    if (border_width !== undefined) out.push(`border-width:${border_width}px`);
    if (radius !== undefined) out.push(`border-radius:${radius}px`);
    if (padding !== undefined) out.push(`padding:${padding}px`, 'box-sizing:border-box');
  }
  if (shadow !== undefined && t.kind !== 'piece') {
    if (shadow === 'none') out.push('box-shadow:none', 'text-shadow:none');
    if (shadow !== 'none') filters.push(SHADOWS[shadow]);
  }
  if (filters.length || shadow === 'none') out.push(`filter:${filters.join(' ') || 'none'}`);
  if (border_color !== undefined && (t.kind === 'box' || t.kind === 'surface')) out.push(`border-color:${border_color}`);
  return out;
}

/**
 * The ticks and their labels are many elements: each turns and grows about the middle of the box, so together they act as
 * one. `--k` is the place of the element along the track.
 */
function pivots(at: string, mod: CardModule): string {
  const vertical = (mod as { direction?: string }).direction === 'vertical';
  const along = (side: string): string => `calc(var(--mc-${side},0px) * (.5 - var(--k,0)))`;
  const rule = (sel: string, gap: number): string => {
    const across = `calc(var(--sl-t,0px) / -2 - ${gap}px)`;
    if (vertical) return `${at} ${SLIDER(sel)}{transform-origin:${across} calc(var(--mc-ph,0px) * (var(--k,0) - .5))!important}`;
    return (
      `${at} ${SLIDER(sel)}{transform-origin:${along('pw')} ${across}!important}` +
      `${at} .mc-tile-slider[data-mc-rtl] ${sel}{transform-origin:calc(var(--mc-pw,0px) * (var(--k,0) - .5)) ${across}!important}`
    );
  };
  return rule('.mc-sl-k', 3) + rule('.mc-sl-l', vertical ? 14 : 12);
}

/** Half of itself back along an axis, undone by the growth `--sc` of a handle that is held. */
const HELD = 'calc(50% - 50% / var(--sc,1))';
/**
 * Elements of a slider that a `transform` of their own puts in place: the middle that is seen, on a horizontal, a vertical
 * and a right-to-left slider. About any other point a turn or a size would also move them.
 */
const MIDDLES: Partial<Record<PartName, [sels: string[], horizontal: string, vertical: string, rtl: string][]>> = {
  fill: [
    [
      ['.mc-tile-slider-bar'],
      'calc(var(--slider-value,0) * 50%) 50%',
      '50% calc(100% - var(--slider-value,0) * 50%)',
      'calc(100% - var(--slider-value,0) * 50%) 50%',
    ],
  ],
  handle: [[['.mc-sl-th', '.mc-sl-dh'], `${HELD} ${HELD}`, `${HELD} ${HELD}`, `calc(50% + 50% / var(--sc,1)) ${HELD}`]],
  value: [
    [['.mc-sl-v'], '50% 0', '0 50%', '50% 0'],
    [['.mc-sl-b'], '0 50%', '50% 0', '100% 50%'],
  ],
};

function middles(at: string, name: PartName): string {
  const rule = (track: string, sels: string[], origin: string): string =>
    `${sels.map((s) => `${at} ${track} ${s}`).join(',')}{transform-origin:${origin}!important}`;
  return (MIDDLES[name] ?? [])
    .map(
      ([sels, horizontal, vertical, rtl]) =>
        rule('.mc-tile-slider', sels, horizontal) + rule('.mc-tile-slider--vertical', sels, vertical) + rule('.mc-tile-slider[data-mc-rtl]', sels, rtl),
    )
    .join('');
}

/** The rules of all parts of one module; `at` is its mark selector. */
export function partCss(
  type: PartsModule,
  parts: Partial<Record<PartName, PartLook>>,
  at: string,
  mod: CardModule,
  stateObj: HassEntity | undefined,
): string {
  const table = PART_TARGETS[type];
  let css = '';
  const add = (sels: string[], decls: string[]): void => {
    if (decls.length) css += `${sels.map((s) => `${at} ${s}`).join(',')}{${decls.map((d) => `${d}!important;`).join('')}}`;
  };
  for (const [name, look] of Object.entries(parts) as [PartName, PartLook][]) {
    const targets = table[name] ?? [];
    const colour = paintOf(look.color, stateObj);
    const back = paintOf(look.background, stateObj);
    for (const t of targets) {
      const decls = declare(look, t, mod);
      if (colour !== undefined && !t.paint) decls.push(...(t.color?.(colour) ?? [`color:${colour}`, `-webkit-text-fill-color:${colour}`]));
      if (back !== undefined && (t.kind === 'box' || t.kind === 'surface')) decls.push(`background-color:${back}`);
      add([t.sel], decls);
      for (const [elements, how] of t.paint ?? []) {
        const value = how === 'background' ? back : colour;
        if (value !== undefined) add([`.mc-gauge svg ${elements}`], [`${how === 'fill' ? 'fill' : 'stroke'}:${value}`]);
      }
    }
    if (type === 'slider' && (look.scale !== undefined || look.rotate !== undefined || look.effects)) css += name === 'ticks' ? pivots(at, mod) : middles(at, name);
  }
  return css;
}

/** True when a rule of these parts reads the size of the box. */
export const partsNeedSize = (type: PartsModule, parts: Partial<Record<PartName, PartLook>> | undefined): boolean =>
  Object.entries(parts ?? {}).some(
    ([name, l]) =>
      (type !== 'gauge' && (l.x !== undefined || l.y !== undefined)) ||
      (type === 'gauge' && name === 'unit' && (l.scale !== undefined || l.rotate !== undefined)) ||
      (type === 'gauge' && name === 'name' && (l.x !== undefined || l.y !== undefined)) ||
      (type === 'slider' && name === 'ticks' && (l.scale !== undefined || l.rotate !== undefined)),
  );
