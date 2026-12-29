// The parts of the design studio for each module, with the code they share: selection, layers and the check of own drawings.
// A file loaded from here finds that code already loaded and has no copy of its own.

export * as fields from './common/fields';
export * as panel from './common/part-panel';
export * as selection from './common/selection';

export const slider = () => import(/* webpackChunkName: "design-slider" */ './slider/part');
export const button = () => import(/* webpackChunkName: "design-button" */ './button/part');
export const gauge = () => import(/* webpackChunkName: "design-gauge" */ './gauge/part');
export const bar = () => import(/* webpackChunkName: "design-bar" */ './bar/part');
export const graphs = () => import(/* webpackChunkName: "design-graphs" */ './graphs/part');
export const clock = () => import(/* webpackChunkName: "design-clock" */ './clock/part');
export const weather = () => import(/* webpackChunkName: "design-weather" */ './weather/part');
export const forecast = () => import(/* webpackChunkName: "design-forecast" */ './forecast/part');
export const separator = () => import(/* webpackChunkName: "design-separator" */ './separator/part');
