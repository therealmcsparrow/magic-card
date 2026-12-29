import { html, nothing, svg, type ElementPart, type TemplateResult } from 'lit';
import { Directive, directive } from 'lit/directive.js';
import type { PartLook } from '../../contracts/parts';
import type { GraphsModuleConfig } from '../../types';
import { scaleOf, skew } from '../shape';
import { boxes, move, own, round, target, type ModuleParts, type PartFx, type Target } from './shared';

const DRAWING = '.mc-graphs>svg';
const LINE = `${DRAWING}>.mc-graphs-line`;
const AREA = `${DRAWING}>.mc-graphs-fill`;

/**
 * The drawing is 200 by 60 and stretched to its box. A translate on an element of it is in those units, so a percentage of
 * the box is a fixed number of them, however large the graph is.
 */
function inDrawing(look: PartLook): string[] {
  const { x, y, rotate, effects } = look;
  const out: string[] = [];
  if (x !== undefined || y !== undefined) out.push(`translate:${round((x ?? 0) * 2)}px ${round((y ?? 0) * 0.6)}px`);
  const size = scaleOf(look);
  if (size !== undefined) out.push(`scale:${size}`);
  if (rotate !== undefined) out.push(`rotate:${rotate}deg`);
  out.push(...skew(look));
  if (out.length || effects) out.push('transform-box:fill-box', 'transform-origin:center');
  return out;
}

const drawn = (sel: string, extra: Partial<Target>): Target => target('box', sel, { move: inDrawing, ...extra });

/**
 * Takes the path of an element of the graph over, as its own path or as the outline it is cut to. The history arrives after
 * the first render, so it is read again after every render of the card.
 */
class Follow extends Directive {
  render(_sel: string): typeof nothing {
    return nothing;
  }

  update(part: ElementPart, [sel]: [string]): typeof nothing {
    const el = part.element as HTMLElement | SVGElement;
    queueMicrotask(() => {
      const d = el.closest('[data-mc-parts]')?.querySelector(sel)?.getAttribute('d') ?? '';
      if (el.tagName === 'path') return el.setAttribute('d', d);
      const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60" preserveAspectRatio="none"><path d="${d}"/></svg>`;
      el.style.setProperty('--mc-graph-mask', d ? `url("data:image/svg+xml,${encodeURIComponent(image)}")` : 'linear-gradient(#0000,#0000)');
    });
    return nothing;
  }
}
const follow = directive(Follow);

const MASK = 'var(--mc-graph-mask) 0 0/100% 100% no-repeat';

/** Both lie in the box over the drawing and move with their part. */
function draw({ name, look, fills, backs, reading }: PartFx): ReturnType<NonNullable<ModuleParts['draw']>> {
  const moved = move(look, { kind: 'box', sel: '' }, reading.mod).join(';');
  if (name === 'area') {
    const effects = fills.map((f) => html`<i data-mc-fill=${f.type} style=${f.style}></i>`);
    return {
      over: html`<div class="mc-parts-bg" data-mc-area style=${`-webkit-mask:${MASK};mask:${MASK};${moved}`} ${follow(AREA)}>
        ${backs}<i class="mc-parts-fx">${effects}</i>
      </div>`,
    };
  }
  const width = Number((reading.mod as GraphsModuleConfig).line_width) || 2;
  const paths = fills.map(
    (f) => svg`<path data-mc-fill=${f.type} style=${f.style} stroke-width=${width} stroke-linejoin="round" vector-effect="non-scaling-stroke"
      pathLength=${f.type === 'shine' ? 100 : nothing} ${follow(LINE)} />`,
  );
  return {
    over: html`<div class="mc-parts-bg" style=${moved}><svg viewBox="0 0 200 60" preserveAspectRatio="none" width="100%" height="100%">${paths}</svg></div>` as TemplateResult,
  };
}

export const graphs: ModuleParts = {
  // the drawing, or the message in its place
  box: '.mc-graphs>:is(svg,.mc-graphs-empty)',
  targets: {
    line: [drawn(LINE, { color: (c) => [`stroke:${c}`, `color:${c}`] })],
    area: [drawn(AREA, { color: own('fill') })],
    points: [drawn(`${DRAWING}>circle`, { color: own('fill') })],
    name: boxes('.mc-graphs-label>.mc-graphs-name'),
    meta: boxes('.mc-graphs-label>.mc-graphs-meta'),
  },
  draw,
  // a moved or larger part of the drawing is not cut off at its edge
  extra: (at, name, look) => ((name === 'line' || name === 'area' || name === 'points') && (look.x ?? look.y ?? look.scale ?? look.w ?? look.h ?? look.skew_x ?? look.skew_y ?? look.rotate ?? look.effects) !== undefined ? `${at} ${DRAWING}{overflow:visible}` : ''),
};
