import { entityNumber } from '../../utils/entity-value';
import type { ModuleParts } from './shared';

export const forecast: ModuleParts = {
  box: '.mc-forecast',
  targets: {},
  value: (r) => entityNumber(r.stateObj, 'temperature'),
};
