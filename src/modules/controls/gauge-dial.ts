import { AsyncDirective, directive } from 'lit/async-directive.js';
import type { TemplateResult } from 'lit';
import type { GaugeModuleConfig, HassEntity, HomeAssistant } from '../../types';
import { formatControlValue, runServiceCall, snapValue, type NumericControl } from '../../utils/entity-control';
import { formatEntityValue } from '../../utils/entity-value';
import { clearPendingValue, controlKey, pendingValue, setPendingValue } from '../../utils/pending-value';
import { createLive, type Live } from '../../slider-look/live';
import { ARCS, drawGauge, drawingHeight, type Arc } from './gauge-view';

/** Pause after the last change before the value is sent (ms), so a few key presses are one call. */
const SEND_MS = 300;

/** Where a point of the drawing lies along the arc, 0 to 1. A point in the gap between the ends counts as the nearest end. */
export function angleToFraction(arc: Pick<Arc, 'cx' | 'cy' | 'a0' | 'sweep'>, x: number, y: number): number {
  const deg = (Math.atan2(y - arc.cy, x - arc.cx) * 180) / Math.PI;
  const along = (((deg - arc.a0) % 360) + 360) % 360;
  if (along <= arc.sweep) return along / arc.sweep;
  return along - arc.sweep < 360 - along ? 1 : 0;
}

/** The value at a point of the drawing. */
export function angleToValue(arc: Pick<Arc, 'cx' | 'cy' | 'a0' | 'sweep'>, x: number, y: number, limits: { min: number; max: number }): number {
  return limits.min + angleToFraction(arc, x, y) * (limits.max - limits.min);
}

interface Drag {
  pointer: number;
  grip: Element;
  /** The value when the drag started. */
  from: number | undefined;
  fraction: number;
  value: number;
  live?: Live;
  /** A value went out during this drag. */
  sent: boolean;
  stop: () => void;
}

/** A gauge the user can turn. During a drag only the gauge is drawn again, not the card. */
class GaugeDial extends AsyncDirective {
  private c!: GaugeModuleConfig;
  private hass!: HomeAssistant;
  private entity!: HassEntity;
  private ctrl!: NumericControl;
  private refresh?: () => void;
  private key = '';
  private drag?: Drag;

  override render(c: GaugeModuleConfig, hass: HomeAssistant, entity: HassEntity, ctrl: NumericControl, refresh?: () => void): TemplateResult {
    const key = controlKey(c.entity, c.attribute, 'gauge');
    if (this.drag && key !== this.key) this.endDrag();
    this.key = key;
    this.c = c;
    this.hass = hass;
    this.entity = entity;
    this.ctrl = ctrl;
    this.refresh = refresh;
    return this.draw();
  }

  protected override disconnected(): void {
    this.endDrag();
  }

  /** What the gauge shows: the dragged value, else the one that was set, else the entity's. */
  private shown(): number | undefined {
    return this.drag?.value ?? pendingValue(this.key, this.ctrl.value) ?? this.ctrl.value;
  }

  private draw(): TemplateResult {
    const { c, hass, ctrl } = this;
    const num = this.shown();
    return drawGauge(
      c,
      hass,
      {
        num,
        valueText: num === undefined ? formatEntityValue(hass, this.entity, undefined, c).text : formatControlValue(hass, ctrl, num, { ...c, show_unit: false }),
        unit: num === undefined || c.show_unit === false ? '' : ctrl.unit,
        min: ctrl.min,
        max: ctrl.max,
      },
      { dragging: !!this.drag, down: this.onDown, key: this.onKey },
    );
  }

  private redraw(): void {
    if (this.isConnected) this.setValue(this.draw());
  }

  private send(value: number): void {
    const { hass, ctrl, key, refresh } = this;
    if (!ctrl.call) return;
    runServiceCall(hass, ctrl.call(value), () => {
      // refused: show the entity's value again
      clearPendingValue(key);
      refresh?.();
    });
  }

  private commit(value: number): void {
    setPendingValue(this.key, value, this.ctrl.value, (v) => this.send(v), () => this.refresh?.(), SEND_MS);
    this.redraw();
  }

