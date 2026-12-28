import type { ButtonModuleConfig, ButtonState, DesignConfig, HomeAssistant } from '../types';
import { resolveConditionalDesign } from '../utils/css-utils';
import { isIconStateOn } from '../utils/entity-icon';

/** The states a button is in for a moment; they win over its hover look. */
const PASSING: readonly ButtonState[] = ['pressed', 'busy', 'done', 'failed'];
/** The sign of a state that sets no icon of its own. */
const SIGNS: Partial<Record<ButtonState, string>> = { busy: 'mdi:loading', done: 'mdi:check', failed: 'mdi:alert-circle-outline' };

/** The state a button has from its entity; without an entity it is off. */
export function entityButtonState(hass: HomeAssistant | undefined, entityId: string | undefined): 'off' | 'on' | 'unavailable' {
  if (!entityId || !hass) return 'off';
  const s = hass.states?.[entityId];
  if (!s || s.state === 'unavailable') return 'unavailable';
  return isIconStateOn(entityId.split('.')[0], s.state, s.attributes) ? 'on' : 'off';
}

/** The state wears the sign that spins: busy, unless the state has an icon of its own. */
export const spins = (c: ButtonModuleConfig, state: ButtonState): boolean => state === 'busy' && !c.states?.busy?.icon;

/** The button as it looks in `state`: the state's own keys over the button's; what a state leaves out stays. */
export function buttonInState(c: ButtonModuleConfig, state: ButtonState, hass?: HomeAssistant): ButtonModuleConfig {
  const look = c.states?.[state];
  const icon = look?.icon || SIGNS[state];
  if (!look && !icon) return c;
  const out: ButtonModuleConfig = { ...c };
  if (look?.label) out.label = look.label;
  if (icon) {
    Object.assign(out, { icon, use_entity_icon: false });
    for (const k of ['icon_on', 'icon_off', 'svg', 'icon_fx'] as const) delete out[k];
  }
  if (look?.icon_color) Object.assign(out, { icon_color: look.icon_color, use_entity_color: false });
  const own = look?.design;
  if (own && typeof own === 'object' && !Array.isArray(own)) {
    // the button's own rules are applied first, so the state's look is on top of them
    const base = resolveConditionalDesign(c.design, hass, c.entity);
    const design = { ...base, ...own } as DesignConfig & Record<string, unknown>;
    if (base?.hover && !own.hover && PASSING.includes(state)) {
      design.hover = Object.fromEntries(Object.entries(base.hover).filter(([k]) => !(k in own)));
    }
    out.design = design;
  }
  return out;
}
