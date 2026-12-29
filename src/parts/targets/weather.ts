import { entityNumber } from '../../utils/entity-value';
import type { ModuleParts } from './shared';

export const weather: ModuleParts = {
  box: '.mc-weather',
  targets: {},
  value: (r) => entityNumber(r.stateObj, 'temperature'),
};
