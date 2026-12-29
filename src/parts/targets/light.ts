import { html } from 'lit';
import { lightBrightnessPct } from '../../utils/entity-control';
import { backPadding, boxes, own, surface, surfaceBacks, target, type ModuleParts, type PartFx } from './shared';

const TRACK = (row: string): string => `.mc-light-${row}>.mc-tile-slider`;
const FILL = '.mc-light-brightness .mc-tile-slider-bar';
const HUES = '.mc-light-color>.mc-tile-slider';

function draw(fx: PartFx): ReturnType<NonNullable<ModuleParts['draw']>> {
  if (fx.name === 'background') return surfaceBacks(fx, '.mc-light');
  const content = html`${fx.fills.map((f) => html`<i data-mc-fill=${f.type} style=${f.style}></i>`)}`;
  return { css: `${fx.at} ${FILL}{overflow:hidden;isolation:isolate}`, inside: [{ sel: FILL, content }] };
}

export const light: ModuleParts = {
  box: '.mc-light',
  targets: {
    background: [target('surface', '.mc-light', { color: (c) => [`background-color:${c}`] })],
    icon: boxes('.mc-light-toggle'),
    name: boxes('.mc-light-name', '.mc-light-name--compact'),
    state: boxes('.mc-light-secondary'),
    brightness: [target('surface', TRACK('brightness'), { color: surface('--mc-slider-background') })],
    // over the colour the track is given by its own style
    brightness_fill: [target('surface', FILL, { color: (c) => [`background-color:${c}!important`] })],
    temperature: [target('surface', TRACK('color-temp'), { color: surface('--mc-slider-background') })],
    color: [target('surface', '.mc-light-color-input', { color: own('background') }), target('surface', HUES, { color: surface('--mc-slider-background') })],
    effect: boxes('.mc-light-effect-select'),
    value: boxes('.mc-light-value'),
  },
  draw,
  extra: (at, name, look) => (name === 'background' ? backPadding(at, '.mc-light', look) : ''),
  value: (r) => (r.stateObj ? lightBrightnessPct(r.stateObj) : undefined),
};
