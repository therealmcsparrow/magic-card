import { BUILD_VERSION } from '../utils/build-version';
import { lazyChunks } from '../utils/lazy-chunks';
import { provideAnimChunk } from './effects';

/** Chunk entry of dist/magic-card-parts.js. Only the card loads this file, because the chunk table is evaluated here. */

export const BUILD: string = BUILD_VERSION;

export { api, styles } from './index';

export function install(): void {
  provideAnimChunk(lazyChunks.anim);
}
