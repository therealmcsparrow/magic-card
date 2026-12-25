import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { HomeAssistant, SliderModuleConfig } from '../../types';
import { LOOK_UNDO_TOAST_MS, SLIDER_LOOK_EDITOR_TAG, type SliderLookEditorElement } from '../../contracts/look-editor';
import type { StudioFrameStrings } from '../../contracts/ui-kit';
import { SLIDER_LOOK_DEFAULTS } from '../../contracts/slider-look.defaults';
import type { SliderStop, SliderThumb, SliderTrackStyle } from '../../contracts/slider-look';
import { editorSystem } from '../../css/editor-stack';
import { kitNotice, kitTopbar } from '../../ui-kit/css';
import { lazyChunks } from '../../utils/lazy-chunks';
import { field, switchRow } from '../../ui-kit/templates/field';
import { seg } from '../../ui-kit/templates/choice';
import { notice } from '../../ui-kit/templates/status';
import { numericControl } from '../../utils/entity-control';
import { entityStateColor } from '../../utils/entity-color';
import { loadStudioFonts } from '../../ui-kit';
import { FrameShell, LOOK_STAGE_MEASURE } from '../frame-shell';
import { t } from '../i18n';
import { SLIDER_PRESETS, TRACK_TILES } from './presets';
import {
  MAX_STOPS, STOP_LABEL_CHARS, applyPreset, changedCount, evenStops, hasLookKeys, hiddenRefused, levelUnreadable, lookStatus, nextStopValue,
  positionPatch, readStops, resetLook, sortStops, stopInRange, thumbPatch, valuePosition, withKeys, type ValuePosition,
} from './logic';

// <mc-slider-look-editor> (contract look-editor 1.0.0): the Look block of the slider editor.
// Every change is one `onChange` with the whole next config.

type Bag = Record<string, unknown>;
type Section = 'track' | 'thumb' | 'value' | 'shape' | 'stops';
const AUTO_ATTRS = new Set(['brightness', 'color_temp', 'color_temp_kelvin']);
const SECTION_KEYS: Record<Section, readonly string[]> = {
  track: ['fill_mode', 'slider_color_to', 'use_entity_color', 'track_style', 'track_thickness', 'track_radius', 'segments', 'segment_gap', 'glass_blur', 'show_icon', 'icon', 'icon_position', 'live'],
  thumb: ['thumb', 'thumb_size', 'thumb_border', 'thumb_glow', 'thumb_border_color', 'thumb_icon'],
  value: ['show_value', 'value_position', 'ticks', 'tick_every', 'show_limits'],
  shape: ['track_shape', 'track_shape_options'],
  stops: ['stops', 'snap'],
};

export class SliderLookEditor extends LitElement implements SliderLookEditorElement {
  static styles = [
    editorSystem,
    kitNotice,
    kitTopbar,
    css`
      :host {
        display: block;
        min-inline-size: 0;
      }
      mc-ui-studio-frame {
        min-block-size: 26rem;
        --mc-ground: var(--bp-bg);
        --mc-surface: var(--bp-sheet);
        --mc-text: var(--bp-ink);
        --mc-text-2: var(--bp-mute);
        --mc-divider: var(--bp-line);
        --mc-canvas: var(--bp-bg);
      }
      .stage {
        padding: 16px;
        min-inline-size: 0;
      }
      .drawer {
        display: grid;
        gap: 12px;
        min-inline-size: 0;
      }
      .drawer p {
        margin: 0;
      }
      .bar {
        display: flex;
        flex-wrap: nowrap;
        gap: 8px;
        align-items: center;
        padding-inline: 12px;
        min-inline-size: 0;
      }
      .bar .status {
        margin: 0;
        flex: 1 1 8em;
        min-inline-size: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .bar .bar-btn {
        flex: none;
      }
      .body {
        display: grid;
        gap: 12px;
        padding-block-start: 8px;
      }
      .two {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
        gap: 12px;
      }
      .stop {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto;
        gap: 8px;
        align-items: end;
      }
      .stop-err {
        grid-column: 1 / -1;
        margin: 0;
      }
      .inline {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: end;
      }
      .inline .input {
        inline-size: 6rem;
      }
    `,
  ];

