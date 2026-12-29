import { LitElement, html, css, nothing, adoptStyles } from 'lit';
import type { TemplateResult, PropertyValues, CSSResultOrNative } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { editorTokens } from '../css/editor-system';
import { button, defineUiKit, editorPrimitives, empty, field, kitCss, notice, row, seg } from '../ui-kit';
import type { LibraryHass } from '../anim-studio/animation-library';
import { animLibrary } from '../utils/anim-hooks';
import { animationDocList } from '../utils/custom-animations';
import { CMD, LIBRARY_CHANGED_EVENT, SLIDERS_MIN_CONTRACT_REVISION, DESIGNS_MIN_CONTRACT_REVISION } from '../contracts/mcu-library';
import type { ItemMeta, SavedDesign, SavedDesignInput, SavedDesignModule, SavedIcon, SavedShape, SavedSlider, SavedSliderInput, SavedThemePreset, SliderSummary } from '../contracts/mcu-library';
import { IMAGES_MIN_CONTRACT_REVISION } from '../contracts/mcu-library-images';
import type { ImageSummary } from '../contracts/mcu-library-images';
import { refusedDrawLimit } from '../contracts/image-draw-limit';
import type { ThemePresetStore } from '../contracts/theme-editor';
import { HOST_KINDS, LIBRARY_OPEN_EVENT, LIBRARY_STATE_EVENT } from '../contracts/preset-transfer';
import type { ImageTransfer, ImageTransferText, LibraryCard, LibraryCardMenuItem, LibraryCards, LibraryLayout, LibraryListing, LibraryOpenDetail, LibrarySource, LibraryStateDetail, LibraryViewApi, LibraryViewContext, TransferItem, TransferKind } from '../contracts/preset-transfer';
import type { UiMenuElement } from '../contracts/ui-kit';
import { SVG_EDITOR_CONTRACT_REVISION } from '../contracts/svg-editor';
import { setI18nLocale } from '../i18n/runtime';
import { isOlderUtils } from '../utils/older-utils';
import { count } from './count';
import { loadImageTransfer } from './image-transfer-loader';
import { loadLibraryCards } from './library-cards-loader';
import { locale, t } from './i18n';
import { loadMapStep } from './share-kit-loader';
import './panel';
import type { TransferPanel } from './panel';

// <mc-library-view>: the saved animations, shapes and icons (and My theme presets) in one list, from "Magic Card Utils"
// and "This card" (read only). Rename and delete need an admin. Import saves into Magic Card Utils, else fires `mc-transfer-import`.

/** Fired in 'mcu-panel' when a row is picked, so the host can show it in its inspector. 'preset' covers the look and animation lists; `svg` is an icon's sanitised markup. */
const LIBRARY_SELECT_EVENT = 'mc-library-select';
interface LibrarySelectDetail {
  id: string;
  name: string;
  kind: 'preset' | LibraryOpenDetail['kind'];
  svg?: string;
  thumb?: string;
  path?: string;
}

interface Row {
  id: string;
  name: string;
  words: string;
  /** The stored object (mcu source), by kind. */
  src: unknown;
}
interface Hass extends LibraryHass {
  user?: { is_admin?: boolean };
}
type Source = 'mcu' | 'card';
type Status = 'loading' | 'ok' | 'missing' | 'error';
/** One thing a saved item can do; rows show them as icon buttons (`rowLabel` names the item), a card's "..." menu as text (`label`). */
interface Act {
  id: 'edit' | 'map' | 'duplicate' | 'rename' | 'export' | 'delete';
  rowLabel: string;
  label: string;
  icon: string;
  danger?: boolean;
  run: () => void;
}
const PLACEHOLDER: Record<TransferKind, string> = { animation: 'mdi:motion-play-outline', shape: 'mdi:shape-outline', icon: 'mdi:star-four-points-outline', image: 'mdi:image-outline', theme: 'mdi:palette-outline', card: 'mdi:card-outline', slider: 'mdi:tune-variant', design: 'mdi:palette-swatch-outline' };
const ICON_PREVIEWS = 60;
const ICON_PARALLEL = 4;
const deepActive = (): HTMLElement | undefined => {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a && a !== document.body ? (a as HTMLElement) : undefined;
};

const SAVE_ANIM = 'magic_card_utils/save_animation';
const DEL_ANIM = 'magic_card_utils/delete_animation';
const LABEL = (kind: TransferKind): string => (kind === 'animation' ? t('transfer.library-view.animations') : kind === 'shape' ? t('transfer.library-view.shapes') : kind === 'icon' ? t('transfer.library-view.icons') : kind === 'image' ? t('transfer.library-view.images') : kind === 'slider' ? t('transfer.library-view.sliders') : kind === 'design' ? t('transfer.library-view.designs') : t('transfer.library-view.theme-presets'));
const olderText = (kind: TransferKind): string => (kind === 'design' ? t('transfer.library-view.saving-these-designs-needs-newer-utils') : t('transfer.library-view.saving-these-sliders-needs-newer-utils'));
const OPENS: readonly TransferKind[] = ['icon', 'shape', 'image', 'slider', 'design'];
/** Kinds with a panel of their own for import: their files are never mixed with those of the other kinds. */
const ALONE: readonly TransferKind[] = ['image', 'slider', 'design'];
const rest = (o: object): Record<string, unknown> => {
  const { id: _i, name: _n, created_at: _c, updated_at: _u, ...r } = o as Record<string, unknown>;
  void [_i, _n, _c, _u];
  return r;
};
const meta = (m: ItemMeta): ItemMeta => ({ ...(m.author ? { author: m.author } : {}), ...(m.description ? { description: m.description } : {}) });

const DEFAULT_KINDS: TransferKind[] = ['animation', 'shape', 'icon'];

const codeOf = (e: unknown): string => String((e as { code?: string })?.code ?? '');

const ws = (h: unknown, msg: Record<string, unknown>): Promise<Record<string, never[]>> => (h as LibraryHass).callWS(msg);

/** The answer of a list command; `missing` = no Magic Card Utils, or one that does not know the command. */
async function listing(h: unknown, type: string, key: string): Promise<LibraryListing<never>> {
  try {
    return { state: 'ok', items: (await ws(h, { type }))?.[key] ?? [] };
  } catch (e) {
    return { state: codeOf(e) === 'unknown_command' || !(h as LibraryHass)?.callWS ? 'missing' : 'error', items: [] };
  }
}

/** The source used when the host passes none: the mcu-library commands, with the ids of the last lists remembered. */
function commandSource(): LibrarySource {
  const known: Record<string, Set<string> | undefined> = {};
  const list = async (h: unknown, type: string, key: string): Promise<LibraryListing<never>> => {
    const l = await listing(h, type, key);
    if (l.state === 'ok') known[key] = new Set(l.items.map((i: { id: string }) => i.id));
    return l;
  };
  return {
    listIcons: (h) => list(h, CMD.iconsList, 'icons'),
    listShapes: (h) => list(h, CMD.shapesList, 'shapes'),
    getIcon: (h, id) => ws(h, { type: CMD.iconsGet, ids: [id] }).then((r) => (r?.icons?.[0] as SavedIcon | undefined), () => undefined),
    isSaved: (kind, id) => !!known[kind]?.has(id),
    reset: () => (known.icons = known.shapes = known.images = undefined) as never,
  };
}

