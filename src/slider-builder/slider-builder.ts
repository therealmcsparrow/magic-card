import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { LocaleHassLike } from '../contracts/i18n';
import { LOOK_UNDO_TOAST_MS, type SliderPresetId } from '../contracts/look-editor';
import type { SavedSlider } from '../contracts/mcu-library';
import {
  SLIDER_BUILDER_CONTRACT_REVISION,
  SLIDER_CLOSE_EVENT,
  SLIDER_SAVED_EVENT,
  type SliderBuilderBackend,
  type SliderBuilderElement,
  type SliderSavedDetail,
} from '../contracts/slider-builder';
import type { DrawingPart } from '../contracts/slider-drawings';
import type { StudioFrameStrings, UiToastElement, UiWindowElement } from '../contracts/ui-kit';
import { editorSystem } from '../css/editor-stack';
import { pickColour, shownColour } from '../editor/entity-colour-field';
import { setI18nLocale } from '../i18n/runtime';
import { FrameShell } from '../look-editor/frame-shell';
import { t as look } from '../look-editor/i18n';
import { applyPreset, changedCount, patchTo, withKeys } from '../look-editor/slider/logic';
import { lookListStyles, renderLookList, type LookListFold, type LookListSection, type LookListState } from '../look-editor/slider/look-list';
import { SLIDER_PRESETS } from '../look-editor/slider/presets';
import { applySaved, refusedDrawings, toSaved } from '../look-editor/slider/saved';
import type { SliderModuleConfig } from '../types';
import { kitButtonExtras, kitNotice, kitTopbar } from '../ui-kit/css';
import { loadStudioFonts } from '../ui-kit/fonts/load-lazy';
import { glyph as kitGlyph } from '../ui-kit/glyphs';
import { seg } from '../ui-kit/templates/choice';
import { field } from '../ui-kit/templates/field';
import { notice } from '../ui-kit/templates/status';
import { isOlderUtils } from '../utils/older-utils';
import { DRAWING_NAMES, DrawingFields, drawingFieldStyles } from './drawing-field';
import { locale, t } from './i18n';
import { TEST_ENTITY, testHass } from './preview';
import { sliderBuilderStyles } from './styles';

// <magic-card-slider-builder> (contract slider-builder 1.0.0): the full-screen editor of a saved slider. It holds one
// look, without an entity, and only ever talks to its backend.

type Bag = Record<string, unknown>;

/** One step of the history. Never changed, only replaced. */
interface Work {
  readonly name: string;
  readonly config: SliderModuleConfig;
}

const NAME_MAX_CHARS = 80;
const HISTORY_MAX = 100;
/** Edits of the same field this close together are one step back. */
const SAME_EDIT_MS = 1000;

const EMPTY: Work = { name: '', config: { type: 'slider' } as SliderModuleConfig };
/** What counts as a difference: the settings, not the order they were made in. The order of a list does count. */
const print = (w: Work): string =>
  JSON.stringify([w.name.trim(), w.config], (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );
/** A number, an icon, a colour of one's own and the opacity of the entity's colour are typed or dragged; every other value is one choice from a few. */
const isContinuous = (key: string, v: unknown): boolean => typeof v === 'number' || (typeof v === 'string' && /color|icon$/.test(key) && !/^entity(?:\.\w+)?$/.test(v));

/** The one field that differs between two lists of animations when it is typed or dragged, as a name for the history. */
function typedField(before: unknown, after: unknown): string {
  if (!Array.isArray(before) || !Array.isArray(after) || before.length !== after.length) return '';
  const changed = after.flatMap((a: Bag, i) => {
    const b = before[i] as Bag;
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => ({ name: `slider_animations.${i}.${k}`, key: k, value: a[k] }));
  });
  const [one] = changed;
  return changed.length === 1 && (isContinuous(one.key, one.value) || /^(?:duration|delay|state)$/.test(one.key)) ? one.name : '';
}

const TOGGLE_ICONS = { drawer: kitGlyph('tuneVariant', 18) };

