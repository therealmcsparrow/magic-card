import { html } from 'lit';
import type { SeparatorModuleConfig } from '../../types';
import { move, target, type ModuleParts, type PartFx } from './shared';

/** An hr holds no elements, so the effects lie over the line, in the box of the layers. */
function draw({ look, fills, reading }: PartFx): ReturnType<NonNullable<ModuleParts['draw']>> {
  if (!fills.length) return {};
  const { direction, separator_width } = reading.mod as SeparatorModuleConfig;
  // at least 2 px: nothing is seen of an effect on a hairline
  const width = Math.max(2, parseFloat(separator_width ?? '') || 1);
  const across = `calc(50% - ${width / 2}px)`;
  const place = direction === 'vertical' ? `top:0;bottom:0;left:${across};width:${width}px` : `left:0;right:0;top:${across};height:${width}px`;
  const moved = move(look, { kind: 'box', sel: '' }, reading.mod).join(';');
  return {
    over: html`<div data-mc-line style=${`position:absolute;overflow:hidden;${place};${moved}`}>
      <i class="mc-parts-fx">${fills.map((f) => html`<i data-mc-fill=${f.type} style=${f.style}></i>`)}</i>
    </div>`,
  };
}

export const separator: ModuleParts = {
  box: ':is(.mc-separator,.mc-separator-vertical)',
  // the line is a pixel or so across: places in % of it would all be that line
  min: 24,
  targets: {
    line: [target('box', ':is(.mc-separator,.mc-separator-vertical)', { color: (c) => [`border-color:${c}`, `color:${c}`] })],
  },
  draw,
};
