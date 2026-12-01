import type { AnimationDoc } from '../../../anim-studio/model';
import type { CataloguePreset } from '../../../contracts/preset-catalogue';
import { LIVE_GLOW, LIVE_TOKENS, type GlowTheme } from '../../../contracts/live-glow';
import { parseRgb, type Rgb } from '../../../icon-anim/glow-paint';

// A catalogue preset set to Follows entity (contract preset-catalogue 1.2.0, live-glow): its document with every listed colour
// swapped for the live colour token, the original as the fallback, so an unset token leaves the preset as it is.

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The preset's document with each colour of its `glow.colors` written as var(--mc-glow-color,<original>). */
export function liveCatalogueDoc(entry: CataloguePreset): AnimationDoc {
  const doc = entry.build();
  const colours = [...(entry.glow?.colors ?? [])].sort((a, b) => b.length - a.length);
  if (!colours.length) return doc;
  const found = new RegExp(colours.map(escape).join('|'), 'g');
  const swap = (v: unknown): unknown =>
    typeof v === 'string'
      ? v.replace(found, (c) => `var(${LIVE_TOKENS.color},${c})`)
      : Array.isArray(v)
        ? v.map(swap)
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)]))
          : v;
  return swap(doc) as AnimationDoc;
}

const hex = (c: Rgb): string => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** The theme pair stored beside `icon_follows`: the preset's glow colour and its light-card partner (deep towards black); undefined without a colour. */
export function catalogueGlowTheme(entry: CataloguePreset): GlowTheme | undefined {
  const dark = parseRgb(entry.glow?.color);
  return dark && [hex(dark), hex(dark.map((v) => Math.round(v * LIVE_GLOW.deep)) as Rgb)];
}
