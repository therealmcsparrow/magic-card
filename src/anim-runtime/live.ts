import type { LiveInput, LiveSpec, LiveV2 } from '../contracts/live-glow';
import type { CompiledV2 } from '../anim-studio/compile-v2';
import { animIfLoaded } from '../utils/anim-seam';
import { attrRgb, isEntityActive } from '../utils/entity-color';
import type { ApplyCtx } from './types';

// v2 runtime, live glow (contract live-glow): an entry with `icon_follows: entity` carries a LiveSpec; this module hands
// it, with the entity's facts, to the live-glow chunk, which sets the tokens and `mc-live` on the target. The chunk is
// read through the anim chunk's `liveGlow` and loads silently: until it has installed nothing is set, which is the off look.

interface Entry {
  spec: LiveSpec;
  input: LiveInput;
}

/** Live entries per wrapper, by run key, in the order the card applied them (a later entry on the same target wins). */
const entries = new WeakMap<HTMLElement, Map<string, Entry>>();
/** Targets this module has painted, to clear the ones no entry reaches any more. */
const painted = new WeakMap<HTMLElement, Set<HTMLElement>>();
/** Web Animations paused because a Quiet entry stands still while its entity is off. */
const stilled = new WeakMap<HTMLElement, Animation[]>();
const waiting = new WeakSet<HTMLElement>();

const chunk = () => animIfLoaded()?.liveGlow;

function inputOf(ctx: ApplyCtx): LiveInput {
  const attrs = ctx.stateObj?.attributes as Record<string, unknown> | undefined;
  const active = isEntityActive(ctx.stateObj);
  const rgb = active ? attrRgb(attrs, 'rgb_color') : undefined;
  const b = attrs?.brightness;
  return {
    active,
    ...(rgb ? { rgb: rgb as [number, number, number] } : {}),
    ...(active && typeof b === 'number' && Number.isFinite(b) ? { brightness: b } : {}),
  };
}

/** The wrapper's own animated icons (not those of a nested module), else the wrapper. */
function targetsOf(wrapper: HTMLElement, spec: LiveSpec): HTMLElement[] {
  if (!spec.icon) return [wrapper];
  const icons = [...wrapper.querySelectorAll<HTMLElement>('.mc-anim-icon')].filter((i) => i.closest('.mc-module-wrapper') === wrapper);
  return icons.length ? icons : [wrapper];
}

function still(target: HTMLElement, on: boolean): void {
  if (!on) {
    if (stilled.has(target) || typeof target.getAnimations !== 'function') return;
    const running = target.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
    running.forEach((a) => a.pause());
    stilled.set(target, running);
    return;
  }
  stilled.get(target)?.forEach((a) => a.play());
  stilled.delete(target);
}

function paint(wrapper: HTMLElement): void {
  const mine = entries.get(wrapper);
  const was = painted.get(wrapper);
  const mod = chunk()?.module();
  if (!mod) {
    if (mine?.size) load(wrapper);
    return;
  }
  const win = new Map<HTMLElement, Entry>();
  for (const e of mine?.values() ?? []) for (const t of targetsOf(wrapper, e.spec)) win.set(t, e);
  for (const t of was ?? []) {
    if (win.has(t)) continue;
    mod.clearLive(t);
    still(t, true);
    was!.delete(t);
  }
  if (!win.size) return;
  const now = was ?? new Set<HTMLElement>();
  painted.set(wrapper, now);
  for (const [t, e] of win) {
    now.add(t);
    mod.applyLive(t, e.spec, e.input);
    if (e.spec.mode === 'quiet') still(t, e.input.active);
  }
}

/** Start the quiet load once per wrapper and paint when it has installed; a failed load leaves the off look. */
function load(wrapper: HTMLElement): void {
  const c = chunk();
  if (!c || waiting.has(wrapper)) return;
  waiting.add(wrapper);
  void c.load().catch(() => false);
  c.whenReady(() => {
    waiting.delete(wrapper);
    if (entries.get(wrapper)?.size && !wrapper.hasAttribute('offscreen')) paint(wrapper);
  });
}

export function apply(wrapper: HTMLElement, v2: CompiledV2, ctx: ApplyCtx): void {
  const run = ctx.run ?? '';
  const spec = (v2 as LiveV2).live;
  let mine = entries.get(wrapper);
  if (!spec) {
    if (!mine?.delete(run)) return;
  } else {
    if (!mine) entries.set(wrapper, (mine = new Map()));
    mine.set(run, { spec, input: inputOf(ctx) });
  }
  // a hidden wrapper keeps the newest facts and is painted when it is seen again (setPlaying)
  if (!wrapper.hasAttribute('offscreen')) paint(wrapper);
}

/** Entries of documents the entry no longer plays are dropped and their targets cleared. */
export function prune(wrapper: HTMLElement, runKeys: string[]): void {
  const mine = entries.get(wrapper);
  if (!mine) return;
  let dropped = false;
  for (const run of [...mine.keys()]) {
    if (runKeys.includes(run)) continue;
    mine.delete(run);
    dropped = true;
  }
  if (dropped) paint(wrapper);
}

export function release(wrapper: HTMLElement): void {
  entries.delete(wrapper);
  paint(wrapper);
  painted.delete(wrapper);
}

/** On screen again: apply the newest facts once. */
export function setPlaying(wrapper: HTMLElement, on: boolean): void {
  if (on && entries.get(wrapper)?.size) paint(wrapper);
}
