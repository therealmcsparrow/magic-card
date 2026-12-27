import type { SuggestionHass } from '../card-suggestions';

// The card picker's suggested cards per entity live in a lazy chunk (magic-card-suggestions.js). HA asks for them
// synchronously and keeps the answer until another entity is picked, so the chunk has to be there first. It starts
// loading when HA defines the element of its card picker: in edit mode, or at the latest when the picker opens.
let suggest: typeof import('../card-suggestions').suggestCards | undefined;
let loading: Promise<unknown> | undefined;

/** Start loading the suggestions chunk (once; again after a failed load). */
export function loadSuggestions(): void {
  loading ||= import(/* webpackChunkName: "suggestions" */ '../card-suggestions').then(
    (m) => (suggest = m.suggestCards),
    () => (loading = undefined),
  );
}
customElements.whenDefined('hui-dialog-create-card').then(loadSuggestions);

/** The card picker's suggestions for an entity; null until the chunk has loaded. */
export function entitySuggestions(hass: SuggestionHass, entityId: string) {
  loadSuggestions();
  return suggest ? suggest(hass, entityId) : null;
}