@customElement('mc-library-view')
export class LibraryView extends LitElement implements LibraryViewApi {
  /** The Magic Card Utils panel gates on this (svg-editor contract), so the Library tab needs no SVG editor fetch. */
  static contractRevision = Math.max(SVG_EDITOR_CONTRACT_REVISION, IMAGES_MIN_CONTRACT_REVISION, SLIDERS_MIN_CONTRACT_REVISION, DESIGNS_MIN_CONTRACT_REVISION);
  /** The card editor opens the mapping step of a card through this (loads <mc-map-entities>). */
  static mapStep = loadMapStep;
  // kit parts plus layout only (contract ui-kit 1.0.0: a screen styles its own layout, never a kit class)
  static styles = [
    editorTokens,
    editorPrimitives,
    ...kitCss,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      .wrap {
        display: grid;
        gap: 12px;
      }
      .bar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .thumb {
        width: 40px;
        height: 40px;
        flex: none;
        object-fit: contain;
        border-radius: 6px;
        background: var(--secondary-background-color);
      }
    `,
  ];

  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) kinds: TransferKind[] = DEFAULT_KINDS;
  /** The card's custom_animations / custom_shapes / custom_icons copies ("This card"). */
  @property({ attribute: false }) config?: { custom_animations?: unknown; custom_shapes?: Record<string, unknown>; custom_icons?: Record<string, string> };
  /** The card editor: imports that do not go to Magic Card Utils bubble up as `mc-transfer-import` for the host to write into the card. */
  @property({ type: Boolean }) inline = false;
  /** The kind shown first. */
  @property({ type: String }) startKind?: TransferKind;
  /** The theme editor's backend.presets; absent = an older Magic Card Utils (or none). */
  @property({ attribute: false }) presets?: ThemePresetStore;
  /** Where saved icons and shapes are read; absent = the view calls the mcu-library commands itself. */
  @property({ attribute: false }) source?: LibrarySource;
  /** A host's extra for a row: a leading node (a thumbnail) and a short text after the id. Read on every render; absent = none. */
  @property({ attribute: false }) rowExtra?: (kind: TransferKind, id: string) => { thumb?: Node; meta?: string } | undefined;
  private _own?: LibrarySource;
  private get _src(): LibrarySource {
    return this.source ?? (this._own ??= commandSource());
  }
  /** The image side (reader, images_* calls, row text); loaded when the view lists images. */
  private _ix?: ImageTransfer;
  private _word(key: ImageTransferText, args?: Record<string, string | number>): string {
    return this._ix?.text(key, args) ?? '';
  }

  /** 'mcu-panel': the Magic Card Utils Library tab (every kind, no "This card", New / Edit fire mc-library-open). */
  @property({ type: String }) context: LibraryViewContext = 'card-editor';
  /** In 'mcu-panel': the id of the item the host shows in its inspector; that row is marked. */
  @property({ type: String }) selectedId = '';

  /** `rows` (default) or `cards`: a responsive grid with Edit and a "..." menu on each card. The card markup is a lazy chunk; until it is there, or when it cannot load, the rows show. */
  @property({ type: String }) layout: LibraryLayout = 'rows';
  /** false: no kind tabs, source switch, search, button row or count; the host drives the view with `filter` and the methods and reads `mc-library-state`. Notices stay. */
  @property({ converter: { fromAttribute: (v: string | null) => v !== 'false' && v !== '0' } }) toolbar = true;
  /** In 'mcu-panel', kind `design`: only the designs of this module are listed. */
  @property({ type: String }) designModule?: SavedDesignModule;
  /** The search text; the built-in search field writes it too. */
  @property({ type: String }) filter = '';

  @state() private _kind: TransferKind = 'animation';
  @state() private _source: Source = 'mcu';
  @state() private _cards?: LibraryCards;
  @state() private _cardsFailed = false;
  @state() private _menu?: { id: string; anchor: HTMLElement };
  private _menuClosed = { id: '', at: 0 };
  @state() private _icons = new Map<string, { box: string; d: string; d2?: string }>();
  private _iconAsked = new Set<string>();
  private _stateJson = '';
  private _cardsBusy = false;
  @state() private _status: Status = 'loading';
  @state() private _rows: Row[] = [];
  @state() private _sel = new Set<string>();
  @state() private _edit?: { id: string; kind: 'rename' | 'delete' | 'duplicate' };
  /** The saved image whose placeholders are being mapped, with its data as read back from storage. */
  @state() private _mapping?: { id: string; item: TransferItem<'image'>; data: unknown; slow: boolean };
  @state() private _msg = '';
  @state() private _bad = false;
  private _opener?: HTMLElement;
  @state() private _panel?: { mode: 'import' | 'export'; exportItems?: { kind: TransferKind; items: TransferItem[] } };

  private _unsub?: () => void;
  private _seq = 0;
  private _switched = false;
  private _onChanged = (): void => void this._load();

  connectedCallback(): void {
    super.connectedCallback();
    defineUiKit();
    const ks = this._kinds;
    this._kind = this.startKind && ks.includes(this.startKind) ? this.startKind : this.context === 'mcu-panel' ? ks[0] : ks.includes(this._kind) ? this._kind : ks[0];
    this._unsub = animLibrary().subscribe(() => this._kind === 'animation' && void this._load());
    window.addEventListener(LIBRARY_CHANGED_EVENT, this._onChanged);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsub?.();
    window.removeEventListener(LIBRARY_CHANGED_EVENT, this._onChanged);
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has('hass')) {
      setI18nLocale(this.hass as never);
      animLibrary().ensure(this.hass);
    }
    if (changed.has('layout')) this._cardsFailed = false;
    if (this.layout === 'cards' && !this._cards && !this._cardsFailed && !this._cardsBusy) this._loadCards();
  }

  private _loadCards(): void {
    this._cardsBusy = true;
    void loadLibraryCards().then((c) => {
      this._cardsBusy = false;
      if (c) {
        adoptStyles(this.renderRoot as ShadowRoot, [...((LibraryView.styles as unknown[]).flat(Infinity) as CSSResultOrNative[]), c.styles]);
        this._cards = c;
      } else this._cardsFailed = true;
    });
  }

  /** The card layout is showing. */
  private get _cardsOn(): boolean {
    return this.layout === 'cards' && !!this._cards;
  }

  protected updated(changed: PropertyValues): void {
    // the window opens once the panel is in it; when the panel went away the window has closed, so focus goes back to the button that opened it
    if (changed.has('_panel')) {
      if (this._panel && !changed.get('_panel')) {
        const w = this.renderRoot.querySelector<HTMLElement & { show(): void; updateComplete: Promise<unknown> }>('mc-ui-window');
        w?.show();
        // the window focuses its close button; a screen reader user is better served by the panel heading
        void w?.updateComplete.then(() => this.renderRoot.querySelector<TransferPanel>('mc-transfer-panel')?.focusHeading());
      }
      else if (!this._panel && changed.get('_panel') && this._opener?.isConnected) this._opener.focus();
    }
    if (changed.has('hass') && !changed.get('hass') && this.hass) void this._load();
    if (changed.has('config') || changed.has('presets')) void this._load();
    const menu = this._menu ? this.renderRoot.querySelector<UiMenuElement>('mc-ui-menu') : null;
    if (menu && !menu.open) menu.show();
    this._loadIcons();
    this._emitState();
  }

  /** The list holds no path of a saved icon: a card reads it, a few at a time, once. */
  private _loadIcons(): void {
    if (!this._cardsOn || this._kind !== 'icon' || this._source !== 'mcu' || this._status !== 'ok') return;
    const ids = this._shown().map((r) => r.id).slice(0, ICON_PREVIEWS).filter((id) => !this._iconAsked.has(id));
    ids.forEach((id) => this._iconAsked.add(id));
    const next = async (): Promise<void> => {
      for (let id = ids.shift(); id; id = ids.shift()) {
        const full = await this._src.getIcon(this.hass, id).catch(() => undefined);
        if (full?.path) this._icons = new Map(this._icons).set(id, { box: full.view_box, d: full.path, ...(full.secondary_path ? { d2: full.secondary_path } : {}) });
      }
    };
    for (let i = 0; i < ICON_PARALLEL; i++) void next();
  }

  /** The rows this view lists; an id may still be taken by a design of another module. */
  private get _mine(): Row[] {
    const m = this._kind === 'design' ? this.designModule : undefined;
    return m ? this._rows.filter((r) => (r.src as SavedDesign).module === m) : this._rows;
  }

  private _shown(): Row[] {
    const q = this.filter.trim().toLowerCase();
    return this._mine.filter((r) => r.words.includes(q));
  }

  private _stateDetail(): LibraryStateDetail {
    const shown = this._shown().length;
    const can = this._admin && this._source === 'mcu' && this._status === 'ok';
    const k = this._kind;
    return {
      kind: k,
      kinds: [...this._kinds],
      source: this._source,
      status: this._status,
      count: shown,
      total: this._mine.length,
      selectedCount: this._sel.size,
      can: {
        create: this._panelCtx && (k === 'icon' || k === 'shape' || (ALONE.includes(k) && can)),
        importFile: can || (this.inline && k !== 'image'),
        exportAll: shown > 0,
        exportSelected: this._sel.size > 0,
        source: k !== 'theme' && k !== 'image' && !this._panelCtx,
      },
    };
  }

  /** Tells a host with its own toolbar what the view shows; only when it changed. */
  private _emitState(): void {
    const detail = this._stateDetail();
    const json = JSON.stringify(detail);
    if (json === this._stateJson) return;
    this._stateJson = json;
    this.dispatchEvent(new CustomEvent<LibraryStateDetail>(LIBRARY_STATE_EVENT, { detail, bubbles: true, composed: true }));
  }

  // The host's own toolbar drives the view through these (LibraryViewApi).
  setKind(kind: TransferKind): void {
    if (this._kinds.includes(kind) && kind !== this._kind) this._go(kind, this._source);
  }

  setSource(source: Source): void {
    if (this._stateDetail().can.source && source !== this._source) this._go(this._kind, source);
  }

  create(): boolean {
    if (!this._stateDetail().can.create) return false;
    this._open(this._kind);
    return true;
  }

  importFile(opener?: HTMLElement): void {
    if (!this._stateDetail().can.importFile) return;
    this._opener = opener ?? deepActive();
    this._panel = { mode: 'import' };
  }

  exportAll(opener?: HTMLElement): void {
    if (!this._rows.length) return;
    this._opener = opener ?? deepActive();
    void this._export(this._rows.map((r) => r.id));
  }

  exportSelected(opener?: HTMLElement): void {
    if (!this._sel.size) return;
    this._opener = opener ?? deepActive();
    void this._export([...this._sel]);
  }

  selectAll(): void {
    this._sel = new Set(this._shown().map((r) => r.id));
  }

  clearSelection(): void {
    this._sel = new Set();
  }

  private get _kinds(): readonly TransferKind[] {
    // in the panel context a `kinds` set by the host narrows the kinds (the Shapes tab); left alone it shows them all
    if (this.context !== 'mcu-panel') return this.kinds;
    const some = this.kinds !== DEFAULT_KINDS ? HOST_KINDS['mcu-panel'].filter((k) => this.kinds.includes(k)) : [];
    return some.length ? some : HOST_KINDS['mcu-panel'];
  }

  private get _panelCtx(): boolean {
    return this.context === 'mcu-panel';
  }

  /** Tells the host which item was picked (its inspector shows it). An icon's markup is read first; the other kinds carry what the row already has. */
  private async _select(r: Row): Promise<void> {
    const kind = this._kind;
    const detail: LibrarySelectDetail = { id: r.id, name: r.name, kind: OPENS.includes(kind) ? (kind as LibraryOpenDetail['kind']) : 'preset' };
    if (kind === 'icon') detail.svg = (await this._src.getIcon(this.hass, r.id).catch(() => undefined))?.svg;
    if (kind === 'image') {
      const src = r.src as ImageSummary;
      const thumb = this._ix?.row(src)?.thumb;
      if (thumb) detail.thumb = thumb;
      if (src.thumb) detail.path = src.thumb;
    }
    this.dispatchEvent(new CustomEvent<LibrarySelectDetail>(LIBRARY_SELECT_EVENT, { detail, bubbles: true, composed: true }));
  }

  /** `k` is one of OPENS. */
  private _open(k: TransferKind, id?: string, of = (this._rows.find((r) => r.id === id)?.src as Partial<SavedDesign> | undefined)?.module ?? this.designModule): void {
    const kind = k as LibraryOpenDetail['kind'];
    const module = kind === 'design' && of ? { module: of } : {};
    this.dispatchEvent(new CustomEvent<LibraryOpenDetail>(LIBRARY_OPEN_EVENT, { detail: { kind, ...(id ? { id } : {}), ...module }, bubbles: true, composed: true }));
  }

  private get _admin(): boolean {
    return this.hass?.user?.is_admin !== false;
  }

  /** Rows of the current kind and source; sets the status. */
  private async _load(): Promise<void> {
    const seq = ++this._seq;
    const kind = this._kind;
    let status: Status = 'ok';
    let rows: Row[] = [];
    const row = (id: string, name: string, src: unknown, kw: string[] = []): Row => ({ id, name, src, words: [id, name, ...kw].join(' ').toLowerCase() });
    if (this._source === 'card' && !this._panelCtx) {
      const c = this.config ?? {};
      if (kind === 'animation') rows = animationDocList(c.custom_animations).map((d) => row(String(d.id), String(d.name ?? d.id), d));
      else if (kind === 'shape') rows = Object.entries(c.custom_shapes ?? {}).map(([id, s]) => row(id, id, s));
      else if (kind === 'icon') rows = Object.entries(c.custom_icons ?? {}).map(([id, s]) => row(id, id, s));
    } else if (kind === 'animation') {
      status = animLibrary().status === 'ready' ? 'ok' : animLibrary().status === 'unavailable' ? 'missing' : 'loading';
      rows = animLibrary().list().map((d) => row(d.id, d.name, d));
    } else if (kind === 'theme') {
      if (!this.presets) status = 'missing';
      else
        try {
          // the panel adapter answers { theme_presets }, the contract type says a list: take both
          const r = (await this.presets.list()) as SavedThemePreset[] | { theme_presets?: SavedThemePreset[] };
          rows = (Array.isArray(r) ? r : (r?.theme_presets ?? [])).map((p) => row(p.id, p.name, p));
        } catch {
          status = 'error';
        }
    } else if (kind === 'image') {
      this._ix = await loadImageTransfer();
      const l: LibraryListing<ImageSummary> = this._ix ? await this._ix.list(this.hass as never) : { state: 'error', items: [] };
      status = l.state;
      rows = l.items.map((i) => row(i.id, i.name, i, i.keywords));
    } else if (kind === 'slider') {
      // the words of Duplicate are the ones images use
      this._ix = await loadImageTransfer();
      const l: LibraryListing<SliderSummary> = await listing(this.hass, CMD.slidersList, 'sliders');
      status = l.state;
      rows = l.items.map((i) => row(i.id, i.name, i));
    } else if (kind === 'design') {
      this._ix = await loadImageTransfer();
      const l: LibraryListing<SavedDesign> = await listing(this.hass, CMD.designsList, 'designs');
      status = l.state;
      rows = l.items.map((i) => row(i.id, i.name, i));
    } else {
      const l = await (kind === 'icon' ? this._src.listIcons(this.hass) : this._src.listShapes(this.hass));
      status = l.state;
      rows = (l.items as Array<{ id: string; name: string; keywords?: string[] }>).map((i) => row(i.id, i.name, i, i.keywords));
    }
    if (seq !== this._seq) return;
    if (status === 'missing' && this.inline && !this._panelCtx && this._source === 'mcu' && kind !== 'theme' && kind !== 'image' && !this._switched) {
      // no Magic Card Utils: the card's own copies are all there is to list
      this._switched = true;
      this._source = 'card';
      return this._load();
    }
    this._rows = rows.sort((a, b) => a.name.localeCompare(b.name));
    this._status = status;
    this._sel = new Set([...this._sel].filter((id) => rows.some((r) => r.id === id)));
  }

  private _go(kind: TransferKind, source: Source): void {
    this._kind = kind;
    this._source = kind === 'image' ? 'mcu' : source;
    this._sel = new Set();
    this._edit = undefined;
    this._menu = undefined;
    if (this.toolbar) this.filter = '';
    this._msg = '';
    this._bad = false;
    this._status = 'loading';
    void this._load();
  }

  /** Whether imports of `kind` go to Magic Card Utils (else the host gets the event). */
  private _has(kind: TransferKind): boolean {
    return kind === 'theme' ? !!this.presets : this._status === 'ok' && this._source === 'mcu' && kind === this._kind;
  }

  /** The import lands in this card (the "This card" list of the card editor), not in Magic Card Utils. */
  private get _intoCard(): boolean {
    return this._source === 'card' && !this._panelCtx;
  }

  /** Ids the import would collide with in its target; what the clash choice is about. */
  private _taken = (kind: TransferKind, id: string): boolean => {
    if (this._intoCard) {
      const c = this.config;
      return kind === 'animation' ? animationDocList(c?.custom_animations).some((d) => d.id === id) : kind === 'shape' ? !!c?.custom_shapes?.[id] : !!c?.custom_icons?.[id];
    }
    if (kind === this._kind && this._source === 'mcu') return this._rows.some((r) => r.id === id);
    if (kind === 'animation') return !!animLibrary().get(id) || animationDocList(this.config?.custom_animations).some((d) => d.id === id);
    // a copy that shares an id with a saved item would be pruned from the card as unused
    if (kind === 'shape') return !!this.config?.custom_shapes?.[id] || this._src.isSaved('shapes', id);
    return kind === 'icon' && (!!this.config?.custom_icons?.[id] || this._src.isSaved('icons', id));
  };

  /** Into the card: ids Magic Card Utils holds too. They are renamed without asking, since a copy under a saved id would be pruned. */
  private _reserved = (kind: TransferKind, id: string): boolean =>
    this._intoCard && (kind === 'animation' ? !!animLibrary().get(id) : kind === 'shape' ? this._src.isSaved('shapes', id) : kind === 'icon' && this._src.isSaved('icons', id));

  /** Animation names the target already shows, so an import of "Pendulum" arrives as "Pendulum 2". */
  private _takenName = (kind: TransferKind, name: string): boolean => {
    if (kind !== 'animation') return false;
    const n = name.trim().toLowerCase();
    const docs = this._intoCard ? animationDocList(this.config?.custom_animations) : animLibrary().list();
    return docs.some((d) => String(d.name ?? d.id).trim().toLowerCase() === n);
  };

  private async _call(msg: Record<string, unknown>): Promise<void> {
    await this.hass!.callWS(msg);
  }

  /** Saved sliders with their drawings, in the order of `ids`; one that is gone is left out. */
  private async _sliders(ids: string[]): Promise<SavedSlider[]> {
    const got: SavedSlider[] = ids.length ? (await ws(this.hass, { type: CMD.slidersGet, ids })).sliders : [];
    return ids.flatMap((id) => got.find((s) => s.id === id) ?? []);
  }

  private async _slider(id: string): Promise<SavedSlider> {
    const [s] = await this._sliders([id]);
    if (!s) throw new Error('gone');
    return s;
  }

  /** `base` names the version that is replaced. */
  private async _saveSlider(slider: SavedSliderInput, base?: string): Promise<string> {
    const r = (await ws(this.hass, { type: CMD.slidersSave, slider, ...(base ? { base_updated_at: base } : {}) })) as unknown as { slider: SavedSlider };
    return r.slider.id;
  }

  private async _saveDesign(design: SavedDesignInput, base?: string): Promise<string> {
    const r = (await ws(this.hass, { type: CMD.designsSave, design, ...(base ? { base_updated_at: base } : {}) })) as unknown as { design: SavedDesign };
    return r.design.id;
  }

  private _fail(e: unknown): void {
    const c = String((e as { code?: string })?.code ?? '');
    const limit = refusedDrawLimit(e);
    const errors = (e as { errors?: unknown })?.errors;
    const drawing = Array.isArray(errors) && errors.some((x: { path?: unknown } | null) => String(x?.path).startsWith('drawings'));
    this._bad = true;
    this._msg = limit
      ? this._word(limit)
      : drawing
        ? t('transfer.library-view.a-drawing-can-no-longer-be-used')
        : c === 'unauthorized'
          ? t('transfer.library-view.your-account-can-use-the-library-but-not')
          : c === 'conflict'
            ? t('transfer.library-view.it-changed-while-you-were-looking-the')
            : c === 'library_full'
              ? t('transfer.library-view.the-library-is-full')
              : isOlderUtils(e)
                ? olderText(this._kind)
                : t('transfer.library-view.could-not-reach-magic-card-utils-nothing');
  }

  private async _after(done: string, bad = false): Promise<void> {
    this._src.reset();
    this._edit = undefined;
    await this._load();
    this._bad = bad;
    this._msg = done;
  }

  /** Focus must not fall to the page when a row button is pressed: put it on `q` inside the row once it is drawn. */
  private _fr(id: string, q: string, cardQ = q): void {
    void this.updateComplete.then(() => {
      const root = this.renderRoot as ShadowRoot;
      if (this._cardsOn) root.querySelector(`[data-card="${CSS.escape(id)}"]`)?.querySelector<HTMLElement>(cardQ)?.focus();
      else root.getElementById(`row-${id}-check`)?.closest('.row')?.querySelector<HTMLElement>(q)?.focus();
    });
  }

  private async _rename(r: Row, raw: string): Promise<void> {
    const name = raw.trim();
    if (!name || name.length > 80) {
      this._bad = true;
      this._msg = t('transfer.library-view.the-name-must-be-1-to-80-characters');
      return;
    }
    try {
      const k = this._kind;
      if (k === 'animation') await this._call({ type: SAVE_ANIM, animation: { ...(r.src as object), name } });
      else if (k === 'theme') await this.presets!.save({ ...rest(r.src as SavedThemePreset), id: r.id, name } as never, (r.src as SavedThemePreset).updated_at);
      else if (k === 'image') {
        await this._ix!.rename(this.hass as never, r.id, name);
      } else if (k === 'slider') {
        const s = await this._slider(r.id);
        await this._saveSlider({ ...rest(s), id: r.id, name } as SavedSliderInput, s.updated_at);
      } else if (k === 'design') {
        const d = r.src as SavedDesign;
        await this._saveDesign({ ...rest(d), id: r.id, name } as SavedDesignInput, d.updated_at);
      } else {
        const full = k === 'icon' ? await this._src.getIcon(this.hass, r.id) : (r.src as SavedShape);
        if (!full) throw new Error('gone');
        const key = k === 'icon' ? 'icon' : 'shape';
        await this._call({ type: k === 'icon' ? CMD.iconsSave : CMD.shapesSave, [key]: { ...rest(full as never), id: r.id, name }, base_updated_at: (full as SavedIcon).updated_at });
      }
      await this._after(t('transfer.library-view.renamed-to-name', { name }));
      this._fr(r.id, '.acts button:nth-last-child(2)', '.more');
    } catch (e) {
      this._fail(e);
    }
  }

  /** Duplicate: the saved image or slider again under a new name and a new id; the editor opens on it. */
  private async _duplicate(r: Row, raw: string): Promise<void> {
    const name = raw.trim();
    if (!name || name.length > 80) {
      this._bad = true;
      this._msg = t('transfer.library-view.the-name-must-be-1-to-80-characters');
      return;
    }
    try {
      const k = this._kind;
      const id = k === 'slider' ? await this._saveSlider({ ...rest(await this._slider(r.id)), name } as SavedSliderInput) : k === 'design' ? await this._saveDesign({ ...rest(r.src as SavedDesign), name } as SavedDesignInput) : await this._ix!.duplicate(this.hass as never, r.id, name, (x) => this._rows.some((o) => o.id === x));
      await this._after(this._word('duplicated', { name }));
      if (this._panelCtx) this._open(k, id, (r.src as Partial<SavedDesign>).module);
    } catch (e) {
      this._fail(e);
    }
  }

  /** Map entities: the saved image is read again, checked as an import would be, and its placeholders are mapped in the same step. */
  private async _mapOpen(r: Row): Promise<void> {
    try {
      const [item] = await this._ix!.exportItems(this.hass as never, [r.id]);
      const read = this._ix!.readImage(0, item?.data);
      if (!read.ok) {
        this._bad = true;
        this._msg = read.notes[0]?.message ?? '';
        return;
      }
      if (!(await loadMapStep())) throw new Error('map');
      this._mapping = { id: r.id, item, data: read.data, slow: read.notes.some((n) => n.code === 'slow_to_draw') };
    } catch (e) {
      this._fail(e);
    }
  }

  private async _mapSave(r: Row, item: TransferItem<'image'>, data: unknown, slow: boolean): Promise<void> {
    try {
      await this._ix!.save(this.hass as never, { ...item, data } as TransferItem<'image'>, (r.src as ImageSummary).updated_at);
      this._ix!.invalidate([r.id]);
      this._mapping = undefined;
      const done = t('transfer.library-view.mapped-the-entities-in-name', { name: r.name });
      await this._after(slow ? `${done} ${t('transfer.library-view.slow-to-draw')}` : done);
    } catch (e) {
      this._fail(e);
    }
  }

  private async _delete(r: Row): Promise<void> {
    try {
      const k = this._kind;
      if (k === 'animation') await this._call({ type: DEL_ANIM, animation_id: r.id });
      else if (k === 'theme') await this.presets!.remove(r.id);
      else if (k === 'image') await this._ix!.remove(this.hass as never, r.id);
      else await this._call(k === 'slider' ? { type: CMD.slidersDelete, slider_id: r.id } : k === 'design' ? { type: CMD.designsDelete, design_id: r.id } : k === 'icon' ? { type: CMD.iconsDelete, icon_id: r.id } : { type: CMD.shapesDelete, shape_id: r.id });
      await this._after(t('transfer.library-view.deleted-name', { name: r.name }));
      // the item is gone: focus goes to the search field; cards, or no toolbar, put it on the first item left
      void this.updateComplete.then(() => {
        const root = this.renderRoot as ShadowRoot;
        const first = root.querySelector<HTMLElement>('[data-card], .row input, .row button');
        (this._cardsOn ? (first ?? root.getElementById('q')) : (root.getElementById('q') ?? first))?.focus();
      });
    } catch (e) {
      this._fail(e);
    }
  }

  /** The rows as export items: those named, else the selected rows, or all listed when none is selected. */
  private async _export(ids?: string[]): Promise<void> {
    const kind = this._kind;
    const pick = this._mine.filter((r) => (ids ? ids.includes(r.id) : this._sel.size ? this._sel.has(r.id) : true));
    const items: TransferItem[] = [];
    if (kind === 'image' || kind === 'slider') {
      const some = pick.map((r) => r.id);
      try {
        items.push(...((kind === 'slider' ? (await this._sliders(some)).map((s) => ({ id: s.id, name: s.name, ...meta(s), data: { values: s.values, ...(s.drawings ? { drawings: s.drawings } : {}) } })) : await this._ix!.exportItems(this.hass as never, some)) as TransferItem[]));
      } catch (e) {
        return this._fail(e);
      }
      this._panel = { mode: 'export', exportItems: { kind, items } };
      return;
    }
    for (const r of pick) {
      const base = { id: r.id, name: r.name };
      const s = r.src as Record<string, unknown>;
      if (kind === 'animation') items.push({ ...base, data: rest(s) } as never);
      else if (kind === 'design') items.push({ ...base, ...meta(s as ItemMeta), data: { module: s.module, values: s.values } } as never);
      else if (kind === 'theme') items.push({ ...base, ...meta(s as ItemMeta), data: (s as unknown as SavedThemePreset).doc } as never);
      else if (kind === 'shape') {
        const sh = this._source === 'card' ? rest(s) : (s as unknown as SavedShape).shape;
        items.push({ ...base, ...(this._source === 'card' ? {} : meta(s as ItemMeta)), data: { ...sh, ref: undefined } } as never);
      } else if (this._source === 'card') items.push({ ...base, data: { svg: String(r.src) } } as never);
      else {
        const full = await this._src.getIcon(this.hass, r.id);
        if (full) items.push({ ...base, ...meta(full), ...(full.keywords?.length ? { keywords: full.keywords } : {}), data: { svg: full.svg, path: full.path, ...(full.secondary_path ? { secondary_path: full.secondary_path } : {}), view_box: full.view_box } } as never);
      }
    }
    this._panel = { mode: 'export', exportItems: { kind, items } };
  }

  private async _import(e: CustomEvent<{ kind: TransferKind; items: TransferItem[] }>): Promise<void> {
    const { kind, items } = e.detail;
    if (!this._has(kind)) {
      // the host writes the inline copies
      this._panel = undefined;
      this._bad = false;
      this._msg = t('transfer.library-view.added-n-to-this-card', { n: items.length });
      return;
    }
    e.stopPropagation();
    let ok = 0;
    let full = 0;
    let bad = 0;
    let older = false;
    for (const it of items) {
      try {
        const m = { id: it.id, name: it.name, ...meta(it) };
        const d = it.data as unknown as Record<string, unknown>;
        if (kind === 'animation') await this._call({ type: SAVE_ANIM, animation: { ...d, id: it.id, name: it.name } });
        else if (kind === 'theme') await this.presets!.save({ ...m, doc: d } as never);
        else if (kind === 'shape') await this._call({ type: CMD.shapesSave, shape: { ...m, shape: d } });
        else if (kind === 'image' || kind === 'slider' || kind === 'design') {
          // an id the library already holds is replaced, which the command wants named by the version it is replacing
          const old = (this._rows.find((r) => r.id === it.id)?.src as { updated_at?: string } | undefined)?.updated_at;
          if (kind === 'slider') await this._saveSlider({ ...m, ...d } as unknown as SavedSliderInput, old);
          else if (kind === 'design') {
            // an id that belongs to a design of another module stays with it: the imported one gets an id of its own
            const src = this._rows.find((r) => r.id === it.id)?.src as Partial<SavedDesign> | undefined;
            const own = !src || src.module === d.module;
            await this._saveDesign({ ...m, ...d, ...(own ? {} : { id: undefined }) } as unknown as SavedDesignInput, own ? old : undefined);
          }
          else await this._ix!.save(this.hass as never, it as TransferItem<'image'>, old);
        } else await this._call({ type: CMD.iconsSave, icon: { ...m, ...(it.keywords ? { keywords: it.keywords } : {}), svg: d.svg, path: d.path ?? '', ...(d.secondary_path ? { secondary_path: d.secondary_path } : {}), view_box: d.view_box ?? '0 0 24 24' } });
        ok++;
      } catch (err) {
        if ((err as { code?: string })?.code === 'library_full') full++;
        else bad++;
        older ||= isOlderUtils(err);
      }
    }
    this._panel = undefined;
    if (kind === 'image') this._ix?.invalidate(items.map((i) => i.id));
    await this._after([t('transfer.library-view.imported-ok-of-total', { ok, total: items.length }), full ? t('transfer.library-view.n-did-not-fit-the-library-is-full', { n: full }) : '', bad ? t('transfer.library-view.n-could-not-be-saved', { n: bad }) : '', older ? olderText(kind) : ''].filter(Boolean).join(' '), !ok || older);
  }

  /** The entity ids of hass, offered by the mapping step. */
  private _entityIds = (): string[] => Object.keys((this.hass as { states?: Record<string, unknown> } | undefined)?.states ?? {});

  private _closePanel = (e?: Event): void => {
    e?.stopPropagation();
    this._panel = undefined;
  };

  /** Kind tabs, source switch, search and the button row; a host with its own toolbar sets `toolbar` false. */
  private _toolbar(shown: Row[], can: boolean, ask: (mode: 'import' | 'export', run?: () => void) => (e: MouseEvent) => void): TemplateResult {
    return html`
      ${this._kinds.length > 1 ? seg({ role: 'tablist', label: t('transfer.library-view.kind'), value: this._kind, items: this._kinds.map((k) => ({ value: k, label: LABEL(k) })), onChange: (k) => this._go(k, this._source) }) : nothing}
      ${!this._stateDetail().can.source
        ? nothing
        : seg({
            role: 'radiogroup',
            label: t('transfer.library-view.source'),
            value: this._source,
            items: [
              { value: 'mcu' as const, label: t('transfer.library-view.magic-card-utils') },
              { value: 'card' as const, label: t('transfer.library-view.this-card') },
            ],
            onChange: (s) => this._go(this._kind, s),
          })}
      ${field({
        id: 'q',
        label: t('transfer.library-view.kind-2', { kind: this._kind }),
        control: html`<div class="with-icon"><ha-icon icon="mdi:magnify"></ha-icon><input id="q" class="input" type="search" .value=${this.filter} @input=${(e: Event) => (this.filter = (e.target as HTMLInputElement).value)} /></div>`,
      })}
      <div class="bar">
        ${button({ label: this._sel.size ? t('transfer.library-view.export-n-selected', { n: this._sel.size }) : this._kind === 'image' && this._ix ? this._word('export_all') : t('transfer.library-view.export-all'), icon: 'mdi:export-variant', disabled: !shown.length, onClick: (e) => ask('export', () => void this._export())(e) })}
        ${this._panelCtx && (this._kind === 'icon' || this._kind === 'shape') ? button({ label: this._kind === 'icon' ? t('transfer.library-view.new-icon') : t('transfer.library-view.new-shape'), variant: 'primary', icon: 'mdi:plus', onClick: () => this._open(this._kind) }) : nothing}
        ${this._panelCtx && ALONE.includes(this._kind) && can ? button({ label: this._kind === 'image' ? this._word('new') : this._kind === 'design' ? t('transfer.library-view.new-design') : t('transfer.library-view.new-slider'), variant: 'primary', icon: 'mdi:plus', onClick: () => this._open(this._kind) }) : nothing}
        ${can || (this.inline && this._kind !== 'image') ? button({ label: t('transfer.library-view.import'), icon: 'mdi:import', onClick: ask('import') }) : nothing}
      </div>
    `;
  }

  render(): TemplateResult {
    const shown = this._shown();
    const can = this._admin && this._source === 'mcu' && this._status === 'ok';
    const p = this._panel;
    const ask = (mode: 'import' | 'export', run?: () => void) => (e: MouseEvent): void => {
      this._opener = e.currentTarget as HTMLElement;
      if (run) run();
      else this._panel = { mode };
    };
    return html`
      <div class="wrap" lang=${locale()}>
        ${this.toolbar ? this._toolbar(shown, can, ask) : nothing}
        ${this.inline && this._source === 'card' ? html`<p class="help">${t('transfer.library-view.imported-items-are-saved-in-this-card')}</p>` : nothing}
        ${this._msg ? notice({ tone: this._bad ? 'error' : 'success', text: this._msg, transient: true }) : nothing}
        ${this.toolbar ? html`<div role="status" aria-live="polite" class="help">${this._msg ? '' : this._status === 'ok' ? count(shown.length, this._kind) : ''}</div>` : nothing}
        ${this._body(shown, can)}
      </div>
      ${p
        ? html`<mc-ui-window
            variant="sheet"
            heading=${p.mode === 'import' ? t('transfer.library-view.import') : t('transfer.library-view.export')}
            closeLabel=${t('transfer.library-view.close')}
            movable
            resizable
            maximizable
            moveLabel=${t('transfer.library-view.move-window')}
            resizeLabel=${t('transfer.library-view.resize-window')}
            maximizeLabel=${t('transfer.library-view.maximise')}
            restoreLabel=${t('transfer.library-view.restore-size')}
            .dismissible=${false}
            .opener=${this._opener}
            @mc-window-close=${this._closePanel}
          >
            <mc-transfer-panel
              host=${this._panelCtx ? 'mcu-panel' : 'card-editor'}
              .accept=${ALONE.includes(this._kind) ? [this._kind] : HOST_KINDS[this._panelCtx ? 'mcu-panel' : 'card-editor'].filter((k) => !ALONE.includes(k))}
              .mode=${p.mode}
              .exportItems=${p.exportItems}
              .taken=${this._taken}
              .entities=${this._entityIds()}
              .reserved=${this._reserved}
              .takenName=${this._takenName}
              .hasLibrary=${this._kind === 'theme' ? !!this.presets : this._intoCard || this._status !== 'missing'}
              @mc-transfer-import=${this._import}
              @mc-transfer-close=${this._closePanel}
            ></mc-transfer-panel>
          </mc-ui-window>`
        : nothing}
    `;
  }

  private _body(shown: Row[], can: boolean): TemplateResult {
    const s = this._status;
    if (s === 'loading') return html`<p class="help">${t('transfer.library-view.loading')}</p>`;
    if (s === 'missing' || s === 'error') {
      const older = this._kind === 'theme' ? t('transfer.library-view.update-magic-card-utils-to-keep-theme') : this._kind === 'image' ? t('transfer.library-view.images-need-magic-card-utils-it-is') : t('transfer.library-view.keep-your-own-items-on-every-dashboard');
      return empty({
        icon: 'mdi:cloud-off-outline',
        title: s === 'error' ? t('transfer.library-view.could-not-reach-magic-card-utils-your') : older,
        action: s === 'error' ? { label: t('transfer.library-view.try-again'), onClick: () => { this._src.reset(); void this._load(); } } : undefined,
      });
    }
    if (!shown.length) return empty({ icon: 'mdi:tray-remove', title: this.filter ? t('transfer.library-view.kind-3', { kind: this._kind, q: this.filter }) : t('transfer.library-view.kind-4', { kind: this._kind }) });
    if (this.layout === 'cards' && !this._cardsFailed) {
      // the card markup is a lazy chunk; the rows wait for it rather than flash
      if (!this._cards) return html`<p class="help">${t('transfer.library-view.loading')}</p>`;
      return this._renderCards(shown, can, this._cards);
    }
    return html`<div class="rows" role="list">${shown.map((r) => this._item(r, can))}</div>`;
  }

  /** What one item shows and can do, for the row and the card alike. */
  private _parts(r: Row, can: boolean, card: boolean) {
    const e = this._edit?.id === r.id ? this._edit.kind : undefined;
    const set = (kind: 'rename' | 'delete' | 'duplicate' | undefined) => () => {
      const back = `.acts button:nth-last-child(${this._edit?.kind === 'delete' ? 1 : this._edit?.kind === 'duplicate' ? 3 : 2})`;
      this._edit = kind ? { id: r.id, kind } : undefined;
      this._fr(r.id, kind ? (kind === 'delete' ? ':scope > button:last-child' : '.input') : back, kind ? (kind === 'delete' ? '.edit button:last-of-type' : '.input') : '.more');
    };
    const slider = this._kind === 'slider' || this._kind === 'design';
    const edit = this._panelCtx && !e && OPENS.includes(this._kind) && (!slider || can);
    const image = this._kind === 'image' ? (r.src as ImageSummary) : undefined;
    const keyed = (run: (v: string) => void) => (ev: KeyboardEvent): void => {
      if (ev.key === 'Enter') run((ev.target as HTMLInputElement).value);
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        set(undefined)();
      }
    };
    const x = this.rowExtra?.(this._kind, r.id);
    const typed = (ev: Event): string => (ev.currentTarget as HTMLElement).closest('.row, .card')!.querySelector<HTMLInputElement>('.input')!.value;
    const line = image && this._ix?.row(image);
    const sub = line ? [r.id, line.meta].filter(Boolean).join(' · ') : x?.meta ? `${r.id} · ${x.meta}` : r.id;
    const input = (aria: string, value: string, run: (v: string) => void) => html`<input class="input" aria-label=${aria} .value=${value} maxlength="80" @keydown=${keyed(run)} />`;
    const field =
      this._mapping?.id === r.id
        ? html`<mc-map-entities .value=${this._mapping.data} .entities=${this._entityIds()} @mc-map-apply=${(ev: CustomEvent<{ data: unknown }>) => void this._mapSave(r, this._mapping!.item, ev.detail.data, this._mapping!.slow)} @mc-map-cancel=${() => (this._mapping = undefined)}></mc-map-entities>`
        : e === 'rename'
          ? input(t('transfer.library-view.new-name-for-name', { name: r.name }), r.name, (v) => void this._rename(r, v))
          : e === 'duplicate'
            ? input(this._word('copy_label', { name: r.name }), this._word('copy_name', { name: r.name }), (v) => void this._duplicate(r, v))
            : undefined;
    const trail =
      e === 'rename' || e === 'duplicate'
        ? html`${button({ label: e === 'rename' ? t('transfer.library-view.save') : this._word('create_copy'), size: 'sm', onClick: (ev) => void (e === 'rename' ? this._rename(r, typed(ev)) : this._duplicate(r, typed(ev))) })}${button({ label: t('transfer.library-view.cancel'), variant: 'text', size: 'sm', onClick: set(undefined) })}`
        : e === 'delete'
          ? html`<span class="help" role="alert">${this._kind === 'theme' ? t('transfer.library-view.delete-name-themes-you-applied-stay', { name: r.name }) : this._kind === 'image' ? this._word('delete_confirm', { name: r.name }) : slider ? t('transfer.library-view.delete-name-cards-keep-their-own-copy', { name: r.name }) : t('transfer.library-view.delete-name-cards-that-use-it-keep-their', { name: r.name })}</span>
                ${button({ label: t('transfer.library-view.delete'), variant: 'danger', size: 'sm', onClick: () => void this._delete(r) })}${button({ label: t('transfer.library-view.cancel'), variant: 'text', size: 'sm', onClick: set(undefined) })}`
          : undefined;
    const view = image && !this._admin;
    const act = (id: Act['id'], rowLabel: string, label: string, icon: string, run: () => void, danger = false): Act => ({ id, rowLabel, label, icon, run, danger });
    const acts: Act[] = [
      ...(edit ? [act('edit', view ? this._word('view', { name: r.name }) : t('transfer.library-view.edit-name', { name: r.name }), view ? t('transfer.library-view.view') : t('transfer.library-view.edit'), view ? 'mdi:eye-outline' : 'mdi:pencil-outline', () => this._open(this._kind, r.id))] : []),
      ...(can && !e && image?.bindings ? [act('map', t('transfer.library-view.map-entities-for-name', { name: r.name }), t('transfer.library-view.map-entities'), 'mdi:link-variant', () => void this._mapOpen(r))] : []),
      ...(can && !e && (image || (slider && this._ix)) ? [act('duplicate', this._word('duplicate', { name: r.name }), t('transfer.library-view.duplicate'), 'mdi:content-copy', set('duplicate'))] : []),
      ...(can && !e ? [act('rename', t('transfer.library-view.rename-name', { name: r.name }), t('transfer.library-view.rename'), 'mdi:rename-box', set('rename'))] : []),
      // only a card's menu has room for Export; a row has the buttons above the list
      ...(card && !e ? [act('export', t('transfer.library-view.export'), t('transfer.library-view.export'), 'mdi:export-variant', () => void this._export([r.id]))] : []),
      ...(can && !e ? [act('delete', t('transfer.library-view.delete-name', { name: r.name }), t('transfer.library-view.delete'), 'mdi:delete-outline', set('delete'), true)] : []),
    ];
    return { e, set, image, sub, x, line, field, trail, acts };
  }

  private _item(r: Row, can: boolean): TemplateResult {
    const { sub, x, line, field, trail, acts } = this._parts(r, can, false);
    const thumb = line?.thumb ? html`<img class="thumb" src=${line.thumb} alt="" loading="lazy" />` : undefined;
    const check = {
      label: t('transfer.library-view.select-name', { name: r.name }),
      checked: this._sel.has(r.id),
      onChange: (on: boolean) => this._pick(r.id, on),
    };
    return row({
      id: r.id,
      name: r.name,
      sub,
      lead: thumb ?? x?.thumb,
      check,
      selected: this._panelCtx && !!this.selectedId && this.selectedId === r.id,
      content: field ?? (this._panelCtx ? html`<button type="button" class="name" aria-current=${this.selectedId === r.id ? 'true' : 'false'} @click=${() => void this._select(r)}><bdi>${r.name}</bdi><small>${sub}</small></button>` : undefined),
      actions: acts.map((a) => ({ label: a.rowLabel, icon: a.icon, iconOnly: true as const, variant: a.danger ? ('danger' as const) : undefined, onClick: a.run })),
      trail,
    });
  }

  private _pick(id: string, on: boolean): void {
    const n = new Set(this._sel);
    if (on) n.add(id);
    else n.delete(id);
    this._sel = n;
  }

  private _card(r: Row, can: boolean): LibraryCard {
    const { image, sub, x, line, field, trail, acts, e } = this._parts(r, can, true);
    const primary = acts.find((a) => a.id === 'edit');
    const path = this._kind === 'icon' ? this._icons.get(r.id) : undefined;
    const mapping = this._mapping?.id === r.id;
    return {
      id: r.id,
      name: r.name,
      sub,
      preview: line?.thumb ? { src: line.thumb } : x?.thumb ? { node: x.thumb } : image?.thumb ? { src: image.thumb } : path ? { path } : undefined,
      placeholder: PLACEHOLDER[this._kind],
      selected: this._panelCtx && !!this.selectedId && this.selectedId === r.id,
      picked: this._sel.has(r.id),
      selectedLabel: t('transfer.library-view.selected'),
      checkLabel: t('transfer.library-view.select-name', { name: r.name }),
      moreLabel: t('transfer.library-view.more-actions-for-name', { name: r.name }),
      primary: primary ? { label: primary.label, aria: primary.rowLabel } : undefined,
      menu: acts.filter((a) => a.id !== 'edit').map(this._menuItem),
      edit: e && !mapping ? html`${field}${trail}` : undefined,
      wide: mapping ? field : undefined,
    };
  }

  private _menuItem = (a: Act): LibraryCardMenuItem => ({ id: a.id, label: a.label, icon: a.icon, ...(a.danger ? { danger: true } : {}), ...(a.id === 'export' || a.id === 'delete' ? { separatorBefore: true } : {}) });

  private _renderCards(shown: Row[], can: boolean, cards: LibraryCards): TemplateResult {
    const byId = (id: string): Row | undefined => this._rows.find((r) => r.id === id);
    const open = (id: string): void => {
      const r = byId(id);
      if (r) this._parts(r, can, true).acts.find((a) => a.id === 'edit')?.run();
    };
    const tap = (id: string): void => {
      const r = byId(id);
      if (!r) return;
      if (this._panelCtx) void this._select(r);
      else this._pick(id, !this._sel.has(id));
    };
    const m = this._menu;
    const mr = m && byId(m.id);
    return cards.render({
      label: LABEL(this._kind),
      cards: shown.map((r) => this._card(r, can)),
      menu: m && mr ? { id: m.id, anchor: m.anchor, label: t('transfer.library-view.more-actions-for-name', { name: mr.name }), items: this._parts(mr, can, true).acts.filter((a) => a.id !== 'edit').map(this._menuItem) } : undefined,
      on: {
        tap,
        // Enter or a double click opens; an item with nothing to open (animations, themes) is picked instead
        open: (id) => {
          const r = byId(id);
          if (r) (this._parts(r, can, true).acts.some((a) => a.id === 'edit') ? open : tap)(id);
        },
        check: (id, on) => this._pick(id, on),
        primary: open,
        more: (id, anchor) => {
          // the press on the button that closed the menu is not a second press that opens it again
          if (this._menu?.id === id) this._menu = undefined;
          else if (this._menuClosed.id !== id || Date.now() - this._menuClosed.at > 400) this._menu = { id, anchor };
        },
        pick: (id, item) => {
          const r = byId(id);
          this._menu = undefined;
          if (!r) return;
          // an export window hands focus back to the "..." button; the other items move focus on their own
          this._opener = m?.anchor ?? this._opener;
          this._parts(r, can, true).acts.find((a) => a.id === item)?.run();
        },
        close: (reason) => {
          if (reason === 'outside' && this._menu) this._menuClosed = { id: this._menu.id, at: Date.now() };
          this._menu = undefined;
        },
      },
    });
  }
}
