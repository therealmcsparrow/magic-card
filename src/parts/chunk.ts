import { BUILD_VERSION } from '../utils/build-version';
import { lazyChunks } from '../utils/lazy-chunks';
import { provideAnimChunk } from './effects';

/** Chunk entry of dist/magic-card-parts.js. Only the card loads this file, because the chunk table is evaluated here. */

export const BUILD: string = BUILD_VERSION;

import { styles as partsStyles } from './index';
import { barLookStyles } from './bar-look';
import { buttonLookStyles } from './button-look';

export { api } from './index';
export { barLook } from './bar-look';
export { buttonLook } from './button-look';
export const styles = [partsStyles, barLookStyles, buttonLookStyles];

export function install(): void {
  provideAnimChunk(lazyChunks.anim);
}
