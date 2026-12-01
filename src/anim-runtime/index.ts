// the v2 checker and compiler: from now on compileAnimationDoc attaches CompiledAnimation.v2
import '../anim-studio/compile-v2';
import type { CompiledV2 } from '../anim-studio/compile-v2';
import type { ApplyCtx, HintCtx, RuntimeHints } from './types';
import * as rig from './rig';
import * as targets from './targets';
import * as bindings from './bindings';
import * as clips from './clips';
import * as live from './live';
import { applyMirror, mirrorOfRun } from './mirror';
import { unwatchOffscreen, watchOffscreen } from '../icons/offscreen';
export { BUILD_VERSION as BUILD } from '../utils/build-version';
/** The track compiler, handed to the library-image viewer so that chunk carries none of its own. */
export { compileTracks } from '../anim-studio/compile-v2';

/** LazyChunkModule (lazy-module 1.4.0): the loader (src/utils/anim-runtime-loader.ts) registers nothing here, evaluation did it. */
export const install = (): void => {};

// The v2 animation runtime, a lazy chunk the card loads only for documents with a rig, tracks, clips or bindings. The card
// calls apply(wrapper, v2, ctx) after each render and release(wrapper) when it goes; a failing feature module is logged
// once and never breaks the render or the others.

export type { ApplyCtx, HintCtx, RuntimeHints } from './types';

const MODULES: Array<{ name: string; apply: typeof rig.apply; prune: typeof rig.prune; release: typeof rig.release }> = [
  { name: 'rig', apply: rig.apply, prune: rig.prune, release: rig.release },
  { name: 'targets', apply: targets.apply, prune: targets.prune, release: targets.release },
  { name: 'bindings', apply: bindings.apply, prune: bindings.prune, release: bindings.release },
  { name: 'clips', apply: clips.apply, prune: clips.prune, release: clips.release },
  { name: 'live', apply: live.apply, prune: live.prune, release: live.release },
];

const logged = new Set<string>();
const guard = (name: string, fn: () => void): void => {
  try {
    fn();
  } catch (err) {
    if (logged.has(name)) return;
    logged.add(name);
    console.warn(`Magic Card: animation runtime (${name}) failed; the base animation keeps playing.`, err);
  }
};

/** Wrappers with applied v2 data (for release). */
const applied = new WeakSet<HTMLElement>();

/**
 * Each wrapper is watched by the shared offscreen observer (card-pause contract): scrolled out of
 * view or in a paused card, its Web Animations (spins, fades) pause and resume from where they stopped.
 */
function watch(wrapper: HTMLElement): void {
  watchOffscreen(wrapper, (on) => {
    guard('bindings', () => bindings.setPlaying(wrapper, on));
    guard('clips', () => clips.setPlaying(wrapper, on));
    guard('live', () => live.setPlaying(wrapper, on));
  });
}

/** Apply a document's v2 data to a module wrapper; idempotent per render. */
export function apply(wrapper: HTMLElement, v2: CompiledV2, ctx: ApplyCtx): void {
  if (!applied.has(wrapper)) watch(wrapper);
  applied.add(wrapper);
  for (const m of MODULES) guard(m.name, () => m.apply(wrapper, v2, ctx));
  if (ctx.icon) guard('mirror', () => mirrorIcons(wrapper, mirrorOfRun(ctx.run, ctx.lookup)));
}

/** The wrapper's own animated icons, flipped or restored for the wrapper's computed direction. */
function mirrorIcons(wrapper: HTMLElement, flag: ReturnType<typeof mirrorOfRun>): void {
  const dir = getComputedStyle(wrapper).direction;
  for (const icon of wrapper.querySelectorAll<HTMLElement>('.mc-anim-icon'))
    if (icon.closest('.mc-module-wrapper') === wrapper) applyMirror(icon, flag, dir);
}

/**
 * Resolve-time decisions for one document (called by resolveAnimations while the card renders, when
 * the runtime is loaded): the clip that plays (clips.ts) and the icon rig (rig.ts). The card's render
 * owns the wrapper style and the icon element, so whatever changes them is decided here, not in apply.
 */
export function resolveHints(v2: CompiledV2, ctx: HintCtx): RuntimeHints {
  const out: RuntimeHints = {};
  guard('clips', () => Object.assign(out, clips.hints(v2, ctx)));
  // a clip other than the document's own timeline replaces it: the rig stays drawn, at rest
  guard('rig', () => Object.assign(out, rig.hints(v2, out.clip ? { ...ctx, still: true } : ctx)));
  return out;
}

/** After all documents of a render were applied to a wrapper (`runKeys` [] when it has none left). */
export function commit(wrapper: HTMLElement, runKeys: string[]): void {
  if (!applied.has(wrapper)) return;
  for (const m of MODULES) guard(m.name, () => m.prune(wrapper, runKeys));
}

/** The wrapper left the page (the card disconnected or re-rendered without it). */
export function release(wrapper: HTMLElement): void {
  if (!applied.has(wrapper)) return;
  applied.delete(wrapper);
  unwatchOffscreen(wrapper);
  for (const m of MODULES) guard(m.name, () => m.release(wrapper));
  guard('mirror', () => mirrorIcons(wrapper, undefined));
}
