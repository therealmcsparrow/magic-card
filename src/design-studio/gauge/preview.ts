import { css, html, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { angleToFraction, ARCS, type Arc } from '../../modules/controls/gauge-arc';
import type { GaugeModuleConfig } from '../../types';
import { CardPreview } from '../common/card-preview';
import { t } from '../i18n';
import { edgeColour, edgeRoom, edges, moveEdge, readRanges, type Range } from './ranges';

// The gauge on a card, with handles over it for the ends of the colour ranges and the thickness of the arc.

export const GAUGE_PREVIEW_TAG = 'mc-design-gauge-preview';
export const GAUGE_ENTITY = 'sensor.magic_card_design_studio';
export const THICKNESS = { min: 2, max: 20, standard: 8 };

/** detail of `mc-gauge-edit`: `done` is false while a handle is still held. Without a patch the drag was given up. */
export interface GaugeEdit {
  patch?: Pick<GaugeModuleConfig, 'severity' | 'thickness'>;
  done: boolean;
}

const KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 };

export class GaugePreview extends CardPreview {
  static styles = [
    ...CardPreview.styles,
    css`
      .handles {
        position: absolute;
        /* over the selection */
        z-index: 3;
        pointer-events: none;
      }
      .handle {
        position: absolute;
        inline-size: 28px;
        block-size: 28px;
        margin: -14px 0 0 -14px;
        display: grid;
        place-items: center;
        pointer-events: auto;
        touch-action: none;
        cursor: grab;
        border-radius: 50%;
      }
      .handle::before {
        content: '';
        box-sizing: border-box;
        inline-size: 16px;
        block-size: 16px;
        border-radius: 50%;
        border: 3px solid var(--card-background-color);
        background: var(--c, var(--primary-text-color));
        box-shadow: 0 0 0 1.5px var(--primary-text-color);
      }
      .handle.thickness::before {
        border-radius: 4px;
      }
      .handle:active {
        cursor: grabbing;
      }
      .handle:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
      }
    `,
  ];

  /** The settings as shown, a drag that goes on included. */
  @property({ attribute: false }) config: GaugeModuleConfig = { type: 'gauge' } as GaugeModuleConfig;
  @property({ type: Boolean }) handles = false;

  /** Where the drawing lies in the slot, in px. */
  @state() private _box?: { left: number; top: number; width: number; height: number };

  constructor() {
    super();
    this.selectable('gauge');
  }

  /** The drawing names its parts only when the module has the key, so it gets an empty one to pick them by. */
  protected drawn(): Record<string, unknown> {
    return this.edit && !this.module.parts ? { ...this.module, parts: {} } : this.module;
  }

  private _drag?: { stop: () => void };
  private _seen?: MutationObserver;
  private _sized?: ResizeObserver;
  private _root?: ShadowRoot;

  private get _arc(): Arc {
    return ARCS[this.config.gauge_style ?? 'half'] ?? ARCS.half;
  }

  private get _thickness(): number {
    const n = Number(this.config.thickness ?? THICKNESS.standard);
    return Math.max(THICKNESS.min, Math.min(THICKNESS.max, Number.isFinite(n) ? n : THICKNESS.standard));
  }

  private _drawing(): SVGSVGElement | null {
    return this._card?.shadowRoot?.querySelector<SVGSVGElement>('svg[data-mc-flow-end]') ?? null;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._drag?.stop();
    this._seen?.disconnect();
    this._sized?.disconnect();
    this._root = undefined;
  }

