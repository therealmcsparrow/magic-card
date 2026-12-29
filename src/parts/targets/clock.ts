import type { PartLook } from '../../contracts/parts';
import { scaleOf, skew } from '../shape';
import { backPadding, boxes, moved, round, surfaceBacks, target, type ModuleParts, type Target } from './shared';

const DIAL = '.mc-clock>.mc-clock-dial';

/** A place is a share of the clock's box; the dial is drawn in units of its own, `--mc-du` of them to a px. */
function place({ x, y }: PartLook): string[] {
  if (x === undefined && y === undefined) return [];
  const by = (size: string, n = 0): string => `calc(var(${size},0px)*var(--mc-du,1)*${round(n / 100)})`;
  return [`translate:${by('--mc-pw', x)} ${by('--mc-ph', y)}`];
}

/** The dial is 100 by 100 and everything on it is sized and turned about its middle, which is where the hands turn. */
function turned(look: PartLook): string[] {
  const { rotate, effects } = look;
  const out: string[] = [];
  const size = scaleOf(look);
  if (size !== undefined) out.push(`scale:${size}`);
  if (rotate !== undefined) out.push(`rotate:${rotate}deg`);
  out.push(...skew(look));
  if (out.length || effects) out.push('transform-box:view-box', 'transform-origin:50px 50px');
  return out;
}

const drawn = (sel: string, paint: Target['paint']): Target[] => [target('box', sel, { move: (look) => [...place(look), ...turned(look)], paint })];
/** The group of a hand is turned to the time, so the hand is placed by its group and sized and turned inside it. */
const hand = (name: string): Target[] => [
  target('box', `${DIAL} .mc-clock-${name}`, { move: turned, paint: [[`${DIAL} .mc-clock-${name}`, 'stroke']] }),
  target('carrier', `${DIAL}>[data-hand='${name}']`, { move: place, paint: [] }),
];

export const clock: ModuleParts = {
  box: '.mc-clock',
  targets: {
    time: boxes('.mc-clock-time'),
    date: boxes('.mc-clock-date'),
    face: drawn(`${DIAL}>.mc-clock-face`, [[`${DIAL}>.mc-clock-face`, 'fill']]),
    marks: drawn(`${DIAL}>.mc-clock-scale`, [[`${DIAL} .mc-clock-marks`, 'stroke'], [`${DIAL} .mc-clock-numerals`, 'fill']]),
    hour: hand('hour'),
    minute: hand('minute'),
    second: hand('second'),
    background: [target('surface', '.mc-clock', { color: (c) => [`background-color:${c}`] })],
  },
  draw: (fx) => surfaceBacks(fx, '.mc-clock'),
  extra: (at, name, look) => (name === 'background' ? backPadding(at, '.mc-clock', look) : ''),
  needSize: (_name, look) => moved(look),
};
