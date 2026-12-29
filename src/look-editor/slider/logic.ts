import { SLIDER_LOOK_DEFAULTS } from '../../contracts/slider-look.defaults';
import { SLIDER_LOOK_KEYS } from '../../contracts/slider-look.needs';
import type { SliderStop } from '../../contracts/slider-look';
import type { SliderPresetId } from '../../contracts/look-editor';
import { usableDrawings } from '../../slider-look/drawings';
import type { SliderModuleConfig } from '../../types';
import { SLIDER_PRESETS } from './presets';

// Pure rules of the slider look editor (contract look-editor 1.0.0, element rules 1 to 5). No DOM; every function returns a new object.

type Cfg = SliderModuleConfig;
type Bag = Record<string, unknown>;

export const MAX_STOPS = SLIDER_LOOK_DEFAULTS.max_stops;
/** use_entity_color belongs to the Slider colour field: like slider_color and track_color it is not part of the look. */
const LOOK_KEYS: readonly string[] = [...SLIDER_LOOK_KEYS.filter((k) => k !== 'use_entity_color' && k !== 'range'), 'range_style'];

const defaultOf = (k: string): string | number | boolean | undefined => {
  const d = (SLIDER_LOOK_DEFAULTS as Bag)[k];
  return typeof d === 'string' || typeof d === 'boolean' ? d : undefined;
};
/** The value the card renders for a key: the key, else the contract default of a flat key. */
const effective = (c: Bag, k: string): unknown => c[k] ?? defaultOf(k);
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** A copy of the config with these keys changed (undefined removes the key). */
export function withKeys(c: Cfg, patch: Bag): Cfg {
  const next: Bag = { ...c };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))) delete next[k];
    else next[k] = v;
  }
  return next as Cfg;
}

/** The patch that makes `next` of a config: the keys that differ, with undefined for the ones that go. */
export const patchTo = (c: Cfg, next: Cfg): Bag =>
  Object.fromEntries(Object.keys({ ...c, ...next }).filter((k) => !same((c as Bag)[k], (next as Bag)[k])).map((k) => [k, (next as Bag)[k]]));

/** The moved parts and own layers: a preset keeps them, a reset removes them. */
const PARTS_KEYS = ['parts', 'layers'];

/** Number of settings that differ between two configs: the look keys, the colours a preset may fill in, and parts and layers. */
export const changedCount = (a: Cfg, b: Cfg): number =>
  [...LOOK_KEYS, 'slider_color', 'track_color', ...PARTS_KEYS].filter((k) => !same((a as Bag)[k], (b as Bag)[k])).length;

export const hasLookKeys = (c: Cfg): boolean => LOOK_KEYS.some((k) => (c as Bag)[k] !== undefined);

/** Preset: removes every look key, then writes the preset's values. Colours stay; a preset's own only fill in when there are none. */
export function applyPreset(c: Cfg, id: SliderPresetId): Cfg {
  const p = SLIDER_PRESETS.find((x) => x.id === id);
  if (!p) return c;
  const next: Bag = { ...c };
  for (const k of LOOK_KEYS) delete next[k];
  const coloured = !!(c.slider_color || c.track_color || c.use_entity_color);
  return { ...next, ...p.values, ...(coloured ? {} : p.colours) } as Cfg;
}

/** Reset look: every look key, part and layer goes; entity, range, direction, show_value and the colours stay (rule 3). */
export function resetLook(c: Cfg): Cfg {
  const next: Bag = { ...c };
  for (const k of [...LOOK_KEYS, ...PARTS_KEYS]) delete next[k];
  return next as Cfg;
}

export type LookStatus = { kind: 'default' } | { kind: 'preset'; id: SliderPresetId } | { kind: 'custom'; from?: SliderPresetId };

/** Chip and status text come from the keys (nothing is stored): exact preset, nearest one (at least half equal), own, default. */
export function lookStatus(c: Cfg): LookStatus {
  if (!hasLookKeys(c)) return { kind: 'default' };
  let best: { id: SliderPresetId; hits: number; total: number } | undefined;
  for (const p of SLIDER_PRESETS) {
    const keys = Object.keys(p.values);
    const hits = keys.filter((k) => same(effective(c as Bag, k), effective(p.values as Bag, k))).length;
    const exact =
      hits === keys.length && LOOK_KEYS.every((k) => same(effective(c as Bag, k), effective(p.values as Bag, k)));
    if (exact) return { kind: 'preset', id: p.id };
    if (!best || hits > best.hits) best = { id: p.id, hits, total: keys.length };
  }
  return best && best.hits * 2 >= best.total && best.hits > 0 ? { kind: 'custom', from: best.id } : { kind: 'custom' };
}

// ── back to the template (a linked card) ──

