import type * as ButtonStatesChunk from '../button-states';
import { lazyChunks } from '../utils/lazy-chunks';

/** What the installed `button-states` chunk gives the card (type only: the chunk is not imported here). */
export type ButtonStatesModule = typeof ButtonStatesChunk;

/**
 * The `button-states` chunk when it has installed, else undefined; never starts a load (the needs table does).
 * Only the card imports this file, because the chunk table is evaluated here.
 */
export const buttonStatesIfLoaded = (): ButtonStatesModule | undefined => lazyChunks['button-states'].module() as ButtonStatesModule | undefined;
