import { LitElement, adoptStyles, html, nothing, supportsAdoptingStyleSheets, type CSSResult, type PropertyValues, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import {
  DESIGN_CLOSE_EVENT,
  DESIGN_SAVED_EVENT,
  DESIGN_STUDIO_CONTRACT_REVISION,
  type DesignModule,
  type DesignSavedDetail,
  type DesignStudioBackend,
  type DesignStudioElement,
  type StudioItem,
} from '../contracts/design-studio';
import type { LocaleHassLike } from '../contracts/i18n';
import { LOOK_UNDO_TOAST_MS } from '../contracts/look-editor';
import type { StudioFrameStrings, UiToastElement, UiWindowElement } from '../contracts/ui-kit';
import { editorSystem } from '../css/editor-stack';
import { setI18nLocale } from '../i18n/runtime';
import { FrameShell } from '../look-editor/frame-shell';
import { t as look } from '../look-editor/i18n';
import { kitButtonExtras, kitNotice, kitTopbar } from '../ui-kit/css';
import { loadStudioFonts } from '../ui-kit/fonts/load-lazy';
import { glyph as kitGlyph } from '../ui-kit/glyphs';
import { seg } from '../ui-kit/templates/choice';
import { notice } from '../ui-kit/templates/status';
import { isOlderUtils } from '../utils/older-utils';
import { locale, t } from './i18n';
import { hasPart, loadPart } from './loader';
import { withKeys, type Bag, type DesignConfig, type StudioHost, type StudioPart } from './plugin';
import { designStudioStyles } from './styles';

// <magic-card-design-studio> (contract design-studio 1.0.0): the full-screen editor of a saved design. It holds one look,
// without an entity, and only ever talks to its backend. What belongs to one module is in the part that is loaded for it.

/** One step of the history. Never changed, only replaced. */
interface Work {
  readonly name: string;
  readonly config: DesignConfig;
}

const NAME_MAX_CHARS = 80;
const HISTORY_MAX = 100;
/** Edits of the same field this close together are one step back. */
const SAME_EDIT_MS = 1000;

/** What the menu of the part listens to. */
const MENU_EVENTS = ['contextmenu', 'keydown', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click'];

const EMPTY: Work = { name: '', config: {} };
/** What counts as a difference: the settings, not the order they were made in. The order of a list does count. */
const print = (w: Work): string =>
  JSON.stringify([w.name.trim(), w.config], (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );
const TOGGLE_ICONS = { drawer: kitGlyph('tuneVariant', 18) };

interface Problem {
  text: string;
  /** The design on the other side changed or is gone, so this work can only go on as a new one. */
  copy: boolean;
}

/** Why a save failed, from the code of the library or the problem the card's own library calls report. */
function problemOf(e: unknown): Problem {
  const { code, problem } = (e ?? {}) as { code?: unknown; problem?: unknown };
  switch (isOlderUtils(e) ? 'unsupported' : (code ?? problem)) {
    case 'conflict':
      return { text: t('design-studio.studio.conflict'), copy: true };
    case 'not_found':
      return { text: t('design-studio.studio.deleted'), copy: true };
    case 'library_full':
    case 'full':
      return { text: t('design-studio.studio.library-full'), copy: false };
    case 'invalid_format':
    case 'invalid':
      return { text: t('design-studio.studio.not-accepted'), copy: false };
    case 'unauthorized':
    case 'readonly':
      return { text: t('design-studio.studio.only-an-administrator'), copy: false };
    case 'not_loaded':
    case 'missing':
      return { text: t('design-studio.studio.not-running'), copy: false };
    case 'unsupported':
      return { text: t('design-studio.studio.needs-newer-utils'), copy: false };
    default:
      return { text: t('design-studio.studio.could-not-save'), copy: false };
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

const SHARED_STYLES: CSSResult[] = [editorSystem, kitButtonExtras, kitNotice, kitTopbar].flat();

export class MagicCardDesignStudio extends LitElement implements DesignStudioElement {
  static contractRevision = DESIGN_STUDIO_CONTRACT_REVISION;
  static styles = [...SHARED_STYLES, designStudioStyles];

  @property({ attribute: false }) hass?: unknown;
  @property({ attribute: false }) module: DesignModule = 'slider';
  @property({ attribute: false }) item?: StudioItem;
  @property({ attribute: false }) backend?: DesignStudioBackend;

  @state() private _work: Work = EMPTY;
  /** The settings and preview of the module being designed. */
  @state() private _part?: StudioPart;
  @state() private _partState: 'loading' | 'ready' | 'failed' | 'unknown' = 'loading';
  /** The preview's own light or dark; until chosen it follows Home Assistant. */
  @state() private _dark?: boolean;
  @state() private _saving = false;
  @state() private _problem?: Problem;
  /** The settings the last save left out, by name. */
  @state() private _leftOut: string[] = [];
  /** Settings of the opened design that this version cannot use; saving takes them out. */
  @state() private _lost: string[] = [];
  @state() private _nameMissing = false;
  /** Failed loads in a row. After an update the file of an open page is gone, so from the second one only a reload helps. */
  private _partTries = 0;
  @state() private _fields: 'loading' | 'ready' | 'failed' = 'loading';
  @state() private _announce = '';

  private _past: Work[] = [];
  private _future: Work[] = [];
  private _last = { key: '', at: 0 };
  /** The message on screen offers Undo for the last step. */
  private _undoOffered = false;
  /** The module of `_part`: the one the work belongs to. */
  private _partModule?: DesignModule;
  /** The stored design this work goes on from. */
  private _base?: StudioItem;
  private _stored = print(EMPTY);
  private readonly _shell = new FrameShell(this);
  connectedCallback(): void {
    super.connectedCallback();
    void loadStudioFonts();
    void this._loadFields();
    this.addEventListener('keydown', this._onKey);
    for (const type of MENU_EVENTS) this.renderRoot.addEventListener(type, this._onMenu, true);
    window.addEventListener('beforeunload', this._beforeUnload);
  }

  disconnectedCallback(): void {
    this.removeEventListener('keydown', this._onKey);
    for (const type of MENU_EVENTS) this.renderRoot.removeEventListener(type, this._onMenu, true);
    this._part?.menu.close();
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
    if (changed.has('module') || changed.has('item')) this._openWanted();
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

  /** Opens the design that was set, once the part for its module is here. */
  private _openWanted(): void {
    if (this._saving || this._dirty) return;
    const module = this.module;
    if (this._part && this._partModule === module) return this._openItem();
    this._part?.menu.close();
    this._part = undefined;
    this._partModule = undefined;
    this._base = undefined;
    this._work = EMPTY;
    this._stored = print(EMPTY);
    this._forget();
    this._partTries = 0;
    if (hasPart(module)) void this._loadPart(module);
    else this._partState = 'unknown';
  }

  private async _loadPart(module: DesignModule): Promise<void> {
    const title = '.studio-title';
    const again = this._moveFocus('[data-role=part-failed]', title);
    this._partState = 'loading';
    try {
      const file = await loadPart(module);
      // another module was asked for in the meantime
      if (this.module !== module || this._part) return;
      this._addStyles(file.styles);
      this._part = file.create(this._host);
      this._partModule = module;
      this._partState = 'ready';
      this._openItem();
    } catch {
      if (this.module !== module) return;
      this._partTries++;
      this._partState = 'failed';
      if (!again) return;
      await this.updateComplete;
      this._moveFocus(title, '[data-role=part-failed] button');
    }
  }

  /** The styles of a part rank below the studio's own. */
  private _addStyles(styles: readonly CSSResult[]): void {
    const root = this.renderRoot as ShadowRoot;
    if (supportsAdoptingStyleSheets) return adoptStyles(root, [...SHARED_STYLES, ...styles, designStudioStyles]);
    adoptStyles(root, [...styles]);
  }

  private _openItem(): void {
    const part = this._part!;
    const s = this.item && typeof this.item === 'object' ? this.item : undefined;
    if (this._work !== EMPTY && s?.id === this._base?.id && s?.updated_at === this._base?.updated_at) return;
    this._closeUndoMessage();
    this._base = s;
    const dropped: string[] = [];
    this._work = { name: typeof s?.name === 'string' ? s.name.slice(0, NAME_MAX_CHARS) : '', config: part.open(s, dropped) };
    this._stored = print(this._work);
    this._forget();
    this._lost = [...new Set(dropped.map((path) => part.settingName(path)))];
    part.reset();
  }

  /** The history and the messages belong to the design before. */
  private _forget(): void {
    this._past = [];
    this._future = [];
    this._last = { key: '', at: 0 };
    this._leftOut = [];
    this._problem = undefined;
    this._nameMissing = false;
  }

  /** What the part sees of the studio. */
  private readonly _host: StudioHost = ((studio) => ({
    element: studio,
    get config() {
      return studio._work.config;
    },
    get hass() {
      return studio.hass;
    },
    get backend() {
      return studio.backend;
    },
    get dark() {
      return studio._previewDark;
    },
    get modifiedOnly() {
      return studio._shell.modifiedOnly;
    },
    change: (patch) => studio._change(patch),
    get canUndo() {
      return studio._past.length > 0;
    },
    get canRedo() {
      return studio._future.length > 0;
    },
    undo: () => studio._go(true),
    redo: () => studio._go(false),
    replace: (config, text) => studio._replaceLook(config, text),
    say: (text) => studio._say(text),
    update: () => studio.requestUpdate(),
  }))(this);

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
    const { config } = this._work;
    this._step({ ...this._work, config: withKeys(config, patch) }, this._part?.field(patch, config) ?? '');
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
    this._part?.reset();
    this._say(back ? t('design-studio.studio.undone') : t('design-studio.studio.redone'));
  }

  /** Replaces the whole look, with Undo close by. */
  private _replaceLook(config: DesignConfig, text: string): void {
    this._step({ ...this._work, config });
    this._part?.reset();
    this._toast({ text, action: { id: 'undo', label: look('look-editor.mc-slider-look-editor.undo') }, duration: LOOK_UNDO_TOAST_MS });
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
    const part = this._part;
    const module = this._partModule;
    if (this._saving || !part || !module) return;
    const sent = this._work;
    if (!sent.name.trim()) {
      this._nameMissing = true;
      await this.updateComplete;
      this.renderRoot.querySelector<HTMLElement>('[data-role=name]')?.focus();
      return;
    }
    const base = this._base;
    const name = copy ? t('design-studio.studio.name-copy', { name: sent.name.trim().slice(0, NAME_MAX_CHARS - 10) }) : sent.name;
    const dropped: string[] = [];
    const oldNames = new Set([...this._past, sent].map((w) => w.name));
    this._moveFocus('[data-role=problem]', '[data-role=save]');
    this._saving = true;
    this._problem = undefined;
    this._leftOut = [];
    this.renderRoot.querySelector<UiToastElement>('mc-ui-toast')?.close();
    // what is typed from here on is a step of its own
    this._last = { key: '', at: 0 };
    let item: StudioItem;
    try {
      const input = {
        ...(!copy && base ? { id: base.id } : {}),
        ...(base?.author === undefined ? {} : { author: base.author }),
        ...(base?.description === undefined ? {} : { description: base.description }),
        ...part.toInput(sent.config, name, dropped),
      };
      item = await this.backend!.save(module, input, copy ? undefined : base?.updated_at);
      if (typeof item?.id !== 'string') throw new Error('no design came back');
    } catch (e) {
      this._saving = false;
      this._problem = problemOf(e);
      return;
    }
    this._saving = false;
    this._base = item;
    part.stored(item);
    this._stored = print({ ...sent, name });
    if (copy) this._nameCopy(name, oldNames);
    // the question was about these changes
    if (!this._dirty && this._window()?.open) this._window()?.close('action');
    this._leftOut = [...new Set(dropped.map((path) => part.settingName(path)))];
    this._lost = [];
    this._toast({ text: t('design-studio.studio.saved', { name: name.trim() }) });
    this.dispatchEvent(new CustomEvent<DesignSavedDetail>(DESIGN_SAVED_EVENT, { detail: { module, item }, bubbles: true, composed: true }));
  }

  /** The copy keeps its name through Undo and Redo: the names from before belong to the other design. */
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
    this.dispatchEvent(new CustomEvent(DESIGN_CLOSE_EVENT, { bubbles: true, composed: true }));
  }

  private readonly _onMenu = (e: Event): void => {
    if (!this._window()?.open) this._part?.menu.handle(e);
  };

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
    return html`<header class="fr-bar" slot="top" aria-label=${t('design-studio.studio.design-studio')}>
      <button type="button" class="bar-btn back" data-role="close" @click=${() => this._close()}>${kitGlyph('arrowLeft')}<span class="back-label">${look('look-editor.my-designs.my-designs')}</span></button>
      <span class="vr" aria-hidden="true"></span>
      <h1 class="studio-title" tabindex="-1">${t('design-studio.studio.design-studio')}</h1>
      <div class="tname">
        <input
          class="input"
          data-role="name"
          type="text"
          autocomplete="off"
          maxlength=${NAME_MAX_CHARS}
          aria-label=${t('design-studio.studio.name')}
          placeholder=${t('design-studio.studio.name')}
          aria-invalid=${this._nameMissing ? 'true' : 'false'}
          aria-describedby=${this._nameMissing ? 'sb-name-error' : nothing}
          .value=${name}
          @input=${(e: Event) => this._rename((e.target as HTMLInputElement).value)}
        />
      </div>
      <div class="chips">
        ${this._part ? html`<span class="chip studio-kind">${this._part.name}</span>` : nothing}
        ${this._part && !this._base ? html`<span class="chip is-accent" data-role="new">${t('design-studio.studio.new')}</span>` : this._dirty ? html`<span class="chip is-warn" data-role="unsaved">${t('design-studio.studio.unsaved-changes')}</span>` : nothing}
      </div>
      <div class="spacer"></div>
      <div class="grp">
        ${this._barButton('undo', look('look-editor.mc-slider-look-editor.undo'), 'undo', 'Control+Z', this._past.length > 0, () => this._go(true))}
        ${this._barButton('redo', t('design-studio.studio.redo'), 'redo', 'Control+Shift+Z', this._future.length > 0, () => this._go(false))}
        <button type="button" class="bar-btn is-primary" data-role="save" aria-disabled=${this._saving || !this._part ? 'true' : nothing} @click=${() => void this._save()}>
          ${kitGlyph('save')}<span>${this._saving ? t('design-studio.studio.saving') : t('design-studio.studio.save')}</span>
        </button>
      </div>
    </header>`;
  }

  private _notices(): TemplateResult {
    const p = this._problem;
    return html`<div class="notices">
      ${this._nameMissing ? html`<div id="sb-name-error">${notice({ tone: 'error', text: t('design-studio.studio.needs-a-name') })}</div>` : nothing}
      ${p
        ? html`<div data-role="problem">
            ${notice({ tone: 'error', text: p.text })}
            ${p.copy ? html`<button type="button" class="btn btn-secondary btn-sm as-copy" data-role="copy" @click=${() => void this._save(true)}>${t('design-studio.studio.save-as-a-copy')}</button>` : nothing}
          </div>`
        : nothing}
      ${this._part?.notices() ?? nothing}
      ${this._lost.length
        ? html`<div data-role="lost">${notice({ tone: 'warn', text: t('design-studio.studio.opened-without', { list: new Intl.ListFormat(locale(), { type: 'unit' }).format(this._lost) }) })}</div>`
        : nothing}
      ${this._leftOut.length
        ? html`<div data-role="left-out">${notice({ tone: 'warn', text: t('design-studio.studio.left-out', { list: new Intl.ListFormat(locale(), { type: 'unit' }).format(this._leftOut) }) })}</div>`
        : nothing}
      ${this._fields === 'failed'
        ? html`<div data-role="fields-failed">
            ${notice({ tone: 'error', text: t('design-studio.studio.fields-did-not-load'), action: { label: t('design-studio.studio.try-again'), onClick: () => void this._loadFields() } })}
          </div>`
        : nothing}
      ${this._partState === 'failed'
        ? html`<div data-role="part-failed">
            ${this._partTries > 1
              ? notice({ tone: 'error', text: t('design-studio.studio.part-still-did-not-load'), action: { label: t('design-studio.studio.reload-page'), onClick: () => location.reload() } })
              : notice({ tone: 'error', text: t('design-studio.studio.part-did-not-load'), action: { label: t('design-studio.studio.try-again'), onClick: () => void this._loadPart(this.module) } })}
          </div>`
        : nothing}
      ${this._partState === 'unknown' ? html`<div data-role="unknown">${notice({ tone: 'error', text: t('design-studio.studio.unknown-kind') })}</div>` : nothing}
    </div>`;
  }

  private _stage(): TemplateResult {
    const dark = this._previewDark;
    const part = this._part;
    if (!part) return html`<div slot="stage" class="stage">${this._notices()}</div>`;
    return html`<div slot="stage" class="stage">
      ${this._notices()}
      <div class="switches">
        ${part.switches()}
        <div data-role="mode">
          ${seg({
            role: 'radiogroup',
            label: t('design-studio.studio.light-or-dark'),
            items: [
              { value: 'light', label: t('design-studio.studio.light') },
              { value: 'dark', label: t('design-studio.studio.dark') },
            ],
            value: dark ? 'dark' : 'light',
            onChange: (v) => (this._dark = v === 'dark'),
          })}
        </div>
      </div>
      ${part.preview()}
      <p class="help">${part.about}</p>
    </div>`;
  }

  private get _previewDark(): boolean {
    return this._dark ?? this._hassDark;
  }

  private get _hassDark(): boolean {
    return !!(this.hass as { themes?: { darkMode?: boolean } } | undefined)?.themes?.darkMode;
  }

  private _askClose(): TemplateResult {
    return html`<mc-ui-window variant="alert" size="s" heading=${t('design-studio.studio.close-without-saving')} closeLabel=${look('look-editor.mc-slider-look-editor.close')}>
      <div class="dlg"><p>${t('design-studio.studio.your-changes-are-not-saved')}</p></div>
      <div slot="footer" class="foot">
        <button type="button" class="btn btn-secondary" data-role="keep" @click=${() => this._window()?.close('action')}>${t('design-studio.studio.keep-editing')}</button>
        <button
          type="button"
          class="btn btn-danger"
          data-role="discard"
          @click=${() => {
            this._window()?.close('action');
            this._leave();
          }}
        >
          ${t('design-studio.studio.discard-changes')}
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
        .selectionLabel=${this._part?.name ?? ''}
        @mc-frame-modified=${this._shell.onModified}
        @mc-frame-slide=${this._shell.onSlide}
      >
        ${this._bar()}
        <div slot="drawer" class="drawer">${this._part?.drawer() ?? nothing}</div>
        ${this._stage()}
      </mc-ui-studio-frame>
      <div class="sr-only" role="status" aria-live="polite">${this._announce}</div>
      <mc-ui-toast .offset=${88} .dismissLabel=${look('look-editor.element.dismiss')} @click=${this._leaveMessage} @mc-toast-action=${() => this._go(true)}></mc-ui-toast>
      ${this._askClose()}`;
  }
}