/** A value as text, the same for any order of its keys. */
const print = (x: unknown): string =>
  JSON.stringify(x, (_k, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)) ?? '';

/**
 * One setting back to the template's: its own values and their marks in `not_synced` go, nothing else does. Undefined
 * when the card has no value of its own for it, or one that draws the same.
 */
export function resetToTemplate(c: Cfg, template: Cfg | undefined, keys: readonly string[]): Cfg | undefined {
  const own = template ? keys.filter((k) => c.not_synced?.includes(k)) : [];
  const shown = (x: Cfg, k: string): unknown => (k === 'show_value' ? !valueHidden(x) : k === 'value_position' ? valuePosition(x) : effective(x as Bag, k));
  if (!template || !own.some((k) => print(shown(c, k)) !== print(shown(template, k)))) return undefined;
  const next: Bag = { ...c };
  for (const k of own) {
    const v = (template as Bag)[k];
    if (v === undefined) delete next[k];
    else next[k] = v;
  }
  const marks = c.not_synced!.filter((k) => !own.includes(k));
  if (marks.length) next.not_synced = marks;
  else delete next.not_synced;
  return next as Cfg;
}

// ── value display (rule: show_value / value_position stay in sync) ──

export type ValuePosition = 'beside' | 'bubble' | 'track' | 'hidden';

export const valueHidden = (c: Cfg): boolean => c.show_value === false || c.value_position === 'hidden';
export const valuePosition = (c: Cfg): ValuePosition => (valueHidden(c) ? 'hidden' : (c.value_position ?? 'beside'));

/** Hidden writes show_value: false; any position removes show_value; beside is the default and removes its key. */
export const positionPatch = (pos: ValuePosition): Bag =>
  pos === 'hidden' ? { value_position: 'hidden', show_value: false } : { value_position: pos === 'beside' ? undefined : pos, show_value: undefined };

/** Whether the slider shows a drawing of its own as the handle, whatever Handle says. */
export const drawnHandle = (c: Cfg): boolean => !!usableDrawings(c.drawings)?.handle;

/** Whether the slider has no handle at all. */
export const noHandle = (c: Cfg): boolean => c.thumb === 'none' && !drawnHandle(c);

/**
 * Handle choice. None with the value hidden switches Where to Beside (the caller says so); the line handle is the
 * default and removes its key. `movedValue` tells the caller the toast text is needed.
 */
export function thumbPatch(c: Cfg, thumb: NonNullable<Cfg['thumb']>): { patch: Bag; movedValue: boolean } {
  const movedValue = thumb === 'none' && valueHidden(c) && !drawnHandle(c);
  return { patch: { thumb: thumb === 'line' ? undefined : thumb, ...(movedValue ? positionPatch('beside') : {}) }, movedValue };
}

/** Hidden is refused while there is no handle (nothing would show the level). */
export const hiddenRefused = (c: Cfg, pos: ValuePosition): boolean => pos === 'hidden' && noHandle(c);

/** A hidden value with no handle (or a track under 10 px): the level can only be read from the fill (YAML may say so). */
export const levelUnreadable = (c: Cfg): boolean => {
  if (!valueHidden(c)) return false;
  if (drawnHandle(c)) return false;
  if (c.thumb === 'none') return true;
  const style = c.track_style ?? 'standard';
  const thickness = c.track_thickness ?? (SLIDER_LOOK_DEFAULTS.track_thickness as Record<string, number>)[style];
  return thickness < 10;
};

// ── stops (P4) ──

export const readStops = (c: Cfg): SliderStop[] => (Array.isArray(c.stops) ? c.stops.filter((s) => s && typeof s === 'object') : []);

export const sortStops = (s: SliderStop[]): SliderStop[] => [...s].sort((a, b) => a.value - b.value);

/** n stops evenly from min to max (n clamped to 2..12), rounded to 2 decimals. */
export function evenStops(min: number, max: number, n: number): SliderStop[] {
  const count = Math.min(MAX_STOPS, Math.max(2, Math.round(n)));
  return Array.from({ length: count }, (_x, i) => ({ value: Math.round((min + ((max - min) * i) / (count - 1)) * 100) / 100 }));
}

/** The next stop value for "Add stop": a step beyond the last one, kept in range. */
export function nextStopValue(stops: SliderStop[], min: number, max: number, step: number): number {
  if (!stops.length) return min;
  const top = Math.max(...stops.map((s) => s.value));
  return Math.min(max, top + Math.max(step, (max - min) / 4));
}

export const stopInRange = (s: SliderStop, min: number, max: number): boolean => Number.isFinite(s.value) && s.value >= min && s.value <= max;

/** The segmented control's number of the first stop label on the card (8 characters). */
export const STOP_LABEL_CHARS = 8;