  protected updated(): void {
    const root = this._card?.shadowRoot ?? undefined;
    if (root && root !== this._root) {
      this._root = root;
      // the card draws the gauge later than this element: its file comes on demand
      this._seen ??= new MutationObserver(() => this._measure());
      this._seen.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['viewBox', 'width', 'height', 'style'] });
      if (typeof ResizeObserver !== 'undefined') {
        this._sized ??= new ResizeObserver(() => this._measure());
        this._sized.observe(this);
        this._sized.observe(this._card!);
      }
    }
    this._measure();
  }

  private _measure(): void {
    const svg = this._drawing();
    const slot = this.renderRoot.querySelector('.slot');
    if (!svg || !slot) {
      if (this._box) this._box = undefined;
      return;
    }
    const a = svg.getBoundingClientRect();
    const b = slot.getBoundingClientRect();
    const next = { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height };
    const old = this._box;
    if (!old || (Object.keys(next) as (keyof typeof next)[]).some((k) => Math.abs(old[k] - next[k]) > 0.5)) this._box = next;
  }

  private _send(patch: GaugeEdit['patch'], done: boolean): void {
    this.dispatchEvent(new CustomEvent<GaugeEdit>('mc-gauge-edit', { detail: { patch, done } }));
  }

  /** A drag from pointerdown to release is one change; Escape or a lost pointer gives it up. */
  private _start(e: PointerEvent, read: (x: number, y: number) => GaugeEdit['patch']): void {
    if (e.button !== 0) return;
    e.preventDefault();
    this._drag?.stop();
    const handle = e.currentTarget as HTMLElement;
    handle.focus();
    const svg = this._drawing();
    if (!svg) return;
    let patch: GaugeEdit['patch'];
    const move = (ev: PointerEvent): void => {
      if (ev.pointerId !== e.pointerId) return;
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      patch = read(((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.width) * 100);
      this._send(patch, false);
    };
    const end = (keep: boolean) => (ev: PointerEvent): void => {
      if (ev.pointerId !== e.pointerId) return;
      stop();
      this._send(keep ? patch : undefined, true);
    };
    const up = end(true);
    const cancel = end(false);
    const key = (ev: KeyboardEvent): void => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopPropagation();
      stop();
      this._send(undefined, true);
    };
    const stop = (): void => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, true);
      this._drag = undefined;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
    this._drag = { stop };
  }

  private _place(fraction: number, radius: number): string {
    const { cx, cy, a0, sweep } = this._arc;
    const rad = ((a0 + sweep * fraction) * Math.PI) / 180;
    const scale = this._box!.width / 100;
    return `left: ${(cx + radius * Math.cos(rad)) * scale}px; top: ${(cy + radius * Math.sin(rad)) * scale}px;`;
  }

  private _edge(ranges: Range[], at: number, index: number): TemplateResult {
    const room = edgeRoom(ranges, at);
    const colour = edgeColour(ranges, at);
    const move = (to: number, from: Range[] = ranges): GaugeEdit['patch'] => ({ severity: moveEdge(from, at, to) });
    return html`<div
      class="handle"
      data-edge=${index}
      role="slider"
      tabindex="0"
      aria-label=${t('design-studio.gauge.end-of-colour-range', { n: index + 1 })}
      aria-valuemin=${room.min}
      aria-valuemax=${room.max}
      aria-valuenow=${at}
      style="${this._place(at / 100, this._arc.r + this._thickness / 2 + 5)}--c: ${CSS.supports('color', colour) ? colour : 'currentColor'}"
      @pointerdown=${(e: PointerEvent) => this._start(e, (x, y) => move(angleToFraction(this._arc, x, y) * 100, ranges))}
      @keydown=${(e: KeyboardEvent) => this._key(e, at, room, (v) => move(v))}
    ></div>`;
  }

  private _key(e: KeyboardEvent, now: number, room: { min: number; max: number }, patch: (v: number) => GaugeEdit['patch']): void {
    const to = e.key === 'Home' ? room.min : e.key === 'End' ? room.max : e.key in KEYS ? now + KEYS[e.key] : undefined;
    if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    const v = Math.max(room.min, Math.min(room.max, to));
    if (v !== now) this._send(patch(v), true);
  }

  protected overlay(): TemplateResult | typeof nothing {
    const box = this._box;
    if (!this.handles || !box?.width) return nothing;
    // while something else is selected its own handles have the room
    const picked = this.edit ? this.selected : undefined;
    if (picked && !(picked.kind === 'part' && (picked.name === 'arc' || picked.name === 'ranges'))) return nothing;
    const ranges = readRanges(this.config.severity);
    const thick = this._thickness;
    const { cx, cy, r } = this._arc;
    // the handle lies on the inner side of the arc, away from the ends of the ranges
    const read = (x: number, y: number): GaugeEdit['patch'] => ({ thickness: Math.max(THICKNESS.min, Math.min(THICKNESS.max, Math.round((r - Math.hypot(x - cx, y - cy)) * 2))) });
    return html`<div class="handles" style="left: ${box.left}px; top: ${box.top}px; width: ${box.width}px; height: ${box.height}px;">
      ${edges(ranges).map((at, i) => this._edge(ranges, at, i))}
      <div
        class="handle thickness"
        role="slider"
        tabindex="0"
        aria-label=${t('design-studio.gauge.arc-thickness')}
        aria-valuemin=${THICKNESS.min}
        aria-valuemax=${THICKNESS.max}
        aria-valuenow=${thick}
        style=${this._place(0.5, r - thick / 2)}
        @pointerdown=${(e: PointerEvent) => this._start(e, read)}
        @keydown=${(e: KeyboardEvent) => this._key(e, thick, THICKNESS, (thickness) => ({ thickness }))}
      ></div>
    </div>`;
  }
}
