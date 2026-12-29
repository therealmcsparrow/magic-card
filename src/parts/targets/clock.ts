import { backPadding, boxes, surfaceBacks, target, type ModuleParts } from './shared';

export const clock: ModuleParts = {
  box: '.mc-clock',
  targets: {
    time: boxes('.mc-clock-time'),
    date: boxes('.mc-clock-date'),
    background: [target('surface', '.mc-clock', { color: (c) => [`background-color:${c}`] })],
  },
  draw: (fx) => surfaceBacks(fx, '.mc-clock'),
  extra: (at, name, look) => (name === 'background' ? backPadding(at, '.mc-clock', look) : ''),
};