/** The settings and drawings in each section, for Modified only. */
const KEYS: Record<Exclude<LookListSection, 'stops' | 'presets'> | 'colours', readonly string[]> = {
  colours: ['slider_color', 'track_color', 'use_entity_color'],
  fill: ['track_style', 'track_thickness', 'track_radius', 'segments', 'segment_gap', 'glass_blur', 'fill_mode', 'slider_color_to', 'show_icon', 'icon', 'icon_position'],
  handle: ['thumb', 'thumb_size', 'thumb_border', 'thumb_border_color', 'thumb_glow', 'thumb_icon'],
  value: ['value_position', 'show_value', 'ticks', 'show_limits'],
  shape: ['track_shape', 'track_shape_options'],
  animations: ['slider_animations'],
};
const PARTS: Partial<Record<string, readonly DrawingPart[]>> = { fill: ['track', 'fill'], handle: ['handle'] };

/** The names of the settings that can be left out of a saved slider. */
function settingName(path: string): string {
  if (path.endsWith('.trigger_entity')) return t('slider-builder.slider-builder.play-entity');
  switch (path.split('.')[0]) {
    case 'slider_color':
      return look('look-editor.mc-slider-look-editor.slider-colour');
    case 'slider_color_to':
      return look('look-editor.mc-slider-look-editor.end-colour');
    case 'track_color':
      return t('slider-builder.slider-builder.track-colour');
    case 'thumb_border_color':
      return look('look-editor.mc-slider-look-editor.border-colour');
    case 'icon':
      return look('look-editor.mc-slider-look-editor.icon');
    case 'thumb_icon':
      return t('slider-builder.slider-builder.handle-icon');
    case 'track_shape':
    case 'track_shape_options':
      return look('look-editor.mc-slider-look-editor.shape');
    case 'slider_animations':
      return look('look-editor.mc-slider-look-editor.background-animations');
    default:
      return path;
  }
}

interface Problem {
  text: string;
  /** The slider on the other side changed or is gone, so this work can only go on as a new one. */
  copy: boolean;
}

/** Why a save failed, from the code of the library or the problem the card's own library calls report. */
function problemOf(e: unknown): Problem {
  const { code, problem } = (e ?? {}) as { code?: unknown; problem?: unknown };
  switch (isOlderUtils(e) ? 'unsupported' : (code ?? problem)) {
    case 'conflict':
      return { text: t('slider-builder.slider-builder.conflict'), copy: true };
    case 'not_found':
      return { text: t('slider-builder.slider-builder.deleted'), copy: true };
    case 'library_full':
    case 'full':
      return { text: t('slider-builder.slider-builder.library-full'), copy: false };
    case 'invalid_format':
    case 'invalid':
      return { text: t('slider-builder.slider-builder.not-accepted'), copy: false };
    case 'unauthorized':
    case 'readonly':
      return { text: t('slider-builder.slider-builder.only-an-administrator'), copy: false };
    case 'not_loaded':
    case 'missing':
      return { text: t('slider-builder.slider-builder.not-running'), copy: false };
    case 'unsupported':
      return { text: t('slider-builder.slider-builder.needs-newer-utils'), copy: false };
    default:
      return { text: t('slider-builder.slider-builder.could-not-save'), copy: false };
  }
}

/** Whether the key press belongs to a text field, which has an Undo of its own. */
const inTextField = (e: Event): boolean => {
  const el = e.composedPath()[0] as HTMLElement | undefined;
  return !!el?.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, [contenteditable]');
};

function deepActive(): HTMLElement | null {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a && a !== document.body ? (a as HTMLElement) : null;
}

export class MagicCardSliderBuilder extends LitElement implements SliderBuilderElement {
  static contractRevision = SLIDER_BUILDER_CONTRACT_REVISION;
  static styles = [editorSystem, kitButtonExtras, kitNotice, kitTopbar, lookListStyles, drawingFieldStyles, sliderBuilderStyles];

  @property({ attribute: false }) hass?: unknown;
  @property({ attribute: false }) slider?: SavedSlider;
  @property({ attribute: false }) backend?: SliderBuilderBackend;

  @state() private _work: Work = EMPTY;
  @state() private _vertical = false;
  /** The preview's own light or dark; until chosen it follows Home Assistant. */
  @state() private _dark?: boolean;
  @state() private _saving = false;
  @state() private _problem?: Problem;
  /** The settings the last save left out, by name. */
  @state() private _leftOut: string[] = [];
  @state() private _nameMissing = false;
  @state() private _fields: 'loading' | 'ready' | 'failed' = 'loading';
  @state() private _announce = '';

