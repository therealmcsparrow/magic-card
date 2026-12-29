import { entityNumber } from '../../utils/entity-value';
import { boxes, surfaceBacks, target, type ModuleParts } from './shared';

// the forecast under the current weather has classes of its own for the same pieces, and its icons are its own
export const weather: ModuleParts = {
  box: '.mc-weather',
  targets: {
    icon: boxes('.mc-weather-now>.mc-anim-icon'),
    temperature: boxes('.mc-weather-temp'),
    condition: boxes('.mc-weather-condition'),
    forecast: boxes('.mc-weather>.mc-forecast'),
    background: [target('surface', '.mc-weather', { color: (c) => [`background-color:${c}`] })],
  },
  draw: (fx) => surfaceBacks(fx, '.mc-weather'),
  value: (r) => entityNumber(r.stateObj, 'temperature'),
};
