// Contract: card pause (viewer-side "Pause motion" button, WCAG 2.2.2). Version 2.2.0. A pause button per card
// stops every moving thing on the card. watchOffscreen and the pauseOffscreen directive take a `counted` option.
// 2.2.0 adds the page-wide motion hold (setMotionHold, isMotionHeld) that the motion gate drives on a hidden tab.

export const CARD_PAUSE_CONTRACT = '2.2.0';
export const CARD_PAUSE_CONTRACT_REVISION = 8;

export type PauseButtonMode = 'auto' | 'always' | 'hidden';
export type PauseButtonCorner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';

/** Default of `pause_button`; while a module sets PAUSE_WANT_ATTRIBUTE on the card, a missing or invalid key counts as `auto`. */
export const PAUSE_BUTTON_DEFAULT: PauseButtonMode = 'hidden';

/** Card keys; MagicCardConfig gains them in src/types.ts. */
export interface CardPauseKeys {
  pause_button?: PauseButtonMode;
  pause_button_corner?: PauseButtonCorner;
}

// The four names live in card-pause.needs.ts, which magic-card.js imports; re-exported unchanged.
export { PAUSE_ATTRIBUTE, PAUSE_EVENT, PAUSE_STORAGE_PREFIX, PAUSE_WANT_ATTRIBUTE } from './card-pause.needs';

export interface PauseChangeDetail {
  paused: boolean;
}

/** The editor preview pause on <magic-card> (Core card element, additive public property). */
export interface PreviewPauseApi {
  /** Freeze the card's motion while editing; never remembered, survives setConfig. Default false. */
  previewPaused: boolean;
}

/** Options of watchOffscreen and (counted only) the pauseOffscreen directive. */
export interface OffscreenWatchOptions {
  /** false: keeps running in a paused card (updates, does not move); never counted. Default true. */
  pausable?: boolean;
  /** false: pauses with the card but is left out of motionCount (no sign of motion on its own). Default true. */
  counted?: boolean;
}

/** src/icons/offscreen.ts additions (Core item "Shared offscreen observer"). */
export interface OffscreenPauseApi {
  /** Mark a <magic-card> host paused / playing and re-report its observed elements. */
  setCardPaused(host: Element, paused: boolean): void;
  isCardPaused(host: Element): boolean;
  /** Pausable, counted observed elements inside host (for `auto`). */
  motionCount(host: Element): number;
  /** Existing signature plus options; pausable and counted default to true. */
  watchOffscreen(el: Element, cb: (onScreen: boolean) => void, opts?: OffscreenWatchOptions): boolean;
  /**
   * (2.2.0) Page-wide hold. While on, every pausable observed element reports off screen (the `offscreen` attribute
   * and its listener), like a paused card; turning it off re-reports each one with its last real intersection.
   * Elements with `pausable: false` are not held. A no-op when the value does not change. Only the motion gate calls it.
   */
  setMotionHold(on: boolean): void;
  isMotionHeld(): boolean;
}
