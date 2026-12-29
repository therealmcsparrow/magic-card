import { html, nothing, type TemplateResult } from 'lit';
import { ref } from 'lit/directives/ref.js';
import type * as AnimChunk from '../anim-studio/anim-chunk';
import type { LazyChunkControl } from '../utils/lazy-chunk';
import { SLIDER_ANIMATION_PRESETS, SLIDER_ANIMATIONS_MAX, type SliderAnimation, type SliderAnimationTarget } from '../contracts/slider-look';
import { pauseOffscreen } from '../icons/offscreen';
import { playing, type Memo } from '../parts/play';
import { currentRenderContext } from '../services/render-context';
import type { HomeAssistant } from '../types';
import { reducedMotion } from '../utils/reduced-motion';

// Background animations in a slider's track and fill. The animation chunk resolves the entries and brings the keyframes and
// particle rules; this file draws its layers in a box over the whole bar, which css.ts clips to the value for the fill.

type AnimChunkControl = Pick<LazyChunkControl, 'load' | 'whenReady'> & { module: () => unknown };
let animChunk: AnimChunkControl | undefined;
/** The card's animation chunk, handed over when the slider-look chunk installs. The slider builder of Utils has the resolver in its own file. */
export const provideAnimChunk = (chunk: AnimChunkControl): void => void (animChunk = chunk);

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** The entries that can play, at most SLIDER_ANIMATIONS_MAX, each with its target. The config is left as it is. */
export function sliderAnimationEntries(raw: unknown): SliderAnimation[] {
  const out: SliderAnimation[] = [];
  if (!Array.isArray(raw)) return out;
  for (const e of raw) {
    if (!isObject(e) || !SLIDER_ANIMATION_PRESETS.includes(e.preset as string)) continue;
    out.push({ ...(e as unknown as SliderAnimation), target: e.target === 'fill' ? 'fill' : 'track' });
    if (out.length === SLIDER_ANIMATIONS_MAX) break;
  }
  return out;
}

/** The resolver of the animation chunk; until it is there the slider draws plain and the card renders again when it lands. */
function resolver(): typeof AnimChunk.resolveAnimations | undefined {
  const mod = animChunk?.module() as typeof AnimChunk | undefined;
  if (mod || !animChunk) return mod?.resolveAnimations;
  const ctx = currentRenderContext();
  void animChunk.load();
  ctx?.metChunk?.('anim');
  if (ctx) animChunk.whenReady(ctx.requestUpdate);
  return undefined;
}

// per list of a config: what `change` last saw, by place in the list
const seen = new WeakMap<object, Map<number, Memo>>();

/** Without the entries whose `play` does not hold now. */
function due(entries: SliderAnimation[], raw: object, stateObj: HomeAssistant['states'][string] | undefined, value: number | undefined): SliderAnimation[] {
  let memos = seen.get(raw);
  if (!memos) seen.set(raw, (memos = new Map()));
  const redraw = currentRenderContext()?.requestUpdate;
  return entries.filter((e, i) => playing(e.play, stateObj, () => value, memos!, i, parseFloat(e.duration ?? '') / (e.duration?.endsWith('ms') ? 1000 : 1) || 2, redraw));
}

/**
 * The layers that play now, per target. Entries without a colour of their own take `colour` (the slider's fill colour) in the
 * track and `onFill` in the fill; `tune` gets the element of the fill layer on each render. On tap entries never play: the
 * slider keeps its taps to itself. Entity colours arrive as plain CSS (slider-view.ts).
 */
export function sliderFx(
  raw: unknown,
  hass: HomeAssistant | undefined,
  entity: string | undefined,
  colour: string,
  onFill = colour,
  tune?: (el?: Element) => void,
  value?: number,
): { track?: TemplateResult; fill?: TemplateResult } {
  const entries = sliderAnimationEntries(raw).filter((e) => e.trigger !== 'tap');
  const resolve = entries.length ? resolver() : undefined;
  if (!resolve) return {};
  const stateObj = entity ? hass?.states[entity] : undefined;
  const now = due(entries, raw as object, stateObj, value);
  const draw = (target: SliderAnimationTarget): TemplateResult | undefined => {
    const animations = now
      .filter((e) => e.target === target)
      .map(({ target: _, play: _p, ...e }) => e);
    const r = resolve({ animations, color: target === 'fill' ? onFill : colour }, stateObj, { states: hass?.states });
    if (!r?.fx.length) return undefined;
    // the layer markup of the card (renderAnimFx in src/card/card-decorations.ts): the same rules style it
    return html`<div class=${target === 'fill' ? 'mc-sl-fx mc-sl-fx--f' : 'mc-sl-fx'} data-mc-anim-fx style=${r.style} ${pauseOffscreen({ counted: !reducedMotion() })} ${tune && target === 'fill' ? ref(tune) : nothing}>${r.fx.map(
      (l) => html`<span class="mc-anim-fx" data-fx=${l.preset} style=${l.style} aria-hidden="true">${l.particles.map(
        (p) => html`<i class="mc-sl-fi" style="--mc-anim-x: ${p.x}%; --mc-anim-phase: ${p.phase}; --mc-anim-k: ${p.k}"></i>`,
      )}</span>`,
    )}</div>`;
  };
  return { track: draw('track'), fill: draw('fill') };
}

/**
 * How far the clip of the fill layer moves from fraction `f` of the bar to the end of the segments' fill: a segment fills over
 * its own length, so the gaps count only once the value is past them.
 */
export const segmentShift = (f: number, n: number, gap: number): string => `${+(gap * (f * (n - 1) - Math.min(n - 1, Math.floor(f * n)))).toFixed(2)}px`;

/** The mask that cuts a layer into `n` segments: a tile holds one segment, rounded like the real one, and the gap after it. */
export function segmentCut(n: number, gap: number, radius: string, vertical: boolean): string {
  const [along, across] = vertical ? ['height', 'width'] : ['width', 'height'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><rect ${across}="100%" rx="${parseFloat(radius) || 0}" style="${along}:calc(100% - ${gap}px)"/></svg>`;
  const tile = `calc((100% + ${gap}px) / ${n})`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0/${vertical ? `100% ${tile} repeat-y` : `${tile} 100% repeat-x`}`;
}
