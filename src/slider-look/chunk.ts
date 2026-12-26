import { VERSION } from '../version';
import { sliderLookSlot } from '../modules/controls/slider-look-slot';
import { lazyChunks } from '../utils/lazy-chunks';
import { provideAnimChunk } from './animations';
import { sliderLookView } from './view';

// Chunk entry of dist/magic-card-slider-look.js (contracts lazy-module 1.2.0, slider-look 1.0.0). Evaluating this file
// changes nothing global: the view is provided to the slot in install(), which src/utils/lazy-chunk.ts calls only when BUILD matches.

declare const __MC_BUILD_VERSION__: string | undefined;

export const BUILD: string = typeof __MC_BUILD_VERSION__ === 'string' ? __MC_BUILD_VERSION__ : VERSION;

export function install(): void {
  provideAnimChunk(lazyChunks.anim);
  sliderLookSlot.provide(sliderLookView);
}
