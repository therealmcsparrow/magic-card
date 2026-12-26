import type { CustomShapeOptions } from '../../contracts/custom-shape';
import { SLIDER_VALUE_KEYS, type MagicCardUtilsWindow, type SavedSlider, type SavedSliderInput } from '../../contracts/mcu-library';
import { usableDrawings } from '../../slider-look/drawings';
import type { ShapeOptions, SliderModuleConfig } from '../../types';
import { sliderValues } from './saved-values';

// A slider's look as a saved slider, and back on a card. Both return new objects that share nothing with their input.

type Bag = Record<string, unknown>;

const NAME_MAX_CHARS = 80;
/** The colours belong to the card, not to the look. */
const COLOURS: readonly string[] = ['slider_color', 'track_color', 'use_entity_color'];

/** The options with the library shape they point at filled in, so the slider keeps its shape without the pointer. */
function ownShape(o: ShapeOptions | undefined): ShapeOptions | undefined {
  if (typeof o?.ref !== 'string') return o;
  const base: CustomShapeOptions = (window as unknown as { magicCardUtils?: Partial<MagicCardUtilsWindow> }).magicCardUtils?.shapes?.get(o.ref) ?? {};
  return { ...base, ...o, ...(base.corners || o.corners ? { corners: { ...base.corners, ...o.corners } } : {}) };
}

/** The look of a slider under a name. Left out: everything else of the module, templates and values that name an entity. */
export function toSaved(c: SliderModuleConfig, name: string): SavedSliderInput {
  const look: Bag = {};
  for (const k of SLIDER_VALUE_KEYS) look[k] = (c as unknown as Bag)[k];
  look.track_shape_options = ownShape(c.track_shape_options);
  const drawings = usableDrawings(c.drawings);
  return { name: name.trim().slice(0, NAME_MAX_CHARS), values: sliderValues(look), ...(drawings ? { drawings } : {}) };
}

/**
 * A card's slider with the look of a saved one: look settings the saved slider lacks go. The colours of the card stay and
 * only the missing ones are filled in; `slider_color` and `use_entity_color` are one colour. Unusable settings are skipped.
 */
export function applySaved(c: SliderModuleConfig, s: SavedSlider): SliderModuleConfig {
  const next = JSON.parse(JSON.stringify(c)) as Bag;
  for (const k of SLIDER_VALUE_KEYS) if (!COLOURS.includes(k)) delete next[k];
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
