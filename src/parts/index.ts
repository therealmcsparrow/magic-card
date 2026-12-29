import { html, nothing, type TemplateResult } from 'lit';
import { pauseOffscreen } from '../icons/offscreen';
import { currentRenderContext } from '../services/render-context';
import { partEffects } from './effects';
import { playing, type Memo } from './play';
import type { OwnLayer, PartLook, PartName, PartsModule } from '../contracts/parts';
import type { CardModule, HomeAssistant } from '../types';
import { ruledLayers, ruledParts } from './looks';
import { layerBoxes, numberOf, prepareLayers, type Layer, type Plays } from './layers';
import { boxSize } from './size';
import { gradientDefs, partCss, partsNeedSize } from './style';
import { MODULE_PARTS } from './targets';
import { lineCss, lineShape } from './targets/separator';
import { layerValues, partValues } from './values';

/** The moved and styled parts of a module, and their own layers. */

export { partsStyles as styles } from './css';
export { provideAnimChunk } from './effects';

export interface PartsView {
  /** For data-mc-parts on the wrapper of the module. */
  mark: string;
  content: TemplateResult;
}

/** The element of each module the places and sizes are measured on. */
export const BOXES = Object.fromEntries(Object.entries(MODULE_PARTS).map(([m, p]) => [m, p.box])) as Record<PartsModule, string>;

// a config is checked and its drawings are encoded once, not at every render
const partsOf = new WeakMap<object, Partial<Record<PartName, PartLook>> | undefined>();
const layersOf = new WeakMap<object, Layer[]>();

function cached<T>(cache: WeakMap<object, T>, raw: unknown, make: () => T): T | undefined {
  if (typeof raw !== 'object' || !raw) return undefined;
  if (!cache.has(raw)) cache.set(raw, make());
  return cache.get(raw);
}

/** The parts and layers of the modules of one card. */
export class Parts {
  private readonly _marks = new Map<string, string>();
  private readonly _memos = new Map<string, Memo>();

  /** `redraw`: for a host that renders outside a card, to end and restart what plays after a change. */
  constructor(private readonly _redraw?: () => void) {}

  view(mod: CardModule, path: string, hass?: HomeAssistant): PartsView | undefined {
    const type = mod.type as PartsModule;
    if (!BOXES[type]) return undefined;
    const raw = mod as CardModule & { parts?: unknown; layers?: unknown };
    const set = cached(partsOf, raw.parts, () => partValues(type, raw.parts));
    const layers = cached(layersOf, raw.layers, () => prepareLayers((layerValues(raw.layers) ?? []) as OwnLayer[]));
    const shaped = type === 'separator' && !!lineShape(mod);
    if (!set && !layers?.length && !shaped) return undefined;

    const key = `${path}|${mod.id}`;
    let mark = this._marks.get(key);
    if (!mark) this._marks.set(key, (mark = `p${this._marks.size}`));
    const at = `[data-mc-parts='${mark}']`;
    const stateObj = mod.entity ? hass?.states[mod.entity] : undefined;
    const reading = { hass, mod, stateObj, value: MODULE_PARTS[type].value };
    const parts = set && ruledParts(set, reading);
    let css = shaped ? lineCss(mod, at) : '';
    if (parts) css += partCss(type, parts, at, mod, stateObj);
    const own = layers && ruledLayers(layers, reading);
    const redraw = currentRenderContext()?.requestUpdate ?? this._redraw;
    const plays: Plays = (play, id, seconds) =>
      playing(play, stateObj, () => numberOf(reading), this._memos, `${key}|${id}`, seconds, redraw);
    const fx = partEffects(type, parts, at, reading, plays);
    if (fx) css += fx.css;
    // layers behind the control stay above the wrapper's own background
    if (own?.some((l) => l.layer.behind)) css += `${at}{isolation:isolate}`;

    const defs = parts ? gradientDefs(type, parts, mark, stateObj, mod) : undefined;
    const inside = [...(fx?.inside ?? [])];
    if (defs) inside.push(defs);
    const measured = !!own?.length || !!fx || !!defs || partsNeedSize(type, parts);
    return {
      mark,
      content: html`${css ? html`<style data-mc-parts-style .textContent=${css}></style>` : nothing}${measured
        ? html`<style data-mc-parts-size ${boxSize(at, BOXES[type], inside, MODULE_PARTS[type].min)}></style>`
        : nothing}${own?.length ? layerBoxes(own, reading, plays) : nothing}${fx
        ? html`<div class="mc-parts-box" aria-hidden="true" ${pauseOffscreen()}>${fx.over}</div>`
        : nothing}`,
    };
  }
}

/** What the card calls into (a plain object, so the entry never imports this file at run time). */
export const api = { create: (): Parts => new Parts() } as const;
