import type { PartLook, PartName, PartsModule } from '../contracts/parts';
import type { CardModule, HassEntity } from '../types';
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
        if (value !== undefined) add([`${paintIn ?? ''} ${elements}`.trim()], [`${how === 'fill' ? 'fill' : 'stroke'}:${value}`]);
      }
    }
    css += extra?.(at, name, look, mod) ?? '';
  }
  return css;
}

/** True when a rule of these parts reads the size of the box. */
export const partsNeedSize = (type: PartsModule, parts: Partial<Record<PartName, PartLook>> | undefined): boolean => {
  const { needSize } = MODULE_PARTS[type];
  return Object.entries(parts ?? {}).some(([name, l]) => (needSize ? needSize(name as PartName, l) : moved(l)));
};
