import { LitElement, html, css, nothing, TemplateResult, PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { EditorMode, EditorState, HomeAssistant } from '../../types';
import type { EditorStateManager } from '../state/editor-state';
import type { Inspector } from '../inspector/inspector';
import type { StructureOutline } from './structure-outline';
import type { Selection } from './selection';
import { describeSelection, selectionFromPath, selectionKey } from './selection';
import { kitTopbar } from '../../ui-kit/css/extras';
import { kitLip } from '../../ui-kit/css/lip';
import { kitBlueprint } from '../../ui-kit/css/blueprint';
import { defineUiKit, loadStudioFonts } from '../../ui-kit';
import { readDirection } from '../../ui-kit/controllers/direction';
import { PanelLips } from '../../ui-kit/controllers/panel-lips';
import type { PanelLipSpec, PanelLipStrings } from '../../contracts/ui-kit';
import type { FrameMeasure, FrameStartChange, StudioFrameElement, StudioFrameStrings } from '../../contracts/studio-frame';
import { editorSystem } from '../../css/editor-stack';
import { canvasHint, type StudioCanvas } from './studio-canvas';
import { CanvasWidth, CanvasWidthOption, DetectedView, OPTION_IDS, OPTION_LABELS, OPTION_NAMES, autoWidth, detectView, overrideWidth } from './view-detect';
import { countModules } from './selection';

import { closeMoreInfo, feedMoreInfo, openMoreInfo } from './studio-more-info';
import './studio-canvas';
import './structure-outline';
import './template-bar';
import '../inspector/inspector';
import '../modes/yaml-editor';
import { t, m, type MessageIndex } from '../i18n';

/** What the live canvas reports about the artwork (the canvas's `mc-canvas-measure` event). */
interface CanvasMeasure {
  width: number;
  height: number;
  selection: FrameMeasure['selection'];
}

/** Grid step of the stage in px. */
const GRID_PX = 16;
/** Artwork size used until the canvas has measured itself. */
const FALLBACK_W = 400;
const FALLBACK_H = 600;

const MODES: Array<{ id: EditorMode; label: MessageIndex }> = [
  { id: 'form', label: m('card-editor.studio.form') },
  { id: 'yaml', label: m('card-editor.studio.yaml') },
];

/** Ctrl+\ on most systems, the command key on Apple ones. */
function shortcutKeys(): string {
  return /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘\\' : 'Ctrl+\\';
}

/** The lip of each side panel: fixed name, noun for announcements, and the tooltips. */
function lipSpecs(): PanelLipSpec[] {
  const keys = shortcutKeys();
  return [
    { id: 'layers', side: 'start', controls: 'layers', name: t('card-editor.studio.layers-panel'), noun: t('card-editor.studio.layers'),
      hideLabel: t('card-editor.studio.hide-noun-keys', { noun: t('card-editor.studio.layers'), keys }), showLabel: t('card-editor.studio.show-noun-keys', { noun: t('card-editor.studio.layers'), keys }) },
    { id: 'inspector', side: 'end', controls: 'inspector', name: t('card-editor.studio.inspector-panel'), noun: t('card-editor.studio.inspector'),
      hideLabel: t('card-editor.studio.hide-noun-keys', { noun: t('card-editor.studio.inspector'), keys }), showLabel: t('card-editor.studio.show-noun-keys', { noun: t('card-editor.studio.inspector'), keys }) },
  ];
}

function lipStrings(locale: string): PanelLipStrings {
  const hintOne = t('card-editor.studio.the-noun-panel-is-hidden-as-you-left-it', { noun: '{noun}' });
  return {
    locale,
    hidden: t('card-editor.studio.panels-hidden', { panels: '{panels}' }),
    shown: t('card-editor.studio.panels-shown', { panels: '{panels}' }),
    hintOne,
    hintMany: t('card-editor.studio.some-panels-are-hidden-as-you-left-them'),
    hintMigrated: hintOne,
    hintShortcut: t('card-editor.studio.shortcut-keys', { keys: shortcutKeys() }),
    gotIt: t('card-editor.studio.got-it'),
  };
}

function isTyping(e: Event): boolean {
  const t = e.composedPath()[0];
  if (!(t instanceof HTMLElement)) return false;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
}

/** Next index for roving-tabindex keys in a tablist / radiogroup, or undefined. */
function rovingIndex(key: string, idx: number, len: number, rtl = false): number | undefined {
  const map: Record<string, number> = {
    [rtl ? 'ArrowLeft' : 'ArrowRight']: (idx + 1) % len,
    [rtl ? 'ArrowRight' : 'ArrowLeft']: (idx - 1 + len) % len,
    Home: 0,
    End: len - 1,
  };
  return map[key];
}

/**
 * Full-screen studio: a native modal `<dialog>` (top layer, above HA's own dialog) with a topbar,
 * layers, live canvas and inspector. Fires `studio-close` (bubbles, composed) on Back / Done / Escape.
 * Slotted children render inside the dialog, so pickers opened from the studio stack above it.
 */
@customElement('mc-studio')
export class Studio extends LitElement {
  @property({ attribute: false }) stateManager?: EditorStateManager;
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ type: Boolean }) open = false;
  /** The dashboard config HA gives the card editor (views); read to match the canvas width to the view. */
  @property({ attribute: false }) lovelace?: unknown;

  @state() private _state?: EditorState;
  @state() private _view: DetectedView = { kind: 'unknown', reason: '' };
  /** The user's pick; null = follow the view. Lives as long as this dialog. */
  @state() private _override: CanvasWidthOption | null = null;
  /** Mirror of the frame's narrow Layers overlay; not reactive, so the toggle click does not re-render the studio. */
  private _showLayers = false;
  /** Modified only mirrors the frame's switch, which starts off at every opening. */
  @state() private _modifiedOnly = false;
  /**
   * Preview: the canvas card runs live (real actions) and the studio is read-only. Layers, inspector and
   * the YAML editor stay mounted (hidden), so leaving brings everything back as it was. Never kept across openings.
   */
  @state() private _live = false;
  /** The Escape that left Preview also raises a dialog `cancel` in the same task: that one must not close the studio. */
  private _swallowCancel = false;

  /** Panel lips: hide and show Layers and Inspector, remembered per device; Ctrl/Cmd + \ toggles the column panels. */
  private readonly _lips = new PanelLips(this, {
    editor: 'card-studio',
    panels: lipSpecs(),
    strings: lipStrings('en'),
    keys: 'manual',
  });
  private _lipLocale = 'en';
  /** Layers and the inspector open beside the stage from 1024 px; below that they open over it (Layers by its toggle, the inspector as the frame's sheet). */
  private readonly _wideLayers = typeof window !== 'undefined' ? window.matchMedia?.('(min-width: 1024px)') : undefined;
  /** The inspector was open when Preview began: it comes back when Preview ends. */
  private _drawerBeforeLive = false;
  private _onViewport = (): void => {
    // the inspector is a sheet below 1024 px: close it when the window narrows, open it again when it widens
    if (this.open && !this._live) {
      if (this._wideLayers?.matches ?? true) this._openDrawer();
      else this._frame?.closeDrawer('stage');
    }
    this.requestUpdate();
  };
  @state() private _canvasMeasure: CanvasMeasure | null = null;
  private _lastPath = '';
  /** The selection count when the studio opened, and at the last look. */
  private _seqAtOpen = 0;
  private _lastSeq = 0;
  /** Something was selected since the studio opened. Card and "nothing" are both a null path, so the path alone cannot tell. */
  private _picked = false;

  private _unsubscribe?: () => void;
  private _subscribedTo?: EditorStateManager;
  private _focusSel: string | null = null;
  /** The Layers overlay was opened for a rename from the canvas (it closes again afterwards). */
  private _layersForRename = false;

  private get _frame(): StudioFrameElement | null {
    return this.shadowRoot?.querySelector('mc-ui-studio-frame') ?? null;
  }

  /** Layers beside the stage: the remembered panel state at 1024 px and wider, the toggle's own state below. */
  private get _layersOpen(): boolean {
    if (this._live) return false;
    return (this._wideLayers?.matches ?? true) ? !this._lips.isHidden('layers') : this._showLayers;
  }

  get inspector(): Inspector | null {
    return this.shadowRoot?.querySelector('mc-inspector') ?? null;
  }

  private get _dialog(): HTMLDialogElement | null {
    return this.shadowRoot?.querySelector('dialog') ?? null;
  }

  connectedCallback(): void {
    super.connectedCallback();
    defineUiKit();
    void loadStudioFonts();
    this._wideLayers?.addEventListener?.('change', this._onViewport);
    this.addEventListener('keydown', this._onShortcut, { capture: true });
    if (this.stateManager && !this._unsubscribe) this._subscribe();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._wideLayers?.removeEventListener?.('change', this._onViewport);
    this.removeEventListener('keydown', this._onShortcut, { capture: true });
    this._unsubscribe?.();
    this._unsubscribe = undefined;
    this._subscribedTo = undefined;
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has('stateManager') && this.stateManager !== this._subscribedTo) this._subscribe();
    // The view is read when the studio opens, and again when `lovelace` arrives later.
    if ((changed.has('open') && this.open) || changed.has('lovelace')) this._detect();
    // every opening and closing starts in editing (here, so it costs no second update)
    if (changed.has('open')) {
      this._modifiedOnly = false;
      this._live = false;
      if (this.open) this._lips.restore();
      this._picked = false;
      this._seqAtOpen = this.stateManager?.selectionSeq ?? 0;
    }
    if (this._state?.selectedPath || this._state?.selectedFlow || (this.stateManager?.selectionSeq ?? 0) !== this._seqAtOpen) this._picked = true;
    const language = this.hass?.locale?.language ?? 'en';
    if (language !== this._lipLocale) {
      this._lipLocale = language;
      this._lips.setPanels(lipSpecs(), lipStrings(language));
    }
    // a panel has a lip only while it is a column beside the canvas (the layout breakpoints below)
    this._lips.suspended = this._live;
    this._lips.columns({ layers: this.open && (this._wideLayers?.matches ?? true), inspector: false });
    // every opening shows Layers beside the stage, whatever an earlier visit left behind
    if (changed.has('open') && this.open) this._lips.show('layers');
    this.setAttribute('data-bp-mode', this.hass?.themes?.darkMode ? 'dark' : 'light');
  }

  private _detect(): void {
    const card = this.stateManager?.getState().config as unknown as Record<string, unknown> | undefined;
    this._view = detectView(this.lovelace, window.location.pathname, card);
  }

  private get _width(): CanvasWidth {
    return this._override ? overrideWidth(this._override, this._view) : autoWidth(this._view);
  }

  private _onMatchView = (): void => {
    this._override = null;
    this._focusSel = '.devices [aria-checked="true"]';
  };

  private _subscribe(): void {
    this._unsubscribe?.();
    this._subscribedTo = this.stateManager;
    this._unsubscribe = this.stateManager?.subscribe((s) => {
      this._state = s;
    });
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has('open')) this._syncOpen();
    if (changed.has('hass')) {
      const host = this._moreInfoHost;
      if (host) feedMoreInfo(host, this.hass);
    }
    if (this._focusSel) {
      this.shadowRoot?.querySelector<HTMLElement>(this._focusSel)?.focus();
      this._focusSel = null;
    }
    this._followSelection();
  }

  /** A new selection opens the drawer; an open or pinned drawer just follows it. */
  private _followSelection(): void {
    const path = this._state?.selectedPath ?? null;
    const seq = this.stateManager?.selectionSeq ?? 0;
    const chosen = seq !== this._lastSeq;
    this._lastSeq = seq;
    const key = path ? JSON.stringify(path) : this._picked ? 'card' : '';
    if (key === this._lastPath) return;
    this._lastPath = key;
    // the card also becomes the selection when the selected item disappears: that opens nothing
    if ((path || chosen) && this.open && !this._live) this._frame?.openDrawer(null, 'selection');
  }

  /** Opens the inspector beside the stage; the frame's drawer toggle takes focus back when it closes with focus inside. */
  private _openDrawer(): void {
    this._frame?.openDrawer(null, 'user');
  }

  private _onCanvasMeasure = (e: Event): void => {
    this._canvasMeasure = (e as CustomEvent<CanvasMeasure>).detail;
  };

  /** Rulers, grid and callouts: the artwork's size, or the width of the chosen view until the canvas has measured itself. */
  private _measure(mode: EditorMode): FrameMeasure | null {
    if (mode !== 'form' && !this._live) return null;
    const c = this._canvasMeasure;
    return {
      width: c?.width || this._width.px || FALLBACK_W,
      height: c?.height || FALLBACK_H,
      grid: GRID_PX,
      selection: c?.selection ?? null,
      zoom: 1,
    };
  }

  private _stringsFor = '';
  private _strings: StudioFrameStrings | null = null;

  /** One object per language, so a studio render that changes no word leaves the frame alone. */
  private _frameStrings(): StudioFrameStrings {
    if (this._strings && this._stringsFor === this._lipLocale) return this._strings;
    this._stringsFor = this._lipLocale;
    return (this._strings = {
      pin: t('card-editor.studio.pin-panel'),
      modifiedOnly: t('card-editor.studio.modified-only'),
      noneModified: t('card-editor.studio.nothing-modified'),
      close: t('card-editor.item-menu.close'),
      drawer: t('card-editor.studio.inspector-panel'),
      zoom: t('card-editor.studio.zoom'),
      startToggle: t('card-editor.studio.layers-2'),
      drawerToggle: t('card-editor.studio.inspector-panel'),
      previewPaused: t('card-editor.studio.preview-paused'),
      previewLive: t('card-editor.studio.preview-live'),
      emptyHint: t('card-editor.studio.pick-a-layer-in-the-list-to-edit-it'),
      startHint: t('card-editor.studio.start-here'),
    });
  }

  private readonly _toggleIcons = {
    start: html`<ha-icon icon="mdi:layers-outline"></ha-icon>`,
    drawer: html`<ha-icon icon="mdi:tune-variant"></ha-icon>`,
  };

  private _selectionLabel(s: EditorState): string {
    return describeSelection(s.config, selectionFromPath(s.selectedPath ?? null)).title;
  }

  /** The frame's Layers toggle (or Escape) changed the start column: the remembered panel state or the narrow overlay follows. Preview disables both toggles, so nothing opens then. */
  private _onFrameStart = (e: Event): void => {
    if (this._live) return;
    const open = (e as CustomEvent<FrameStartChange>).detail?.open;
    if (this._wideLayers?.matches ?? true) {
      // the studio re-renders when the lips change, so a wide slide mirrors the state once it ends
      this._startMirror = !!open;
      clearTimeout(this._startMirrorTimer);
      this._startMirrorTimer = setTimeout(() => this._flushStart(), 600);
    } else this._showLayers = !!open;
  };

  private _startMirror: boolean | null = null;
  private _startMirrorTimer?: ReturnType<typeof setTimeout>;

  private _flushStart(): void {
    clearTimeout(this._startMirrorTimer);
    const open = this._startMirror;
    this._startMirror = null;
    if (open === null) return;
    if (open) this._lips.show('layers');
    else this._lips.hide('layers');
  }

  /** The preview holds still from a slide's start to its end: no re-measure, no re-place. */
  private _onFrameSlide = (): void => {
    const sliding = !!this._frame?.sliding;
    this.shadowRoot?.querySelector<StudioCanvas>('mc-studio-canvas')?.setSliding(sliding);
    if (!sliding) this._flushStart();
  };

  /** Layers closes or opens in the frame's start column (below 1024 px the frame keeps its own overlay state). */
  private _setLayers(open: boolean): void {
    this._showLayers = open;
    this._frame?.setStartOpen(open, 'user');
  }

  private _focusStartToggle(): void {
    this._frame?.shadowRoot?.querySelector<HTMLElement>('[data-bp="toggle-start"]')?.focus();
  }

  /** Ctrl/Cmd + \ shows or hides Layers and the inspector drawer together; below the Layers column it toggles the drawer alone. */
  private _onShortcut = (e: KeyboardEvent): void => {
    if (this._live) return;
    this._flushStart();
    const columns = this._lips.active;
    const inLayers = this._layersHasFocus();
    if (!this._lips.handleKey(e)) return;
    if (inLayers && columns && this._lips.isHidden('layers')) this._focusStartToggle();
    const frame = this._frame;
    if (!frame) return;
    const show = columns ? !this._lips.isHidden('layers') : !frame.drawerOpen;
    if (show) frame.openDrawer(null, 'user');
    else frame.closeDrawer('user');
  };

  /** Work on the stage closes an unpinned drawer. Captured on the frame, because modules stop the event before the canvas sees it and the canvas only covers the card. */
  private _onStagePointerDown = (e: Event): void => {
    const path = e.composedPath();
    const onStage = path.some((n) => n instanceof HTMLElement && (n.dataset?.bp === 'stage' || n.slot === 'stage'));
    if (!onStage || path.some((n) => n instanceof HTMLElement && n.dataset?.bp === 'zoom')) return;
    this._frame?.stageWork();
  };
  private readonly _stageCapture = { handleEvent: (e: Event): void => this._onStagePointerDown(e), capture: true };

  /** Focus sits inside the Layers panel; hiding it from the keyboard must hand focus to its toggle. */
  private _layersHasFocus(): boolean {
    return !!this.shadowRoot?.querySelector('#layers')?.matches(':focus-within');
  }

  private _syncOpen(): void {
    this._closeMoreInfo();
    const dlg = this._dialog;
    if (!dlg) return;
    if (this.open && !dlg.open) {
      dlg.showModal();
      this._showLayers = false;
      this._frame?.setStartOpen(this._layersOpen, 'user');
      if (this._wideLayers?.matches ?? true) this._openDrawer();
      const canvas = this.shadowRoot?.querySelector<StudioCanvas>('mc-studio-canvas');
      canvas?.updateComplete.then(() => canvas.focusCanvas());
    } else if (!this.open && dlg.open) {
      dlg.close();
    }
  }

  private _close = (): void => {
    this.dispatchEvent(new CustomEvent('studio-close', { bubbles: true, composed: true }));
  };

  /** Layers "Edit": the module is selected; hide the Layers overlay (narrow) and focus the inspector. */
  private _onEditModule = (): void => {
    if (!(this._wideLayers?.matches ?? true)) this._setLayers(false);
    // Edit is an explicit "edit this": the drawer opens first
    this._frame?.openDrawer(null, 'user');
    // the frame shows the drawer (and queues its own focus) on its update; the inspector takes focus after both
    void (async () => {
      await (this._frame as (StudioFrameElement & { updateComplete?: Promise<unknown> }) | null)?.updateComplete;
      await this.inspector?.updateComplete;
      this.inspector?.focusInspector();
    })();
  };

  /** Rename from the canvas menu: the Layers field (the overlay opens when narrow); focus returns to the canvas. */
  private _onRenameRequest = async (e: Event): Promise<void> => {
    const d = (e as CustomEvent<{ sel: Selection; returnFocus?: HTMLElement }>).detail;
    if (!d) return;
    if (!this._showLayers && !(this._wideLayers?.matches ?? true)) {
      this._setLayers(true);
      this._layersForRename = true;
    }
    if (this._lips.isHidden('layers')) await this._lips.reveal('layers');
    await this.updateComplete;
    this.shadowRoot?.querySelector<StructureOutline>('mc-structure-outline')?.startRename(selectionKey(d.sel), d.returnFocus);
  };

  private _onRenameDone = (): void => {
    if (this._layersForRename) this._setLayers(false);
    this._layersForRename = false;
  };

  /** Copy / paste feedback from the Layers menus goes to the canvas status capsule. */
  private _onStatus = (e: Event): void => {
    const message = (e as CustomEvent<{ message: string }>).detail?.message;
    if (message) this.shadowRoot?.querySelector<StudioCanvas>('mc-studio-canvas')?.showStatus(message);
  };

  // ── dialog events ──

  private _onCancel = (e: Event): void => {
    e.preventDefault();
    if (this._live || this._swallowCancel) {
      // Escape in Preview ends Preview, never the studio
      if (this._live) this._setLive(false);
      return;
    }
    this._close();
  };

  /** Preview on or off. Both ways leave focus on the toggle (the control just used; never on a live card control). */
  private _setLive(on: boolean): void {
    if (on === this._live) return;
    this._live = on;
    if (on) {
      this._drawerBeforeLive = !!this._frame?.drawerOpen;
      this._frame?.closeDrawer('user');
    } else if (this._drawerBeforeLive && (this._wideLayers?.matches ?? true)) {
      this._drawerBeforeLive = false;
      this._openDrawer();
    }
    this._focusSel = '.preview-toggle';
    if (!on) this._closeMoreInfo();
  }

  private get _moreInfoHost(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('.more-info-host') ?? null;
  }

  private _closeMoreInfo(): void {
    const host = this._moreInfoHost;
    if (host) closeMoreInfo(host);
  }

  /** A more-info action in the live card: HA's dialog opens inside the studio, above it. */
  private _onMoreInfo = (e: Event): void => {
    e.stopPropagation(); // handled here: it must not keep bubbling into HA's dialog
    const host = this._moreInfoHost;
    const entityId = (e as CustomEvent<{ entityId?: string }>).detail?.entityId;
    if (this._live && host && entityId) openMoreInfo(host, this.hass, entityId);
  };

  /** Native close without a cancel event (e.g. the browser's repeated-Escape escape hatch). */
  private _onNativeClose = (e: Event): void => {
    // Only the studio dialog's own close: a bubbling `close` from slotted content is not ours.
    if (e.target !== e.currentTarget) return;
    if (this.open) this._close();
  };

  /**
   * Bubble-phase listener on the <dialog>: in-dialog handlers run first, then nothing leaves the studio.
   */
  private _onKeydown = (e: KeyboardEvent): void => {
    e.stopPropagation();
    const sm = this.stateManager;
    if (!sm || e.defaultPrevented) return;
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (key === 'z' || key === 'y')) {
      if (isTyping(e)) return; // native text undo
      e.preventDefault();
      if (this._live) return; // the config is read-only in Preview
      if (key === 'y' || e.shiftKey) sm.redo();
      else sm.undo();
      return;
    }
    if (e.key !== 'Escape') return;
    if (!this._live && this._showLayers && !(this._wideLayers?.matches ?? true)) {
      e.preventDefault();
      this._setLayers(false);
      this._focusStartToggle();
      return;
    }
    // Escape inside a picker modal (a <dialog> or role="dialog" inside the studio's own dialog) must
    // not close the whole studio.
    const path = e.composedPath();
    const inner = path.slice(0, Math.max(0, path.indexOf(e.currentTarget as EventTarget)));
    const nested = inner.some((t) => t instanceof HTMLDialogElement || (t instanceof HTMLElement && t.getAttribute('role') === 'dialog'));
    if (nested) {
      e.preventDefault();
      return;
    }
    if (this._live) {
      e.preventDefault();
      this._setLive(false);
      this._swallowCancel = true;
      setTimeout(() => { this._swallowCancel = false; }, 0);
    }
  };

  // ── topbar ──

  private _onModeKeydown(e: KeyboardEvent, mode: EditorMode): void {
    const next = rovingIndex(e.key, MODES.findIndex((m) => m.id === mode), MODES.length, readDirection(e.currentTarget as Element) === 'rtl');
    if (next === undefined) return;
    e.preventDefault();
    this._focusSel = '.mode [aria-selected="true"]';
    this.stateManager?.setEditorMode(MODES[next].id);
  }

  private _setWidth(id: CanvasWidthOption): void {
    // The checked option is already what is drawn: choosing it changes nothing.
    if (id !== this._width.option) this._override = id;
  }

  private _onDeviceKeydown(e: KeyboardEvent): void {
    const next = rovingIndex(e.key, OPTION_IDS.indexOf(this._width.option), OPTION_IDS.length, readDirection(e.currentTarget as Element) === 'rtl');
    if (next === undefined) return;
    e.preventDefault();
    this._setWidth(OPTION_IDS[next]);
    this._focusSel = '.devices [aria-checked="true"]';
  }

  private _renderTopbar(s: EditorState, mode: EditorMode): TemplateResult {
    const sm = this.stateManager!;
    const live = this._live;
    return html`
      <div slot="top" class="bar-row">
        <div class="grp">
          <button type="button" class="bar-btn" @click=${this._close}>
            <ha-icon class="back-arrow" icon="mdi:arrow-left"></ha-icon><span class="lbl">${t('card-editor.studio.close')}</span>
          </button>
          <span class="vr" aria-hidden="true"></span>
          <strong class="studio-title">${t('card-editor.studio.magic-card-studio')}</strong>
          <div class="title">
            <strong>${s.config.name?.trim() || t('card-editor.studio.untitled-card')}</strong>
            <mc-template-bar compact .config=${s.config} .hass=${this.hass} .disabled=${live} class=${live ? 'dim' : nothing}></mc-template-bar>
          </div>
        </div>
        <span class="spacer"></span>
        <div class="grp">
          <div class="bar-seg seg mode" role="tablist" aria-label=${t('card-editor.studio.editor-mode')}>
            ${MODES.map((m) => {
              const on = m.id === mode;
              return html`<button
                type="button"
                class="bar-btn"
                role="tab"
                aria-selected=${on ? 'true' : 'false'}
                tabindex=${on ? '0' : '-1'}
                ?disabled=${live}
                @click=${() => sm.setEditorMode(m.id)}
                @keydown=${(e: KeyboardEvent) => this._onModeKeydown(e, mode)}
              >${t(m.label)}</button>`;
            })}
          </div>
          <div class="bar-seg seg devices" role="radiogroup" aria-label=${t('card-editor.studio.canvas-width')} ?hidden=${mode !== 'form' && !live}>
            ${OPTION_IDS.map((id) => {
              const on = id === this._width.option;
              return html`<button
                type="button"
                class="bar-btn"
                role="radio"
                aria-checked=${on ? 'true' : 'false'}
                tabindex=${on ? '0' : '-1'}
                aria-label=${t(OPTION_NAMES[id])}
                title=${t(OPTION_NAMES[id])}
                @click=${() => this._setWidth(id)}
                @keydown=${this._onDeviceKeydown}
              >${t(OPTION_LABELS[id])}</button>`;
            })}
          </div>
        </div>
        <span class="spacer"></span>
        <div class="grp end">
          <button type="button" class="bar-btn preview-toggle" aria-pressed=${live ? 'true' : 'false'}
            title=${live ? t('card-editor.studio.preview-esc-to-return') : t('card-editor.studio.preview-the-card-with-live-actions')}
            @click=${() => this._setLive(!live)}>
            <ha-icon icon=${live ? 'mdi:play-circle' : 'mdi:play-circle-outline'}></ha-icon><span class="lbl">${t('card-editor.studio.preview')}</span>
          </button>
          <span class="live-chip" aria-hidden="true" ?hidden=${!live}>
            <ha-icon icon="mdi:flash-outline"></ha-icon>${t('card-editor.studio.preview-actions-are-live')}
          </span>
          <span class="sr-only" role="status" aria-live="polite">${live ? t('card-editor.studio.preview-actions-are-live') : ''}</span>
          <button type="button" class="bar-btn" aria-label=${t('card-editor.studio.undo-ctrl-z')} title=${t('card-editor.studio.undo-ctrl-z')}
            ?disabled=${live || !sm.canUndo()} @click=${() => sm.undo()}><ha-icon icon="mdi:undo"></ha-icon></button>
          <button type="button" class="bar-btn" aria-label=${t('card-editor.studio.redo-ctrl-y')} title=${t('card-editor.studio.redo-ctrl-y')}
            ?disabled=${live || !sm.canRedo()} @click=${() => sm.redo()}><ha-icon icon="mdi:redo"></ha-icon></button>
          <button type="button" class="bar-btn is-primary" @click=${this._close}>
            <ha-icon icon="mdi:check"></ha-icon><span class="lbl">${t('card-editor.studio.done')}</span>
          </button>
        </div>
      </div>
    `;
  }

  // ── render ──

  protected render(): TemplateResult {
    // The workspace renders only while open: a closed studio keeps no live canvas, layers or inspector fed with hass.
    const s = this._state;
    const sm = this.stateManager;
    const mode: EditorMode = s?.editorMode === 'yaml' ? 'yaml' : 'form';
    const mods = s ? countModules(s.config) : 0;
    const live = this._live;

    return html`
      <dialog
        class="studio ${this._showLayers ? 'show-layers' : ''}"
        aria-label=${t('card-editor.studio.magic-card-studio')}
        @cancel=${this._onCancel}
        @close=${this._onNativeClose}
        @keydown=${this._onKeydown}
      >
        ${this._lips.status()}
        ${s && sm && this.open
          ? html`
              <mc-ui-studio-frame
                studio="card-studio"
                fixed-drawer
                centre-stage
                class=${live ? 'live' : ''}
                .scheme=${this.hass?.themes?.darkMode ? 'dark' : 'light'}
                .strings=${this._frameStrings()}
                .selectionLabel=${this._selectionLabel(s)}
                .measure=${this._measure(mode)}
                .rulers=${mode === 'form' || live}
                toggles
                ?toggles-disabled=${live}
                .toggleIcons=${this._toggleIcons}
                .startOpen=${this._layersOpen}
                .empty=${!this._picked}
                @mc-frame-start=${this._onFrameStart}
                @mc-frame-slide=${this._onFrameSlide}
                @mc-frame-modified=${(e: CustomEvent<{ on: boolean }>) => { this._modifiedOnly = e.detail.on; }}
                @mc-canvas-measure=${this._onCanvasMeasure}
                @pointerdown=${this._stageCapture}
              >
                ${this._renderTopbar(s, mode)}
                <nav slot="start" class="layers" id="layers" aria-label=${t('card-editor.studio.layers-panel')} >
                  <div class="panel-title">
                    <h2>${t('card-editor.studio.layers-2')}</h2>
                    <span class="chip is-count">${t('card-editor.studio.mods', { mods })}</span>
                  </div>
                  <mc-structure-outline .stateManager=${sm} variant="layers" @mc-edit-module=${this._onEditModule}
                    @mc-status=${this._onStatus} @mc-rename-done=${this._onRenameDone}></mc-structure-outline>
                </nav>
                ${mode === 'form' || live
                  ? html`<mc-studio-canvas slot="stage" .stateManager=${sm} .hass=${this.hass} .width=${this._width} .live=${live} @mc-match-view=${this._onMatchView}
                      @mc-edit-module=${this._onEditModule} @mc-rename-request=${this._onRenameRequest}
                      @mc-studio-more-info=${this._onMoreInfo}></mc-studio-canvas>`
                  : nothing}
                ${mode === 'yaml'
                  ? html`
                      <div slot="stage" class="center-alt" ?hidden=${live}>
                        <div class="yaml-view"><mc-yaml-editor .stateManager=${sm} .hass=${this.hass}></mc-yaml-editor></div>
                      </div>
                    `
                  : nothing}
                <mc-inspector slot="drawer" id="inspector" .stateManager=${sm} .hass=${this.hass} variant="studio" .modifiedOnly=${this._modifiedOnly} ?hidden=${live}></mc-inspector>
              </mc-ui-studio-frame>
              <div class="foot" aria-hidden="true" ?hidden=${live || mode !== 'form'}>${canvasHint()}</div>
            `
          : html``}
        <slot></slot>
        <div class="more-info-host"></div>
      </dialog>
    `;
  }

  static styles = [
    editorSystem,
    kitTopbar,
    kitLip,
    kitBlueprint,
    css`
      :host {
        display: contents;
        /* the studio's own chrome and the inspector read the soft-blueprint palette */
        --mc-ground: var(--bp-bg);
        --mc-surface: var(--bp-sheet);
        --mc-text: var(--bp-ink);
        --mc-text-2: var(--bp-mute);
        --mc-divider: var(--bp-line);
        --mc-canvas: var(--bp-bg);
      }
      dialog.studio {
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        max-width: none;
        max-height: none;
        margin: 0;
        padding: 0;
        border: 0;
        inset: 0;
        background: var(--mc-ground);
        color: var(--mc-text);
        font-family: var(--bp-font-ui);
        font-size: 0.875rem;
        line-height: 1.5;
        overflow: hidden;
        opacity: 0;
        transform: scale(0.985);
        transition: opacity 0.2s ease-out, transform 0.2s ease-out;
      }
      dialog.studio[open] {
        display: flex;
        flex-direction: column;
        opacity: 1;
        transform: none;
      }
      @starting-style {
        dialog.studio[open] {
          opacity: 0;
          transform: scale(0.985);
        }
      }
      dialog.studio::backdrop {
        background: transparent;
      }
      @media (prefers-reduced-motion: reduce) {
        dialog.studio {
          transition: none;
        }
      }

      :host([dir='rtl']) .back-arrow {
        transform: scaleX(-1);
      }
      .grp {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .title {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex-wrap: wrap;
      }
      .title strong {
        font-size: 1rem;
        font-weight: 500;
        overflow-wrap: anywhere;
      }
      .vr {
        width: 1px;
        height: 24px;
        background: var(--mc-divider);
      }
      .spacer {
        flex: 1;
      }
      .more-info-host {
        display: contents;
      }

      /* Preview: the pressed state uses the float bar's accent pair; the icon and the chip carry it too, not colour alone */
      .preview-toggle[aria-pressed='true'] {
        background: var(--mc-accent-tint);
        color: var(--mc-accent-ink);
      }
      .live-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 0.8125rem;
        font-weight: 500;
        background: var(--mc-warn-tint);
        color: var(--mc-warn-ink);
        --mdc-icon-size: 16px;
      }
      .live-chip[hidden] {
        display: none;
      }
      .bar-row .bar-seg {
        border: 0;
        box-shadow: 0 0 0 1px var(--bp-line);
      }
      mc-template-bar.dim,
      .mode button:disabled {
        opacity: 0.5;
      }
      .mode button:disabled {
        cursor: default;
      }

      /* the frame lays out the bar, Layers, stage and drawer; these style what sits in them */
      mc-ui-studio-frame {
        flex: 1 1 0;
        min-block-size: 0;
        /* a little wider than the other studios' Layers column; the inspector still fits beside it at 1024 px */
        --bp-layers-w: 280px;
      }
      mc-ui-studio-frame[data-bp-w='mid'] {
        --bp-layers-w: 260px;
      }
      /* the shortcut hint: a thin muted bar under the studio; at a narrow width the text wraps rather than being cut off, never over the stage */
      .foot {
        flex: none;
        box-sizing: border-box;
        padding: 3px 16px;
        border-block-start: 1px solid var(--bp-line);
        background: var(--bp-sheet);
        color: var(--bp-mute);
        font-size: 0.75rem;
        line-height: 20px;
        overflow-wrap: anywhere;
      }
      .foot[hidden] {
        display: none;
      }
      kbd {
        font-family: var(--mc-mono);
        font-size: 0.75rem;
        padding: 0 4px;
        border: 1px solid var(--mc-divider);
        border-radius: 4px;
        background: var(--mc-surface-2);
      }
      /* Done keeps the accent fill; size, icon and focus ring come from the shared bar button */
      .bar-btn.is-primary,
      .bar-btn.is-primary:hover {
        background: var(--mc-accent-fill);
        color: var(--mc-on-accent);
      }
      .bar-btn.is-primary:hover {
        box-shadow: inset 0 0 0 999px rgba(255, 255, 255, 0.1);
      }
      .bar-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        flex: 1;
        min-width: 0;
        padding-block: 4px;
      }
      .bar-row > * {
        flex: none;
      }
      @media (min-width: 700px) {
        .bar-row {
          flex-wrap: nowrap;
        }
      }
      .bar-row > .spacer {
        flex: 1 1 0;
        /* a closed-up spacer must not add its two flex gaps to the bar's 8 px */
        margin-inline: -4px;
      }
      .layers {
        box-sizing: border-box;
        block-size: 100%;
        min-block-size: 0;
        overflow-y: auto;
        padding: 12px 8px;
      }
      .panel-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 8px 8px;
      }
      .panel-title h2 {
        margin: 0;
        font-size: 0.8125rem;
        font-weight: 500;
        color: var(--mc-text-2);
      }
      mc-studio-canvas {
        inline-size: 100%;
      }
      mc-inspector {
        display: block;
        block-size: 100%;
        min-block-size: 0;
      }
      .center-alt {
        inline-size: 100%;
      }
      .yaml-view {
        max-width: 760px;
        margin: 0 auto;
        background: var(--mc-surface);
        border: 1px solid var(--mc-divider);
        border-radius: var(--mc-radius-lg);
        overflow: hidden;
      }
      /* on a phone the name and template chip drop to their own line instead of running off the right edge */
      @media (max-width: 600px) {
        .bar-row > .grp:first-child {
          flex-wrap: wrap;
          max-inline-size: 100%;
        }
        .bar-row > .grp:first-child .vr {
          display: none;
        }
      }
      /* below the label width the bar keeps one line: text goes out of sight, the accessible names stay */
      @media (max-width: 999px) {
        .studio-title {
          display: none;
        }
        .title strong {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .bar-row .bar-btn .lbl {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }
        .live-chip {
          white-space: nowrap;
        }
      }
      /* one line from a tablet up: the card name takes the spare width, so every gap between controls stays 8 px */
      @media (min-width: 700px) and (max-width: 999px) {
        .bar-row > .spacer {
          display: none;
        }
        .bar-row > .grp:first-child,
        .bar-row > .grp:first-child .title {
          flex: 1 1 auto;
          flex-wrap: nowrap;
        }
        .title strong {
          flex: 1 1 0;
          min-inline-size: 4ch;
        }
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    'mc-studio': Studio;
  }
}
