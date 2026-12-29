import type { LookCondition } from '../../contracts/parts';

// The made-up entity of a preview, put into a state that a rule of `looks` asks for.

const ON: Record<string, string> = { alarm_control_panel: 'armed_away', cover: 'open', valve: 'open', person: 'home', device_tracker: 'home', lock: 'unlocked', vacuum: 'cleaning', lawn_mower: 'mowing', plant: 'problem', timer: 'active', camera: 'streaming' };
const OFF: Record<string, string> = { alarm_control_panel: 'disarmed', cover: 'closed', valve: 'closed', person: 'not_home', device_tracker: 'not_home', lock: 'locked', vacuum: 'docked', lawn_mower: 'docked', plant: 'ok', timer: 'idle', camera: 'idle' };

interface State {
  state: string;
  attributes: Record<string, unknown>;
}

/** A value the condition holds for. */
function numberFor({ mode, value = 0, to = value }: LookCondition): number {
  if (mode === 'above') return value + 1;
  return mode === 'below' ? value - 1 : Math.round(((value + to) / 2) * 100) / 100;
}

/** The state that makes the condition hold; `attribute` is where the module reads its value from. */
export function stateFor(entity: string, now: State, show: LookCondition, attribute?: string): State {
  const domain = entity.split('.')[0];
  if (show.mode === 'on') return { ...now, state: ON[domain] ?? 'on' };
  if (show.mode === 'off') return { ...now, state: OFF[domain] ?? 'off' };
  if (show.mode === 'state') return { ...now, state: show.states?.[0] ?? now.state };
  const n = numberFor(show);
  const attributes = { ...now.attributes };
  if (attribute) return { state: now.state, attributes: { ...attributes, [attribute]: n } };
  // these are read from an attribute, not from the state
  if (domain === 'light') return { state: 'on', attributes: { ...attributes, brightness: Math.round((n / 100) * 255) } };
  if (domain === 'fan') return { state: 'on', attributes: { ...attributes, percentage: n } };
  if (domain === 'cover' || domain === 'valve') return { state: 'open', attributes: { ...attributes, current_position: n } };
  if (domain === 'climate') return { ...now, attributes: { ...attributes, temperature: n, current_temperature: n } };
  if (domain === 'weather') return { ...now, attributes: { ...attributes, temperature: n } };
  return { ...now, state: String(n) };
}

/** `hass` with the entity in that state; unchanged without a condition or an entity to put it in. */
export function forced<H>(hass: H, entity: unknown, show: LookCondition | undefined, attribute?: unknown): H {
  const states = (hass as { states?: Record<string, State> } | undefined)?.states;
  if (!show || typeof entity !== 'string' || !states?.[entity]) return hass;
  return { ...hass, states: { ...states, [entity]: { ...states[entity], ...stateFor(entity, states[entity], show, (attribute as string) || undefined) } } };
}
