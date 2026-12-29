import { html } from 'lit';
import type { PartLook, PartName } from '../../contracts/parts';
import type { BarModuleConfig, HassEntity } from '../../types';
import { dropShadows, SHADOWS } from '../shape';
import { boxes, own, paintOf, target, type ModuleParts, type PartFx } from './shared';

const TRACK = '.mc-bar-track';
const FILL = '.mc-bar-fill';
/** The two surfaces of a round bar, which lie beside each other. */
const CAST = '.mc-bar-cast>';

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

/** A surface cut to an arc has its border along the cut and its shadow round it. */
function arcRules(at: string, name: PartName, look: PartLook, stateObj: HassEntity | undefined): string {
  if (name !== 'track' && name !== 'fill') return '';
  const { border_width, border_color, border_style, radius, corners, borders, shadow, shadows } = look;
  let css = '';
  if ((border_width ?? border_color ?? border_style ?? radius ?? corners ?? borders ?? shadow ?? shadows) !== undefined) {
    css += `${at} ${CAST}.mc-bar-${name}{border:0!important;border-radius:0!important;box-shadow:none!important}`;
  }
  if ((border_width ?? border_color) !== undefined) {
    const dash = border_style === 'dashed' ? 'stroke-dasharray:6 4!important;' : border_style === 'dotted' ? 'stroke-dasharray:2 3!important;' : '';
    // the cut takes the outer half
    css += `${at} .mc-bar-${name} .mc-bar-edge{stroke:${paintOf(border_color, stateObj) ?? 'currentColor'}!important;stroke-width:${2 * (border_width ?? 1)}px!important;${dash}}`;
  }
  const cast = shadows ? dropShadows(shadows, stateObj).join(' ') : shadow && SHADOWS[shadow];
  if (cast) css += `${at} .mc-bar-cast[data-of=${name}]{filter:${cast}!important}`;
  return css;
}

export const bar: ModuleParts = {
  box: '.mc-bar',
  targets: {
    track: [`.mc-bar>${TRACK}`, `${CAST}${TRACK}`].map((s) => target('surface', s, { color: own('background') })),
    fill: [`${TRACK}>${FILL}`, `${CAST}${FILL}`].map((s) => target('surface', s, { color: own('background') })),
    value: boxes('.mc-bar>.mc-bar-value'),
  },
  draw,
  extra: (at, name, look, mod, stateObj) => {
    const shape = (mod as BarModuleConfig).bar_options?.shape;
    if (shape && shape !== 'line') return arcRules(at, name, look, stateObj);
    // a moved, larger or turned fill is not cut off by its track
    return name === 'fill' && (look.x ?? look.y ?? look.scale ?? look.w ?? look.h ?? look.skew_x ?? look.skew_y ?? look.rotate) !== undefined ? `${at} .mc-bar>${TRACK}{overflow:visible}` : '';
  },
};
