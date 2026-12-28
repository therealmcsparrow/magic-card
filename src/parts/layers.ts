import { html, nothing, type TemplateResult } from 'lit';
import { LAYER_BOX, type OwnLayer } from '../contracts/parts';
import { renderIcon } from '../icons/render-icon';
import { pauseOffscreen } from '../icons/offscreen';
import { drawingUrl } from '../slider-look/drawings';
import type { CardModule, HassEntity, HomeAssistant, NumberFormat, SliderModuleConfig } from '../types';
import { formatControlValue, numericControl, type NumericControl } from '../utils/entity-control';
import { entityDisplayName, entityNumber, formatEntityValue, isUnavailable } from '../utils/entity-value';
import { controlKey, pendingValue } from '../utils/pending-value';
import { paintOf } from './style';

// Own layers as templates, placed in % of the box of the control. Text is bound as text and a drawing is only a CSS
// picture or mask, never markup of the page.

export interface Layer {
  layer: OwnLayer;
  /** kind svg: the drawing as a data URL, made once. */
  url: string;
}

export const prepareLayers = (layers: OwnLayer[]): Layer[] =>
  layers.map((layer) => ({ layer, url: layer.svg ? drawingUrl(layer.svg, false) : '' }));

interface Reading {
  hass?: HomeAssistant;
  mod: CardModule;
  stateObj?: HassEntity;
}

/** What a slider or an adjustable gauge sets, with the value it shows: the brightness of a light, whose state is only "on". */
function controlOf({ hass, mod, stateObj }: Reading): NumericControl | undefined {
  const { type, entity, attribute, min, max, step, interactive } = mod as SliderModuleConfig & { interactive?: boolean };
  if (!stateObj || (type !== 'slider' && interactive !== true)) return undefined;
  const ctrl = numericControl(hass, stateObj, attribute || undefined, { min, max, step });
  return ctrl.readOnly && type !== 'slider' ? undefined : { ...ctrl, value: pendingValue(controlKey(entity, attribute, type), ctrl.value) ?? ctrl.value };
}

/** False for a hidden layer and one whose `when` does not hold. */
export function shown(l: OwnLayer, r: Reading): boolean {
  const { mod, stateObj } = r;
  if (l.hidden) return false;
  const { states, above, below } = l.when ?? {};
  if (states && !(stateObj && states.includes(stateObj.state))) return false;
  if (above === undefined && below === undefined) return true;
  const attribute = (mod as { attribute?: string }).attribute || undefined;
  const n = isUnavailable(stateObj) ? undefined : (controlOf(r)?.value ?? entityNumber(stateObj, attribute));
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

function shapeStyle(l: OwnLayer, colour: string | undefined, border: string | undefined): string {
  const width = l.border_width ?? 0;
  if (l.shape === 'line') return style([`height:${width || 2}px`, 'width:100%', `background-color:${colour ?? border ?? 'currentColor'}`, l.radius !== undefined && `border-radius:${l.radius}px`]);
  return style([
    'width:100%',
    'height:100%',
    `background-color:${colour ?? (width ? 'transparent' : 'currentColor')}`,
    width > 0 && `border:${width}px solid ${border ?? 'currentColor'}`,
    l.shape === 'circle' ? 'border-radius:50%' : l.radius !== undefined && `border-radius:${l.radius}px`,
  ]);
}

function content(item: Layer, colour: string | undefined, r: Reading): TemplateResult | typeof nothing {
  const l = item.layer;
  switch (l.kind) {
    case 'text':
      return html`${textOf(l, r)}`;
    case 'icon':
      return l.icon ? renderIcon({ hass: r.hass, icon: l.icon, className: 'mc-parts-icon' }) : nothing;
    case 'shape':
      return html`<div class="mc-parts-shape" style=${shapeStyle(l, colour, paintOf(l.border_color, r.stateObj))}></div>`;
    default: {
      if (!item.url) return nothing;
      const image = `url("${item.url}")`;
      const css = colour ? `background-color:${colour};-webkit-mask-image:${image};mask-image:${image}` : `background-image:${image}`;
      return html`<div class="mc-parts-svg" style=${css}></div>`;
    }
  }
}

function draw(item: Layer, r: Reading): TemplateResult {
  const l = item.layer;
  const colour = paintOf(l.color, r.stateObj);
  const { x = LAYER_BOX.x, y = LAYER_BOX.y, w = LAYER_BOX.w, h = LAYER_BOX.h } = l;
  const place = style([
    `left:${x}%`,
    `top:${y}%`,
    `width:${w}%`,
    `height:${h}%`,
    l.rotate !== undefined && `transform:rotate(${l.rotate}deg)`,
    l.opacity !== undefined && `opacity:${l.opacity}`,
    !!colour && `color:${colour}`,
    l.font_size !== undefined && `font-size:${l.font_size}px`,
    l.font_weight !== undefined && `font-weight:${l.font_weight}`,
    l.font_family !== undefined && `font-family:${l.font_family}`,
    l.kind === 'icon' && `--mdc-icon-size:min(var(--mc-pw,0px) * ${w / 100}, var(--mc-ph,0px) * ${h / 100})`,
  ]);
  // at most two flashes a second, well under the three that can cause a seizure
  const seconds = l.animate === 'blink' ? Math.max(0.5, l.duration ?? 2) : (l.duration ?? 2);
  return html`<div class="mc-parts-layer" style=${place}>
    <div class="mc-parts-move" data-mc-move=${l.animate ?? nothing} style=${l.animate ? `animation-duration:${seconds}s` : nothing}>${content(item, colour, r)}</div>
  </div>`;
}

/** The boxes over and behind the control, without the layers whose `when` does not hold now. */
export function layerBoxes(layers: Layer[], r: Reading): TemplateResult {
  const visible = layers.filter((i) => shown(i.layer, r));
  const box = (cls: string, items: Layer[]): TemplateResult | typeof nothing => {
    if (!items.length) return nothing;
    const drawn = items.map((i) => draw(i, r));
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
