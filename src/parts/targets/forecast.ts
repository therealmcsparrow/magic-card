import { entityNumber } from '../../utils/entity-value';
import { backPadding, boxes, moved, surfaceBacks, target, type ModuleParts } from './shared';

const ITEM = (part: string): string => `.mc-forecast-item>${part}`;

export const forecast: ModuleParts = {
  box: '.mc-forecast',
  each: '.mc-forecast-item',
  targets: {
    day: boxes('.mc-forecast-item'),
    // rain and wind carry the class of the label too
    label: boxes(ITEM('.mc-forecast-label:not(.mc-forecast-precip):not(.mc-forecast-wind)')),
    // the icon is the only child that is not a text, however it is drawn
    icon: boxes(ITEM(':not(span)')),
    temperature: boxes(ITEM('.mc-forecast-temp')),
    low: boxes(ITEM('.mc-forecast-templow')),
    rain: boxes(ITEM('.mc-forecast-precip')),
    wind: boxes(ITEM('.mc-forecast-wind')),
    range: boxes(ITEM('.mc-forecast-range')),
    background: [target('surface', '.mc-forecast', { color: (c) => [`background-color:${c}`] })],
  },
  draw: (fx) => {
    const { css, inside } = surfaceBacks(fx, '.mc-forecast');
    // behind the days that are scrolled out of view too
    return css ? { css: `${css}${fx.at} .mc-forecast>.mc-parts-fx{right:auto;left:auto;inset-inline-start:0;width:max(100%,var(--mc-row,0px))}`, inside } : {};
  },
  // a row that scrolls cuts off what sticks out; days that all fit need no scrolling
  extra: (at, name, look) => (name === 'background' ? backPadding(at, '.mc-forecast', look) : `${at} .mc-forecast{overflow:var(--mc-fit,auto)}`),
  needSize: (name, look) => name !== 'background' || moved(look),
  value: (r) => entityNumber(r.stateObj, 'temperature'),
};
