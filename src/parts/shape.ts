import type { Gradient, OwnLayer, PartLook, PartShadow } from '../contracts/parts';
import type { HassEntity } from '../types';
import { paintOf } from './targets/shared';

// Stretch, skew, filters and gradients as CSS. Every value has passed the check of ./values.

type Effected = Pick<PartLook, 'blur' | 'brightness' | 'saturate' | 'hue'>;

/** `scale` of a part that is stretched: its size times `w` and `h`. */
export function scaleOf({ scale, w, h }: PartLook): string | undefined {
  if (w === undefined && h === undefined) return scale === undefined ? undefined : `${scale}`;
  const n = (share = 100): number => Math.round((scale ?? 1) * share * 100) / 10000;
  return `${n(w)} ${n(h)}`;
}

export const skewed = ({ skew_x, skew_y }: Pick<PartLook, 'skew_x' | 'skew_y'>): boolean => skew_x !== undefined || skew_y !== undefined;

/** A held animation adds the skew to whatever `transform` the element has; a move is listed after it. */
export const SKEW_ANIMATION = 'mc-parts-skew 1s both paused';

export const skew = (look: PartLook): string[] =>
  skewed(look) ? [`--mc-skx:${look.skew_x ?? 0}deg`, `--mc-sky:${look.skew_y ?? 0}deg`, `animation:${SKEW_ANIMATION}`, 'animation-composition:add'] : [];

export const filtersOf = ({ blur, brightness, saturate, hue }: Effected): string[] => [
  ...(blur === undefined ? [] : [`blur(${blur}px)`]),
  ...(brightness === undefined ? [] : [`brightness(${brightness})`]),
  ...(saturate === undefined ? [] : [`saturate(${saturate})`]),
  ...(hue === undefined ? [] : [`hue-rotate(${hue}deg)`]),
];

const colourOf = (value: string, stateObj: HassEntity | undefined): string => paintOf(value, stateObj) ?? 'currentColor';

/** The named shadows as filters. */
export const SHADOWS: Record<string, string> = {
  none: 'none',
  soft: 'drop-shadow(0 1px 3px rgba(0,0,0,.3))',
  strong: 'drop-shadow(0 3px 8px rgba(0,0,0,.55))',
  glow: 'drop-shadow(0 0 6px currentColor)',
};

export const dropShadows = (shadows: PartShadow[], stateObj: HassEntity | undefined): string[] =>
  shadows.map((s) => `drop-shadow(${s.x}px ${s.y}px ${s.blur ?? 0}px ${colourOf(s.color, stateObj)})`);

export const boxShadow = (shadows: PartShadow[], stateObj: HassEntity | undefined): string =>
  shadows.map((s) => `${s.inset ? 'inset ' : ''}${s.x}px ${s.y}px ${s.blur ?? 0}px ${s.spread ?? 0}px ${colourOf(s.color, stateObj)}`).join(',') || 'none';

export const stopsOf = (g: Gradient, stateObj: HassEntity | undefined): { color: string; at: number }[] =>
  g.stops.map(({ color, at }) => ({ color: colourOf(color, stateObj), at })).sort((a, b) => a.at - b.at);

export function gradientCss(g: Gradient, stateObj: HassEntity | undefined): string {
  const stops = stopsOf(g, stateObj).map((s) => `${s.color} ${s.at}%`).join(',');
  if (g.type === 'radial') return `radial-gradient(circle,${stops})`;
  return g.type === 'conic' ? `conic-gradient(from ${g.angle ?? 0}deg,${stops})` : `linear-gradient(${g.angle ?? 180}deg,${stops})`;
}

/** The inline style of a layer for its filters, shadows, gradient and outline. */
export function layerEffects(l: OwnLayer, stateObj: HassEntity | undefined): string[] {
  const filters = [...(l.shadows ? dropShadows(l.shadows, stateObj) : []), ...filtersOf(l)];
  const out = filters.length ? [`filter:${filters.join(' ')}`] : [];
  if (l.text_outline) out.push(`-webkit-text-stroke:${l.text_outline.width}px ${colourOf(l.text_outline.color, stateObj)}`, 'paint-order:stroke fill');
  if (l.gradient && l.kind === 'text') out.push(`background-image:${gradientCss(l.gradient, stateObj)}`, '-webkit-background-clip:text', 'background-clip:text', '-webkit-text-fill-color:transparent');
  return out;
}
