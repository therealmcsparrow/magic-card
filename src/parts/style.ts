import { BORDER_SIDES, PART_KINDS, type PartKind, type PartLook, type PartName, type PartsModule } from '../contracts/parts';
import { svg } from 'lit';
import type { CardModule, GaugeModuleConfig, HassEntity } from '../types';
import { drawingHeight } from '../modules/controls/gauge-arc';
import { boxShadow, dropShadows, filtersOf, gradientCss } from './shape';
import type { Inside } from './size';
import { svgGradient } from './svg-gradient';
import { MODULE_PARTS } from './targets';
import { move, moved, paintOf, type Target } from './targets/shared';

// The settings of the parts as CSS rules under the mark of one module. Every value has passed partValues(). Places,
// sizes and turns are the separate translate, scale and rotate properties, so a part keeps the `transform` of its own.

export { move, paintOf, type Target };

/** The elements of each part, under the wrapper of the module. */
export const PART_TARGETS = Object.fromEntries(Object.entries(MODULE_PARTS).map(([m, p]) => [m, p.targets])) as Record<PartsModule, Partial<Record<PartName, Target[]>>>;

const SHADOWS: Record<string, string> = {
  none: 'none',
  soft: 'drop-shadow(0 1px 3px rgba(0,0,0,.3))',
  strong: 'drop-shadow(0 3px 8px rgba(0,0,0,.55))',
  glow: 'drop-shadow(0 0 6px currentColor)',
};

/** `w` and `h` stretch the drawn part, so borders and corners are written the other way round. */
function against({ w = 100, h = 100 }: PartLook) {
  const even = w === 100 && h === 100;
  const by = (px: number, share: number): string => `${Math.round((px * 10000) / share) / 100}px`;
  return {
    widthOf: (px: number): string => (even ? `${px}px` : `${by(px, h)} ${by(px, w)}`),
    cornersOf: (px: number[]): string => {
      const flat = px.map((c) => (even ? `${c}px` : by(c, w))).join(' ');
      return even ? flat : `${flat}/${px.map((c) => by(c, h)).join(' ')}`;
    },
    sideOf: (px: number, side: string): string => (even ? `${px}px` : by(px, side === 'top' || side === 'bottom' ? h : w)),
  };
}

/** The declarations of one part apart from its colours. */
function declare(look: PartLook, t: Target, mod: CardModule, kind: PartKind, stateObj: HassEntity | undefined): string[] {
  const out = move(look, t, mod);
  if (t.kind === 'carrier') return out;
  const { hidden, opacity, font_size, font_weight, font_family, letter_spacing, border_width, border_color, radius, padding, shadow } = look;
  const filters: string[] = [];
  const { widthOf, cornersOf, sideOf } = against(look);
  const { corners, border_style, borders, shadows, text_outline } = look;
  // a list of shadows beats the named one; only a surface has spread and inset
  const onBox = !!shadows && (t.kind === 'surface' || kind === 'background');
  const cast = shadows && !onBox ? dropShadows(shadows, stateObj) : [];
  if (t.kind === 'copy') {
    const own = shadows ? cast : shadow && shadow !== 'none' ? [SHADOWS[shadow]] : [];
    return own.length ? [...out, `filter:${own.join(' ')}`] : out;
  }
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
    if (border_width !== undefined) out.push(`border-width:${widthOf(border_width)}`);
    if (radius !== undefined) out.push(`border-radius:${cornersOf([radius])}`);
    if (padding !== undefined) out.push(`padding:${padding}px`, 'box-sizing:border-box');
  }
  const none = !shadows && shadow === 'none';
  if (shadows && t.kind !== 'piece') {
    out.push(`box-shadow:${onBox ? boxShadow(shadows, stateObj) : 'none'}`, 'text-shadow:none');
    filters.push(...cast);
  } else if (shadow !== undefined && t.kind !== 'piece') {
    if (shadow === 'none') out.push('box-shadow:none', 'text-shadow:none');
    if (shadow !== 'none') filters.push(SHADOWS[shadow]);
  }
  if (t.kind !== 'piece') filters.push(...filtersOf(look));
  if (filters.length || none) out.push(`filter:${filters.join(' ') || 'none'}`);
  if (text_outline) {
    const stroke = paintOf(text_outline.color, stateObj) ?? 'currentColor';
    if (t.kind === 'box') out.push(`-webkit-text-stroke:${text_outline.width}px ${stroke}`, 'paint-order:stroke fill');
    else out.push(`stroke:${stroke}`, `stroke-width:${text_outline.width}px`, 'vector-effect:non-scaling-stroke', 'paint-order:stroke');
  }
  if (t.kind === 'box' || t.kind === 'surface') {
    if (border_color !== undefined) out.push(`border-color:${border_color}`);
    if (corners) out.push(`border-radius:${cornersOf(corners)}`);
    if (border_style) out.push(`border-style:${border_style}`);
    for (const side of BORDER_SIDES) {
      const b = borders?.[side];
      if (b) out.push(`border-${side}:${sideOf(b.width ?? border_width ?? 1, side)} ${b.style ?? border_style ?? 'solid'} ${paintOf(b.color ?? border_color, stateObj) ?? 'currentColor'}`, 'box-sizing:border-box');
    }
  }
  return out;
}

