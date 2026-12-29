import { html } from 'lit';
import { boxes, own, target, type ModuleParts, type PartFx } from './shared';

const TRACK = '.mc-bar-track';
const FILL = '.mc-bar-fill';

/** Backgrounds lie in the track behind the fill; effects and backgrounds of the fill lie in the fill itself. */
function draw({ name, fills, backs, at }: PartFx): ReturnType<NonNullable<ModuleParts['draw']>> {
  const content = html`${backs}${fills.map((f) => html`<i data-mc-fill=${f.type} style=${f.style}></i>`)}`;
  if (name === 'track') {
    // a vertical track is already positioned
    return { css: `${at} ${TRACK}{position:relative;isolation:isolate}${at} ${TRACK}>.mc-parts-fx{z-index:-1}`, inside: [{ sel: TRACK, content }] };
  }
  // a vertical fill keeps its own place at the bottom of the track
  return { css: `${at} .mc-bar-horizontal ${FILL}{position:relative}${at} ${FILL}{overflow:hidden;isolation:isolate}`, inside: [{ sel: FILL, content }] };
}

export const bar: ModuleParts = {
  box: '.mc-bar',
  targets: {
    track: [target('surface', `.mc-bar>${TRACK}`, { color: own('background') })],
    fill: [target('surface', `${TRACK}>${FILL}`, { color: own('background') })],
    value: boxes('.mc-bar>.mc-bar-value'),
  },
  draw,
  // a moved, larger or turned fill is not cut off by its track
  extra: (at, name, look) => (name === 'fill' && (look.x ?? look.y ?? look.scale ?? look.w ?? look.h ?? look.skew_x ?? look.skew_y ?? look.rotate) !== undefined ? `${at} .mc-bar>${TRACK}{overflow:visible}` : ''),
};
