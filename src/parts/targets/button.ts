import { boxes, surfaceBacks, target, type ModuleParts } from './shared';

const BUTTON = (part: string): string => `.mc-button-inner>${part}`;

export const button: ModuleParts = {
  box: '.mc-button-inner',
  targets: {
    icon: boxes(BUTTON('.mc-button-icon'), BUTTON('.mc-anim-icon')),
    label: boxes(BUTTON("[data-mc-part='name']")),
    state: boxes(BUTTON('.mc-button-state')),
    background: [target('surface', '.mc-button-inner', { color: (c) => [`background-color:${c}`] })],
  },
  // behind the icon and the texts, in front of the button's own surface
  draw: (fx) => surfaceBacks(fx, '.mc-button-inner'),
};
