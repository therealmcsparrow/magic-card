import type { PartLook } from '../../contracts/parts';
import { scaleOf, skew } from '../shape';
import { backPadding, boxes, moved, surfaceBacks, target, type ModuleParts, type Target } from './shared';

const DIAL = '.mc-clock>.mc-clock-dial';

/** The dial is 100 by 100 and everything on it moves about its middle, which is where the hands turn. */
function onDial(look: PartLook): string[] {
  const { x, y, rotate, effects } = look;
  const out: string[] = [];
  if (x !== undefined || y !== undefined) out.push(`translate:${x ?? 0}px ${y ?? 0}px`);
  const size = scaleOf(look);
  if (size !== undefined) out.push(`scale:${size}`);
  if (rotate !== undefined) out.push(`rotate:${rotate}deg`);
  out.push(...skew(look));
  if (out.length || effects) out.push('transform-box:view-box', 'transform-origin:50px 50px');
  return out;
}

const drawn = (sel: string, paint: Target['paint']): Target[] => [target('box', sel, { move: onDial, paint })];
const hand = (name: string): Target[] => drawn(`${DIAL} .mc-clock-${name}`, [[`${DIAL} .mc-clock-${name}`, 'stroke']]);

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
  // the parts of the dial are placed in its own units
  needSize: (name, look) => (name === 'time' || name === 'date') && moved(look),
};
