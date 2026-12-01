import type { AnimationDoc, RigShape, Track } from '../anim-studio/model';
import { GLOW_FALLBACK, type IconStyle, type LibraryEntry } from '../contracts/icon-library';
import { LIVE_TOKENS, type GlowTheme } from '../contracts/live-glow';
import { parseRgb, type Rgb } from './glow-paint';
import { GLOW_ON_LIGHT } from './library/style-hints';
import { isGlowPaint, styleDoc, type StyleOptions } from './style';

// The documents of an icon that follows its entity (contract icon-library 1.5.0, live-glow): the Fixed Glow's rig and motion
// with the card-background paints swapped for the live custom properties. An unset property leaves the Living look.

const TRACK_CAP = 24; // model-v2 V2_CAPS.tracks
const PART = `var(${LIVE_TOKENS.color},currentColor)`;
const FILL = `var(${LIVE_TOKENS.fill},transparent)`;
const HALO = `var(${LIVE_TOKENS.halo},transparent)`;

const copyOf = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** The derived document of a library entry in a Style, painted from the live tokens in Glow; Quiet and Living are as styleDoc gives them. */
export function liveStyleDoc(entry: LibraryEntry, style: IconStyle, opts: StyleOptions = {}): AnimationDoc {
  const doc = styleDoc(entry, style, { id: opts.id });
  if (style !== 'glow' || !doc.rig) return doc;
  const own = new Map((entry.build().rig?.shapes ?? []).map((s) => [s.id, s]));
  for (const tr of doc.tracks ?? [])
    for (const k of tr.keyframes) if (isGlowPaint(k.color)) k.color = PART;

  const shapes = doc.rig.shapes ?? [];
  const copies: RigShape[] = [];
  const copyTracks: Track[] = [];
  for (const s of shapes) {
    if (isGlowPaint(s.stroke)) s.stroke = HALO;
    if (!isGlowPaint(s.fill)) continue;
    const base = own.get(s.id);
    // a Glow-only shape is the lit shape itself; a drawn accent keeps its own look and gets a lit copy over it
    if (!base) {
      s.fill = FILL;
      continue;
    }
    if (base.fill === undefined) delete s.fill;
    else s.fill = base.fill;
    const id = `lit-${s.id}`.slice(0, 32);
    const src = (doc.tracks ?? []).find((t) => t.target === `shape:${s.id}`);
    if (shapes.some((x) => x.id === id) || copies.some((x) => x.id === id) || (doc.tracks?.length ?? 0) + copyTracks.length >= TRACK_CAP) continue;
    const lit: RigShape = { ...copyOf(s), id, fill: FILL };
    delete lit.stroke;
    delete lit.stroke_width;
    copies.push(lit);
    if (src) copyTracks.push({ ...copyOf(src), target: `shape:${id}` });
  }
  shapes.push(...copies);
  if (copyTracks.length) (doc.tracks ??= []).push(...copyTracks);
  return doc;
}

const hex = (c: Rgb): string => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** The theme pair stored beside `icon_follows` on a Glow icon: the glow colour on dark cards and its light-card partner. */
export function glowThemeOf(entry: LibraryEntry): GlowTheme {
  const theme = (entry.styles?.glow?.color ?? GLOW_FALLBACK).toLowerCase();
  const dark = parseRgb(theme) ?? (parseRgb(GLOW_FALLBACK) as Rgb);
  const light = parseRgb(GLOW_ON_LIGHT[theme]) ?? (dark.map((v) => Math.round(v * 0.7)) as Rgb);
  return [hex(dark), hex(light)];
}
