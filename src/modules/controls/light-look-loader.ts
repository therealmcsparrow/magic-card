import type { TemplateResult } from 'lit';
import type { HomeAssistant, LightModuleConfig } from '../../types';
import { lazyChunk } from '../../utils/lazy-chunk';
import type * as Chunk from '../../light-look/chunk';

/** The light-look chunk: loaded for the first light with `light_options`. Quiet: until it is there, or without it, the light keeps its normal look. */
export const lightLookChunk = lazyChunk<typeof Chunk>('light-look', () => import(/* webpackChunkName: "light-look" */ '../../light-look/chunk'), { silent: true });

const waiting = new WeakSet<LightModuleConfig>();

/** The light drawn per its `light_options`, or undefined when it has none to draw (yet). */
export function lightLook(c: LightModuleConfig, hass: HomeAssistant | undefined, update: () => void): TemplateResult | undefined {
  if (!c.light_options) return undefined;
  if (lightLookChunk.ready()) return lightLookChunk.module()?.lightLook(c, hass);
  if (!waiting.has(c)) {
    waiting.add(c);
    lightLookChunk.whenReady(update);
    void lightLookChunk.load();
  }
  return undefined;
}