  private _past: Work[] = [];
  private _future: Work[] = [];
  private _last = { key: '', at: 0 };
  /** The message on screen offers Undo for the last step. */
  private _undoOffered = false;
  /** The stored slider this work goes on from. */
  private _base?: SavedSlider;
  /** The parts whose stored drawing cannot be used: a save goes without it. */
  private _refused: DrawingPart[] = [];
  private _stored = print(EMPTY);
  private _open = new Set<LookListFold>(['fill']);
  private readonly _shell = new FrameShell(this);
  private readonly _listState: LookListState = { update: () => this.requestUpdate() };
  private readonly _drawings = new DrawingFields(this, {
    drawings: () => this._work.config.drawings,
    setDrawings: (drawings) => this._change({ drawings }),
    pickImage: () => (this.backend?.pickImage ? () => this.backend!.pickImage() : undefined),
  });

  connectedCallback(): void {
    super.connectedCallback();
    void loadStudioFonts();
    void this._loadFields();
    this.addEventListener('keydown', this._onKey);
    window.addEventListener('beforeunload', this._beforeUnload);
  }

  disconnectedCallback(): void {
    this.removeEventListener('keydown', this._onKey);
    window.removeEventListener('beforeunload', this._beforeUnload);
    super.disconnectedCallback();
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has('hass')) {
      setI18nLocale(this.hass as LocaleHassLike | undefined);
      // the colour, icon and shape fields run on magic-card.js's own copy of the texts
      window.MagicCard?.setLocale?.(this.hass as LocaleHassLike | undefined);
    }
    // the editor's language for a screen reader: the inherited one is the page's
    if (this.lang !== locale()) this.lang = locale();
    if (changed.has('slider')) this._openSlider(this.slider);
  }

  protected async firstUpdated(): Promise<void> {
    // the title has no box, so takes no focus, until the frame has drawn its slots
    await (this.renderRoot.querySelector('mc-ui-studio-frame') as LitElement | null)?.updateComplete;
    // the page behind is covered: a keyboard and a screen reader start here
    if (!this.contains(document.activeElement)) this.renderRoot.querySelector<HTMLElement>('.studio-title')?.focus();
  }

  private async _loadFields(): Promise<void> {
    const title = '.studio-title';
    const again = this._moveFocus('[data-role=fields-failed]', title);
    this._fields = 'loading';
    let ok = false;
    try {
      ok = (await window.MagicCard?.loadEditor?.()) === true;
    } catch {
      // said in the page, with Try again
    }
    this._fields = ok ? 'ready' : 'failed';
    if (ok || !again) return;
    await this.updateComplete;
    this._moveFocus(title, '[data-role=fields-failed] button');
  }

  /** Before `from` leaves the page: the focus in it goes to `to`, so the keyboard stays in the builder. True when it did. */
  private _moveFocus(from: string, to: string): boolean {
    const root = this.renderRoot as ShadowRoot;
    const active = root?.activeElement;
    if (!active || !root.querySelector(from)?.contains(active)) return false;
    root.querySelector<HTMLElement>(to)?.focus();
    return true;
  }

  // ── the work ──

  private get _dirty(): boolean {
    return print(this._work) !== this._stored;
  }

  private readonly _beforeUnload = (e: BeforeUnloadEvent): void => {
    if (!this._dirty) return;
    e.preventDefault();
    e.returnValue = '';
  };

  private _openSlider(s: SavedSlider | undefined): void {
    if (this._saving || this._dirty) return;
    if (!s || typeof s !== 'object') s = undefined;
    if (s?.id === this._base?.id && s?.updated_at === this._base?.updated_at) return;
    this._closeUndoMessage();
    this._base = s;
    this._refused = refusedDrawings(s);
    this._work = s ? { name: typeof s.name === 'string' ? s.name.slice(0, NAME_MAX_CHARS) : '', config: applySaved(EMPTY.config, s) } : EMPTY;
    this._stored = print(this._work);
    this._past = [];
    this._future = [];
    this._last = { key: '', at: 0 };
    this._leftOut = [];
    this._problem = undefined;
    this._nameMissing = false;
    this._drawings.reset();
  }

  /** One step in the history. `field`: quick edits of the same field count as one. */
  private _step(next: Work, field = ''): void {
    if (print(next) === print(this._work)) return;
    this._closeUndoMessage();
    const now = Date.now();
    if (!field || field !== this._last.key || now - this._last.at > SAME_EDIT_MS) this._past = [...this._past, this._work].slice(-HISTORY_MAX);
    this._last = { key: field, at: now };
    this._future = [];
    this._work = next;
    this._leftOut = [];
  }

  private _change(patch: Bag): void {
    const keys = Object.keys(patch);
    const [key] = keys;
    const field =
      keys.length !== 1 ? '' : key === 'slider_animations' ? typedField(this._work.config.slider_animations, patch[key]) : isContinuous(key, patch[key]) ? key : '';
    this._step({ ...this._work, config: withKeys(this._work.config, patch) }, field);
  }

  private _rename(name: string): void {
    this._step({ ...this._work, name }, 'name');
    if (name.trim()) this._nameMissing = false;
  }

  private _go(back: boolean): void {
    const from = back ? this._past : this._future;
    const to = from[from.length - 1];
    if (!to) return;
    this._closeUndoMessage();
    if (back) {
      this._past = from.slice(0, -1);
      this._future = [...this._future, this._work];
    } else {
      this._future = from.slice(0, -1);
      this._past = [...this._past, this._work];
    }
    this._last = { key: '', at: 0 };
    this._work = to;
    this._leftOut = [];
    this._drawings.reset();
    this._say(back ? t('slider-builder.slider-builder.undone') : t('slider-builder.slider-builder.redone'));
  }

  /** Replaces the whole look, with Undo close by. */
  private _replaceLook(config: SliderModuleConfig, text: string): void {
    this._step({ ...this._work, config });
    this._drawings.reset();
    this._toast({ text, action: { id: 'undo', label: look('look-editor.mc-slider-look-editor.undo') }, duration: LOOK_UNDO_TOAST_MS });
  }

  private _pickPreset(id: SliderPresetId): void {
    const c = this._work.config;
    const next = applyPreset(c, id);
    const name = look(SLIDER_PRESETS.find((p) => p.id === id)!.label);
    if (!Object.keys(patchTo(c, next)).length) return this._say(look('look-editor.mc-slider-look-editor.name-look-is-already-applied', { name }));
    this._replaceLook(next, look('look-editor.mc-slider-look-editor.name-look-applied-count', { name, count: changedCount(c, next) }));
  }

  private _say(text: string): void {
    // the same words twice in a row are spoken again
    this._announce = this._announce === text ? `${text}\u00a0` : text;
  }

  private _toast(o: Parameters<UiToastElement['show']>[0]): void {
    this._undoOffered = !!o.action;
    this.renderRoot.querySelector<UiToastElement>('mc-ui-toast')?.show(o);
  }

  /** Its Undo is for the step it names, so it goes when another one follows. */
  private _closeUndoMessage(): void {
    if (!this._undoOffered) return;
    this._undoOffered = false;
    this._leaveMessage();
    this.renderRoot.querySelector<UiToastElement>('mc-ui-toast')?.close();
  }

  private readonly _leaveMessage = (): void => void this._moveFocus('mc-ui-toast', '[data-role=undo]');

  // ── Save and Close ──

  private async _save(copy = false): Promise<void> {
    if (this._saving) return;
    const sent = this._work;
    if (!sent.name.trim()) {
      this._nameMissing = true;
      await this.updateComplete;
      this.renderRoot.querySelector<HTMLElement>('[data-role=name]')?.focus();
      return;
    }
    const base = this._base;
    const name = copy ? t('slider-builder.slider-builder.name-copy', { name: sent.name.trim().slice(0, NAME_MAX_CHARS - 10) }) : sent.name;
    const dropped: string[] = [];
    const oldNames = new Set([...this._past, sent].map((w) => w.name));
    this._moveFocus('[data-role=problem]', '[data-role=save]');
    this._saving = true;
    this._problem = undefined;
    this._leftOut = [];
    this.renderRoot.querySelector<UiToastElement>('mc-ui-toast')?.close();
    // what is typed from here on is a step of its own
    this._last = { key: '', at: 0 };
    let slider: SavedSlider;
    try {
      const input = {
        ...(!copy && base ? { id: base.id } : {}),
        ...(base?.author === undefined ? {} : { author: base.author }),
        ...(base?.description === undefined ? {} : { description: base.description }),
        ...toSaved(sent.config, name, dropped),
      };
      slider = await this.backend!.save(input, copy ? undefined : base?.updated_at);
      if (typeof slider?.id !== 'string') throw new Error('no slider came back');
    } catch (e) {
      this._saving = false;
      this._problem = problemOf(e);
      return;
    }
    this._saving = false;
    this._base = slider;
    this._refused = refusedDrawings(slider);
    this._stored = print({ ...sent, name });
    if (copy) this._nameCopy(name, oldNames);
    // the question was about these changes
    if (!this._dirty && this._window()?.open) this._window()?.close('action');
    this._leftOut = [...new Set(dropped.map(settingName))];
    this._toast({ text: t('slider-builder.slider-builder.saved', { name: name.trim() }) });
    this.dispatchEvent(new CustomEvent<SliderSavedDetail>(SLIDER_SAVED_EVENT, { detail: { slider }, bubbles: true, composed: true }));
  }

  /** The copy keeps its name through Undo and Redo: the names from before belong to the other slider. */
  private _nameCopy(name: string, old: ReadonlySet<string>): void {
    const rename = (w: Work): Work => (old.has(w.name) ? { ...w, name } : w);
    this._work = rename(this._work);
    // a step that only changed the name is no step any more
    const steps = (all: Work[]): Work[] => all.map(rename).filter((w, i, list) => print(w) !== print(list[i + 1] ?? this._work));
    this._past = steps(this._past);
    this._future = steps(this._future);
  }

  private _window(): UiWindowElement | null {
    return this.renderRoot.querySelector<UiWindowElement>('mc-ui-window');
  }

  private _close(): void {
    if (!this._dirty) return this._leave();
    const w = this._window();
    if (!w) return;
    w.opener = deepActive() ?? undefined;
    w.show();
  }

  private _leave(): void {
    this.dispatchEvent(new CustomEvent(SLIDER_CLOSE_EVENT, { bubbles: true, composed: true }));
  }

  private readonly _onKey = (e: KeyboardEvent): void => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || this._window()?.open || inTextField(e)) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    e.preventDefault();
    this._go(key === 'z' && !e.shiftKey);
  };

  // ── render ──

  private _strings(): StudioFrameStrings {
    return {
      pin: look('look-editor.element.keep-inspector-open'),
      modifiedOnly: look('look-editor.element.modified-only'),
      noneModified: look('look-editor.element.none-modified'),
      close: look('look-editor.element.close-inspector'),
      drawer: look('look-editor.element.inspector'),
      zoom: look('look-editor.element.zoom'),
      drawerToggle: look('look-editor.element.settings'),
      previewPaused: look('look-editor.element.preview-paused'),
      previewLive: look('look-editor.element.preview-live'),
    };
  }

  private _barButton(role: string, label: string, icon: Parameters<typeof kitGlyph>[0], keys: string, on: boolean, click: () => void): TemplateResult {
    return html`<button type="button" class="bar-btn" data-role=${role} aria-label=${label} title=${label} aria-keyshortcuts=${keys || nothing} aria-disabled=${on ? nothing : 'true'} @click=${click}>${kitGlyph(icon)}</button>`;
  }

  private _bar(): TemplateResult {
    const { name } = this._work;
    return html`<header class="fr-bar" slot="top" aria-label=${t('slider-builder.slider-builder.slider-builder')}>
      <h1 class="studio-title" tabindex="-1">${t('slider-builder.slider-builder.slider-builder')}</h1>
      <div class="tname">
        <input
          class="input"
          data-role="name"
          type="text"
          autocomplete="off"
          maxlength=${NAME_MAX_CHARS}
          aria-label=${t('slider-builder.slider-builder.name')}
          placeholder=${t('slider-builder.slider-builder.name')}
          aria-invalid=${this._nameMissing ? 'true' : 'false'}
          aria-describedby=${this._nameMissing ? 'sb-name-error' : nothing}
          .value=${name}
          @input=${(e: Event) => this._rename((e.target as HTMLInputElement).value)}
        />
      </div>
      <div class="spacer"></div>
      <div class="grp">
        ${this._barButton('undo', look('look-editor.mc-slider-look-editor.undo'), 'undo', 'Control+Z', this._past.length > 0, () => this._go(true))}
        ${this._barButton('redo', t('slider-builder.slider-builder.redo'), 'redo', 'Control+Shift+Z', this._future.length > 0, () => this._go(false))}
        <button type="button" class="bar-btn is-primary" data-role="save" aria-disabled=${this._saving ? 'true' : nothing} @click=${() => void this._save()}>
          ${kitGlyph('save')}<span>${this._saving ? t('slider-builder.slider-builder.saving') : t('slider-builder.slider-builder.save')}</span>
        </button>
        ${this._barButton('close', look('look-editor.mc-slider-look-editor.close'), 'close', '', true, () => this._close())}
      </div>
    </header>`;
  }

  private _notices(): TemplateResult {
    const own = Object.values(this._work.config.drawings ?? {}).some((d) => d.colour !== 'slider');
    const p = this._problem;
    const refused = this._refused.filter((part) => !this._work.config.drawings?.[part]);
    return html`<div class="notices">
      ${this._nameMissing ? html`<div id="sb-name-error">${notice({ tone: 'error', text: t('slider-builder.slider-builder.needs-a-name') })}</div>` : nothing}
      ${p
        ? html`<div data-role="problem">
            ${notice({ tone: 'error', text: p.text })}
            ${p.copy ? html`<button type="button" class="btn btn-secondary btn-sm as-copy" data-role="copy" @click=${() => void this._save(true)}>${t('slider-builder.slider-builder.save-as-a-copy')}</button>` : nothing}
          </div>`
        : nothing}
      ${refused.length
        ? html`<div data-role="refused">
            ${refused.map((part) =>
              notice({ tone: 'warn', text: [DRAWING_NAMES[part](), `${look('look-editor.own-drawings.this-drawing-cannot-be-shown')} ${t('slider-builder.slider-builder.saving-removes-this-drawing')}`] }),
            )}
          </div>`
        : nothing}
      ${this._leftOut.length
        ? html`<div data-role="left-out">${notice({ tone: 'warn', text: t('slider-builder.slider-builder.left-out', { list: new Intl.ListFormat(locale(), { type: 'unit' }).format(this._leftOut) }) })}</div>`
        : nothing}
      ${this._fields === 'failed'
        ? html`<div data-role="fields-failed">
            ${notice({ tone: 'error', text: t('slider-builder.slider-builder.fields-did-not-load'), action: { label: t('slider-builder.slider-builder.try-again'), onClick: () => void this._loadFields() } })}
          </div>`
        : nothing}
      ${own ? html`<div data-role="contrast">${notice({ tone: 'info', text: t('slider-builder.slider-builder.contrast-is-not-checked') })}</div>` : nothing}
    </div>`;
  }

  private _stage(): TemplateResult {
    const dark = this._previewDark;
    return html`<div slot="stage" class="stage">
      ${this._notices()}
      <div class="switches">
        <div data-role="direction">
          ${seg({
            role: 'radiogroup',
            label: t('slider-builder.slider-builder.direction'),
            items: [
              { value: 'horizontal', label: t('slider-builder.slider-builder.horizontal') },
              { value: 'vertical', label: t('slider-builder.slider-builder.vertical') },
            ],
            value: this._vertical ? 'vertical' : 'horizontal',
            onChange: (v) => (this._vertical = v === 'vertical'),
          })}
        </div>
        <div data-role="mode">
          ${seg({
            role: 'radiogroup',
            label: t('slider-builder.slider-builder.light-or-dark'),
            items: [
              { value: 'light', label: t('slider-builder.slider-builder.light') },
              { value: 'dark', label: t('slider-builder.slider-builder.dark') },
            ],
            value: dark ? 'dark' : 'light',
            onChange: (v) => (this._dark = v === 'dark'),
          })}
        </div>
      </div>
      <mc-slider-builder-preview .config=${this._work.config} .hass=${this.hass} .dark=${dark} .vertical=${this._vertical}></mc-slider-builder-preview>
      <p class="help">${t('slider-builder.slider-builder.about-the-preview')}</p>
    </div>`;
  }

  private _colour(key: 'slider_color' | 'track_color', label: string): TemplateResult {
    const c = this._work.config;
    // the made-up light stands for the entity of the card that uses the slider
    const shown = shownColour({ ...c, entity: TEST_ENTITY } as SliderModuleConfig, key);
    const write = (value: string | undefined): void => this._change(patchTo(c, pickColour(c, key, value, false, TEST_ENTITY)));
    const light = testHass(this.hass, 60).states[TEST_ENTITY];
    return field({
      id: `sl-${key}`,
      label,
      onReset: shown === undefined ? undefined : () => write(undefined),
      resetLabel: look('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() }),
      control: html`<mc-color-picker
        id=${`sl-${key}`}
        .value=${shown ?? ''}
        .label=${label}
        .allowEntity=${true}
        .allowAttribute=${true}
        .entityColor=${'rgb(255, 170, 60)'}
        .entityAttributes=${light.attributes}
        @value-changed=${(e: CustomEvent<{ value: string }>) => write(e.detail.value || undefined)}
      ></mc-color-picker>`,
    });
  }

  private _shows(section: keyof typeof KEYS): boolean {
    const c = this._work.config as unknown as Bag;
    return !this._shell.modifiedOnly || KEYS[section].some((k) => c[k] !== undefined) || !!PARTS[section]?.some((p) => this._work.config.drawings?.[p]);
  }

  private _drawer(): TemplateResult {
    const all = !this._shell.modifiedOnly;
    const sections = (['fill', 'handle', 'value', 'shape', 'animations'] as const).filter((s) => this._shows(s));
    const colours = this._shows('colours');
    return html`<div slot="drawer" class="drawer">
      ${colours
        ? html`<section class="colours" data-section="colours" aria-labelledby="sb-colours">
            <h2 id="sb-colours">${t('slider-builder.slider-builder.colours')}</h2>
            ${this._colour('slider_color', look('look-editor.mc-slider-look-editor.slider-colour'))}
            ${this._colour('track_color', t('slider-builder.slider-builder.track-colour'))}
          </section>`
        : nothing}
      <div class="look">
        ${renderLookList({
          config: this._work.config,
          change: (patch) => this._change(patch),
          sections: all ? ['presets', ...sections] : sections,
          drawing: (part) => this._drawings.render(part),
          hass: testHass(this.hass, 60),
          entity: TEST_ENTITY,
          leaveOut: ['live', 'tick_every', 'trigger_entity'],
          pickPreset: (id) => this._pickPreset(id),
          notices: all
            ? html`<div>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-role="empty"
                  aria-disabled=${Object.keys(this._work.config).length > 1 ? nothing : 'true'}
                  @click=${() => Object.keys(this._work.config).length > 1 && this._replaceLook(EMPTY.config, t('slider-builder.slider-builder.all-settings-cleared'))}
                >
                  ${t('slider-builder.slider-builder.start-empty')}
                </button>
              </div>`
            : nothing,
          isOpen: (s) => this._open.has(s),
          onToggle: (s, open) => {
            if (open) this._open.add(s);
            else this._open.delete(s);
            this.requestUpdate();
          },
          say: (text) => this._say(text),
          state: this._listState,
        })}
      </div>
      ${!all && !colours && !sections.length ? html`<p class="help" role="status">${look('look-editor.element.none-modified')}</p>` : nothing}
    </div>`;
  }

  private get _previewDark(): boolean {
    return this._dark ?? this._hassDark;
  }

  private get _hassDark(): boolean {
    return !!(this.hass as { themes?: { darkMode?: boolean } } | undefined)?.themes?.darkMode;
  }

  private _askClose(): TemplateResult {
    return html`<mc-ui-window variant="alert" size="s" heading=${t('slider-builder.slider-builder.close-without-saving')} closeLabel=${look('look-editor.mc-slider-look-editor.close')}>
      <div class="dlg"><p>${t('slider-builder.slider-builder.your-changes-are-not-saved')}</p></div>
      <div slot="footer" class="foot">
        <button type="button" class="btn btn-secondary" data-role="keep" @click=${() => this._window()?.close('action')}>${t('slider-builder.slider-builder.keep-editing')}</button>
        <button
          type="button"
          class="btn btn-danger"
          data-role="discard"
          @click=${() => {
            this._window()?.close('action');
            this._leave();
          }}
        >
          ${t('slider-builder.slider-builder.discard-changes')}
        </button>
      </div>
    </mc-ui-window>`;
  }

  protected render(): TemplateResult {
    return html`<mc-ui-studio-frame
        studio="look-editor"
        fixed-drawer
        .scheme=${this._hassDark ? 'dark' : 'light'}
        .strings=${this._strings()}
        toggles
        .toggleIcons=${TOGGLE_ICONS}
        .selectionLabel=${t('slider-builder.slider-builder.slider')}
        @mc-frame-modified=${this._shell.onModified}
        @mc-frame-slide=${this._shell.onSlide}
      >
        ${this._bar()} ${this._drawer()} ${this._stage()}
      </mc-ui-studio-frame>
      <div class="sr-only" role="status" aria-live="polite">${this._announce}</div>
      <mc-ui-toast .offset=${88} .dismissLabel=${look('look-editor.element.dismiss')} @click=${this._leaveMessage} @mc-toast-action=${() => this._go(true)}></mc-ui-toast>
      ${this._askClose()}`;
  }
}
