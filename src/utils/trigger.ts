import type { AnimationConfig, HassEntity } from '../types';
import { isEntityActive } from './entity-color';
import { str } from './safe-css';

/** The play condition of an animation entry (also used by the ring's show condition). */

/** Two plain numbers are the same state when their values are (30 and 30.0); anything else compares as text. */
export const sameState = (state: string, want: string): boolean => state === want || (/^-?[\d.]+ -?[\d.]+$/.test(`${state} ${want}`) && +state === +want);

/**
 * Whether the entry plays (`always` when no trigger is set). The condition reads `trigger_entity`
 * from `states` when set, else `stateObj` (the module's entity; none for a card / row / column).
 */
export function animationTriggerActive(
  entry: Pick<AnimationConfig, 'trigger' | 'trigger_entity' | 'state'>,
  stateObj?: HassEntity,
  states?: Record<string, HassEntity>,
): boolean {
  const own = str(entry.trigger_entity);
  if (own) stateObj = states?.[own];
  switch (entry.trigger) {
    case 'entity_on':
      return isEntityActive(stateObj);
    case 'state': {
      const want = `${entry.state ?? ''}`.trim();
      return !!want && !!stateObj && sameState(stateObj.state, want);
    }
    default:
      return true;
  }
}
