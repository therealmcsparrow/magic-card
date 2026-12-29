import { html, type TemplateResult } from 'lit';
import { pauseOffscreen } from '../icons/offscreen';
import { elementRtl, stopControlEvent, trackDirection } from '../utils/slider-track';
import { keepApart, moveBoth, onStep, type End, type Pair, type PairLimits } from './pair';

/** Half of the 44 px a handle takes: further from both handles, a drag between them moves both. */
const REACH_PX = 22;
/** A touch moves this far along the track before the slider follows it (else it may be a scroll). */
const DRAG_INTENT_PX = 8;

export interface RangeTrackOptions extends PairLimits {
  value: Pair | undefined;
  vertical: boolean;
  disabled: boolean;
  label: string;
  style: string;
  className: string;
  /** What lies in the track, with one element per end that has `role=slider` and `data-end`. */
  parts: TemplateResult;
  snap?: (v: number) => number;
  nextValue?: (current: number, key: string) => number | undefined;
  onInput: (pair: Pair) => void;
  onRelease: () => void;
  /** New values, and which of the two changed. */
  onCommit: (pair: Pair, changed: [boolean, boolean]) => void;
}

/** The track of a slider with two handles: each handle drags and takes keys on its own, the part between moves both. */
export function renderRangeTrack(o: RangeTrackOptions): TemplateResult {
  const range = o.max - o.min;
  const raw = (el: HTMLElement, e: PointerEvent): number => {
    const r = el.getBoundingClientRect();
    const length = o.vertical ? r.height : r.width;
    const from = o.vertical ? r.bottom - e.clientY : elementRtl(el) ? r.right - e.clientX : e.clientX - r.left;
    return length ? Math.max(0, Math.min(1, from / length)) : 0;
  };
  const stepped = (v: number) => (o.snap ? Math.max(o.min, Math.min(o.max, o.snap(v))) : onStep(v, o));
  const commit = (next: Pair) => {
    const changed: [boolean, boolean] = [next[0] !== o.value![0], next[1] !== o.value![1]];
    if (changed[0] || changed[1]) o.onCommit(next, changed);
  };

  const onPointerDown = (e: PointerEvent) => {
    e.stopPropagation();
    const start = o.value;
    if (o.disabled || !start || range <= 0 || (e.button !== undefined && e.button !== 0)) return;
    const el = e.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const reach = REACH_PX / ((o.vertical ? rect.height : rect.width) || 1);
    const down = raw(el, e);
    const at = start.map((v) => (v - o.min) / range);
    const between = down > at[0] + reach && down < at[1] - reach;
    const end: End = Math.abs(down - at[0]) < Math.abs(down - at[1]) || (at[0] === at[1] && down < at[0]) ? 0 : 1;
    const pick = (ev: PointerEvent): Pair => {
      const f = raw(el, ev);
      if (!between) return keepApart(start, end, stepped(o.min + f * range), o);
      const moved = moveBoth(start, (f - down) * range, o);
      if (!o.snap) return moved;
      const low = stepped(moved[0]);
      return moveBoth(moved, low - moved[0], { ...o, step: 0 });
    };
    const begin = { x: e.clientX, y: e.clientY };
    let dragging = false;
    const drag = (ev: PointerEvent) => {
      if (!dragging) {
        dragging = true;
        try {
          el.setPointerCapture?.(ev.pointerId);
        } catch {
          // the pointer is gone (or synthetic): the drag still follows moves over the track
        }
        el.classList.add('mc-dragging');
      }
      o.onInput(pick(ev));
    };
    if (e.pointerType === 'mouse') drag(e);
    const onMove = (ev: PointerEvent) => {
      if (!dragging) {
        const along = Math.abs(o.vertical ? ev.clientY - begin.y : ev.clientX - begin.x);
        const across = Math.abs(o.vertical ? ev.clientX - begin.x : ev.clientY - begin.y);
        if (along < DRAG_INTENT_PX || along < across) return;
      }
      drag(ev);
    };
    const done = (ev: PointerEvent, keep: boolean) => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.classList.remove('mc-dragging');
      if (keep) {
        const next = pick(ev);
        o.onInput(next);
        commit(next);
      }
      o.onRelease();
    };
    const onUp = (ev: PointerEvent) => {
      ev.stopPropagation();
      done(ev, true);
    };
    const onCancel = (ev: PointerEvent) => done(ev, false);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    const attr = (e.target as HTMLElement).dataset?.end;
    if (o.disabled || !o.value || attr === undefined) return;
    const end = Number(attr) as End;
    const mirrored = !o.vertical && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && elementRtl(e.currentTarget as Element);
    const key = mirrored ? (e.key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft') : e.key;
    const current = o.value[end];
    const big = Math.max(o.step, range / 10);
    const next: Record<string, number> = {
      ArrowRight: current + o.step,
      ArrowUp: current + o.step,
      ArrowLeft: current - o.step,
      ArrowDown: current - o.step,
      PageUp: current + big,
      PageDown: current - big,
      Home: o.min,
      End: o.max,
    };
    if (!(key in next)) return;
    e.preventDefault();
    const custom = o.nextValue?.(current, key);
    commit(keepApart(o.value, end, custom ?? onStep(next[key], o), o));
  };

  return html`<div
    class="mc-tile-slider mc-sl--two ${o.vertical ? 'mc-tile-slider--vertical' : ''} ${o.className}"
    role="group"
    aria-label=${o.label}
    style="touch-action: ${o.vertical ? 'pan-x' : 'pan-y'}; ${o.style}"
    @pointerdown=${onPointerDown}
    @pointerup=${stopControlEvent}
    @click=${stopControlEvent}
    @keydown=${onKeyDown}
    ${trackDirection()}
    ${pauseOffscreen({ counted: false })}
  >
    <div class="mc-tile-slider-background"></div>
    <div class="mc-tile-slider-bar"></div>${o.parts}
  </div>`;
}
