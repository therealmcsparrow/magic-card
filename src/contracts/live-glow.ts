import type { CSSResultGroup } from 'lit';
import type { CompiledV2 } from '../anim-studio/compile-v2';

/**
 * Contract: live glow. Version 1.0.0. An entry with `icon_follows: entity` follows its resolved entity (state, colour,
 * brightness) live. The editor derives documents that read the tokens below; resolve attaches a LiveV2; the runtime
 * hands it to the live-glow chunk (LiveGlowModule, loaded quiet), which sets the tokens and LIVE_ATTR on the target.
 * Unset tokens mean the off look: a library icon looks like Living, a catalogue preset like its own colours.
 */
export const LIVE_GLOW_CONTRACT_VERSION = '1.0.0';

/** AnimationConfig keys (types.ts). Absent `icon_follows` is Fixed: the card renders exactly as before. */
export type IconFollows = 'entity';
/** The theme glow pair the editor stores for the entry: [dark card colour, light card colour], `#rrggbb`. */
export type GlowTheme = [string, string];

/** CSS custom properties the derived documents read and the chunk sets. */
export const LIVE_TOKENS = {
  /** Accent part colour lanes (library) and the listed preset colours (catalogue). Document fallback: currentColor (library), the original colour (catalogue). */
  color: '--mc-glow-color',
  /** Fill of glow-only shapes and of the lit copy laid over a `shape:` accent. Document fallback: transparent. */
  fill: '--mc-glow-fill',
  /** Halo stroke. Document fallback: transparent. Already transparent on a light card. */
  halo: '--mc-glow-halo',
  /** Colour of the one gradient bloom (the chunk's styles draw it). Fallback: transparent. */
  bloom: '--mc-glow-bloom',
} as const;

/** Attribute on the target element: 'on' while the entity is active, 'off' otherwise (off, unavailable, unknown, no entity). */
export const LIVE_ATTR = 'mc-live';
/** Boolean attribute on the target element of a Quiet entry: while 'off', its motion stops at rest. */
export const LIVE_QUIET_ATTR = 'mc-live-quiet';

/**
 * Numbers. Colour order: the entry's colour, else the entity's rgb_color lightened by `lighten` (active only), else
 * `glow_theme`, else `iconMix` of the icon colour with white. Light card: `deep` towards black, no halo, bloom `bloom.light`.
 * Strength k = `floor + (1 - floor) * brightness / 255` (1 without brightness) scales halo, bloom and catalogue alpha.
 */
export const LIVE_GLOW = {
  lighten: 0.4,
  iconMix: 0.45,
  deep: 0.7,
  floor: 0.4,
  bloom: { dark: 0.3, light: 0.12 },
} as const;

/** What resolve attaches for one entry. */
export interface LiveSpec {
  /** glow: library Glow; quiet: library Quiet; colours: a catalogue preset's listed colours. */
  mode: 'glow' | 'quiet' | 'colours';
  /** The entry's own colour when it is a plain colour (tier 1). */
  color?: string;
  /** The entry's glow_theme (tier 3). */
  theme?: GlowTheme;
  /** The entry plays on the module's icon: the target is the wrapper's own `.mc-anim-icon` elements, else the wrapper. */
  icon: boolean;
}

export type LiveV2 = CompiledV2 & { live?: LiveSpec };

/** Entity facts the runtime passes (from ApplyCtx). */
export interface LiveInput {
  active: boolean;
  /** rgb_color of an active entity, clamped integers. */
  rgb?: [number, number, number];
  /** brightness 0..255 of an active entity. */
  brightness?: number;
}

/** The live-glow chunk entry (LazyChunkModule: BUILD, install, styles). */
export interface LiveGlowModule {
  readonly BUILD: string;
  install(): void;
  /** The bloom pseudo-element, the Quiet stop rule. Adopted by every card. */
  readonly styles: CSSResultGroup;
  /** Sets or clears the tokens and attributes on `target`. Idempotent; writes nothing when nothing changed. */
  applyLive(target: HTMLElement, spec: LiveSpec, input: LiveInput): void;
  /** Removes every token and attribute this contract sets. */
  clearLive(target: HTMLElement): void;
}

/** dist/magic-card-live-glow.js; ceiling (B, minified) as LAZY_CHUNK_CEILINGS. */
export const LIVE_GLOW_CHUNK_FILE = 'magic-card-live-glow.js';
export const LIVE_GLOW_CHUNK_CEILING = 12_288;
