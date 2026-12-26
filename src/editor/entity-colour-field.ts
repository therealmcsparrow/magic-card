import type { CardModule, HomeAssistant } from '../types';
import { STATE_COLORED, entityStateColor, moduleEntityId } from '../utils/entity-color';
import type { SyncContext } from '../utils/sync-path';

// The entity colour in a module's own colour fields. The old `use_entity_color` switch has no control of its own:
// a field shows it as the value `entity`, or the stored colour where that is what the card draws, and changing
// that field takes it out.

/** The colour key the old switch beats, per module type. */
const SWITCH_KEY: Readonly<Record<string, string>> = { icon: 'icon_color', button: 'icon_color', slider: 'slider_color' };

type Bag = Record<string, unknown> & { use_entity_color?: boolean };

/** Whether the old switch does something for this entity: a slider follows lights only. */
const follows = (c: CardModule, entity: string | undefined): boolean => !!entity && (c.type !== 'slider' || entity.startsWith('light.'));

/** Palette option for a module's colour fields; undefined when the module has no entity. */
export function entityOption(c: CardModule, hass?: HomeAssistant): { color: string; attributes?: undefined } | undefined {
  const entity = moduleEntityId(c);
  return entity ? { color: entityStateColor(hass?.states[entity]) ?? 'currentColor' } : undefined;
}

/**
 * Value to show: 'entity' for the old switch, else the stored value. Slider: only for light.*. A domain without
 * state colours (sensor, ...) draws a stored colour despite the switch, so that colour shows. `c` carries the
 * effective entity.
 */
export function shownColour(c: CardModule, key: string): string | undefined {
  const bag = c as unknown as Bag;
  const stored = bag[key] as string | undefined;
  const entity = moduleEntityId(c);
  if (!bag.use_entity_color || key !== SWITCH_KEY[c.type] || !follows(c, entity)) return stored;
  return stored && !STATE_COLORED.has(entity!.split('.')[0]) ? stored : 'entity';
}

/**
 * Config after picking `value`; handles use_entity_color. `fromTemplate`: the switch comes from a linked template,
 * which would bring a removed key back, so it is written as false. `entity`: the entity the module follows, also
 * when it takes it from the card. A light slider keeps the switch with a plain `entity`: it also keeps a dark
 * light colour readable on the track.
 */
export function pickColour<T extends CardModule>(c: T, key: string, value: string | undefined, fromTemplate: boolean, entity = moduleEntityId(c)): T {
  const out: Bag = { ...c, [key]: value || undefined };
  if (key !== SWITCH_KEY[c.type]) return out as unknown as T;
  if (c.type === 'slider' && value === 'entity' && follows(c, entity)) out.use_entity_color = true;
  else if (fromTemplate && 'use_entity_color' in c) out.use_entity_color = false;
  else delete out.use_entity_color;
  return out as unknown as T;
}

/** The keys behind the template mark of the field `key`: a colour that also shows the old switch goes with it. */
export function syncedKeys(type: string, key: string): string[] {
  return key === SWITCH_KEY[type] ? [key, 'use_entity_color'] : [key];
}

/** Sync context for the field `key`: overridden as well when only the old switch is. */
export function colourSync(ctx: SyncContext | undefined, type: string, key: string): SyncContext | undefined {
  return ctx && syncedKeys(type, key).some((k) => ctx.notSynced.includes(k)) ? { ...ctx, notSynced: [...ctx.notSynced, key] } : ctx;
}
