import type { MagicCardConfig, CardModule, DesignConfig } from '../../types';
import { deepClone } from '../../utils/deep-merge';
import { HA_INSTANCE_KEYS, SLIDER_OWN_KEYS } from '../../services/template-merge';
import { animationDocList } from '../../utils/custom-animations';
import { t } from '../i18n';

type Rec = Record<string, unknown>;

/** Keys that hold a colour as text, of a module, a design or the card. */
const COLOUR_KEY = /(^|_)(color|background)$/;
/** Settings made of colours: without any they are an empty list or object. */
const COLOUR_SETS: Readonly<Record<string, () => unknown>> = {
  severity: () => [], colors: () => ({}), hover: () => ({}), tab_active: () => ({}), tab_disabled: () => ({}),
};

/**
 * `to` with an empty value for every colour of `from` it left out (mutates `to`). On a linked card a colour
 * without a value is the template's; an empty one is no colour.
 */
export function keepCleared(from: object | undefined, to: object): string[] {
  const keys: string[] = [];
  const next = to as Rec;
  for (const [key, old] of Object.entries(from ?? {})) {
    if (old === undefined || next[key] !== undefined) continue;
    if (COLOUR_SETS[key]) next[key] = COLOUR_SETS[key]();
    else if (typeof old === 'string' && COLOUR_KEY.test(key)) next[key] = '';
    else continue;
    keys.push(key);
  }
  return keys;
}

/** Remove the empty colours of a linked card (mutates): a template and a card of its own have no key instead. */
function dropCleared(item: object | undefined): void {
  for (const [key, v] of Object.entries(item ?? {})) {
    const empty = COLOUR_SETS[key] ? !!v && !Object.keys(v as object).length : v === '' && COLOUR_KEY.test(key);
    if (empty) delete (item as Rec)[key];
  }
}

/** Remove not_synced and the empty colours from a card, row, column, module or tab and all that is inside it (mutates: callers pass a clone). */
export function dropNotSynced<T>(item: T): T {
  if (!item || typeof item !== 'object') return item;
  const rec = item as Rec;
  delete rec.not_synced;
  dropCleared(rec);
  dropCleared(rec.design as object | undefined);
  for (const key of ['rows', 'columns', 'tabs', 'modules']) if (Array.isArray(rec[key])) rec[key].forEach(dropNotSynced);
  return item;
}

/** The design to copy from an item: from a linked card without the empty colours, which would clear those of another item. */
export const designToCopy = (design: DesignConfig | undefined, linked: boolean): DesignConfig | undefined =>
  linked ? dropNotSynced(deepClone({ design })).design : design;

export interface NotSyncedEntry { location: string; paths: string[] }

/** Collect all not_synced entries from the entire config tree. */
export function collectNotSynced(config: MagicCardConfig): NotSyncedEntry[] {
  const entries: NotSyncedEntry[] = [];

  if (config.not_synced?.length) {
    entries.push({ location: t('card-editor.template-sync.card'), paths: [...config.not_synced] });
  }

  for (let ri = 0; ri < (config.rows || []).length; ri++) {
    const row = config.rows[ri];
    if (row.not_synced?.length) {
      entries.push({ location: t('card-editor.template-sync.row-n', { n: ri + 1 }), paths: [...row.not_synced] });
    }
    for (let ci = 0; ci < (row.columns || []).length; ci++) {
      const col = row.columns[ci];
      if (col.not_synced?.length) {
        entries.push({ location: t('card-editor.template-sync.row-row-col-col', { row: ri + 1, col: ci + 1 }), paths: [...col.not_synced] });
      }
      for (let mi = 0; mi < (col.modules || []).length; mi++) {
        const mod = col.modules[mi];
        if (mod.not_synced?.length) {
          const name = (mod as Record<string, unknown>).label || mod.type;
          entries.push({ location: `${name}`, paths: [...(mod.not_synced as string[])] });
        }
      }
    }
  }

  return entries;
}

