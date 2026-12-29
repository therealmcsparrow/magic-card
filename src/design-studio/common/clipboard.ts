import type { OwnLayer } from '../../contracts/parts';
import { layerValues, type PartLeftOut } from '../../parts/values';
import type { Bag } from '../plugin';

// The layer and the style that were copied, for this design or any other one. They are kept for the browser tab, and
// what is read back is checked again.

/** What "copy style" takes of a part or layer. */
export const STYLE_KEYS = [
  'color', 'background', 'border_color', 'border_width', 'radius', 'padding', 'font_family', 'font_size', 'font_weight', 'letter_spacing', 'shadow', 'opacity', 'effects',
  'w', 'h', 'skew_x', 'skew_y', 'corners', 'border_style', 'borders', 'gradient', 'shadows', 'text_outline', 'blur', 'brightness', 'saturate', 'hue', 'looks',
] as const;

const LAYER = 'magic-card-design-layer';
const STYLE = 'magic-card-design-style';
/** For a browser that keeps nothing. */
const memory = new Map<string, string>();

function put(key: string, value: unknown): void {
  const text = JSON.stringify(value);
  memory.delete(key);
  try {
    sessionStorage.setItem(key, text);
  } catch {
    memory.set(key, text);
  }
}

function get(key: string): string | undefined {
  try {
    return sessionStorage.getItem(key) ?? memory.get(key);
  } catch {
    return memory.get(key);
  }
}

function parsed(key: string): unknown {
  try {
    return JSON.parse(get(key) ?? 'null');
  } catch {
    return null;
  }
}

/** The style settings that are set in a part or layer. The width and height of a layer are its place, not its style. */
export const styleOf = (look: object): Bag =>
  Object.fromEntries(Object.entries(look).filter(([k, v]) => (STYLE_KEYS as readonly string[]).includes(k) && v !== undefined && !('kind' in look && (k === 'w' || k === 'h'))));

export const copyLayerToClipboard = (layer: OwnLayer): void => put(LAYER, layer);
export const copyStyleToClipboard = (style: Bag): void => put(STYLE, style);

/** The copied layer; 'none' when nothing was copied, 'unusable' when not all of it can be used. */
export function copiedLayer(): OwnLayer | 'none' | 'unusable' {
  if (get(LAYER) === undefined) return 'none';
  const left: PartLeftOut[] = [];
  const layer = layerValues([parsed(LAYER)], left)?.[0];
  return layer && !left.length ? layer : 'unusable';
}

export function copiedStyle(): Bag | undefined {
  const style = parsed(STYLE);
  if (typeof style !== 'object' || !style) return undefined;
  const known = styleOf(style);
  return Object.keys(known).length ? known : undefined;
}
