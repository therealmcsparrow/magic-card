import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { FRAME_WIDE_MIN_PX, type FrameMeasure, type FrameModifiedChange, type FrameSlideChange, type StudioFrameElement } from '../contracts/ui-kit';
import { motionState, watchMotion } from '../utils/motion-gate';

// Wiring both look editors share with <mc-ui-studio-frame>: the width class, the drawer at a wide frame (open and fixed), Modified only,
// the Ctrl/Cmd + backslash shortcut, the reduced-motion flag and the pause of width work while a sidebar slides.

type Host = ReactiveControllerHost & HTMLElement & { renderRoot: HTMLElement | DocumentFragment };

/** Ruler size of the preview stage in stage units; the tiles scale themselves, so the numbers are fixed. */
export const LOOK_STAGE_MEASURE: FrameMeasure = { width: 320, height: 160, grid: 20, selection: null, zoom: 1 };

export class FrameShell implements ReactiveController {
  /** True below FRAME_WIDE_MIN_PX; the frame then shows the drawer as a sheet behind its own toggle. */
  narrow = false;
  /** Mirrors the frame's "Modified only" switch; the editor renders only the groups that hold a changed key. */
  modifiedOnly = false;
  /** True while the system asks for reduced motion; read from the motion gate and kept current by its watcher. */
  reduced = false;
  private _observer: ResizeObserver | null = null;
  private _unwatch: (() => void) | null = null;
  private _width = 0;
  private _sync = false;
  /** True between a slide's 'start' and 'end'; width reports wait for 'end' so nothing re-renders mid-slide. */
  private _sliding = false;
  private _pending = 0;

  constructor(
    private readonly _host: Host,
    private readonly _onReduced?: (reduced: boolean) => void,
  ) {
    _host.addController(this);
  }

  hostConnected(): void {
    this._host.addEventListener('keydown', this._onKey);
    this._observer = new ResizeObserver((entries) => {
      const last = entries[entries.length - 1];
      if (!last) return;
      if (this._sliding) this._pending = last.contentRect.width;
      else this._measure(last.contentRect.width);
    });
    this._observer.observe(this._host);
    this._measure(this._host.getBoundingClientRect().width);
    this.reduced = motionState().reduced;
    this._unwatch = watchMotion(
      this._host,
      () => {
        const reduced = motionState().reduced;
        if (reduced === this.reduced) return;
        this.reduced = reduced;
        this._onReduced?.(reduced);
      },
      { offscreen: false },
    );
  }

  hostDisconnected(): void {
    this._host.removeEventListener('keydown', this._onKey);
    this._observer?.disconnect();
    this._observer = null;
    this._unwatch?.();
    this._unwatch = null;
    this._sliding = false;
  }

  hostUpdated(): void {
    if (!this._sync) return;
    const frame = this.frame();
    if (!frame) return;
    this._sync = false;
    if (this.narrow) frame.closeDrawer('selection');
    else frame.openDrawer(null, 'selection');
  }

  frame(): StudioFrameElement | null {
    return this._host.renderRoot.querySelector<StudioFrameElement>('mc-ui-studio-frame');
  }

  /** A frame wider than the push breakpoint shows its drawer from the start; a narrower one starts on the preview. */
  private _measure(width: number): void {
    if (width <= 0) return;
    const narrow = width < FRAME_WIDE_MIN_PX;
    const first = this._width === 0;
    this._width = width;
    if (!first && narrow === this.narrow) return;
    this.narrow = narrow;
    this._sync = true;
    this._host.requestUpdate();
  }

  readonly onModified = (e: Event): void => {
    this.modifiedOnly = (e as CustomEvent<FrameModifiedChange>).detail.on;
    this._host.requestUpdate();
  };

  /** Holds width work from a slide's 'start' to its 'end', then takes the last width seen meanwhile. */
  readonly onSlide = (e: Event): void => {
    const { phase } = (e as CustomEvent<FrameSlideChange>).detail;
    this._sliding = phase === 'start';
    if (phase === 'end' && this._pending > 0) {
      const width = this._pending;
      this._pending = 0;
      this._measure(width);
    }
  };

  /** Ctrl/Cmd + backslash shows or hides the settings column. */
  private readonly _onKey = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.shiftKey || !(e.ctrlKey || e.metaKey) || !(e.key === '\\' || e.code === 'Backslash')) return;
    const frame = this.frame();
    if (!frame) return;
    e.preventDefault();
    if (frame.drawerOpen) frame.closeDrawer('user');
    else frame.openDrawer(null, 'user');
  };
}
