import { html } from 'lit';
import { LINE_SHAPE_LIMITS } from '../../contracts/parts';
import type { CardModule, LineShape, SeparatorModuleConfig } from '../../types';
import { move, target, type ModuleParts, type PartFx } from './shared';

const within = (v: unknown, [lo, hi]: readonly [number, number]): number | undefined =>
  typeof v === 'number' && v >= lo && v <= hi ? v : undefined;

/** The settings of `line_shape` that can be drawn; undefined when there are none. */
export function lineShape(mod: CardModule): LineShape | undefined {
  const raw = (mod as SeparatorModuleConfig).line_shape;
  if (typeof raw !== 'object' || !raw) return undefined;
  const shape: LineShape = {
    length: within(raw.length, LINE_SHAPE_LIMITS.length),
    align: (['start', 'center', 'end'] as const).find((a) => a === raw.align),
    dash: within(raw.dash, LINE_SHAPE_LIMITS.dash),
    gap: within(raw.gap, LINE_SHAPE_LIMITS.gap),
    round: raw.round === true || undefined,
    double: raw.double === true || undefined,
  };
  return Object.values(shape).some((v) => v !== undefined) ? shape : undefined;
}

/** The thickness in px; an em counts as 16. */
function thickness(width: unknown): number {
  const m = /^(\d{1,4}(?:\.\d{1,2})?)(px|em|rem)?$/.exec(String(width ?? ''));
  return m ? Math.min(200, Number(m[1]) * (m[2]?.endsWith('em') ? 16 : 1)) : 1;
}

/** One tile of the dashes, as a mask over the line: the line keeps its own colour or gradient. */
function dashMask(dash: number, gap: number, width: number, round: boolean, vertical: boolean): string {
  const size = (along: number): string => (vertical ? `width='${width}' height='${along}'` : `width='${along}' height='${width}'`);
  const tile = `%3Csvg xmlns='http://www.w3.org/2000/svg' ${size(dash + gap)}%3E%3Crect ${size(dash)}${round ? ` rx='${width / 2}'` : ''}/%3E%3C/svg%3E`;
  const place = vertical ? `100% ${dash + gap}px repeat-y` : `${dash + gap}px 100% repeat-x`;
  const mask = `url("data:image/svg+xml,${tile}") 0 0/${place}`;
  return `-webkit-mask:${mask};mask:${mask};`;
}

/** The rules of `line_shape` under the mark of the module. The element is sized, so layers, effects and the frame follow. */
export function lineCss(mod: CardModule, at: string): string {
  const shape = lineShape(mod);
  if (!shape) return '';
  const { separator_width, separator_style, direction } = mod as SeparatorModuleConfig;
  const vertical = direction === 'vertical';
  const sel = `${at} ${vertical ? '.mc-separator-vertical' : '.mc-separator'}`;
  const own: string[] = [];
  const { length = 100, align = 'center', dash = shape.gap, gap = shape.dash, round = false, double = false } = shape;
  if (length < 100) {
    if (vertical) own.push(`height:${length}%`, 'position:relative', `top:${{ start: 0, center: (100 - length) / 2, end: 100 - length }[align]}%`);
    else own.push(`width:${length}%`, `margin-inline:${{ start: '0 auto', center: 'auto auto', end: 'auto 0' }[align]}`);
  }
  let lines = '';
  if (dash !== undefined || round || double) {
    const width = thickness(separator_width);
    own.push('border-width:0', `${vertical ? 'width' : 'height'}:${double ? width * 3 : width}px`);
    if (length === 100 || !vertical) own.push('position:relative');
    if (separator_style !== 'none') {
      const side = vertical ? 'left' : 'top';
      const where = vertical ? 'top:0;bottom:0;left:0;width:0;' : 'left:0;right:0;top:0;height:0;';
      // dashes of a given length are cut out of a solid line
      const style = dash === undefined ? `border-${side}-style:inherit;` : '';
      const mask = dash === undefined ? '' : dashMask(dash, gap!, width, round, vertical);
      lines += `${sel}::before${double ? `,${sel}::after` : ''}{content:'';position:absolute;${where}border-${side}:${width}px solid;${style}border-${side}-color:inherit;border-image:inherit;border-radius:${round ? `${width / 2}px` : 'inherit'};${mask}}`;
      if (double) lines += `${sel}::after{${vertical ? 'left:auto;right:0' : 'top:auto;bottom:0'}}`;
    }
  }
  return `${own.length ? `${sel}{${own.map((d) => `${d}!important;`).join('')}}` : ''}${lines}`;
}

/** An hr holds no elements, so the effects lie over the line, in the box of the layers. */
function draw({ look, fills, reading }: PartFx): ReturnType<NonNullable<ModuleParts['draw']>> {
  if (!fills.length) return {};
  const { direction, separator_width } = reading.mod as SeparatorModuleConfig;
  // at least 2 px: nothing is seen of an effect on a hairline
  const width = Math.max(2, (parseFloat(separator_width ?? '') || 1) * (lineShape(reading.mod)?.double ? 3 : 1));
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