  @property({ attribute: false }) config: SliderModuleConfig = { type: 'slider' } as SliderModuleConfig;
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ attribute: false }) template?: string;
  /** The entity the slider controls (the host resolves a template or source entity); falls back to config.entity. */
  @property({ attribute: false }) entity?: string;
  @property({ attribute: false }) open: ReadonlySet<string> = new Set();
  @property({ attribute: false }) onToggle?: (section: string) => void;
  @property({ attribute: false }) undo?: SliderModuleConfig;
  @property({ attribute: false }) onUndoChange?: (snapshot: SliderModuleConfig | undefined) => void;
  @property({ attribute: false }) onChange?: (next: SliderModuleConfig) => void;

  /** Sections opened here when the host passes no onToggle (a bare mount). */
  private _own = new Set<string>();
  private readonly _shell = new FrameShell(this, (reduced) => {
    if (!reduced) this._rm = false;
  });

  connectedCallback(): void {
    super.connectedCallback();
    void loadStudioFonts();
  }
  /** The user closed Track and fill, which is open by itself while a look key is set. */
  @state() private _trackClosed = false;
  @state() private _undoLabel = '';
  @state() private _refused = false;
  @state() private _rm = false;
  @state() private _evenly = 3;

  // ── state helpers ──

  private get _c(): SliderModuleConfig {
    return this.config;
  }
  private get _eid(): string | undefined {
    return this.entity ?? this._c.entity;
  }
  private get _stateObj() {
    const e = this._eid;
    return e ? this.hass?.states?.[e] : undefined;
  }
  private get _isLight(): boolean {
    return !!this._eid?.startsWith('light.');
  }
  private get _autoOk(): boolean {
    const a = this._c.attribute;
    return a ? AUTO_ATTRS.has(a) : this._isLight;
  }
  private get _range(): { min: number; max: number; step: number } {
    const c = this._c;
    const so = this._stateObj;
    if (!so) return { min: c.min ?? 0, max: c.max ?? 100, step: c.step ?? 1 };
    const own = numericControl(this.hass, so, c.attribute, { min: c.min, max: c.max, step: c.step });
    return { min: own.min, max: own.max, step: own.step };
  }

  private _isOpen(name: Section): boolean {
    const set = this.onToggle ? this.open : this._own;
    if (name === 'track') return !this._trackClosed && (set.has(name) || hasLookKeys(this._c));
    return set.has(name);
  }

  private _toggleSection(name: Section, want: boolean): void {
    if (name === 'track') this._trackClosed = !want;
    const set = this.onToggle ? this.open : this._own;
    if (set.has(name) === want) return;
    if (this.onToggle) this.onToggle(name);
    else {
      if (want) this._own.add(name);
      else this._own.delete(name);
      this.requestUpdate();
    }
  }

  // ── writes ──

  /** One field edit: the whole next config; the inline Undo ends with the first edit of a look field. */
  private _set(patch: Bag): void {
    const next = withKeys(this._c, patch);
    if (JSON.stringify(next) === JSON.stringify(this._c)) return;
    this._rm = false;
    this._refused = false;
    if (this.undo) this.onUndoChange?.(undefined);
    this._undoLabel = '';
    this.onChange?.(next);
  }

  private _toast(text: string, undoable: boolean): void {
    const el = this.renderRoot.querySelector('mc-ui-toast') as (HTMLElement & { show?: (o: unknown) => void }) | null;
    el?.show?.({ text, action: undoable ? { id: 'undo', label: t('look-editor.mc-slider-look-editor.undo') } : undefined, duration: LOOK_UNDO_TOAST_MS });
  }

  /** The card draws the look with the slider-look chunk: when it cannot load, say so here (the settings are saved, the card keeps the standard slider). */
  private _watchChunk(): void {
    void lazyChunks['slider-look'].load().then(() => this.requestUpdate());
  }

  private _applyPreset(id: string): void {
    const p = SLIDER_PRESETS.find((x) => x.id === id);
    if (!p) return;
    const prev = this._c;
    const next = applyPreset(prev, p.id);
    const n = changedCount(prev, next);
    const name = t(p.label);
    this._refused = false;
    this._rm = this._shell.reduced;
    if (!n) {
      this._toast(t('look-editor.mc-slider-look-editor.name-look-is-already-applied', { name }), false);
      return;
    }
    this._undoLabel = t('look-editor.mc-slider-look-editor.undo-name-look', { name });
    this.onUndoChange?.(prev);
    this.onChange?.(next);
    this._watchChunk();
    this._toast(t('look-editor.mc-slider-look-editor.name-look-applied-count', { name, count: n }), true);
  }

  private _reset(): void {
    const prev = this._c;
    const next = resetLook(prev);
    const n = changedCount(prev, next);
    if (!n) return;
    this._rm = false;
    this._undoLabel = t('look-editor.mc-slider-look-editor.undo-reset');
    this.onUndoChange?.(prev);
    this.onChange?.(next);
    this._toast(t('look-editor.mc-slider-look-editor.look-reset-count', { count: n }), true);
  }

  private _undo(): void {
    const snap = this.undo;
    if (!snap) return;
    this._undoLabel = '';
    this._rm = false;
    this.onUndoChange?.(undefined);
    this.onChange?.(snap);
    // the Undo button is gone after this: keep focus in the group (Reset look) and say what happened
    this._toast(t('look-editor.mc-slider-look-editor.look-change-undone'), false);
    void this.updateComplete.then(() => {
      const reset = this.renderRoot.querySelector<HTMLButtonElement>('[data-role=reset]');
      // Reset look is disabled when the undo left no look keys: the preset chips are the next place
      const chip = this.renderRoot.querySelector('mc-ui-chip-group')?.shadowRoot?.querySelector<HTMLElement>('[tabindex="0"]');
      (reset && !reset.disabled ? reset : chip)?.focus();
    });
  }

  // ── field helpers ──

  private _fieldOf(key: string, label: string, control: TemplateResult, help?: string, id = `sl-${key}`): TemplateResult {
    const set = (this._c as Bag)[key] !== undefined;
    return field({
      id,
      label,
      help,
      control,
      onReset: set ? () => this._set({ [key]: undefined }) : undefined,
      resetLabel: t('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() }),
    });
  }

  private _num(key: string, label: string, o: { placeholder: number | string; min: number; max: number; step?: number; help?: string; disabled?: boolean }): TemplateResult {
    const id = `sl-${key}`;
    const v = (this._c as Bag)[key];
    return this._fieldOf(
      key,
      label,
      html`<input
        class="input"
        id=${id}
        type="number"
        min=${o.min}
        max=${o.max}
        step=${o.step ?? 1}
        placeholder=${String(o.placeholder)}
        ?disabled=${o.disabled}
        aria-describedby=${o.help ? `${id}-help` : nothing}
        .value=${v === undefined ? '' : String(v)}
        @change=${(e: Event) => {
          const el = e.target as HTMLInputElement;
          const s = el.value.trim();
          if (s === '') return this._set({ [key]: undefined });
          const n = Number(s);
          if (!Number.isFinite(n)) return;
          const clamped = Math.min(o.max, Math.max(o.min, n));
          el.value = String(clamped);
          this._set({ [key]: clamped });
        }}
      />`,
      o.help,
    );
  }

  private _switch(key: string, label: string, on: boolean, o: { help?: string; disabled?: boolean; write?: (v: boolean) => Bag } = {}): TemplateResult {
    const set = (this._c as Bag)[key] !== undefined;
    return html`${switchRow({
      id: `sl-${key}`,
      label,
      help: o.help,
      checked: on,
      disabled: o.disabled,
      // a value equal to the default removes the key (rule 2)
      onChange: (v) => this._set(o.write ? o.write(v) : { [key]: v === (SLIDER_LOOK_DEFAULTS as Bag)[key] ? undefined : v }),
    })}${set && !o.disabled
      ? html`<button type="button" class="btn sm ghost" @click=${() => this._set({ [key]: undefined })}>${t('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() })}</button>`
      : nothing}`;
  }

  private _color(key: string, label: string): TemplateResult {
    const v = ((this._c as Bag)[key] as string | undefined) ?? '';
    return this._fieldOf(
      key,
      label,
      html`<mc-color-picker id=${`sl-${key}`} .value=${v} .label=${label} allowEntity allowAttribute .entityColor=${entityStateColor(this._stateObj) ?? 'currentColor'} .entityAttributes=${this._stateObj?.attributes} @value-changed=${(e: CustomEvent<{ value: string }>) => this._set({ [key]: e.detail.value || undefined })}></mc-color-picker>`,
    );
  }

  private _icon(key: string, label: string): TemplateResult {
    const v = ((this._c as Bag)[key] as string | undefined) ?? '';
    return this._fieldOf(
      key,
      label,
      html`<mc-icon-picker id=${`sl-${key}`} .hass=${this.hass} .value=${v} @value-changed=${(e: CustomEvent<{ value: string }>) => this._set({ [key]: e.detail.value || undefined })}></mc-icon-picker>`,
    );
  }

  private _select(id: string, value: string, options: Array<{ value: string; label: string }>, onPick: (v: string, el: HTMLSelectElement) => void, describedBy?: string): TemplateResult {
    return html`<div class="select">
      <select class="input" id=${id} aria-describedby=${describedBy || nothing} @change=${(e: Event) => onPick((e.target as HTMLSelectElement).value, e.target as HTMLSelectElement)}>
        ${options.map((o) => html`<option value=${o.value} ?selected=${o.value === value}>${o.label}</option>`)}
      </select>
      <ha-icon icon="mdi:chevron-down"></ha-icon>
    </div>`;
  }

  /** A group of keys is shown while Modified only is off, or when one of its keys is set. */
  private _shows(keys: string | readonly string[]): boolean {
    return !this._shell.modifiedOnly || (typeof keys === 'string' ? [keys] : keys).some((k) => (this._c as Bag)[k] !== undefined);
  }

  /** The field (or fields) of these keys, left out of the DOM while Modified only hides them. */
  private _when(keys: string | readonly string[], body: TemplateResult | typeof nothing): TemplateResult | typeof nothing {
    return this._shows(keys) ? body : nothing;
  }

  private _section(name: Section, heading: string, summary: string, body: TemplateResult): TemplateResult | typeof nothing {
    if (!this._shows(SECTION_KEYS[name])) return nothing;
    return html`<mc-ui-disclosure
      level="5"
      .heading=${heading}
      .summary=${summary}
      .open=${this._isOpen(name)}
      @mc-toggle=${(e: CustomEvent<{ open: boolean }>) => {
        e.stopPropagation();
        this._toggleSection(name, e.detail.open);
      }}
    >
      <div class="body">${body}</div>
    </mc-ui-disclosure>`;
  }

  // ── labels ──

  private _styleLabel(s: SliderTrackStyle): string {
    switch (s) {
      case 'thin': return t('look-editor.mc-slider-look-editor.thin');
      case 'pill': return t('look-editor.mc-slider-look-editor.pill');
      case 'segmented': return t('look-editor.mc-slider-look-editor.segmented');
      case 'glass': return t('look-editor.mc-slider-look-editor.glass');
      case 'big-fill': return t('look-editor.mc-slider-look-editor.big-fill');
      default: return t('look-editor.mc-slider-look-editor.standard');
    }
  }

  private _thumbLabel(s: SliderThumb): string {
    switch (s) {
      case 'circle': return t('look-editor.mc-slider-look-editor.circle');
      case 'pill': return t('look-editor.mc-slider-look-editor.pill');
      case 'square': return t('look-editor.mc-slider-look-editor.square');
      case 'none': return t('look-editor.mc-slider-look-editor.none');
      default: return t('look-editor.mc-slider-look-editor.line');
    }
  }

  private _positionLabel(p: ValuePosition): string {
    switch (p) {
      case 'bubble': return t('look-editor.mc-slider-look-editor.in-a-bubble-while-dragging');
      case 'track': return t('look-editor.mc-slider-look-editor.in-the-track');
      case 'hidden': return t('look-editor.mc-slider-look-editor.hidden');
      default: return t('look-editor.mc-slider-look-editor.beside-the-slider');
    }
  }

  /** The colour source in force: the light, a gradient or Auto built on it, or Slider colour (contract precedence). */
  private _fillSource(): string {
    const c = this._c;
    const base = c.use_entity_color ? t("look-editor.mc-slider-look-editor.light-s-colour") : t('look-editor.mc-slider-look-editor.slider-colour');
    if (c.fill_mode === 'gradient') return c.use_entity_color ? t("look-editor.mc-slider-look-editor.gradient-light-s-colour-to-end-colour") : t('look-editor.mc-slider-look-editor.gradient');
    if (c.fill_mode === 'auto') return c.use_entity_color ? t("look-editor.mc-slider-look-editor.auto-from-the-light-s-colour") : t('look-editor.mc-slider-look-editor.auto');
    return base;
  }

  // ── render ──

  private _status(): string {
    const s = lookStatus(this._c);
    if (s.kind === 'default') return t('look-editor.mc-slider-look-editor.default-look');
    if (s.kind === 'preset') return t('look-editor.mc-slider-look-editor.name-look', { name: t(SLIDER_PRESETS.find((p) => p.id === s.id)!.label) });
    if (s.from) return t('look-editor.mc-slider-look-editor.your-own-look-started-from-name', { name: t(SLIDER_PRESETS.find((p) => p.id === s.from)!.label) });
    return t('look-editor.mc-slider-look-editor.your-own-look');
  }

  private _rmText(): string {
    const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
    const where = /iPad|iPhone|iPod/.test(ua)
      ? t('look-editor.mc-slider-look-editor.on-ipad-settings-accessibility-motion')
      : /Mac/.test(ua)
        ? t('look-editor.mc-slider-look-editor.on-a-mac-system-settings-accessibility')
        : t('look-editor.mc-slider-look-editor.in-your-system-settings-turn-on-reduced');
    return `${t('look-editor.mc-slider-look-editor.your-system-has-reduced-motion-on-so')} ${where}`;
  }

  private readonly _toggleIcons = { drawer: html`<ha-icon icon="mdi:tune-variant"></ha-icon>` };

  private _strings(): StudioFrameStrings {
    return {
      pin: t('look-editor.mc-slider-look-editor.keep-inspector-open'),
      modifiedOnly: t('look-editor.mc-slider-look-editor.modified-only'),
      noneModified: t('look-editor.mc-slider-look-editor.none-modified'),
      close: t('look-editor.mc-slider-look-editor.close-inspector'),
      drawer: t('look-editor.mc-slider-look-editor.inspector'),
      zoom: t('look-editor.mc-slider-look-editor.zoom'),
      drawerToggle: t('look-editor.mc-slider-look-editor.settings'),
      previewPaused: t('look-editor.mc-slider-look-editor.preview-paused'),
      previewLive: t('look-editor.mc-slider-look-editor.preview-live'),
    };
  }

  /** The bar above the stage: look status, inline Undo, Reset look; the frame adds the Settings toggle. */
  private _bar(): TemplateResult {
    return html`<div slot="top" class="bar">
      <p class="help status" id="sl-status">${this._status()}</p>
      ${this.undo ? html`<button type="button" class="bar-btn" data-role="undo" @click=${() => this._undo()}>${this._undoLabel || t('look-editor.mc-slider-look-editor.undo-look-change')}</button>` : nothing}
      <button type="button" class="bar-btn" data-role="reset" ?disabled=${!hasLookKeys(this._c)} @click=${() => this._reset()}>${t('look-editor.mc-slider-look-editor.reset-look')}</button>
    </div>`;
  }

  private _tiles(): TemplateResult {
    const style = this._c.track_style ?? 'standard';
    return html`<mc-ui-tile-group
      .label=${t('look-editor.mc-slider-look-editor.track-style')}
      .items=${TRACK_TILES.map((x) => ({ value: x.value, label: this._styleLabel(x.value), preview: x.preview }))}
      .value=${style}
      @mc-pick=${(e: CustomEvent<{ value: string }>) => this._set({ track_style: e.detail.value === 'standard' ? undefined : e.detail.value })}
    ></mc-ui-tile-group>`;
  }

  private _drawer(): TemplateResult {
    const c = this._c;
    const status = lookStatus(c);
    const chipValue = status.kind === 'preset' ? status.id : undefined;
    const sections = [this._trackSection(), this._thumbSection(), this._valueSection(), this._shapeSection(), this._stopsSection()];
    return html`<div slot="drawer" class="drawer">
      <mc-ui-chip-group
        .label=${t('look-editor.mc-slider-look-editor.presets')}
        .items=${SLIDER_PRESETS.map((p) => ({ value: p.id, label: t(p.label), description: t(p.description), preview: p.preview }))}
        .value=${chipValue}
        @mc-pick=${(e: CustomEvent<{ value: string }>) => this._applyPreset(e.detail.value)}
      ></mc-ui-chip-group>
      ${lazyChunks['slider-look'].failed()
        ? notice({ tone: 'warn', text: t('look-editor.mc-slider-look-editor.the-slider-look-could-not-be-loaded-so') })
        : nothing}
      ${this._rm ? notice({ tone: 'info', text: this._rmText() }) : nothing}
      ${this._shell.modifiedOnly && sections.every((x) => x === nothing) ? html`<p class="help" role="status">${t('look-editor.mc-slider-look-editor.none-modified')}</p>` : nothing}
      ${sections}
    </div>`;
  }

  protected render(): TemplateResult {
    return html`
      <mc-ui-studio-frame
        studio="look-editor"
        fixed-drawer
        .scheme=${this.hass?.themes?.darkMode ? 'dark' : 'light'}
        .strings=${this._strings()}
        toggles
        .toggleIcons=${this._toggleIcons}
        .selectionLabel=${t('look-editor.mc-slider-look-editor.slider-look')}
        .measure=${LOOK_STAGE_MEASURE}
        @mc-frame-modified=${this._shell.onModified}
        @mc-frame-slide=${this._shell.onSlide}
      >
        ${this._bar()}
        <div slot="stage" class="stage">${this._tiles()}</div>
        ${this._drawer()}
      </mc-ui-studio-frame>
      <mc-ui-toast .offset=${88} .dismissLabel=${t('look-editor.mc-slider-look-editor.close')} @mc-toast-action=${(e: CustomEvent<{ id: string }>) => e.detail.id === 'undo' && this._undo()}></mc-ui-toast>
    `;
  }

  private _trackSection(): TemplateResult | typeof nothing {
    const c = this._c;
    const style = c.track_style ?? 'standard';
    const mode = c.fill_mode ?? 'solid';
    const th = (SLIDER_LOOK_DEFAULTS.track_thickness as Record<string, number>)[style];
    const vertical = c.direction === 'vertical';
    const fillItems = [
      { value: 'solid', label: t('look-editor.mc-slider-look-editor.solid') },
      { value: 'gradient', label: t('look-editor.mc-slider-look-editor.gradient') },
      { value: 'auto', label: t('look-editor.mc-slider-look-editor.auto'), disabledReason: this._autoOk ? undefined : t('look-editor.mc-slider-look-editor.auto-works-with-brightness-and-colour') },
    ];
    const lightReason = !this._eid ? t('look-editor.mc-slider-look-editor.pick-a-light-first') : !this._isLight ? t('look-editor.mc-slider-look-editor.only-lights-have-a-colour-of-their-own') : '';
    return this._section(
      'track',
      t('look-editor.mc-slider-look-editor.track-and-fill'),
      `${this._styleLabel(style)} · ${this._fillSource()}`,
      html`
        ${this._when('fill_mode', html`<div class="field">
          <div class="field-head"><span class="lbl">${t('look-editor.mc-slider-look-editor.fill')}</span></div>
          ${seg({ role: 'radiogroup', label: t('look-editor.mc-slider-look-editor.fill'), full: true, items: fillItems, value: mode, onChange: (v) => this._set({ fill_mode: v === 'solid' ? undefined : v }) })}
          ${mode === 'auto' && !this._autoOk ? html`<p class="help" role="status">${t('look-editor.mc-slider-look-editor.auto-works-with-brightness-and-colour')}</p>` : nothing}
          ${mode === 'auto' ? html`<p class="help">${t('look-editor.mc-slider-look-editor.brightness-dark-to-bright-in-the-slider')}</p>` : nothing}
          <p class="help" id="sl-source">${t('look-editor.mc-slider-look-editor.colour-source-source', { source: this._fillSource() })} ${t("look-editor.mc-slider-look-editor.the-light-s-colour-if-that-is-on-or")}</p>
        </div>`)}
        ${mode === 'gradient' ? this._when('slider_color_to', this._color('slider_color_to', t('look-editor.mc-slider-look-editor.end-colour'))) : nothing}
        ${this._when('use_entity_color', html`${this._switch('use_entity_color', t("look-editor.mc-slider-look-editor.use-the-light-s-colour"), !!c.use_entity_color, { disabled: !!lightReason && !c.use_entity_color, help: lightReason || t('look-editor.mc-slider-look-editor.falls-back-to-slider-colour-when-the') })}
        ${c.use_entity_color ? html`<p class="help">${t('look-editor.mc-slider-look-editor.following-the-light')} <button type="button" class="btn sm ghost" @click=${() => this._set({ use_entity_color: undefined })}>${t('look-editor.mc-slider-look-editor.use-own-colour')}</button></p>` : nothing}`)}
        <div class="two">
          ${this._when('track_thickness', this._num('track_thickness', t('look-editor.mc-slider-look-editor.thickness-px'), { placeholder: th, min: 2, max: 96, help: (c.track_thickness ?? th) < 6 ? t('look-editor.mc-slider-look-editor.the-touch-area-stays-at-least-40-px') : undefined }))}
          ${this._when('track_radius', this._num('track_radius', t('look-editor.mc-slider-look-editor.track-corners-px'), { placeholder: style === 'pill' ? 999 : style === 'big-fill' ? 20 : t('look-editor.mc-slider-look-editor.auto-2'), min: 0, max: 48 }))}
        </div>
        ${this._when('track_radius', html`<p class="help">${t("look-editor.mc-slider-look-editor.the-module-s-own-corners-are-in-the")}</p>`)}
        <div class="two">
          ${this._when('segments', this._num('segments', t('look-editor.mc-slider-look-editor.segments'), { placeholder: t('look-editor.mc-slider-look-editor.auto-2'), min: 2, max: 20, disabled: style !== 'segmented', help: style !== 'segmented' ? t('look-editor.mc-slider-look-editor.used-by-the-segmented-track-style') : undefined }))}
          ${this._when('segment_gap', this._num('segment_gap', t('look-editor.mc-slider-look-editor.gap-px'), { placeholder: SLIDER_LOOK_DEFAULTS.segment_gap, min: 1, max: 8, disabled: style !== 'segmented' }))}
        </div>
        ${style === 'glass' ? this._when('glass_blur', this._switch('glass_blur', t('look-editor.mc-slider-look-editor.blur-behind'), !!c.glass_blur, { help: t('look-editor.mc-slider-look-editor.blurs-what-is-behind-the-track-off-gives') })) : nothing}
        ${style === 'big-fill'
          ? html`
              ${this._when('show_icon', this._switch('show_icon', t('look-editor.mc-slider-look-editor.entity-icon'), c.show_icon !== false, { write: (v) => ({ show_icon: v ? undefined : false }) }))}
              ${c.show_icon !== false ? this._when('icon', this._icon('icon', t('look-editor.mc-slider-look-editor.icon'))) : nothing}
              ${this._when('icon_position', html`<div class="field">
                <div class="field-head"><span class="lbl">${t('look-editor.mc-slider-look-editor.icon-position')}</span></div>
                ${seg({
                  role: 'radiogroup',
                  label: t('look-editor.mc-slider-look-editor.icon-position'),
                  full: true,
                  items: [
                    { value: 'start', label: t('look-editor.mc-slider-look-editor.start') },
                    { value: 'center', label: t('look-editor.mc-slider-look-editor.centre'), disabledReason: vertical ? undefined : t('look-editor.mc-slider-look-editor.centre-needs-a-vertical-slider') },
                  ],
                  value: c.icon_position ?? 'start',
                  onChange: (v) => this._set({ icon_position: v === 'start' ? undefined : v }),
                })}
                ${vertical ? nothing : html`<p class="help">${t('look-editor.mc-slider-look-editor.centre-needs-a-vertical-slider')}</p>`}
              </div>`)}
            `
          : nothing}
        ${this._when('live', this._switch('live', t('look-editor.mc-slider-look-editor.update-while-dragging'), !!c.live, { help: t('look-editor.mc-slider-look-editor.sends-at-most-4-changes-a-second-the') }))}
      `,
    );
  }

  private _thumbSection(): TemplateResult | typeof nothing {
    const c = this._c;
    const thumb = c.thumb ?? 'line';
    const shaped = thumb === 'circle' || thumb === 'pill' || thumb === 'square';
    const size = (SLIDER_LOOK_DEFAULTS.thumb_size as Record<string, number>)[thumb];
    const items = (['line', 'circle', 'pill', 'square', 'none'] as SliderThumb[]).map((v) => ({ value: v, label: this._thumbLabel(v) }));
    return this._section(
      'thumb',
      t('look-editor.mc-slider-look-editor.handle'),
      this._thumbLabel(thumb),
      html`
        ${this._when('thumb', html`${seg({
          role: 'radiogroup',
          label: t('look-editor.mc-slider-look-editor.handle'),
          full: true,
          items,
          value: thumb,
          onChange: (v) => {
            const { patch, movedValue } = thumbPatch(this._c, v);
            this._set(patch);
            if (movedValue) this._toast(t('look-editor.mc-slider-look-editor.value-shown-beside-the-slider-because'), false);
          },
        })}
        ${thumb === 'none' ? html`<p class="help">${t('look-editor.mc-slider-look-editor.the-track-still-moves-and-can-be-used')}</p>` : nothing}`)}
        ${levelUnreadable(c) ? notice({ tone: 'warn', text: t('look-editor.mc-slider-look-editor.with-no-handle-and-no-value-shown-the') }) : nothing}
        ${shaped
          ? html`
              ${this._when('thumb_size', this._num('thumb_size', t('look-editor.mc-slider-look-editor.size-px'), { placeholder: size, min: 4, max: 64, help: (c.thumb_size ?? size) < 24 ? t('look-editor.mc-slider-look-editor.the-touch-area-stays-at-least-40-px') : thumb === 'pill' ? t('look-editor.mc-slider-look-editor.the-long-side-the-short-side-is-0-57') : undefined }))}
              <div class="two">
                ${this._when('thumb_border', this._num('thumb_border', t('look-editor.mc-slider-look-editor.border-px'), { placeholder: 0, min: 0, max: 6 }))}
                ${this._when('thumb_glow', this._num('thumb_glow', t('look-editor.mc-slider-look-editor.glow-px'), { placeholder: 0, min: 0, max: 30 }))}
              </div>
              ${this._when('thumb_border_color', this._color('thumb_border_color', t('look-editor.mc-slider-look-editor.border-colour')))} ${this._when('thumb_icon', this._icon('thumb_icon', t('look-editor.mc-slider-look-editor.icon')))}
            `
          : nothing}
      `,
    );
  }

  private _valueSection(): TemplateResult | typeof nothing {
    const c = this._c;
    const pos = valuePosition(c);
    const options = (['beside', 'bubble', 'track', 'hidden'] as ValuePosition[]).map((v) => ({ value: v, label: this._positionLabel(v) }));
    return this._section(
      'value',
      t('look-editor.mc-slider-look-editor.value-display'),
      this._positionLabel(pos),
      html`
        ${this._when(['show_value', 'value_position'], html`${field({
          id: 'sl-where',
          label: t('look-editor.mc-slider-look-editor.where'),
          control: this._select(
            'sl-where',
            pos,
            options,
            (v, el) => {
              const next = v as ValuePosition;
              if (hiddenRefused(this._c, next)) {
                this._refused = true;
                el.value = pos; // the select shows the real state again
                return;
              }
              this._set(positionPatch(next));
            },
            'sl-where-help',
          ),
        })}
        <p class="help" id="sl-where-help">${t('look-editor.mc-slider-look-editor.hidden-is-the-same-as-turning-show-value')} ${t('look-editor.mc-slider-look-editor.touch-screens-have-no-hover-so-the-value')}</p>
        ${this._refused ? html`<p class="help error" role="status">${t('look-editor.mc-slider-look-editor.hidden-needs-a-handle')}</p>` : nothing}`)}
        ${this._when('ticks', this._switch('ticks', t('look-editor.mc-slider-look-editor.ticks'), !!c.ticks))}
        ${c.ticks ? this._when('tick_every', this._num('tick_every', t('look-editor.mc-slider-look-editor.tick-every'), { placeholder: t('look-editor.mc-slider-look-editor.auto-2'), min: 0, max: 100000, step: 0.1 })) : nothing}
        ${this._when('show_limits', this._switch('show_limits', t('look-editor.mc-slider-look-editor.min-and-max-labels'), !!c.show_limits))}
      `,
    );
  }

  private _shapeSection(): TemplateResult | typeof nothing {
    const c = this._c;
    return this._section(
      'shape',
      t('look-editor.mc-slider-look-editor.shape'),
      c.track_shape ?? t('look-editor.mc-slider-look-editor.none'),
      html`
        <mc-shape-editor
          .shape=${c.track_shape}
          .options=${c.track_shape_options}
          .label=${t('look-editor.mc-slider-look-editor.slider-shape')}
          .hass=${this.hass}
          .onChange=${(p: { shape?: string; shape_options?: unknown }) => this._set({ track_shape: p.shape === 'none' ? undefined : p.shape, track_shape_options: p.shape_options })}
        ></mc-shape-editor>
        <p class="help">${t('look-editor.mc-slider-look-editor.the-track-and-fill-follow-this-shape-the')}</p>
      `,
    );
  }

  private _setStops(stops: SliderStop[]): void {
    this._set({ stops: stops.length ? stops : undefined });
  }

  private _stopsSection(): TemplateResult | typeof nothing {
    const c = this._c;
    const stops = readStops(c);
    const { min, max, step } = this._range;
    const sorted = stops.every((s, i) => i === 0 || stops[i - 1].value <= s.value);
    return this._section(
      'stops',
      t('look-editor.mc-slider-look-editor.stops'),
      stops.length ? t('look-editor.mc-slider-look-editor.n-3', { n: stops.length }) : t('look-editor.mc-slider-look-editor.none'),
      html`
        ${this._when('snap', this._switch('snap', t('look-editor.mc-slider-look-editor.snap-to-stops'), !!c.snap))}
        ${this._when('stops', html`${stops.map((s, i) => {
          const bad = !stopInRange(s, min, max);
          const errId = `sl-stop-${i}-err`;
          return html`<div class="stop" role="group" aria-label=${t('look-editor.mc-slider-look-editor.stop-n', { n: i + 1 })}>
            <div class="field">
              <div class="field-head"><label for="sl-stop-${i}-v">${t('look-editor.mc-slider-look-editor.value')}</label></div>
              <input
                class="input"
                id="sl-stop-${i}-v"
                type="number"
                step="any"
                aria-invalid=${bad ? 'true' : 'false'}
                aria-describedby=${bad ? errId : nothing}
                .value=${Number.isFinite(s.value) ? String(s.value) : ''}
                @change=${(e: Event) => {
                  const n = Number((e.target as HTMLInputElement).value);
                  if (Number.isFinite(n)) this._setStops(stops.map((x, j) => (j === i ? { ...x, value: n } : x)));
                }}
              />
            </div>
            <div class="field">
              <div class="field-head"><label for="sl-stop-${i}-l">${t('look-editor.mc-slider-look-editor.label')}</label></div>
              <input
                class="input"
                id="sl-stop-${i}-l"
                type="text"
                .value=${s.label ?? ''}
                @change=${(e: Event) => {
                  const label = (e.target as HTMLInputElement).value;
                  this._setStops(stops.map((x, j) => (j === i ? { value: x.value, ...(label ? { label } : {}) } : x)));
                }}
              />
            </div>
            <button type="button" class="icon-btn" aria-label=${t('look-editor.mc-slider-look-editor.delete-stop-n', { n: i + 1 })} @click=${() => this._setStops(stops.filter((_x, j) => j !== i))}>
              <ha-icon icon="mdi:delete-outline"></ha-icon>
            </button>
            ${bad ? html`<p class="help error stop-err" id=${errId} role="alert">${t('look-editor.mc-slider-look-editor.stop-outside-the-range')}</p>` : nothing}
          </div>`;
        })}
        ${stops.length ? html`<p class="help">${t('look-editor.mc-slider-look-editor.n-characters-of-each-label-show-on-the', { n: STOP_LABEL_CHARS })}</p><p class="help">${t('look-editor.mc-slider-look-editor.jinja-templates-work-in-each-label-field', { example: '{{ states(entity) }}' })}</p>` : nothing}
        <div class="inline">
          <button type="button" class="btn secondary sm" ?disabled=${stops.length >= MAX_STOPS} @click=${() => this._setStops([...stops, { value: nextStopValue(stops, min, max, step) }])}>${t('look-editor.mc-slider-look-editor.add-stop')}</button>
          <button type="button" class="btn secondary sm" ?disabled=${sorted} @click=${() => this._setStops(sortStops(stops))}>${t('look-editor.mc-slider-look-editor.sort-by-value')}</button>
        </div>
        <div class="field">
          <div class="field-head"><label for="sl-evenly">${t('look-editor.mc-slider-look-editor.add-evenly')}</label></div>
          <div class="inline">
            <input class="input" id="sl-evenly" type="number" min="2" max=${MAX_STOPS} step="1" aria-describedby="sl-evenly-help" .value=${String(this._evenly)} @input=${(e: Event) => (this._evenly = Number((e.target as HTMLInputElement).value) || 3)} />
            <button type="button" class="btn secondary sm" @click=${() => this._setStops(evenStops(min, max, this._evenly))}>${t('look-editor.mc-slider-look-editor.apply')}</button>
          </div>
          <p class="help" id="sl-evenly-help">${t('look-editor.mc-slider-look-editor.replaces-the-stops-with-this-many-spread', { min, max })}</p>
        </div>
        ${stops.length >= MAX_STOPS ? html`<p class="help">${t('look-editor.mc-slider-look-editor.n-stops-is-the-most', { n: MAX_STOPS })}</p>` : nothing}`)}
      `,
    );
  }
}

/** Guarded define: called from install(), never at evaluation. */
export function defineSliderLookEditor(): void {
  if (!customElements.get(SLIDER_LOOK_EDITOR_TAG)) customElements.define(SLIDER_LOOK_EDITOR_TAG, SliderLookEditor);
}
