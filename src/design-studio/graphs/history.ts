import type { CompressedState } from '../../services/history-cache';

/** A day of made-up readings, one every half hour, for the preview: nothing is asked of Home Assistant. */
export const madeUpHistory = (now: number): CompressedState[] =>
  Array.from({ length: 48 }, (_, i) => ({ s: (20 + 4 * Math.sin(i / 7) + 1.5 * Math.sin(i / 2.3)).toFixed(1), lu: (now - (48 - i) * 1_800_000) / 1000 }));
