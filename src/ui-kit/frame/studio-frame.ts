import { LitElement, html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import {
  UI_KIT_CONTRACT_REVISION, FRAME_DRAWER_EVENT, FRAME_MODIFIED_EVENT, FRAME_PIN_EVENT, FRAME_WIDE_MIN_PX,
  type FrameDrawerChange, type FrameDrawerReason, type FrameMeasure, type FrameModifiedChange, type FramePinChange,
  type FrameScheme, type FrameSlot, type FrameStudioId, type StudioFrameElement, type StudioFrameStrings,
} from '../../contracts/ui-kit';
import {
  FRAME_SLIDE_EVENT, FRAME_START_EVENT, FRAME_TOGGLE_LABEL_MIN_PX,
  type FrameSide, type FrameSlideChange, type FrameStartChange, type FrameToggleIcons,
} from '../../contracts/studio-frame';
import { kitBlueprint } from '../css/blueprint';
import { glyph } from '../glyphs';
import { frameStyles } from './frame-styles';
import { attachRuler } from './ruler-gate';

// <mc-ui-studio-frame> (contract studio-frame 1.0.0): top bar, rulers, grid stage, zoom pill and a drawer that pushes the stage or becomes a sheet.
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
const RULER_STEPS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const MAX_LABELS = 200;

const PIN = svg`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M15 4l5 5-3 1-3.5 3.5.5 4.5-1.5 1.5-3.5-3.5L5 20l-1-1 4.5-4.5L5 11l1.5-1.5 4.5.5L14.5 6.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

export class StudioFrame extends LitElement implements StudioFrameElement {
  static uiKitRevision = UI_KIT_CONTRACT_REVISION;
  static styles = [kitBlueprint, frameStyles];

  @property({ reflect: true }) studio: FrameStudioId = 'card-studio';
  @property({ attribute: 'data-bp-mode', reflect: true }) scheme: FrameScheme = 'light';
  @property({ attribute: false }) strings: StudioFrameStrings = { pin: '', modifiedOnly: '', noneModified: '', close: '', drawer: '', zoom: '' };
  @property({ attribute: false }) selectionLabel = '';
  @property({ attribute: false }) measure: FrameMeasure | null = null;
  @property({ attribute: false }) rulers = true;
  @property({ attribute: 'start-mode' }) startMode: 'sheet' | 'rail' = 'sheet';
  /** Attribute `fixed-drawer`: the drawer has no pin, stays open while the stage is worked on and ignores Escape at 1024 px and wider. */
  @property({ type: Boolean, attribute: 'fixed-drawer', reflect: true }) fixedDrawer = false;
  /** Attribute `centre-stage`: the stage content sits in the middle of the stage, both ways, while it fits. */
  @property({ type: Boolean, attribute: 'centre-stage', reflect: true }) centreStage = false;
  /** Attribute `edge-to-edge`: the stage content fills the whole stage, for a studio whose canvas pans and zooms itself. */
  @property({ type: Boolean, attribute: 'edge-to-edge', reflect: true }) edgeToEdge = false;

  /** Attribute `toggles`: the frame renders both sidebar toggles in its bar and slides the sidebars. */
  @property({ type: Boolean, reflect: true }) toggles = false;
  @property({ attribute: false }) toggleIcons: FrameToggleIcons | undefined;
  /** Attribute `start-open` (default true): whether the start column shows, with `toggles`. */
  @property({ attribute: 'start-open', converter: { fromAttribute: (v: string | null) => v !== 'false' } }) startOpen = true;
  /** Attribute `empty`: nothing is selected, so the hints show. */
  @property({ type: Boolean, reflect: true }) empty = false;

  /** Attribute `toggles-disabled`: both toggles stay focusable but do nothing, for a mode that keeps the sidebars closed. */
  @property({ type: Boolean, reflect: true, attribute: 'toggles-disabled' }) togglesDisabled = false;

  @state() private _open = false;
  @state() private _freeze = false;
  private _live = false;
  private _skipSync = false;
  /** The live region's text: written to its node directly, so an announcement is not a render of the frame. */
  private _said = '';
  /** The start column as a sheet below the push breakpoint opens from the toggle only. */
  @state() private _startNarrow = false;
  @state() private _pinned = false;
  @state() private _modified = false;
  @state() private _width = 0;
  /** Where the stage content starts in the stage grid, so 0 on the rulers sits at its edge. */
  @state() private _off = { x: 0, y: 0 };

  private _opener: HTMLElement | null = null;
  /** What the grid columns use: they keep the old values until a slide commits. */
  private _laidStart = false;
  /** The measure the stage drew before a slide started: it keeps it until the slide commits, like the columns. */
  private _held: FrameMeasure | null | undefined = undefined;

  private _m(): FrameMeasure | null {
    return this._held !== undefined ? this._held : this.measure;
  }

  private _laidOpen = false;
  private _startWas = true;
  private _pend = new Map<FrameSide, { open: boolean; ready: boolean; timer: ReturnType<typeof setTimeout> | undefined }>();
  private _sayTimer: ReturnType<typeof setTimeout> | undefined;
  /** Frame and timer handles of 'end' events that wait for the commit paint. */
  private _flipFrames = new Map<FrameSide, number[]>();
  private _endFrames = new Set<number>();
  private _detachRuler: (() => void) | null = null;
  private _observer: ResizeObserver | null = null;
  private _contentObserver: ResizeObserver | null = null;

  get drawerOpen(): boolean {
    return this._open;
  }
  get pinned(): boolean {
    return this._pinned;
  }
  get modifiedOnly(): boolean {
    return this._modified;
  }
  /** Re-reads the width; a frame without layout measures 0 and keeps the last width it knew. */
  private _remeasure(): void {
    const w = this.getBoundingClientRect().width;
    if (w > 0) this._width = w;
  }

  /** True between a slide's 'start' and 'end'. */
  get sliding(): boolean {
    return this._live;
  }

  get narrow(): boolean {
    return this._width > 0 && this._width < FRAME_WIDE_MIN_PX;
  }

  constructor() {
    super();
    this.addEventListener('keydown', this._onKey);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._observer = new ResizeObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last) this._width = last.contentRect.width;
    });
    this._observer.observe(this);
    this._width = this.getBoundingClientRect().width;
    this._detachRuler = attachRuler(this);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._detachRuler?.();
    this._detachRuler = null;
    for (const r of this._pend.values()) clearTimeout(r.timer);
    this._pend.clear();
    clearTimeout(this._sayTimer);
    for (const id of this._endFrames) window.cancelAnimationFrame(id);
    this._endFrames.clear();
    for (const ids of this._flipFrames.values()) for (const id of ids) window.cancelAnimationFrame(id);
    this._flipFrames.clear();
    this._freeze = false;
    this._live = false;
    this.removeAttribute('data-sliding');
    this._observer?.disconnect();
    this._observer = null;
    this._contentObserver?.disconnect();
    this._contentObserver = null;
  }

  protected firstUpdated(): void {
    this._remeasure();
    if (typeof ResizeObserver === 'undefined') return;
    this._contentObserver = new ResizeObserver(() => { if (!this._freeze) this._syncOff(); });
    for (const el of this.renderRoot.querySelectorAll('.field, .content')) this._contentObserver.observe(el);
  }

  protected updated(): void {
    if (this._freeze) return;
    if (this._skipSync) {
      this._skipSync = false;
      return;
    }
    this._syncOff();
  }

  /** Reads where the stage content sits against the grid (padding, centring and scroll included). */
  private _syncOff(): void {
    const grid = this.renderRoot.querySelector('[data-bp="grid"]');
    const content = this.renderRoot.querySelector('.content');
    if (!grid || !content) return;
    const g = grid.getBoundingClientRect();
    const c = content.getBoundingClientRect();
    const x = Math.round((c.left - g.left) * 2) / 2;
    const y = Math.round((c.top - g.top) * 2) / 2;
    if (x !== this._off.x || y !== this._off.y) this._off = { x, y };
  }

  openDrawer(opener?: HTMLElement | null, reason: FrameDrawerReason = 'user'): void {
    if (opener) this._opener = opener;
    else if (!this._open) {
      const at = this._deepActive();
      this._opener = at && !this._inDrawer(at) && !this._holdsFrame(at) ? at : null;
    }
    if (this._open) return;
    // one narrow sheet at a time: the start sheet makes the bar, stage and drawer inert, so it gives way
    if (this._startSheet()) this.setStartOpen(false, 'user');
    this._open = true;
    this._begin('drawer', true);
    this._fire<FrameDrawerChange>(FRAME_DRAWER_EVENT, { open: true, reason });
    if (this.narrow) {
      void this.updateComplete.then(() => {
        // the width read at connect can be stale: re-read it so a wide frame never steals focus for a sheet that goes away
        this._remeasure();
        if (this.narrow) this.renderRoot.querySelector<HTMLElement>('[data-bp="sheet"] button')?.focus();
      });
    }
  }

  closeDrawer(reason: FrameDrawerReason = 'user'): void {
    if (!this._open) return;
    const inside = this._inDrawer(this._deepActive());
    this._open = false;
    this._begin('drawer', false);
    this._fire<FrameDrawerChange>(FRAME_DRAWER_EVENT, { open: false, reason });
    const opener = this._opener;
    this._opener = null;
    if (reason === 'stage') return;
    // below the push breakpoint the bar, the start slot and the stage are inert until the sheet is gone, so focus waits for that render
    const toggle = this.toggles ? this.renderRoot.querySelector<HTMLElement>('[data-bp="toggle-drawer"]') : null;
    const land = (): void => {
      if (toggle && inside) toggle.focus();
      else if (opener?.isConnected) opener.focus();
      else if (inside) this._topStops()[0]?.focus();
    };
    if (this.narrow) void this.updateComplete.then(land);
    else land();
  }

  /** True when the node holds this frame, for example a dialog host that took focus itself. */
  private _holdsFrame(node: Node): boolean {
    if (node === this) return true;
    for (let n: Node | null = this.parentNode; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) if (n === node) return true;
    return false;
  }

  stageWork(): void {
    // the stage is shielded and held while a sidebar fades: a close now would retarget the slide and re-lay the columns
    if (this._freeze) return;
    if (this._open && !this._pinned && !this.fixedDrawer) this.closeDrawer('stage');
  }

  private _fire<T>(name: string, detail: T): void {
    this.dispatchEvent(new CustomEvent<T>(name, { detail, bubbles: true, composed: true }));
  }

  private _togglePin = (): void => {
    this._pinned = !this._pinned;
    this._fire<FramePinChange>(FRAME_PIN_EVENT, { pinned: this._pinned });
  };

  private _toggleModified = (): void => {
    this._modified = !this._modified;
    this._fire<FrameModifiedChange>(FRAME_MODIFIED_EVENT, { on: this._modified });
  };

  private _onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      if (e.defaultPrevented) return;
      if (this.toggles && this._wantStart() && this._inStart(this._deepActive())) {
        e.preventDefault();
        e.stopPropagation();
        this.setStartOpen(false, 'escape');
        return;
      }
      if (!this._open || (!this.narrow && (this._pinned || this.fixedDrawer))) return;
      e.preventDefault();
      e.stopPropagation();
      this.closeDrawer('escape');
    } else if (e.key === 'Tab') {
      if (this._open && this.narrow) this._trap(e);
      else if (this._startSheet() && this._inStart(this._deepActive())) this._trap(e, '[data-bp="start"]');
    }
  };

  /** The start column is open as a modal sheet (narrow, not a rail). */
  private _startSheet(): boolean {
    return !!this.toggles && this.narrow && this.startMode !== 'rail' && this._wantStart();
  }

  private _deepActive(): HTMLElement | null {
    let a: Element | null = document.activeElement;
    try {
      while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    } catch {
      /* some DOMs throw on a detached shadow root; keep the outer element */
    }
    return a instanceof HTMLElement && a !== document.body ? a : null;
  }

  /** True when the node sits in the panel `sel` or an element slotted into one of `slots`. */
  private _within(node: Node | null, sel: string, slots: string[]): boolean {
    const own = this.renderRoot.querySelector(sel);
    for (let n: Node | null = node; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) {
      if (n === own) return true;
      if (n instanceof HTMLElement && n.parentElement === this && slots.includes(n.slot)) return true;
    }
    return false;
  }

  /** True when the node sits in the drawer, the sheet or an element slotted into either. */
  private _inDrawer(node: Node | null): boolean {
    return this._within(node, '[data-bp="drawer"], [data-bp="sheet"]', ['drawer', 'drawer-actions']);
  }

  private _inStart(node: Node | null): boolean {
    return this._within(node, '[data-bp="start"]', ['start']);
  }

  /** Whether the start column should show now (the studio keeps its own child without `toggles`). */
  private _wantStart(): boolean {
    if (!this._has('start')) return false;
    if (!this.toggles) return true;
    return this.narrow && this.startMode !== 'rail' ? this._startNarrow : this.startOpen;
  }

  /** Open or close the start sidebar (with `toggles`). */
  setStartOpen(open: boolean, reason: FrameStartChange['reason'] = 'user'): void {
    if (!this.toggles || !this._has('start') || this._wantStart() === open) return;
    const inside = !open && this._inStart(this._deepActive());
    const sheetMode = this.narrow && this.startMode !== 'rail';
    // one narrow sheet at a time: the drawer sheet gives way and focus moves into the start sheet
    const swap = open && sheetMode && this._open;
    if (swap) this.closeDrawer('stage');
    if (sheetMode) this._startNarrow = open;
    else this.startOpen = open;
    this._fire<FrameStartChange>(FRAME_START_EVENT, { open, reason });
    if (inside) this.renderRoot.querySelector<HTMLElement>('[data-bp="toggle-start"]')?.focus();
    if (swap) void this.updateComplete.then(() => this.querySelector<HTMLElement>('[slot="start"] button')?.focus());
  }

  /** A slide needs toggles, a wide frame and a non-zero transition time (reduced motion makes it 0). */
  private _slideMs(side: FrameSide): number {
    if (!this.toggles || !this.hasUpdated || !this.isConnected || this.narrow) return 0;
    const panel = this.renderRoot.querySelector(`[data-bp="${side}"]`);
    if (!panel) return 0;
    const t = getComputedStyle(panel).transitionDuration.split(',')[0]?.trim() ?? '';
    const n = parseFloat(t);
    if (!(n > 0)) return 0;
    return t.endsWith('ms') ? n : n * 1000;
  }

  private _say(text: string): void {
    clearTimeout(this._sayTimer);
    this._writeSaid(text);
    if (text) this._sayTimer = setTimeout(() => this._writeSaid(''), 2000);
  }

  private _writeSaid(text: string): void {
    this._said = text;
    const node = this.renderRoot.querySelector('.live');
    if (node && node.textContent !== text) node.textContent = text;
  }

  /** Starts, or retargets, the slide of one sidebar: the panel fades in or out over the stage while the columns keep their old values. */
  private _begin(side: FrameSide, open: boolean): void {
    const ms = this._slideMs(side);
    const had = this._pend.get(side);
    if (ms <= 0) {
      if (had) this._endSlide(side);
      return;
    }
    const wasSliding = this._pend.size > 0;
    const rec = had ?? { open, ready: false, timer: undefined };
    rec.open = open;
    if (had) rec.ready = true;
    clearTimeout(rec.timer);
    if (had || !open) rec.timer = setTimeout(() => this._endSlide(side), ms + 150);
    this._pend.set(side, rec);
    if (!wasSliding) {
      this._freeze = true;
      this._live = true;
      this._say(this.strings.previewPaused ?? '');
    }
    if (!had) this._prepare(side, open);
    this._fire<FrameSlideChange>(FRAME_SLIDE_EVENT, { phase: 'start', side, open });
    this.requestUpdate();
    if (!had && open) {
      void this.updateComplete.then(() => {
        if (this._pend.get(side) !== rec) return;
        const ids: number[] = [];
        this._flipFrames.set(side, ids);
        ids.push(window.requestAnimationFrame(() => {
          ids.push(window.requestAnimationFrame(() => {
            if (this._flipFrames.get(side) === ids) this._flipFrames.delete(side);
            if (this._pend.get(side) !== rec || !rec.open || rec.ready) return;
            rec.ready = true;
            rec.timer = setTimeout(() => this._endSlide(side), ms + 150);
            this.renderRoot.querySelector(`[data-bp="${side}"]`)?.setAttribute('data-slide', 'in');
          }));
        }));
      });
    }
  }

  /**
   * The slide's one layout, done before 'start' goes out: the panel leaves the columns and lies over the stage, and the
   * announcement text lands. The fade after it is opacity only, so no layout event falls inside it.
   */
  private _prepare(side: FrameSide, open: boolean): void {
    const panel = this.renderRoot.querySelector<HTMLElement>(`[data-bp="${side}"]`);
    this.toggleAttribute('data-sliding', true);
    if (!panel) return;
    panel.hidden = false;
    // inert changes restyle every form control inside (their inner DIVs), so it flips here, inside the forced Layout below, not in the render after 'start'
    panel.toggleAttribute('inert', !open);
    panel.setAttribute('data-slide', open ? 'from' : 'out');
    void panel.offsetWidth;
  }

  private _endSlide(side: FrameSide): void {
    const rec = this._pend.get(side);
    if (!rec) return;
    clearTimeout(rec.timer);
    for (const id of this._flipFrames.get(side) ?? []) window.cancelAnimationFrame(id);
    this._flipFrames.delete(side);
    this._pend.delete(side);
    if (this._pend.size === 0) {
      this._freeze = false;
      this._say(this.strings.previewLive ?? '');
    }
    this._skipSync = true;
    this.requestUpdate();
    this._fireEndLater(side, rec.open);
  }

  /** 'end' goes out in the frame that commits the columns, right after the sync. */
  private _fireEndLater(side: FrameSide, open: boolean): void {
    const frame = window.requestAnimationFrame(() => {
      this._endFrames.delete(frame);
      this._syncOff();
      if (this._pend.size === 0 && this._endFrames.size === 0) this._live = false;
      if (this.isConnected) this._fire<FrameSlideChange>(FRAME_SLIDE_EVENT, { phase: 'end', side, open });
    });
    this._endFrames.add(frame);
  }

  private _slideEnd = (side: FrameSide) => (e: Event): void => {
    if (e.target !== e.currentTarget || (e as TransitionEvent).propertyName !== 'opacity') return;
    this._endSlide(side);
  };
  private _startEnd = this._slideEnd('start');
  private _drawerEnd = this._slideEnd('drawer');

  private _slideAttr(side: FrameSide): string | undefined {
    const r = this._pend.get(side);
    if (!r) return undefined;
    return r.open ? (r.ready ? 'in' : 'from') : 'out';
  }

  private _toggleStart = (): void => {
    if (!this.togglesDisabled) this.setStartOpen(!this._wantStart(), 'user');
  };

  private _toggleDrawer = (e: Event): void => {
    if (this.togglesDisabled) return;
    if (this._open) this.closeDrawer('user');
    else this.openDrawer(e.currentTarget as HTMLElement, 'user');
  };

  /** Tab stops reached through shadow roots and slots, in document order. */
  private _stops(el: Element, out: HTMLElement[]): void {
    if (el.hasAttribute('hidden') || el.hasAttribute('inert')) return;
    if (el.matches(FOCUSABLE) && !(el as HTMLButtonElement).disabled) out.push(el as HTMLElement);
    if (el instanceof HTMLSlotElement) {
      for (const a of el.assignedElements({ flatten: true })) this._stops(a, out);
    } else if (el.shadowRoot) {
      for (const c of Array.from(el.shadowRoot.children)) this._stops(c, out);
    } else {
      for (const c of Array.from(el.children)) this._stops(c, out);
    }
  }

  private _topStops(): HTMLElement[] {
    const out: HTMLElement[] = [];
    for (const c of Array.from(this.children)) if (c.slot === 'top') this._stops(c, out);
    return out;
  }

  /** Keeps Tab inside the sheet: wraps from the last tab stop to the first and back. */
  private _trap(e: KeyboardEvent, sel = '[data-bp="sheet"]'): void {
    const sheet = this.renderRoot.querySelector(sel);
    if (!sheet) return;
    const list: HTMLElement[] = [];
    for (const c of Array.from(sheet.children)) this._stops(c, list);
    const first = list[0];
    const last = list[list.length - 1];
    if (!first || !last) return;
    const at = this._deepActive();
    if (e.shiftKey && at === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  }

  private _has(slot: FrameSlot): boolean {
    return Array.from(this.children).some((c) => c.slot === slot && !c.hasAttribute('hidden'));
  }

  private _size(): 'wide' | 'mid' | 'narrow' | 'tiny' {
    const w = this._width;
    if (w > 0 && w < 640) return 'tiny';
    if (w > 0 && w < FRAME_WIDE_MIN_PX) return 'narrow';
    return w > 0 && w < 1280 ? 'mid' : 'wide';
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has('_width')) this.setAttribute('data-bp-w', this._size());
    this.toggleAttribute('data-sliding', this._freeze);
    if (!this._freeze) this._held = undefined;
    else if (changed.has('measure') && this._held === undefined) this._held = (changed.get('measure') as FrameMeasure | null | undefined) ?? null;
    const want = this._wantStart();
    if (this.hasUpdated && want !== this._startWas && !changed.has('_width')) this._begin('start', want);
    this._startWas = want;
    if (this.narrow) for (const side of [...this._pend.keys()]) this._endSlide(side);
    if (!this._pend.has('start')) this._laidStart = want;
    if (!this._pend.has('drawer')) this._laidOpen = this._open && !this.narrow;
    if (changed.has('startMode') && this.startMode === 'rail' && this.getAttribute('start-mode') !== 'rail') this.setAttribute('start-mode', 'rail');
  }

  private _onSlot = (): void => {
    this.requestUpdate();
  };

  private _ruler(axis: 'x' | 'y'): TemplateResult {
    const m = this._m();
    const zoom = m && m.zoom > 0 ? m.zoom : 1;
    const len = m ? (axis === 'x' ? m.width : m.height) : 0;
    const off = axis === 'x' ? this._off.x : this._off.y;
    const o = off + (m?.origin ? (axis === 'x' ? m.origin.x : m.origin.y) : 0);
    const step = RULER_STEPS.find((s) => s * zoom >= 48) ?? RULER_STEPS[RULER_STEPS.length - 1]!;
    const labels: number[] = [];
    for (let v = 0; v <= len && labels.length < MAX_LABELS; v += step) labels.push(v);
    const tick = Math.max(4, (step / 5) * zoom);
    const shift = (((o % tick) + tick) % tick) - tick;
    const pos = axis === 'x' ? 'left' : 'top';
    return html`<div data-bp="ruler" data-axis=${axis} aria-hidden="true" style=${`--bp-tick:${tick}px;--bp-ro:${shift}px`}>
      ${labels.map((v) => html`<span style=${`${pos}:${o + v * zoom}px`}>${v}</span>`)}
    </div>`;
  }

  private _marks(): TemplateResult | typeof nothing {
    const m = this._m();
    if (!m) return nothing;
    const z = m.zoom > 0 ? m.zoom : 1;
    const s = m.selection;
    const ox = m.origin?.x ?? 0;
    const oy = m.origin?.y ?? 0;
    const onItem = (this.centreStage || !!m.origin) && !!s;
    const wide = onItem ? `left:${ox + s.x * z}px;right:auto;width:${s.width * z}px` : m.origin ? `left:${ox}px;right:auto;width:${m.width * z}px` : '';
    const top = m.origin ? `;top:${Math.max(2, oy - 28)}px` : '';
    return html`
      <div data-bp="width-callout" aria-hidden="true" style=${wide + top}><output>${Math.round(onItem ? s.width : m.width)} px</output></div>
      ${s
        ? html`<div data-bp="callout" aria-hidden="true" style=${`left:${ox + s.x * z}px;top:${oy + s.y * z}px;width:${s.width * z}px;height:${s.height * z}px`}>
            <output>${Math.round(s.width)} × ${Math.round(s.height)}</output>
          </div>`
        : nothing}
    `;
  }

  private _stage(): TemplateResult {
    const m = this._m();
    const z = m && m.zoom > 0 ? m.zoom : 1;
    const step = m && m.grid > 0 ? m.grid * z : 0;
    const sheet = (this._open && this.narrow) || this._startSheet();
    const hint = this.narrow && this.empty && !this._open ? this.strings.emptyHint : undefined;
    const box = m && !m.origin ? `min-inline-size:${m.width * z}px;min-block-size:${m.height * z}px` : '';
    return html`<div data-bp="stage" data-rulers=${this.rulers ? 'on' : 'off'} ?inert=${sheet}>
      ${this.rulers
        ? html`<div class="corner" aria-hidden="true">px</div>${this._ruler('x')}${this._ruler('y')}`
        : nothing}
      <div data-bp="grid" aria-hidden="true" data-lines=${m && m.grid === 0 ? 'off' : 'on'} style=${step ? `--bp-grid-step:${step}px` : ''}></div>
      <div class="field" @scroll=${this._syncOff}>
        <div class="content" style=${box}>
          <slot name="stage"></slot>
          ${this._marks()}
        </div>
      </div>
      ${hint ? html`<p class="stage-hint">${hint}</p>` : nothing}
      <div class="shield" aria-hidden="true"></div>
      <div class="zoomrow">
        <div data-bp="zoom" role="group" aria-label=${this.strings.zoom} ?data-empty=${!this._has('zoom')}>
          <slot name="zoom" @slotchange=${this._onSlot}></slot>
        </div>
      </div>
    </div>`;
  }

  private _filter(): TemplateResult {
    return html`<div class="filt">
      <button type="button" data-bp="modified-only" role="switch" aria-checked=${this._modified ? 'true' : 'false'} @click=${this._toggleModified}>
        <span class="track" aria-hidden="true"></span><span>${this.strings.modifiedOnly}</span>
      </button>
      <slot name="drawer-actions"></slot>
    </div>`;
  }

  private _body(): TemplateResult {
    const empty = this._modified && !this._has('drawer');
    const hint = this.empty ? this.strings.emptyHint : undefined;
    return html`<div class="body">
      ${hint ? html`<p class="hint">${hint}</p>` : html`<slot name="drawer" @slotchange=${this._onSlot}></slot>`}
      <div class="none" role="status">${empty ? this.strings.noneModified : nothing}</div>
    </div>`;
  }

  private _drawer(): TemplateResult {
    const label = `${this.strings.drawer}: ${this.selectionLabel}`;
    const shown = this._laidOpen || this._pend.has('drawer');
    return html`<aside id="bp-drawer" data-bp="drawer" class="panel" data-slide=${ifDefined(this._slideAttr('drawer'))} aria-label=${label} ?hidden=${this.toggles ? !shown : !this._open} ?inert=${!this._open} @transitionend=${this._drawerEnd}>
      <div class="head">
        <h2 title=${this.selectionLabel}>${this.selectionLabel}</h2>
        ${this.fixedDrawer ? nothing : html`<button type="button" class="ib" data-bp="pin" aria-label=${this.strings.pin} title=${this.strings.pin} aria-pressed=${this._pinned ? 'true' : 'false'} @click=${this._togglePin}>${PIN}</button>`}
        <button type="button" class="ib" aria-label=${this.strings.close} title=${this.strings.close} @click=${() => this.closeDrawer('user')}>${glyph('close', 18)}</button>
      </div>
      ${this._filter()}${this._body()}
    </aside>`;
  }

  private _sheet(): TemplateResult {
    return html`<div id="bp-drawer" data-bp="sheet" class="panel" role="dialog" aria-modal="true" aria-labelledby="bp-sheet-title" ?hidden=${!this._open} ?inert=${!this._open}>
      <div class="head">
        <button type="button" class="ib" aria-label=${this.strings.close} title=${this.strings.close} @click=${() => this.closeDrawer('user')}>${glyph('left', 18)}</button>
        <h2 id="bp-sheet-title" title=${this.selectionLabel}>${this.selectionLabel}</h2>
      </div>
      ${this._filter()}${this._body()}
    </div>`;
  }

  private _toggle(side: FrameSide): TemplateResult {
    const start = side === 'start';
    const label = (start ? this.strings.startToggle : this.strings.drawerToggle) ?? '';
    const icon = start ? this.toggleIcons?.start : this.toggleIcons?.drawer;
    const expanded = start ? this._wantStart() : this._open;
    return html`<button type="button" class="bar-btn tgl" data-bp=${start ? 'toggle-start' : 'toggle-drawer'} aria-label=${label} title=${label} aria-disabled=${ifDefined(this.togglesDisabled ? 'true' : undefined)}
      aria-haspopup=${ifDefined(this.narrow && (!start || this.startMode !== 'rail') ? 'dialog' : undefined)} aria-expanded=${expanded ? 'true' : 'false'} aria-controls=${start ? 'bp-start' : 'bp-drawer'} @click=${start ? this._toggleStart : this._toggleDrawer}>
      <span class="ico" aria-hidden="true">${icon}</span>${this._width >= FRAME_TOGGLE_LABEL_MIN_PX ? html`<span class="lbl">${label}</span>` : nothing}
    </button>`;
  }

  render(): TemplateResult {
    const narrow = this.narrow;
    const sheet = this._open && narrow;
    const startSheet = this._startSheet();
    const tg = this.toggles;
    const startShown = this._laidStart || this._pend.has('start');
    const startHint = this.empty ? this.strings.startHint : undefined;
    return html`<div class="shell">
      <div data-bp="bar" ?inert=${sheet}>
        ${tg && this._has('start') ? this._toggle('start') : nothing}<slot name="top"></slot>${tg ? this._toggle('drawer') : nothing}
      </div>
      <div class="work" ?data-start=${this._laidStart} ?data-open=${this._laidOpen} ?data-narrow=${narrow} ?data-rail=${this.startMode === 'rail'}>
        <div id="bp-start" data-bp="start" data-slide=${ifDefined(this._slideAttr('start'))} ?hidden=${tg && !startShown} role=${ifDefined(startSheet ? 'dialog' : undefined)} aria-modal=${ifDefined(startSheet ? 'true' : undefined)} aria-label=${ifDefined(startSheet ? this.strings.startToggle : undefined)} ?inert=${sheet || (tg && !this._wantStart())} @transitionend=${this._startEnd}>
          ${startHint ? html`<p class="start-hint">${startHint}</p>` : nothing}<slot name="start" @slotchange=${this._onSlot}></slot>
        </div>
        ${this._stage()}
        ${narrow ? nothing : this._drawer()}
      </div>
      ${narrow ? this._sheet() : nothing}
      <div class="live" aria-live="polite" aria-atomic="true"></div>
    </div>`;
  }
}
