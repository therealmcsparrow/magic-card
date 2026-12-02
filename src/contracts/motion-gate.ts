// Contract: motion gate. Version 1.0.0. One gate decides whether anything may move: a hidden tab, an element off screen,
// a paused card and prefers-reduced-motion all feed it. Implementation: module `motion-gate` (src/utils/motion-gate.ts,
// in magic-card.js; each standalone entry that imports it holds its own copy with the same rules).

import type { OffscreenWatchOptions } from './card-pause';

export const MOTION_GATE_CONTRACT_VERSION = '1.0.0';

/**
 * Why a watched element may not move. Several can hold at once; `why` names the first in MOTION_STOP_ORDER.
 * 'offscreen' also covers an element inside a card whose viewer pressed "Pause motion" (the shared observer reports both alike).
 */
export type MotionStopReason = 'hidden' | 'reduced' | 'offscreen';
export const MOTION_STOP_ORDER: readonly MotionStopReason[] = ['hidden', 'reduced', 'offscreen'];

/** Page-wide state. `hidden` is document.hidden; `reduced` is the `(prefers-reduced-motion: reduce)` media query. */
export interface MotionState {
  hidden: boolean;
  reduced: boolean;
}

export interface MotionWatchOptions extends OffscreenWatchOptions {
  /**
   * 'still' (default): reduced motion stops the element (loops, particles, previews show their still frame).
   * 'ignore': the element handles reduced motion itself, for motion that carries meaning (an on/off colour change);
   * hidden tab and off screen still stop it.
   */
  reduced?: 'still' | 'ignore';
  /** false: the element is not observed for off screen (a page-level loop with no box); hidden and reduced still apply. Default true. */
  offscreen?: boolean;
}

/** Callback of watchMotion: `run` true = may move; false = stop and show the still frame. `why` is null while `run` is true. */
export type MotionCallback = (run: boolean, why: MotionStopReason | null) => void;

/**
 * src/utils/motion-gate.ts. The gate owns the only `visibilitychange` listener and the only reduced-motion
 * MediaQueryList listener of its bundle, and calls the shared offscreen observer's setMotionHold(document.hidden)
 * (card-pause 2.2.0), so CSS-only loops that pause on the `offscreen` attribute stop on a hidden tab too.
 * Nothing else in the bundle may add either listener for motion.
 */
export interface MotionGateApi {
  /** Current state; a fresh object each call. */
  motionState(): MotionState;
  /** Called after `hidden` or `reduced` changed (not on start). Returns the unsubscribe function. */
  onMotionChange(cb: (state: MotionState) => void): () => void;
  /**
   * Watch `el` through the shared offscreen observer plus the page state. `cb` runs once with the first
   * decision (synchronously when the page state alone stops it, otherwise on the observer's first report) and then on every change of
   * the decision, never twice with the same value. Returns the unwatch function. Without an IntersectionObserver
   * the element counts as on screen.
   */
  watchMotion(el: Element, cb: MotionCallback, opts?: MotionWatchOptions): () => void;
}

/**
 * Rules every preset picker follows (animation studio preset grid, animated icon grid, look gallery).
 * - Open: every tile shows a still thumbnail; nothing plays on open, on hover or on focus.
 * - Each tile has one real preview button (a <button>, aria-pressed, name "Play preview" / "Stop preview" from the
 *   picker's own i18n namespace). Click, Enter or Space plays that tile and stops any other tile; again stops it.
 * - A picker-local Quiet switch (role switch, not stored, off on every open): on = every tile still, preview buttons
 *   aria-disabled with the Quiet note as description; they stay focusable.
 * - prefers-reduced-motion: a "Motion: reduced" note shows next to the previews and the preview buttons behave as under Quiet.
 * - A playing preview also stops on hidden tab and off screen (watchMotion).
 * - Keyboard: the tile list is one tab stop (roving focus, grid mode): arrows move by tile and row, Home/End to the ends,
 *   Enter/Space picks; Tab from a tile goes to that tile's preview button. The tile's accessible name is the preset name.
 */
export const PICKER_MOTION_RULES_VERSION = '1.0.0';
