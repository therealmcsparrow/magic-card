import type { SliderDrawings } from '../contracts/slider-drawings';
import { lazyChunk } from '../utils/lazy-chunk';
import type * as Chunk from './drawings-chunk';

/** The slider-drawings chunk: loaded for the first slider with `drawings`. Quiet: until it is there, or without it, the slider shows its normal parts. */
export const ownDrawingsChunk = lazyChunk<typeof Chunk>('slider-drawings', () => import(/* webpackChunkName: "slider-drawings" */ './drawings-chunk'), { silent: true });

/** What the loader keeps per slider: the render request of the last render, and whether it waits for the chunk. */
interface Waiter {
  update?: () => void;
  waits?: boolean;
}

/** The drawn parts of a slider, or undefined when it has none to show (yet). */
export function ownParts(drawings: SliderDrawings | undefined, vertical: boolean, st: Waiter): Chunk.OwnParts | undefined {
  if (!drawings) return undefined;
  if (ownDrawingsChunk.ready()) return ownDrawingsChunk.module()?.ownParts(drawings, vertical);
  if (!st.waits) {
    st.waits = true;
    ownDrawingsChunk.whenReady(() => st.update?.());
    void ownDrawingsChunk.load();
  }
  return undefined;
}