export function countNotSynced(config: MagicCardConfig): number {
  return collectNotSynced(config).reduce((sum, e) => sum + e.paths.length, 0);
}

/** Deep copy of the config with every not_synced array, the empty colours and the hidden template animations removed. */
export function clearNotSynced(config: MagicCardConfig): MagicCardConfig {
  const copy = dropNotSynced(deepClone(config));
  delete copy.hidden_animations;
  return copy;
}

/**
 * Strip not_synced arrays (card-instance-specific), the `template` link and HA's per-card keys
 * (grid_options, visibility, ...) from a config before saving it as a template. Does not mutate the input.
 */
export function stripForTemplate(config: MagicCardConfig): Record<string, unknown> {
  const result = clearNotSynced(config) as unknown as Record<string, unknown>;
  delete result['template'];
  delete result['entity']; // per card, so one template fits any device
  for (const key of HA_INSTANCE_KEYS) delete result[key];
  return result;
}

/** Add (currentlySynced) or remove (!currentlySynced) a path from a not_synced list. */
export function toggleNotSynced(list: string[] | undefined, path: string, currentlySynced: boolean): string[] {
  const set = new Set(list || []);
  if (currentlySynced) set.add(path);
  else set.delete(path);
  return Array.from(set);
}

/**
 * Wraps onChange to add changed top-level properties to not_synced on the `updated` object it receives (structural keys
 * are ignored). A colour that was taken out is stored as an empty one. An `updated` with fewer marks than `current` is
 * an earlier state (Undo) or a reset: it keeps its own marks.
 */
export function wrapOnChangeWithSync(
  current: CardModule,
  onChange: (m: CardModule) => void,
): (m: CardModule) => void {
  return (updated: CardModule) => {
    const notSynced = new Set((updated.not_synced || []) as string[]);
    if (((current.not_synced || []) as string[]).some((k) => !notSynced.has(k))) return onChange(updated);
    const oldRec = current as Record<string, unknown>;
    const newRec = updated as Record<string, unknown>;

    const skipKeys = new Set(['id', 'type', 'not_synced', 'design', 'actions', 'display']);
    for (const key of Object.keys(newRec)) {
      if (skipKeys.has(key)) continue;
      if (newRec[key] !== oldRec[key] && JSON.stringify(newRec[key]) !== JSON.stringify(oldRec[key])) notSynced.add(key);
    }
    // a removed entity (Same as card), slider look setting, part, layer or button state must stay removed: the merge restores the template's unless it is marked
    const removable = current.type === 'slider' ? ['entity', ...SLIDER_OWN_KEYS] : ['entity', 'states', 'feedback', 'parts', 'layers'];
    for (const key of removable) {
      if (oldRec[key] !== undefined && newRec[key] === undefined) notSynced.add(key);
    }

    if (current.type !== 'slider') for (const key of keepCleared(current, updated)) notSynced.add(key);
    if (updated.design) keepCleared(current.design, updated.design);

    newRec.not_synced = Array.from(notSynced);
    onChange(updated);
  };
}

/** The card with the template's animation `id` left out (`hidden`) or shown again (hidden_animations). */
export function setAnimationHidden(config: MagicCardConfig, id: string, hidden: boolean): MagicCardConfig {
  const list = (config.hidden_animations ?? []).filter((h) => h !== id);
  if (hidden) list.push(id);
  const out: MagicCardConfig = { ...config, hidden_animations: list };
  if (!list.length) delete out.hidden_animations;
  return out;
}

/** The card without its own animation document `id` (the template's plays again; a map becomes a list). */
export function dropOwnAnimation(config: MagicCardConfig, id: string): MagicCardConfig {
  const next = animationDocList(config.custom_animations).filter((d) => d.id !== id);
  const out: MagicCardConfig = { ...config, custom_animations: next };
  if (!next.length) delete out.custom_animations;
  return out;
}