  private fractionAt(grip: Element, e: PointerEvent): number {
    const svg = grip.closest('svg');
    const box = svg?.getBoundingClientRect();
    if (!box?.width || !box.height) return 0;
    const height = drawingHeight(this.c, this.shown() === undefined);
    // the drawing keeps its proportions, centred in the box
    const scale = Math.min(box.width / 100, box.height / height);
    const x = (e.clientX - box.left - (box.width - 100 * scale) / 2) / scale;
    const y = (e.clientY - box.top - (box.height - height * scale) / 2) / scale;
    return angleToFraction(this.arc, x, y);
  }

  private get arc(): Arc {
    return ARCS[this.c.gauge_style ?? 'half'] ?? ARCS.half;
  }

  private valueAt(fraction: number): number {
    const { min, max, step } = this.ctrl;
    return snapValue(min + fraction * (max - min), min, max, step);
  }

  private readonly onDown = (e: PointerEvent): void => {
    e.stopPropagation();
    if (this.drag || e.button) return;
    const grip = e.currentTarget as Element;
    const from = this.shown();
    const fraction = this.fractionAt(grip, e);
    const onMove = (ev: Event) => this.onMove(ev as PointerEvent);
    const onUp = (ev: Event) => this.onUp(ev as PointerEvent);
    const onCancel = (ev: Event) => {
      if ((ev as PointerEvent).pointerId === this.drag?.pointer) this.cancel();
    };
    const onEscape = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      // only the drag ends, not the dialog the card may be in
      ev.preventDefault();
      ev.stopPropagation();
      this.cancel();
    };
    grip.addEventListener('pointermove', onMove);
    grip.addEventListener('pointerup', onUp);
    grip.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onEscape, true);
    const drag: Drag = {
      pointer: e.pointerId,
      grip,
      from,
      fraction,
      value: this.valueAt(fraction),
      sent: false,
      stop: () => {
        grip.removeEventListener('pointermove', onMove);
        grip.removeEventListener('pointerup', onUp);
        grip.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('keydown', onEscape, true);
      },
    };
    if (this.c.live === true) {
      drag.live = createLive((v) => {
        drag.sent = true;
        this.send(v);
      });
    }
    this.drag = drag;
    try {
      grip.setPointerCapture?.(e.pointerId);
    } catch {
      // the pointer is gone (or synthetic): moves over the arc still count
    }
    if (drag.value !== from) drag.live?.input(drag.value);
    this.redraw();
  };

  private onMove(e: PointerEvent): void {
    const drag = this.drag;
    if (!drag || e.pointerId !== drag.pointer) return;
    let f = this.fractionAt(drag.grip, e);
    // past the end of a round gauge the value stays at that end instead of jumping to the other one
    if (this.arc.sweep > 180 && Math.abs(f - drag.fraction) > 0.5) f = drag.fraction > 0.5 ? 1 : 0;
    drag.fraction = f;
    const v = this.valueAt(f);
    if (v === drag.value) return;
    drag.value = v;
    drag.live?.input(v);
    this.redraw();
  }

  private onUp(e: PointerEvent): void {
    e.stopPropagation();
    const drag = this.drag;
    if (!drag || e.pointerId !== drag.pointer) return;
    this.onMove(e);
    this.endDrag();
    if (drag.value !== drag.from || drag.sent) this.commit(drag.value);
    else this.redraw();
  }

  /** The drag is called off: the value of before it counts again, also when live updates already changed it. */
  private cancel(): void {
    const drag = this.drag;
    if (!drag) return;
    this.endDrag();
    if (drag.sent && drag.from !== undefined) this.commit(drag.from);
    else this.redraw();
  }

  private endDrag(): void {
    this.drag?.stop();
    this.drag?.live?.end();
    this.drag = undefined;
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    // these run the tap action of the module around the dial
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.key === ' ') e.preventDefault();
      e.stopPropagation();
      return;
    }
    const { min, max, step } = this.ctrl;
    const now = this.shown() ?? min;
    const big = step * 10;
    const next: Record<string, number> = {
      ArrowRight: now + step,
      ArrowUp: now + step,
      ArrowLeft: now - step,
      ArrowDown: now - step,
      PageUp: now + big,
      PageDown: now - big,
      Home: min,
      End: max,
    };
    if (this.drag || !(e.key in next) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    const v = snapValue(next[e.key], min, max, step);
    if (v !== this.shown()) this.commit(v);
  };
}

export const gaugeDial = directive(GaugeDial);
