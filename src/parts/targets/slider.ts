import { html } from 'lit';
import type { PartName } from '../../contracts/parts';
import type { CardModule } from '../../types';
import { boxes, moved, surface, target, type ModuleParts, type Target } from './shared';

const SLIDER = (part: string): string => `.mc-slider-container ${part}`;
const FILLS = '.mc-tile-slider-bar,.mc-sl-f,.mc-sl-s b,.mc-sl-df';

const fill = (c: string): string[] => [`--mc-slider-color:${c}`, `--sl-grad:linear-gradient(${c},${c})`, `background-color:${c}`];
const surfaces = (color: (c: string) => string[], ...sels: string[]): Target[] => sels.map((s) => target('surface', SLIDER(s), { color }));
const targets: ModuleParts['targets'] = {
  track: surfaces(surface('--mc-slider-background'), '.mc-tile-slider-background', '.mc-sl-t', '.mc-sl-dt'),
  fill: surfaces(fill, '.mc-tile-slider-bar', '.mc-sl-f', '.mc-sl-segs', '.mc-sl-df'),
  handle: surfaces(surface('--sl-face'), '.mc-sl-th', '.mc-sl-g', '.mc-sl-dh'),
  // the second handle and value follow `handle` and `value`; these rules are the more specific ones
  handle_high: surfaces(surface('--sl-face'), '.mc-sl-hi .mc-sl-th', '.mc-sl-hi .mc-sl-g', '.mc-sl-hi .mc-sl-dh'),
  value_high: [...boxes(SLIDER('.mc-slider-value.mc-sl-vh'), SLIDER('.mc-sl-end.mc-sl-vh')), target('box', SLIDER('.mc-sl-b.mc-sl-vh'), { faded: true })],
  value: [...boxes(SLIDER('.mc-slider-value'), SLIDER('.mc-sl-v')), target('box', SLIDER('.mc-sl-b'), { faded: true })],
  icon: boxes(SLIDER('.mc-sl-i')),
  ticks: boxes(SLIDER('.mc-sl-k'), SLIDER('.mc-sl-l')),
};

/**
 * The ticks and their labels are many elements: each turns and grows about the middle of the box, so together they act as
 * one. `--k` is the place of the element along the track.
 */
function pivots(at: string, mod: CardModule): string {
  const vertical = (mod as { direction?: string }).direction === 'vertical';
  const along = (side: string): string => `calc(var(--mc-${side},0px) * (.5 - var(--k,0)))`;
  const rule = (sel: string, gap: number): string => {
    const across = `calc(var(--sl-t,0px) / -2 - ${gap}px)`;
    if (vertical) return `${at} ${SLIDER(sel)}{transform-origin:${across} calc(var(--mc-ph,0px) * (var(--k,0) - .5))!important}`;
    return (
      `${at} ${SLIDER(sel)}{transform-origin:${along('pw')} ${across}!important}` +
      `${at} .mc-tile-slider[data-mc-rtl] ${sel}{transform-origin:calc(var(--mc-pw,0px) * (var(--k,0) - .5)) ${across}!important}`
    );
  };
  return rule('.mc-sl-k', 3) + rule('.mc-sl-l', vertical ? 14 : 12);
}

/** Half of itself back along an axis, undone by the growth `--sc` of a handle that is held. */
const HELD = 'calc(50% - 50% / var(--sc,1))';
/**
 * Elements of a slider that a `transform` of their own puts in place: the middle that is seen, on a horizontal, a vertical
 * and a right-to-left slider. About any other point a turn or a size would also move them.
 */
const MIDDLES: Partial<Record<PartName, [sels: string[], horizontal: string, vertical: string, rtl: string][]>> = {
  fill: [
    [
      ['.mc-tile-slider-bar'],
      'calc(var(--slider-value,0) * 50%) 50%',
      '50% calc(100% - var(--slider-value,0) * 50%)',
      'calc(100% - var(--slider-value,0) * 50%) 50%',
    ],
  ],
  handle: [[['.mc-sl-th', '.mc-sl-dh'], `${HELD} ${HELD}`, `${HELD} ${HELD}`, `calc(50% + 50% / var(--sc,1)) ${HELD}`]],
  handle_high: [[['.mc-sl-hi .mc-sl-th', '.mc-sl-hi .mc-sl-dh'], `${HELD} ${HELD}`, `${HELD} ${HELD}`, `calc(50% + 50% / var(--sc,1)) ${HELD}`]],
  value: [
    [['.mc-sl-v'], '50% 0', '0 50%', '50% 0'],
    [['.mc-sl-b'], '0 50%', '50% 0', '100% 50%'],
  ],
};

function middles(at: string, name: PartName): string {
  const rule = (track: string, sels: string[], origin: string): string =>
    `${sels.map((s) => `${at} ${track} ${s}`).join(',')}{transform-origin:${origin}!important}`;
  return (MIDDLES[name] ?? [])
    .map(
      ([sels, horizontal, vertical, rtl]) =>
        rule('.mc-tile-slider', sels, horizontal) + rule('.mc-tile-slider--vertical', sels, vertical) + rule('.mc-tile-slider[data-mc-rtl]', sels, rtl),
    )
    .join('');
}

export const slider: ModuleParts = {
  box: '.mc-tile-slider',
  targets,
  draw: ({ fills }) => ({ inside: fills.length ? [{ sel: FILLS, content: html`${fills.map((f) => html`<i data-mc-fill=${f.type} style=${f.style}></i>`)}` }] : [] }),
  extra: (at, name, look, mod) =>
    (look.scale ?? look.w ?? look.h ?? look.skew_x ?? look.skew_y ?? look.rotate ?? look.effects) === undefined ? '' : name === 'ticks' ? pivots(at, mod) : middles(at, name),
  needSize: (name, l) => moved(l) || (name === 'ticks' && (l.scale !== undefined || l.rotate !== undefined)),
};
