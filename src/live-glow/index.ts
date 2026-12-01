// Live glow chunk (contract live-glow): sets the glow tokens and the on/off attribute on a target from an entity's facts.
import { LIVE_ATTR, LIVE_QUIET_ATTR, LIVE_TOKENS, type LiveInput, type LiveSpec } from '../contracts/live-glow';
import { GLOW_BG_VAR, parseRgb } from '../icon-anim/glow-paint';
import { liveLook, type Surroundings } from './compute';
import { styles } from './styles';

export { BUILD_VERSION as BUILD } from '../utils/build-version';
export { styles };

export function install(): void {}

const BACKGROUNDS = [GLOW_BG_VAR, '--ha-card-background', '--card-background-color'];

/** The card background and the icon colour as the target resolves them. */
function around(target: HTMLElement): Surroundings {
  const cs = typeof getComputedStyle === 'function' ? getComputedStyle(target) : undefined;
  const read = (name: string): string => (target.style.getPropertyValue(name) || cs?.getPropertyValue(name) || '').trim();
  return {
    background: BACKGROUNDS.map(read).find((v) => parseRgb(v)),
    iconColor: target.style.color || cs?.color || undefined,
  };
}

function setAttr(target: HTMLElement, name: string, value: string | null): void {
  if (value === null) {
    if (target.hasAttribute(name)) target.removeAttribute(name);
  } else if (target.getAttribute(name) !== value) target.setAttribute(name, value);
}

export function applyLive(target: HTMLElement, spec: LiveSpec, input: LiveInput): void {
  const look = liveLook(spec, input, input.active && spec.mode !== 'quiet' ? around(target) : {});
  for (const name of Object.values(LIVE_TOKENS)) {
    const want = look.get(name);
    const have = target.style.getPropertyValue(name);
    if (want === undefined) {
      if (have) target.style.removeProperty(name);
    } else if (have !== want) target.style.setProperty(name, want);
  }
  setAttr(target, LIVE_QUIET_ATTR, spec.mode === 'quiet' ? '' : null);
  setAttr(target, LIVE_ATTR, input.active ? 'on' : 'off');
}

export function clearLive(target: HTMLElement): void {
  for (const name of Object.values(LIVE_TOKENS)) if (target.style.getPropertyValue(name)) target.style.removeProperty(name);
  setAttr(target, LIVE_ATTR, null);
  setAttr(target, LIVE_QUIET_ATTR, null);
}
