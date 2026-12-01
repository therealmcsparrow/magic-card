// The tokens a live entry sets for one entity state: colour order, brightness strength, light and dark card.
import { LIVE_GLOW, LIVE_TOKENS, type LiveInput, type LiveSpec } from '../contracts/live-glow';
import { parseRgb, type Rgb } from '../icon-anim/glow-paint';

/** Token name to value; a token that is absent is unset. */
export type Look = Map<string, string>;

/** What the target's surroundings say: the card background and the icon's own colour, as written in CSS. */
export interface Surroundings {
  background?: string;
  iconColor?: string;
}

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

/** 0 on a dark card, 1 on a light one, with the narrow ramp around 152 of 255 the Fixed Glow uses. */
export function cardLightness(background: string | undefined): number {
  const c = parseRgb(background);
  return c ? clamp01((c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722 - 152) / 16) : 0;
}

/** 0..255 brightness to the strength k; 1 without a number. */
export function strength(brightness: number | undefined): number {
  if (typeof brightness !== 'number' || !Number.isFinite(brightness)) return 1;
  return LIVE_GLOW.floor + (1 - LIVE_GLOW.floor) * clamp01(brightness / 255);
}

function paint(c: Rgb, alpha: number): string {
  if (alpha <= 0) return 'transparent';
  const [r, g, b] = c.map((v) => Math.round(Math.min(255, Math.max(0, v))));
  return `rgba(${r}, ${g}, ${b}, ${Math.round(Math.min(1, alpha) * 1000) / 1000})`;
}

const validRgb = (v: unknown): v is Rgb => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

/** The tokens for an entity that is on; an entity that is off has none (the document's own colours show). */
export function liveLook(spec: LiveSpec, input: LiveInput, around: Surroundings): Look {
  const look: Look = new Map();
  if (!input.active || spec.mode === 'quiet') return look;
  const light = cardLightness(around.background);
  const k = strength(input.brightness);
  const deepen = (c: Rgb): Rgb => mixRgb(c, mixRgb(c, BLACK, 1 - LIVE_GLOW.deep), light);

  const own = parseRgb(spec.color);
  const dark = parseRgb(spec.theme?.[0]);
  const bright = parseRgb(spec.theme?.[1]);
  let colour: Rgb;
  if (own) colour = deepen(own);
  else if (validRgb(input.rgb)) colour = deepen(mixRgb(input.rgb, WHITE, LIVE_GLOW.lighten));
  else if (dark && bright) colour = mixRgb(dark, bright, light);
  else colour = deepen(mixRgb(parseRgb(around.iconColor) ?? WHITE, WHITE, 1 - LIVE_GLOW.iconMix));

  look.set(LIVE_TOKENS.bloom, paint(colour, mix(LIVE_GLOW.bloom.dark, LIVE_GLOW.bloom.light, light) * k));
  if (spec.mode === 'colours') {
    look.set(LIVE_TOKENS.color, paint(colour, k));
  } else {
    look.set(LIVE_TOKENS.color, paint(colour, 1));
    look.set(LIVE_TOKENS.fill, paint(colour, 1));
    look.set(LIVE_TOKENS.halo, paint(colour, k * (1 - light)));
  }
  return look;
}
