import { html, nothing, svg, type TemplateResult } from 'lit';
import type * as AnimChunk from '../anim-studio/anim-chunk';
import { FILL_EFFECTS, PART_MOVES, type PartEffect, type PartLook, type PartName, type PartsModule } from '../contracts/parts';
import { ARCS, drawingHeight } from '../modules/controls/gauge-arc';
import { currentRenderContext } from '../services/render-context';
import type { GaugeModuleConfig } from '../types';
import type { LazyChunkControl } from '../utils/lazy-chunk';
import { controlOf, numberOf, type Plays, type Reading } from './layers';
import type { Inside } from './size';
import { move, paintOf, PART_TARGETS } from './style';

// The effects of the parts: moves as rules of the module's style sheet, fill effects and backgrounds as markup drawn into
// the control (fill, arc, button) or, for the background of an arc, into the box over it.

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

const FILLS = '.mc-tile-slider-bar,.mc-sl-f,.mc-sl-s b,.mc-sl-df';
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

/** A background cut to the value part of a gauge's arc, with a gap for the needle; nothing at the lowest value. */
function arcBox(look: PartLook, r: Reading, content: TemplateResult[]): TemplateResult | undefined {
  const c = r.mod as GaugeModuleConfig;
  const arc = ARCS[c.gauge_style && ARCS[c.gauge_style] ? c.gauge_style : 'half'];
  const path = arcPath(r);
  if (!path) return;
  const height = drawingHeight(c, path.value === undefined);
  const hole = c.needle === false ? '' : `<circle cx="${path.end[0]}" cy="${path.end[1]}" r="${path.width / 2 + 2}" fill="#000"/>`;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${height}" preserveAspectRatio="none"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="${height}"><path d="${path.d}" fill="none" stroke="#fff" stroke-width="${path.width}"${arc.round ? ' stroke-linecap="round"' : ''}/>${hole}</mask><rect width="100" height="${height}" mask="url(#m)"/></svg>`;
  const image = `url("data:image/svg+xml,${encodeURIComponent(mask)}") 0 0/100% 100% no-repeat`;
  const moved = move(look, { kind: 'box', sel: '' }, r.mod).join(';');
  return html`<div class="mc-parts-bg" style=${`-webkit-mask:${image};mask:${image};transform-origin:${arc.cx}% ${(arc.cy / height) * 100}%;${moved}`}>${content}</div>`;
}

/** The value part of a gauge's arc. */
function arcPath(r: Reading): { d: string; width: number; value: number | undefined; end: string[] } | undefined {
  const c = r.mod as GaugeModuleConfig;
  const arc = ARCS[c.gauge_style && ARCS[c.gauge_style] ? c.gauge_style : 'half'];
  const ctrl = controlOf(r);
  const bound = (v: unknown, or: number): number => (Number.isFinite(Number(v ?? or)) ? Number(v ?? or) : or);
  const min = ctrl?.min ?? bound(c.min, 0);
  const max = ctrl?.max ?? bound(c.max, 100);
  // no entity yet: the gauge shows the middle
  const value = c.entity ? numberOf(r) : (min + max) / 2;
  const share = value === undefined || max <= min ? 0 : Math.min(1, (value - min) / (max - min));
  if (!(share > 0)) return;
  const sweep = Math.min(share * arc.sweep, 359.99);
  const point = (deg: number): string[] => {
    const a = (deg * Math.PI) / 180;
    return [(arc.cx + arc.r * Math.cos(a)).toFixed(2), (arc.cy + arc.r * Math.sin(a)).toFixed(2)];
  };
  const end = point(arc.a0 + sweep);
  return {
    d: `M ${point(arc.a0).join(' ')} A ${arc.r} ${arc.r} 0 ${sweep > 180 ? 1 : 0} 1 ${end.join(' ')}`,
    width: Math.max(2, Math.min(20, Number(c.thickness) || 8)),
    value,
    end,
  };
}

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
    const fills: TemplateResult[] = [];
    const backs: TemplateResult[] = [];
    look.effects.forEach((e, i) => {
      const moving = (PART_MOVES as readonly string[]).includes(e.type);
      // at most two flashes a second
      const seconds = e.type === 'blink' ? Math.max(0.5, e.duration ?? 2) : (e.duration ?? 2);
      if (!plays(e.play, `${name}${i}`, seconds)) return;
      if (moving) {
        const sels = (PART_TARGETS[type][name] ?? []).map((t) => `${at} ${t.sel}`).join(',');
        // added to the transform the element has; its own place, size and turn are other properties
        css += `${REDUCED}{${sels}{animation:mc-parts-${e.type} ${seconds}s ${MOVE_EASING[e.type] ?? 'ease-in-out'} infinite!important;animation-composition:add!important}}`;
      } else if ((FILL_EFFECTS as readonly string[]).includes(e.type)) {
        const colour = paintOf(e.color, r.stateObj);
        const style = `${colour ? `--c:${colour};` : ''}${e.duration ? `animation-duration:${seconds}s` : ''}`;
        const path = type === 'gauge' ? arcPath(r) : undefined;
        if (type === 'slider') fills.push(html`<i data-mc-fill=${e.type} style=${style}></i>`);
        else if (path) fills.push(svg`<path data-mc-fill=${e.type} style=${style} d=${path.d} stroke-width=${path.width} pathLength=${e.type === 'shine' ? 100 : nothing} />`);
      } else {
        const layers = background(e, r);
        if (layers) backs.push(layers);
      }
    });
    if (type === 'slider' && fills.length) inside.push({ sel: FILLS, content: html`${fills}` });
    else if (fills.length) inside.push({ sel: '.mc-gauge>svg', content: svg`${fills}` });
    if (type === 'gauge' && backs.length) {
      const box = arcBox(look, r, backs);
      if (box) over.push(box);
    } else if (backs.length) {
      // behind the icon and the texts, in front of the button's own surface
      css += `${at} .mc-button-inner{position:relative;isolation:isolate}`;
      inside.push({ sel: '.mc-button-inner', content: html`${backs}` });
    }
  }
  if (!any) return;
  return { css: `${css}${at}:has(>.mc-parts-box[offscreen]) *{animation-play-state:paused!important}`, inside, over };
}
