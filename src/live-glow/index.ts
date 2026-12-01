// Live glow chunk (contract live-glow): sets the glow tokens and the on/off attribute on a target from an entity's facts.
import { LIVE_ATTR, LIVE_QUIET_ATTR, LIVE_TOKENS, type LiveInput, type LiveSpec } from '../contracts/live-glow';
import { GLOW_BG_VAR, parseRgb } from '../icon-anim/glow-paint';
import { liveLook, type Surroundings } from './compute';
import { styles } from './styles';

export { BUILD_VERSION as BUILD } from '../utils/build-version';
export { styles };

export function install(): void {}

const BACKGROUNDS = [GLOW_BG_VAR, '--ha-card-background', '--card-background-color'];

let pixel: CanvasRenderingContext2D | null | undefined;

/** False for an rgb()/rgba() value whose alpha is below 1; every other spelling is left to the canvas to judge. */
function opaque(value: string): boolean {
  const m = /\/\s*([\d.]+)(%?)\s*\)$/.exec(value) ?? /^rgba?\([^,/)]+,[^,/)]+,[^,/)]+,\s*([\d.]+)(%?)\s*\)$/i.exec(value.trim());
  return !m || (m[2] ? Number(m[1]) / 100 : Number(m[1])) >= 1;
}

/** Any CSS colour (names, hsl(), oklch()) as rgb(); the browser does the parsing. Undefined when it is not a colour or is see-through. */
function normalise(value: string): string | undefined {
  if (!value) return undefined;
  if (parseRgb(value) && opaque(value)) return value;
  if (pixel === undefined) {
    try {
      pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    } catch {
      pixel = null;
    }
  }
  if (!pixel) return undefined;
  const probe = (seed: string): Uint8ClampedArray => {
    pixel!.clearRect(0, 0, 1, 1);
    pixel!.fillStyle = seed;
    pixel!.fillStyle = value;
    pixel!.fillRect(0, 0, 1, 1);
    return pixel!.getImageData(0, 0, 1, 1).data;
  };
  // A value the browser rejects leaves the seed in place; two different seeds that agree mean a real colour.
  const a = probe('#000');
  const b = probe('#fff');
  if (a[3] < 255 || a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2]) return undefined;
  return `rgb(${a[0]}, ${a[1]}, ${a[2]})`;
}

/** The card background and the icon colour as the target resolves them; an unset background reads as white, as the Fixed Glow does. */
function around(target: HTMLElement): Surroundings {
  const cs = typeof getComputedStyle === 'function' ? getComputedStyle(target) : undefined;
  const read = (name: string): string => (target.style.getPropertyValue(name) || cs?.getPropertyValue(name) || '').trim();
  let background: string | undefined;
  for (const name of BACKGROUNDS) if ((background = normalise(read(name)))) break;
  return {
    background: background ?? '#ffffff',
    iconColor: normalise((target.style.color || cs?.color || '').trim()),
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
