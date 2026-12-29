import { html, nothing, type TemplateResult } from 'lit';
import { LAYER_BOX, type OwnLayer, type PlayWhen } from '../contracts/parts';
import { renderIcon } from '../icons/render-icon';
import { pauseOffscreen } from '../icons/offscreen';
import { drawingUrl } from '../slider-look/drawings';
import type { CardModule, HassEntity, HomeAssistant, NumberFormat, SliderModuleConfig } from '../types';
import { formatControlValue, numericControl, type NumericControl } from '../utils/entity-control';
import { entityDisplayName, entityNumber, formatEntityValue, isUnavailable } from '../utils/entity-value';
import { controlKey, pendingValue } from '../utils/pending-value';
import { gradientCss, layerEffects, skewed } from './shape';
import { paintOf } from './targets/shared';

// Own layers as templates, placed in % of the box of the control. Text is bound as text and a drawing is only a CSS
// picture or mask, never markup of the page.

export interface Layer {
  layer: OwnLayer;
  /** kind svg: the drawing as a data URL, made once. */
  url: string;
}

export const prepareLayers = (layers: OwnLayer[]): Layer[] =>
  layers.map((layer) => ({ layer, url: layer.svg ? drawingUrl(layer.svg, false) : '' }));

export interface Reading {
  hass?: HomeAssistant;
  mod: CardModule;
  stateObj?: HassEntity;
  /** The number of a module that reads another one. */
  value?: (r: Reading) => number | undefined;
}

/** What a slider or an adjustable gauge sets, with the value it shows: the brightness of a light, whose state is only "on". */
export function controlOf({ hass, mod, stateObj }: Reading): NumericControl | undefined {
  const { type, entity, attribute, min, max, step, interactive } = mod as SliderModuleConfig & { interactive?: boolean };
  if (!stateObj || (type !== 'slider' && interactive !== true)) return undefined;
  const ctrl = numericControl(hass, stateObj, attribute || undefined, { min, max, step });
  return ctrl.readOnly && type !== 'slider' ? undefined : { ...ctrl, value: pendingValue(controlKey(entity, attribute, type), ctrl.value) ?? ctrl.value };
}

/** The value a layer or effect reads: what the control sets, else the number of the entity. */
export function numberOf(r: Reading): number | undefined {
  if (r.value) return isUnavailable(r.stateObj) ? undefined : r.value(r);
  const attribute = (r.mod as { attribute?: string }).attribute || undefined;
  return isUnavailable(r.stateObj) ? undefined : (controlOf(r)?.value ?? entityNumber(r.stateObj, attribute));
}

/** False for a hidden layer and one whose `when` does not hold. */
export function shown(l: OwnLayer, r: Reading): boolean {
  const { stateObj } = r;
  if (l.hidden) return false;
  const { states, above, below } = l.when ?? {};
  if (states && !(stateObj && states.includes(stateObj.state))) return false;
  if (above === undefined && below === undefined) return true;
  const n = numberOf(r);
  return n !== undefined && (above === undefined || n > above) && (below === undefined || n < below);
}

function textOf(l: OwnLayer, r: Reading): string {
  const { hass, mod, stateObj } = r;
  const show = l.show ?? 'text';
  if (show === 'text') return l.text ?? '';
  if (!stateObj) return '';
  if (show === 'name') return entityDisplayName(hass, stateObj);
  if (show === 'state') return hass?.formatEntityState?.(stateObj) || stateObj.state;
  const ctrl = controlOf(r);
  if (ctrl?.value !== undefined) return formatControlValue(hass, ctrl, ctrl.value, mod as NumberFormat);
  return formatEntityValue(hass, stateObj, (mod as { attribute?: string }).attribute || undefined, mod as NumberFormat).text;
}

const style = (decls: (string | false | undefined)[]): string => decls.filter(Boolean).join(';');

function content(item: Layer, colour: string | undefined, r: Reading): TemplateResult | typeof nothing {
  const l = item.layer;
  switch (l.kind) {
    case 'text':
      return html`${textOf(l, r)}`;
    case 'icon':
      return l.icon ? renderIcon({ hass: r.hass, icon: l.icon, className: 'mc-parts-icon' }) : nothing;
    default: {
      if (!item.url) return nothing;
      const image = `url("${item.url}")`;
      const css = colour ? `background-color:${colour};-webkit-mask-image:${image};mask-image:${image}` : `background-image:${image}`;
      const fill = l.gradient ? `background-image:${gradientCss(l.gradient, r.stateObj)};-webkit-mask-image:${image};mask-image:${image}` : css;
      return html`<div class="mc-parts-svg" style=${fill}></div>`;
    }
  }
}

/** Says whether the animation of a layer or effect with this `play` runs now. */
export type Plays = (play: PlayWhen | undefined, key: string, seconds: number) => boolean;

function draw(item: Layer, r: Reading, plays: Plays, key: string): TemplateResult {
  const l = item.layer;
  const colour = paintOf(l.color, r.stateObj);
  const { x = LAYER_BOX.x, y = LAYER_BOX.y, w = LAYER_BOX.w, h = LAYER_BOX.h } = l;
  const place = style([
    `left:${x}%`,
    `top:${y}%`,
    `width:${w}%`,
    `height:${h}%`,
    (l.rotate !== undefined || skewed(l)) &&
      `transform:${[l.rotate !== undefined && `rotate(${l.rotate}deg)`, skewed(l) && `skew(${l.skew_x ?? 0}deg,${l.skew_y ?? 0}deg)`].filter(Boolean).join(' ')}`,
    ...layerEffects(l, r.stateObj),
    l.opacity !== undefined && `opacity:${l.opacity}`,
    !!colour && `color:${colour}`,
    l.font_size !== undefined && `font-size:${l.font_size}px`,
    l.font_weight !== undefined && `font-weight:${l.font_weight}`,
    l.font_family !== undefined && `font-family:${l.font_family}`,
    l.kind === 'icon' && `--mdc-icon-size:min(var(--mc-pw,0px) * ${w / 100}, var(--mc-ph,0px) * ${h / 100})`,
  ]);
  // at most two flashes a second, well under the three that can cause a seizure
  const seconds = l.animate === 'blink' ? Math.max(0.5, l.duration ?? 2) : (l.duration ?? 2);
  const move = l.animate && plays(l.play, key, seconds) ? l.animate : undefined;
  return html`<div class="mc-parts-layer" style=${place}>
    <div class="mc-parts-move" data-mc-move=${move ?? nothing} style=${move ? `animation-duration:${seconds}s` : nothing}>${content(item, colour, r)}</div>
  </div>`;
}

/** The boxes over and behind the control, without the layers whose `when` does not hold now. */
export function layerBoxes(layers: Layer[], r: Reading, plays: Plays): TemplateResult {
  const visible = layers.filter((i) => shown(i.layer, r));
  const box = (cls: string, items: Layer[]): TemplateResult | typeof nothing => {
    if (!items.length) return nothing;
    const drawn = items.map((i) => draw(i, r, plays, `l${layers.indexOf(i)}`));
    return items.some((i) => i.layer.animate)
      ? html`<div class=${cls} aria-hidden="true" ${pauseOffscreen()}>${drawn}</div>`
      : html`<div class=${cls} aria-hidden="true">${drawn}</div>`;
  };
  return html`${box(
    'mc-parts-box mc-parts-behind',
    visible.filter((i) => i.layer.behind),
  )}${box(
    'mc-parts-box',
    visible.filter((i) => !i.layer.behind),
  )}`;
}
