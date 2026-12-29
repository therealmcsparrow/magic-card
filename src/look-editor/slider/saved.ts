import type { CustomShapeOptions } from '../../contracts/custom-shape';
import { SLIDER_VALUE_KEYS, type MagicCardUtilsWindow, type SavedSlider, type SavedSliderInput } from '../../contracts/mcu-library';
import type { DrawingPart } from '../../contracts/slider-drawings';
import { usableDrawings } from '../../slider-look/drawings';
import type { ShapeOptions, SliderModuleConfig } from '../../types';
import { sliderValues, type LeftOut } from './saved-values';

// A slider's look as a saved slider, and back on a card. Both return new objects that share nothing with their input.

type Bag = Record<string, unknown>;

const NAME_MAX_CHARS = 80;
/** The colours belong to the card, not to the look. */
const COLOURS: readonly string[] = ['slider_color', 'track_color', 'use_entity_color'];
/** What the slider controls, not how it looks: a saved slider changes these only when it holds them. */
const FUNCTION: readonly string[] = ['range', 'range_gap', 'min', 'max', 'step'];
/** The options that give a custom shape its outline. */
const OUTLINE = ['points', 'corners', 'corner', 'corner_type'];
/** False for no points and no corners, which draw nothing. */
const filled = (v: unknown): boolean => (typeof v === 'object' && v !== null ? Object.keys(v).length > 0 : v !== undefined);

/** The options with the library shape they point at filled in, so the slider keeps its shape without the pointer. */
function ownShape(o: ShapeOptions | undefined): ShapeOptions | undefined {
  if (typeof o?.ref !== 'string') return o;
  const base: CustomShapeOptions | undefined = (window as unknown as { magicCardUtils?: Partial<MagicCardUtilsWindow> }).magicCardUtils?.shapes?.get(o.ref);
  // a pointer that cannot be filled in stays, so it is listed as left out
  if (!base) return o;
  const own = { ...o };
  delete own.ref;
  return { ...base, ...own, ...(base.corners || own.corners ? { corners: { ...base.corners, ...own.corners } } : {}) };
}

/**
 * The look of a slider under a name. Left out: everything else of the module, and of the look the templates, the values
 * that name an entity and a custom shape without an outline; `dropped` gets the paths of those.
 */
export function toSaved(c: SliderModuleConfig, name: string, dropped?: string[]): SavedSliderInput {
  const look: Bag = {};
  for (const k of SLIDER_VALUE_KEYS) look[k] = (c as unknown as Bag)[k];
  look.track_shape_options = ownShape(c.track_shape_options);
  const drawings = usableDrawings(c.drawings);
  const left: LeftOut[] = [];
  const values = sliderValues(look, left);
  const options = values.track_shape_options as Bag | undefined;
  if (values.track_shape === 'custom' && !OUTLINE.some((k) => filled(options?.[k]))) {
    delete values.track_shape;
    delete values.track_shape_options;
    left.push({ path: 'track_shape', key: 'track_shape', unknown: false });
  }
  dropped?.push(...left.map((l) => l.path));
  return { name: name.trim().slice(0, NAME_MAX_CHARS), values, ...(drawings ? { drawings } : {}) };
}

/**
 * A card's slider with the look of a saved one: look settings the saved slider lacks go. The colours of the card stay and
 * only the missing ones are filled in; `slider_color` and `use_entity_color` are one colour. Unusable settings are skipped.
 */
export function applySaved(c: SliderModuleConfig, s: SavedSlider): SliderModuleConfig {
  const next = JSON.parse(JSON.stringify(c)) as Bag;
  for (const k of SLIDER_VALUE_KEYS) if (!COLOURS.includes(k) && !FUNCTION.includes(k)) delete next[k];
  delete next.drawings;
  const values = sliderValues(s?.values) as Bag;
  if (c.slider_color || c.use_entity_color === true) {
    delete values.slider_color;
    delete values.use_entity_color;
  }
  if (c.track_color) delete values.track_color;
  const drawings = usableDrawings(s?.drawings);
  return { ...next, ...values, ...(drawings ? { drawings } : {}) } as unknown as SliderModuleConfig;
}

/** The parts of a saved slider whose drawing cannot be used, so applySaved leaves it out. */
export function refusedDrawings(s: SavedSlider | undefined): DrawingPart[] {
  const all = s?.drawings as Bag | null | undefined;
  const usable = usableDrawings(all);
  return (['track', 'fill', 'handle'] as const).filter((p) => all?.[p] != null && !usable?.[p]);
}

/** Whether `next`, a slider with a saved look applied, has other colours than the saved slider brought. */
export function keptColours(next: SliderModuleConfig, s: SavedSlider): boolean {
  const values = sliderValues(s?.values) as Bag;
  return COLOURS.some((k) => !!values[k] && values[k] !== (next as unknown as Bag)[k]);
}
