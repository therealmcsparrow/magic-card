import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { HomeAssistant, SliderModuleConfig } from '../../types';
import type { DrawingPart } from '../../contracts/slider-drawings';
import type { SavedSlider } from '../../contracts/mcu-library';
import { LOOK_UNDO_TOAST_MS, SLIDER_LOOK_EDITOR_TAG, type SliderLookEditorElement, type SliderPresetId } from '../../contracts/look-editor';
import { editorSystem } from '../../css/editor-stack';
import { kitNotice } from '../../ui-kit/css';
import { lazyChunks } from '../../utils/lazy-chunks';
import { notice } from '../../ui-kit/templates/status';
import { motionState, onMotionChange } from '../../utils/motion-gate';
import { t } from '../i18n';
import { lookListStyles, renderLookList, type LookListFold, type LookListSection, type LookListState } from './look-list';
import { SLIDER_PRESETS } from './presets';
import { getSlider } from './library';
import { hasParts } from '../../contracts/parts.needs';
import { applyPreset, changedCount, hasLookKeys, lookStatus, resetLook, resetToTemplate, withKeys } from './logic';
import { MySliders, mySlidersStyles } from './my-sliders';
import { LABELS, ownDrawing, ownDrawingStyles, withoutDrawing } from './own-drawings';
import { applySaved, keptColours, refusedDrawings } from './saved';

// <mc-slider-look-editor> (contract look-editor 1.0.0): the Look block of the slider editor.
// Every change is one `onChange` with the whole next config. The settings are the shared list of look-list.ts; this
// element adds the status bar, Undo, Reset look, My sliders, the drawings of the card, the notices and the toast.

type Bag = Record<string, unknown>;
type Section = 'track' | 'thumb' | 'value' | 'shape' | 'stops' | 'animations';
const SECTIONS: readonly LookListSection[] = ['presets', 'fill', 'handle', 'value', 'shape', 'stops', 'animations'];
/** The name the host keeps for each folding section. */
const SECTION_KEYS: Record<LookListFold, Section> = { fill: 'track', handle: 'thumb', value: 'value', shape: 'shape', stops: 'stops', animations: 'animations' };

export class SliderLookEditor extends LitElement implements SliderLookEditorElement {
  static styles = [
    editorSystem,
    kitNotice,
    lookListStyles,
    mySlidersStyles,
    ownDrawingStyles,
    css`
      :host {
        display: block;
        min-inline-size: 0;
      }
      .bar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        justify-content: space-between;
      }
      .bar .status {
        flex: 1 1 12em;
      }
      .bar .btns {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .notices {
        display: grid;
        gap: 12px;
      }
    `,
  ];

