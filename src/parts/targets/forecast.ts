import { entityNumber } from '../../utils/entity-value';
import { boxes, surfaceBacks, target, type ModuleParts } from './shared';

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
    background: [target('surface', '.mc-forecast', { color: (c) => [`background-color:${c}`] })],
  },
  draw: (fx) => surfaceBacks(fx, '.mc-forecast'),
  value: (r) => entityNumber(r.stateObj, 'temperature'),
};
