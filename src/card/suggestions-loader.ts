import type { HassEntity } from '../types';

// The card picker's suggested cards per entity live in a lazy chunk (magic-card-suggestions.js). HA asks
// for them synchronously, so the chunk starts loading when the picker opens and reads the description.
let suggest: typeof import('../card-suggestions').suggestCards | undefined;
let loading = false;

/** Start loading the suggestions chunk (once; again after a failed load). */
export function loadSuggestions(): void {
  if (loading) return;
  loading = true;
  import(/* webpackChunkName: "suggestions" */ '../card-suggestions').then(
    (m) => (suggest = m.suggestCards),
    () => (loading = false),
  );
}

/** The card picker's suggestions for an entity; null until the chunk has loaded. */
export function entitySuggestions(hass: { states: Record<string, HassEntity> }, entityId: string) {
  loadSuggestions();
  return suggest ? suggest(hass.states, entityId) : null;
}
