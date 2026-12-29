import type * as PartsChunk from '../parts/chunk';
import { lazyChunks } from '../utils/lazy-chunks';

/** What the installed `parts` chunk gives the card (type only: the chunk is not imported here). */
export type PartsModule = typeof PartsChunk;

/**
 * The `parts` chunk when it has installed, else undefined; never starts a load (the needs table does).
 * Only the card imports this file, because the chunk table is evaluated here.
 */
export const partsIfLoaded = (): PartsModule | undefined => lazyChunks.parts.module() as PartsModule | undefined;
