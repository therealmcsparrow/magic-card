import { html, nothing, type TemplateResult } from 'lit';
import type { OwnLayer, PartLook, PartName, PartsModule } from '../contracts/parts';
import type { CardModule, HomeAssistant } from '../types';
import { BUILD_VERSION } from '../utils/build-version';
import { layerBoxes, prepareLayers, type Layer } from './layers';
import { boxSize } from './size';
import { partCss, partsNeedSize } from './style';
import { layerValues, partValues } from './values';

/** Chunk entry of dist/magic-card-parts.js: the moved and styled parts of a button, gauge or slider, and their own layers. */

export const BUILD: string = BUILD_VERSION;

export { partsStyles as styles } from './css';

export interface PartsView {
  /** For data-mc-parts on the wrapper of the module. */
  mark: string;
  content: TemplateResult;
}

/** The element of each module the places and sizes are measured on. */
export const BOXES: Record<PartsModule, string> = {
  button: '.mc-button-inner',
  gauge: '.mc-gauge > svg',
  slider: '.mc-tile-slider',
};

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

  view(mod: CardModule, path: string, hass?: HomeAssistant): PartsView | undefined {
    const type = mod.type as PartsModule;
    if (!BOXES[type]) return undefined;
    const raw = mod as CardModule & { parts?: unknown; layers?: unknown };
    const parts = cached(partsOf, raw.parts, () => partValues(type, raw.parts));
    const layers = cached(layersOf, raw.layers, () => prepareLayers((layerValues(raw.layers) ?? []) as OwnLayer[]));
    if (!parts && !layers?.length) return undefined;

    const key = `${path}|${mod.id}`;
    let mark = this._marks.get(key);
    if (!mark) this._marks.set(key, (mark = `p${this._marks.size}`));
    const at = `[data-mc-parts='${mark}']`;
    const stateObj = mod.entity ? hass?.states[mod.entity] : undefined;
    let css = parts ? partCss(type, parts, at, mod, stateObj) : '';
    // layers behind the control stay above the wrapper's own background
    if (layers?.some((l) => l.layer.behind)) css += `${at}{isolation:isolate}`;
    const measured = !!layers?.length || partsNeedSize(type, parts);

    return {
      mark,
      content: html`${css ? html`<style data-mc-parts-style .textContent=${css}></style>` : nothing}${measured
        ? html`<style data-mc-parts-size ${boxSize(at, BOXES[type])}></style>`
        : nothing}${layers?.length ? layerBoxes(layers, { hass, mod, stateObj }) : nothing}`,
    };
  }
}

/** What the card calls into (a plain object, so the entry never imports this file at run time). */
export const api = { create: (): Parts => new Parts() } as const;

export function install(): void {}
