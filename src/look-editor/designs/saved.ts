import { DESIGN_VALUE_KEYS, type SavedDesign, type SavedDesignInput, type SavedDesignModule } from '../../contracts/mcu-library';
import { designValues, isObj, sharedDesign, type LeftOut } from './values';

// A module as a saved design, and back on a card. Both return new objects that share nothing with their input.

type Bag = Record<string, unknown>;
type Range = { from: number; to: number; color: string };

export const NAME_MAX_CHARS = 80;
const KEYS: Record<SavedDesignModule, readonly string[]> = DESIGN_VALUE_KEYS;
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** The ends of a gauge; a text that is no number counts as not set, as on the card. */
function limits(c: Bag): [number, number] {
  const n = (v: unknown, or: number): number => (v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : or);
  const min = n(c.min, 0);
  const max = n(c.max, 100);
  return max > min ? [min, max] : [0, 100];
}
const round = (v: number): number => Math.round(v * 1e4) / 1e4;
const scale = (list: Range[], [a, b]: [number, number], [x, y]: [number, number]): Range[] =>
  list.map((r) => ({ from: round(x + ((r.from - a) / (b - a)) * (y - x)), to: round(x + ((r.to - a) / (b - a)) * (y - x)), color: r.color }));

/** The colour ranges with an end each: a range of an older card ends where the next one starts. */
function ended(raw: unknown, max: number): unknown {
  if (!Array.isArray(raw)) return raw;
  const starts = raw.map((r) => Number((r as Bag | null)?.from)).filter(Number.isFinite);
  return raw.map((r) => {
    if (!isObj(r)) return r;
    const from = Number(r.from);
    const next = Math.min(max, ...starts.filter((s) => s > from));
    return { from, to: r.to === undefined || r.to === null || r.to === '' ? Math.max(from, next) : Number(r.to), color: r.color };
  });
}

/**
 * The look of a button or gauge under a name. Left out: everything else of the module, and of the look the templates and the
 * values that name an entity; `dropped` gets the paths of those. Colour ranges are saved on a scale of 0 to 100.
 */
export function toSavedDesign(module: SavedDesignModule, c: object, name: string, dropped?: string[]): SavedDesignInput {
  const from = c as Bag;
  const look: Bag = {};
  for (const k of KEYS[module]) look[k] = from[k];
  const range = limits(from);
  if (module === 'gauge' || module === 'bar') look.severity = ended(look.severity, range[1]);
  const left: LeftOut[] = [];
  const values = copy(designValues(module, look, left));
  if (values.severity) values.severity = scale(values.severity as Range[], range, [0, 100]);
  dropped?.push(...left.map((l) => l.path));
  return { name: name.trim().slice(0, NAME_MAX_CHARS), module, values };
}

/**
 * A card's button or gauge with a saved design: look settings the design lacks go. What a design cannot hold stays (an entity
 * in the look, a picture), and so does the icon of the card. Colour ranges follow the ends of the gauge. `dropped` gets the
 * paths of the settings of the design that are not used, such as those of a newer card.
 */
export function applySavedDesign<T extends object>(c: T, s: SavedDesign | SavedDesignInput, dropped?: string[]): T {
  const next = copy(c) as Bag;
  // a design of one module is never put on another
  if (next.type !== undefined && next.type !== s.module) return next as T;
  const own = isObj(next.design) ? next.design : {};
  const shared = sharedDesign(s.module, own, '', []) ?? {};
  const kept = Object.fromEntries(Object.entries(own).filter(([k]) => !(k in shared)));
  const icon = next.icon;
  // 12 or 24 hours stays the card's own when the design says nothing about it
  const format12 = next.format_12h;
  // the list of effects too
  const effects = (next.light_options as Bag | undefined)?.effects;
  for (const k of KEYS[s.module]) delete next[k];
  const left: LeftOut[] = [];
  const values = copy(designValues(s.module, s?.values, left));
  dropped?.push(...left.map((l) => l.path));
  if (values.severity) values.severity = scale(values.severity as Range[], [0, 100], limits(next));
  if (icon) values.icon = icon;
  if (format12 !== undefined) values.format_12h ??= format12;
  if (effects !== undefined) values.light_options = { ...(values.light_options as Bag | undefined), effects };
  const design = { ...kept, ...(values.design as Bag | undefined) };
  delete values.design;
  return { ...next, ...values, ...(Object.keys(design).length ? { design } : {}) } as T;
}