/** A gradient as the fill of HTML: the surface, the text or the line. A drawing takes it in gradientRules. */
function gradientDecls(kind: PartKind, look: PartLook, stateObj: HassEntity | undefined): string[] {
  if (kind === 'shape' || kind === 'label') return [];
  const image = gradientCss(look.gradient!, stateObj);
  if (kind === 'line') return [`border-image:${image} 1`];
  if (kind === 'box') return [`background-image:${image}`, '-webkit-background-clip:text', 'background-clip:text', '-webkit-text-fill-color:transparent'];
  return [`background-image:${image}`];
}

const gradientId = (at: string, name: string): string => `mcg-${/'(\w+)'/.exec(at)![1]}-${name}`;

/** The elements of the drawing that take the gradient, as the colour of the part is taken. */
function gradientRules(type: PartsModule, name: PartName, at: string, targets: Target[], paintIn: string | undefined): string {
  const url = `url(#${gradientId(at, name)})!important`;
  return targets
    .flatMap((t): [string, string[]][] => {
      if (t.paint) return t.paint.map(([elements, how]) => [`${paintIn ?? ''} ${elements}`.trim(), [how === 'fill' ? 'fill' : 'stroke']]);
      const stroked = type === 'gauge' && name === 'ticks';
      return [[t.sel, stroked || name === 'line' ? ['stroke'] : ['fill']]];
    })
    .map(([sel, props]) => `${at} ${sel}{${props.map((p) => `${p}:${url}`).join(';')}}`)
    .join('');
}

/** The definitions of those gradients, put into the drawing of the module. */
export function gradientDefs(type: PartsModule, parts: Partial<Record<PartName, PartLook>>, mark: string, stateObj: HassEntity | undefined, mod: CardModule): Inside | undefined {
  const kinds = PART_KINDS[type] as Record<string, PartKind>;
  const drawn = Object.entries(parts).filter(([name, l]) => l.gradient && (kinds[name] === 'shape' || kinds[name] === 'label'));
  if (!drawn.length) return;
  const [width, height] = type === 'graphs' ? [200, 60] : [100, type === 'clock' ? 100 : drawingHeight(mod as GaugeModuleConfig, false)];
  const defs = drawn.map(([name, l]) => svgGradient(`mcg-${mark}-${name}`, l.gradient!, stateObj, width, height));
  return { sel: type === 'graphs' ? '.mc-graphs>svg' : type === 'clock' ? '.mc-clock>svg' : '.mc-gauge>svg', content: svg`<defs>${defs}</defs>` };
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
  const { paintIn, extra } = MODULE_PARTS[type];
  const kinds = PART_KINDS[type] as Record<string, PartKind>;
  let css = '';
  const add = (sels: string[], decls: string[]): void => {
    if (decls.length) css += `${sels.map((s) => `${at} ${s}`).join(',')}{${decls.map((d) => `${d}!important;`).join('')}}`;
  };
  for (const [name, look] of Object.entries(parts) as [PartName, PartLook][]) {
    const targets = table[name] ?? [];
    const colour = paintOf(look.color, stateObj);
    const back = paintOf(look.background, stateObj);
    for (const t of targets) {
      const decls = declare(look, t, mod, kinds[name], stateObj);
      if (colour !== undefined && !t.paint) decls.push(...(t.color?.(colour) ?? [`color:${colour}`, `-webkit-text-fill-color:${colour}`]));
      if (back !== undefined && (t.kind === 'box' || t.kind === 'surface')) decls.push(`background-color:${back}`);
      const image = look.gradient && t.kind !== 'carrier' && gradientDecls(kinds[name], look, stateObj);
      if (image) decls.push(...image);
      add([t.sel], decls);
      for (const [elements, how] of t.paint ?? []) {
        const value = how === 'background' ? back : colour;
        if (value !== undefined) add([`${paintIn ?? ''} ${elements}`.trim()], [`${how === 'fill' ? 'fill' : 'stroke'}:${value}`]);
      }
    }
    css += extra?.(at, name, look, mod) ?? '';
    if (look.gradient && (kinds[name] === 'shape' || kinds[name] === 'label')) css += gradientRules(type, name, at, targets, paintIn);
  }
  return css;
}

/** True when a rule of these parts reads the size of the box. */
export const partsNeedSize = (type: PartsModule, parts: Partial<Record<PartName, PartLook>> | undefined): boolean => {
  const { needSize } = MODULE_PARTS[type];
  return Object.entries(parts ?? {}).some(([name, l]) => (needSize ? needSize(name as PartName, l) : moved(l)));
};
