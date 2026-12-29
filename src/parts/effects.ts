import { html, type TemplateResult } from 'lit';
import type * as AnimChunk from '../anim-studio/anim-chunk';
import { FILL_EFFECTS, PART_MOVES, type PartEffect, type PartLook, type PartName, type PartsModule } from '../contracts/parts';
import { currentRenderContext } from '../services/render-context';
import type { LazyChunkControl } from '../utils/lazy-chunk';
import type { Plays, Reading } from './layers';
import type { Inside } from './size';
import { skewed, SKEW_ANIMATION } from './shape';
import { paintOf, PART_TARGETS } from './style';
import { MODULE_PARTS } from './targets';

// The effects of the parts: moves as rules of the module's style sheet, fill effects and backgrounds as markup drawn into
// the control or into the box over it, as the file of the module says (./targets).

type AnimChunkControl = Pick<LazyChunkControl, 'load' | 'whenReady'> & { module: () => unknown };
let animChunk: AnimChunkControl | undefined;
/** The card's animation chunk, handed over by ./chunk.ts. The studio of Utils has the resolver in its own file. */
export const provideAnimChunk = (chunk: AnimChunkControl): void => void (animChunk = chunk);

export interface Effects {
  css: string;
  inside: Inside[];
  /** For the box over the control. */
  over: TemplateResult[];
}

const REDUCED = '@media (prefers-reduced-motion:no-preference)';

/** The layers of an animated background, once the animation chunk has installed. */
function background(e: PartEffect, r: Reading): TemplateResult | undefined {
  const chunk = animChunk;
  if (!chunk) return;
  const mod = chunk.module() as typeof AnimChunk | undefined;
  if (!mod) {
    const ctx = currentRenderContext();
    void chunk.load();
    ctx?.metChunk?.('anim');
    if (ctx) chunk.whenReady(ctx.requestUpdate);
    return;
  }
  const res = mod.resolveAnimations(
    { animations: [{ id: '', preset: e.type, color: paintOf(e.color, r.stateObj), duration: e.duration ? `${e.duration}s` : undefined }] },
    r.stateObj,
    { states: r.hass?.states },
  );
  return (
    res &&
    html`<div class="mc-parts-bg" data-mc-anim-fx style=${res.style}>${res.fx.map(
      (l) => html`<span class="mc-anim-fx" data-fx=${l.preset} style=${l.style}>${l.particles.map(
        (p) => html`<i style="--mc-anim-x: ${p.x}%; --mc-anim-phase: ${p.phase}; --mc-anim-k: ${p.k}"></i>`,
      )}</span>`,
    )}</div>`
  );
}

/** Parts at the edge of a control that cuts off what grows over it: these pulse inwards. */
const CUT_OFF = /^(slider|bar|light):(track|fill|brightness|brightness_fill|temperature)$/;
const MOVE_EASING: Record<string, string> = { spin: 'linear', blink: 'steps(1,end)' };

/** The effects of all parts that play now; undefined when no part has any. */
export function partEffects(
  type: PartsModule,
  parts: Partial<Record<PartName, PartLook>> | undefined,
  at: string,
  r: Reading,
  plays: Plays,
): Effects | undefined {
  let css = '';
  const inside: Inside[] = [];
  const over: TemplateResult[] = [];
  let any = false;
  for (const [name, look] of Object.entries(parts ?? {}) as [PartName, PartLook][]) {
    if (!look.effects) continue;
    any = true;
    if (look.hidden) continue;
    const fills: { type: string; style: string }[] = [];
    const backs: TemplateResult[] = [];
    look.effects.forEach((e, i) => {
      const moving = (PART_MOVES as readonly string[]).includes(e.type);
      // at most two flashes a second
      const seconds = e.type === 'blink' ? Math.max(0.5, e.duration ?? 2) : (e.duration ?? 2);
      if (!plays(e.play, `${name}${i}`, seconds)) return;
      if (moving) {
        const sels = (PART_TARGETS[type][name] ?? []).filter((t) => t.kind !== 'carrier').map((t) => `${at} ${t.sel}`).join(',');
        // added to the transform the element has; its own place, size and turn are other properties
        const held = skewed(look) ? `${SKEW_ANIMATION},` : '';
        css += `${REDUCED}{${sels}{${e.type === 'pulse' && CUT_OFF.test(`${type}:${name}`) ? '--mc-pulse:.88;' : ''}animation:${held}mc-parts-${e.type} ${seconds}s ${MOVE_EASING[e.type] ?? 'ease-in-out'} infinite!important;animation-composition:${held ? 'add,add' : 'add'}!important}}`;
      } else if ((FILL_EFFECTS as readonly string[]).includes(e.type)) {
        const colour = paintOf(e.color, r.stateObj);
        fills.push({ type: e.type, style: `${colour ? `--c:${colour};` : ''}${e.duration ? `animation-duration:${seconds}s` : ''}` });
      } else {
        const layers = background(e, r);
        if (layers) backs.push(layers);
      }
    });
    if (!fills.length && !backs.length) continue;
    const drawn = MODULE_PARTS[type].draw?.({ name, look, fills, backs, reading: r, at });
    css += drawn?.css ?? '';
    inside.push(...(drawn?.inside ?? []));
    if (drawn?.over) over.push(drawn.over);
  }
  if (!any) return;
  return { css: `${css}${at}:has(>.mc-parts-box[offscreen]) *{animation-play-state:paused!important}`, inside, over };
}