  @property({ attribute: false }) config: SliderModuleConfig = { type: 'slider' } as SliderModuleConfig;
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ attribute: false }) template?: string;
  /** The same slider in the linked template: a setting that differs from it can go back. */
  @property({ attribute: false }) templateModule?: SliderModuleConfig;
  /** The entity the slider controls (the host resolves a template or source entity); falls back to config.entity. */
  @property({ attribute: false }) entity?: string;
  @property({ attribute: false }) open: ReadonlySet<string> = new Set();
  @property({ attribute: false }) onToggle?: (section: string) => void;
  @property({ attribute: false }) undo?: SliderModuleConfig;
  @property({ attribute: false }) onUndoChange?: (snapshot: SliderModuleConfig | undefined) => void;
  @property({ attribute: false }) onChange?: (next: SliderModuleConfig) => void;

  /** Sections opened here when the host passes no onToggle (a bare mount). */
  private _own = new Set<string>();
  private _unwatchMotion?: () => void;

  connectedCallback(): void {
    super.connectedCallback();
    // the reduced motion note goes once the system allows motion again
    this._unwatchMotion = onMotionChange((s) => {
      if (!s.reduced) this._rm = false;
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._step();
    this._unwatchMotion?.();
    this._unwatchMotion = undefined;
  }

  /** The user closed Track and fill, which is open by itself while a look key is set. */
  @state() private _trackClosed = false;
  /** What the Undo button says, per config it brings back; without an entry it has a general text. */
  private _undoLabels = new WeakMap<SliderModuleConfig, string>();
  /** The last config sent, until the host hands one back: the Undo of a change that follows at once goes back to it. */
  private _sent?: SliderModuleConfig;
  @state() private _rm = false;
  /** The drawings that the last saved slider had and this slider did not get, until the next step. */
  @state() private _refused?: { module?: string; parts: DrawingPart[] };
  private _list: LookListState = { update: () => this.requestUpdate() };
  private _mine = new MySliders(this, (id, name) => void this._applySaved(id, name));
  /** Goes up with every change here: a saved slider that arrives after a later one is dropped. */
  private _picking = 0;
  /** The Remove button that had the focus is gone: Undo takes it over once the host has handed the snapshot back. */
  private _toUndo = false;
  /** Undo was used: once the host has answered, the focus goes to the Undo that is left, or stays in the group. */
  private _undone = false;

  private _step(): number {
    this._toUndo = false;
    this._undone = false;
    this._refused = undefined;
    return ++this._picking;
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has('config')) this._sent = undefined;
  }

  protected updated(changed: PropertyValues): void {
    if (this._undone && changed.has('undo')) {
      this._undone = false;
      const reset = this.renderRoot.querySelector<HTMLButtonElement>('[data-role=reset]');
      // Reset look is disabled when the undo left no look keys: the preset chips are the next place
      const chip = this.renderRoot.querySelector('mc-ui-chip-group')?.shadowRoot?.querySelector<HTMLElement>('[tabindex="0"]');
      (this.renderRoot.querySelector<HTMLElement>('[data-role=undo]') ?? (reset && !reset.disabled ? reset : chip))?.focus();
    }
    if (!this._toUndo) return;
    const undo = this.renderRoot.querySelector<HTMLElement>('[data-role=undo]');
    undo?.focus({ preventScroll: true });
    // the new config is there and Undo is not: it does not come any more
    if (undo || changed.has('config')) this._toUndo = false;
  }

  // ── state helpers ──

  private get _c(): SliderModuleConfig {
    return this.config;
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
    this._step();
    this._rm = false;
    if (this.undo) this.onUndoChange?.(undefined);
    this._send(next);
  }

  private _send(next: SliderModuleConfig): void {
    this._sent = next;
    this.onChange?.(next);
  }

  /** One change that can be undone on its own; `label` is what the Undo button says. */
  private _change(prev: SliderModuleConfig, next: SliderModuleConfig, label = ''): void {
    this._undoLabels.set(this._sent ?? prev, label);
    this.onUndoChange?.(prev);
    this._send(next);
  }

  private _toast(text: string, undoable: boolean): void {
    const el = this.renderRoot.querySelector('mc-ui-toast') as (HTMLElement & { show?: (o: unknown) => void }) | null;
    el?.show?.({ text, action: undoable ? { id: 'undo', label: t('look-editor.mc-slider-look-editor.undo') } : undefined, duration: LOOK_UNDO_TOAST_MS });
  }

  /** The card draws the look with the slider-look chunk: when it cannot load, say so here (the settings are saved, the card keeps the standard slider). */
  private _watchChunk(): void {
    void lazyChunks['slider-look'].load().then(() => this.requestUpdate());
  }

  private _applyPreset(id: SliderPresetId): void {
    const p = SLIDER_PRESETS.find((x) => x.id === id);
    if (!p) return;
    this._step();
    const prev = this._c;
    const next = applyPreset(prev, p.id);
    const n = changedCount(prev, next);
    const name = t(p.label);
    this._rm = motionState().reduced;
    if (!n) {
      this._toast(t('look-editor.mc-slider-look-editor.name-look-is-already-applied', { name }), false);
      return;
    }
    this._change(prev, next, t('look-editor.mc-slider-look-editor.undo-name-look', { name }));
    this._watchChunk();
    this._toast(t('look-editor.mc-slider-look-editor.name-look-applied-count', { name, count: n }), true);
  }

  /** The saved slider is asked for anew, so what is applied is what is stored now. */
  private async _applySaved(id: string, name: string): Promise<void> {
    const turn = this._step();
    const { template } = this;
    const module = this._c.id;
    let s: SavedSlider | undefined;
    let failed = false;
    try {
      s = await getSlider(this.hass, id);
    } catch {
      failed = true;
    }
    if (turn !== this._picking || this._c.id !== module || this.template !== template) return;
    if (!s) {
      this._toast(failed ? t('look-editor.my-sliders.could-not-open-name', { name }) : t('look-editor.my-sliders.name-is-no-longer-in-utils', { name }), false);
      if (!failed) this._mine.load();
      return;
    }
    const prev = this._c;
    const next = applySaved(prev, s);
    this._list.refused = false;
    this._refused = { module, parts: refusedDrawings(s) };
    this._rm = motionState().reduced;
    if (!changedCount(prev, next) && (prev.show_value ?? true) === (next.show_value ?? true) && !!prev.use_entity_color === !!next.use_entity_color) {
      this._toast(t('look-editor.my-sliders.name-is-already-applied', { name }), false);
      return;
    }
    this._change(prev, next);
    this._watchChunk();
    this._toast(keptColours(next, s) ? t('look-editor.my-sliders.name-applied-own-colours-kept', { name }) : t('look-editor.my-sliders.name-applied', { name }), true);
  }

  private _removeDrawing(part: DrawingPart): void {
    const prev = this._c;
    this._step();
    this._rm = false;
    this._toUndo = true;
    this._change(prev, withKeys(prev, { drawings: withoutDrawing(prev, part) }));
    this._toast(t('look-editor.own-drawings.drawing-removed'), true);
  }

  /** Reset to template for one setting; nothing while the setting follows the template. */
  private _toTemplate(keys: readonly string[], label: string): TemplateResult | typeof nothing {
    const next = resetToTemplate(this._c, this.templateModule, keys);
    if (!next) return nothing;
    return html`<button
      type="button"
      class="btn btn-text btn-sm to-template"
      aria-label=${t('look-editor.mc-slider-look-editor.reset-to-template-label', { label })}
      @click=${() => {
        const prev = this._c;
        this._step();
        this._list.refused = false;
        this._rm = false;
        this._toUndo = true;
        this._change(prev, next, t('look-editor.mc-slider-look-editor.undo-reset'));
        this._toast(t('look-editor.mc-slider-look-editor.label-reset-to-the-template', { label }), true);
      }}
    ><ha-icon icon="mdi:backup-restore"></ha-icon>${t('look-editor.mc-slider-look-editor.reset-to-template')}</button>`;
  }

  private _reset(): void {
    const prev = this._c;
    const next = resetLook(prev);
    const n = changedCount(prev, next);
    if (!n) return;
    this._step();
    this._rm = false;
    this._change(prev, next, t('look-editor.mc-slider-look-editor.undo-reset'));
    this._toast(t('look-editor.mc-slider-look-editor.look-reset-count', { count: n }), true);
  }

  private _undo(): void {
    const snap = this.undo;
    if (!snap) return;
    this._step();
    this._rm = false;
    this._undone = true;
    this.onUndoChange?.(undefined);
    this._send(snap);
    this._toast(t('look-editor.mc-slider-look-editor.look-change-undone'), false);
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

  private _notices(): TemplateResult | typeof nothing {
    const failed = lazyChunks['slider-look'].failed();
    const { drawings } = this._c;
    const refused = this._refused?.module === this._c.id ? (this._refused?.parts ?? []).filter((p) => !drawings?.[p]) : [];
    if (!failed && !this._rm && !refused.length) return nothing;
    return html`<div class="notices" data-section="notices">
      ${failed ? notice({ tone: 'warn', text: t('look-editor.mc-slider-look-editor.the-slider-look-could-not-be-loaded-so') }) : nothing}
      ${refused.length
        ? html`<div class="notices" data-role="refused">${refused.map((p) => notice({ tone: 'warn', text: [LABELS[p](), t('look-editor.own-drawings.this-drawing-cannot-be-shown')] }))}</div>`
        : nothing}
      ${this._rm ? notice({ tone: 'info', text: this._rmText() }) : nothing}
    </div>`;
  }

  protected render(): TemplateResult {
    const c = this._c;
    return html`<div class="look">
      <div class="bar" data-section="status">
        <p class="help status" id="sl-status">${this._status()}</p>
        <div class="btns">
          ${this.undo ? html`<button type="button" class="btn btn-secondary btn-sm" data-role="undo" @click=${() => this._undo()}>${this._undoLabels.get(this.undo) || t('look-editor.mc-slider-look-editor.undo-look-change')}</button>` : nothing}
          <button type="button" class="btn btn-secondary btn-sm" data-role="reset" ?disabled=${!hasLookKeys(c) && !hasParts(c)} @click=${() => this._reset()}>${t('look-editor.mc-slider-look-editor.reset-look')}</button>
        </div>
      </div>
      ${renderLookList({
        config: c,
        hass: this.hass,
        entity: this.entity,
        sections: SECTIONS,
        notices: html`${this._mine.render()}${this._notices()}`,
        drawing: (part) => ownDrawing(c, part, () => this._removeDrawing(part)),
        reset: (keys, label) => this._toTemplate(keys, label),
        state: this._list,
        change: (patch) => this._set(patch),
        pickPreset: (id) => this._applyPreset(id),
        isOpen: (name) => this._isOpen(SECTION_KEYS[name]),
        onToggle: (name, open) => this._toggleSection(SECTION_KEYS[name], open),
        say: (text) => this._toast(text, false),
      })}
      <mc-ui-toast .offset=${88} .dismissLabel=${t('look-editor.mc-slider-look-editor.close')} @mc-toast-action=${(e: CustomEvent<{ id: string }>) => e.detail.id === 'undo' && this._undo()}></mc-ui-toast>
    </div>`;
  }
}

/** Guarded define: called from install(), never at evaluation. */
export function defineSliderLookEditor(): void {
  if (!customElements.get(SLIDER_LOOK_EDITOR_TAG)) customElements.define(SLIDER_LOOK_EDITOR_TAG, SliderLookEditor);
}
