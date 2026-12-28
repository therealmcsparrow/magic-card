import { t } from './i18n';
import { LitElement, html, TemplateResult, nothing, noChange, PropertyValues } from 'lit';
import { directive, Directive } from 'lit/directive.js';
import type { AttributePart } from 'lit';
import {
  ActionsConfig,
  MagicCardConfig,
  HomeAssistant,
  RowConfig,
  ColumnConfig,
  ButtonModuleConfig,
  CardModule,
  DesignConfig,
  DisplayConfig,
  HassEntity,
} from '../types';
import { magicCardStyles } from '../css/css';
import { CARD_TAG, EDITOR_TAG, DEFAULT_LAYOUT, DEFAULT_GAP, NESTED_COLUMN_GAP, TAP_MOVE_TOLERANCE_PX } from '../utils/constants';
import {
  designToStyle,
  controlLook,
  resolveConditionalDesign,
  resolveBorderLength,
  designUsesEntityColor,
  resolveShapeStroke,
  boxShadowToDropShadow,
  shapeElementStyle,
  insetPaddingStyle,
  hoverParts,
  HoverPart,
  setDeclaration,
  splitDeclarations,
  HoverTarget,
  ShapeStroke,
  ResolvedBorderLength,
  } from '../utils/css-utils';
import { cardFrame, cssLengths } from '../utils/safe-css';
import { generateId } from '../utils/id-generator';
import { rowGridTemplate } from '../utils/column-widths';
import type { FxLayer, ResolvedAnimations, ResolvedV2 } from '../anim-studio/resolve';
import { animIfLoaded } from '../utils/anim-seam';
import { hasAnimations } from '../utils/animation.needs';
import { reducedMotion } from '../utils/reduced-motion';
import { onMotionChange } from '../utils/motion-gate';
import { loadRuntime, runtimeIfLoaded } from '../utils/anim-runtime-loader';
import { loadParticles, particlesFailed, particlesIfLoaded } from '../utils/particles-loader';
import { loadEditor } from '../utils/editor-loader';
import { lazyChunks, onDemandChunks } from '../utils/lazy-chunks';
import { LAZY_FEATURES, prefetchLazy } from '../utils/lazy-features';
import { failedChunkNames, onChunkChange, trackHost, untrackHost } from '../utils/lazy-chunk';
import { chunkNotice, noticeStyles, retried } from './chunk-notice';
import { hasFlowLook } from '../contracts/flow-look.needs';
import { animFlashes, renderAnimFx, renderBorderFx, renderRing, renderSeasonal, renderShape, renderValueBg, seasonalInsets, withShapeShadow } from './card-decorations';
import type { SeasonalBudget } from '../utils/seasonal-scenes';
import { SeasonalSeam, seasonalApi } from './seasonal-seam';
import { resolveValueBackground } from '../utils/value-background';
import { customShapesReady, loadCustomShapes } from '../utils/shape-custom-loader';
import { libraryShape, resolveShape, ResolvedShape, watchShapes } from './shape-resolve';
import type { ShapeLookup } from '../contracts/custom-shape';
import type { ResolvedFlow } from '../utils/flow';
import { hasFlows } from '../utils/flows.needs';
import { flowsIfLoaded } from './flows-seam';
import { playTapAnimations } from './tap-fx';
import { resolveRing } from '../utils/ring';
import { childScope, effectiveEntity } from '../utils/entity-scope';
import type { EntityScopeNode } from '../contracts/entity-scope';
import { ModuleRegistry } from '../modules/module-registry';
import { entityStateColor } from '../utils/entity-color';
import { templatesIfLoaded } from './templates-seam';
import { ConfigValidator } from '../services/config-validator';
import { ConditionsService } from '../services/conditions-service';
import { collectDependencies, CardDependencies } from '../services/card-dependencies';
import { TemplateController } from '../services/template-controller';
import { displayString } from '../utils/display-text';
import { SubscriptionController } from '../services/subscription-controller';
import { estimateHeight } from './estimate-height';
import { MediaResolver } from '../services/media-resolver';
import { mediaCssImage } from '../utils/media';
import { loadConfigFonts } from '../utils/google-fonts';
import { isRunnableAction } from '../utils/actions';
import { RenderContext, withRenderContext } from '../services/render-context';
import { renderModuleContent } from '../modules/render-module';
import { runServiceCall, toggleCall, SAFE_TOGGLE_DOMAINS } from '../utils/entity-control';
import { childSlots, parseChildChain } from '../utils/module-path';
import { setI18nLocale } from '../i18n/runtime';
import type { PopupController } from './popup-controller';
import { EditorPlace, holdOutOfFlow, popupHidden } from './popup-nav';
import { popupIfLoaded } from './popup-seam';
import { isPopupEnabled, wantsPopup } from '../utils/popup';
import type { AnimationDoc } from '../anim-studio/model';
import type { SequencePlayer } from './sequence-player';
import { hasLayers, inFlow, layerSlot } from '../layers/layer-slot';
import { canGoStale, createStackHost, layersMove } from '../layers/stack-host';
import { defineBgStack } from '../layers/stack/mc-bg-stack';
import type { CardPause } from './card-pause';
import { buttonStatesIfLoaded } from './button-states-seam';
import type { ButtonStates } from '../button-states/run';
import { partsIfLoaded } from './parts-seam';
import type { Parts } from '../parts';
import { wantsParts } from '../contracts/parts.needs';
import { pauseIfLoaded } from './pause-seam';
import type { StatusController } from '../contracts/card-status';
import { statusIfLoaded } from './status-seam';
import { wantsStatus } from '../contracts/card-status.needs';
import { setCardPaused } from '../icons/offscreen';
import { PAUSE_ATTRIBUTE, PAUSE_WANT_ATTRIBUTE, pauseGap, wantsPause } from '../contracts/card-pause.needs';
import { pauseKey, rememberedPause } from './pause-memory';
import type { Arranged, ArrangedChild, ResolvedLayer } from '../contracts/layer-placement';

/** Gives every module and nested layout child an id, derived from its place when missing; copies only what it changes. */
function withModuleIds(mod: CardModule, fallbackId: string): CardModule {
  if (!mod || typeof mod !== 'object') return mod;
  const id = mod.id || fallbackId;
  const out: CardModule = { ...mod, id };
  if (!childSlots(mod)) return out;
  const rec = out as Record<string, unknown>;
  const ids = (list: unknown, slot: number) =>
    Array.isArray(list) ? (list as CardModule[]).map((child, i) => withModuleIds(child, `${id}~${slot}.${i}`)) : list;
  if (mod.type === 'row' || mod.type === 'tabs') {
    const key = mod.type === 'row' ? 'columns' : 'tabs';
    if (Array.isArray(rec[key])) {
      rec[key] = (rec[key] as Array<Record<string, unknown>>).map((slot, si) =>
        slot && typeof slot === 'object' ? { ...slot, modules: ids(slot.modules, si) } : slot,
      );
    }
  } else if (Array.isArray(rec.modules)) {
    rec.modules = ids(rec.modules, 0);
  }
  return out;
}

/** Any of the tap / hold / double tap actions would run (an entity: the module's, for toggle / more-info). */
function hasRunnableActions(actions: ActionsConfig | undefined, entity?: string): boolean {
  return [actions?.tap_action, actions?.hold_action, actions?.double_tap_action].some((a) => isRunnableAction(a, entity));
}

/** What runs actions: a module, or a row (no entity of its own). */
type Actor = { actions?: ActionsConfig; entity?: string; /** The entity comes from the card or a layout, not from the module itself. */ inherited?: boolean; /** Home Assistant as a button with feedback calls it. */ hass?: HomeAssistant };

/**
 * Elements inside a row that handle a tap themselves: a tap there never also runs the row's action
 * (modules with actions claim their events; these are controls of modules without actions).
 */
const ROW_TAP_EXCLUDE =
  'input, select, textarea, button, a[href], [role="button"], [role="slider"], [role="switch"], [role="tab"], [role="checkbox"], [contenteditable=""], [contenteditable="true"], ha-slider, ha-switch, ha-camera-stream, mc-embedded-card, .mc-slider-pagination';

/** Content of a row that takes the keyboard itself: a row with actions around it is not focusable. */
const ROW_INTERACTIVE = `${ROW_TAP_EXCLUDE}, [tabindex]:not([tabindex="-1"])`;

/** layer-placement: what a row (or the card) holds, and the fill backgrounds its columns handed up. */
interface FillFrame {
  flow: boolean;
  row: boolean;
  out: TemplateResult[];
}

/**
 * The chunks whose failure the card shows in its own place and not with the chunk notice: the keys of LAZY_MODULE_TYPES (their
 * module slot) and `templates` (the template notice).
 */
export const SLOT_NOTICE_CHUNKS: readonly string[] = ['slider', 'markdown', 'modules-extra', 'controls', 'templates'];

/** Counter for RenderContext.instance. */
let cardInstances = 0;

/** A shaped card's border: ha-card's theme border, drawn along the shape. */
const CARD_STROKE: ShapeStroke = {
  width: 'var(--ha-card-border-width, 1px)',
  style: 'solid',
  color: 'var(--ha-card-border-color, var(--divider-color, #e0e0e0))',
};

/** What a shaped row / column / module adds: the shape layer, its stroke, style and shadow wrapper. */
interface ShapeParts {
  shape?: ResolvedShape;
  /** Border length overlay (unshaped elements only: a shape masks its own stroke). */
  border?: ResolvedBorderLength;
  stroke?: ShapeStroke;
  shadow?: string;
  style?: string;
  /** The seasonal decorations' band along the edge (px per side): the shape's content inset adds it. */
  edge?: number[];
}

/** `insets`: padding (px per side) the element keeps for its seasonal decorations. */
function shapeParts(design: DesignConfig | undefined, padding?: string, insets?: number[], lookup?: ShapeLookup): ShapeParts {
  const shape = resolveShape(design, lookup);
  if (!shape) return { border: resolveBorderLength(design), style: insets ? insetPaddingStyle(design, padding, { min: insets }) : undefined };
  return {
    shape,
    stroke: resolveShapeStroke(design),
    shadow: boxShadowToDropShadow(design?.box_shadow),
    style: shapeElementStyle(design, padding, insets),
    edge: insets,
  };
}

/** Rows, columns and modules (nested children included) with ids; missing ones derived from the position. */
function withConfigIds(config: MagicCardConfig): MagicCardConfig {
  return {
    ...config,
    rows: (config.rows || []).map((row, ri) => {
      const rowId = row.id || `row~${ri}`;
      return {
        ...row,
        id: rowId,
        columns: (row.columns || []).map((col, ci) => {
          const colId = col.id || `${rowId}~col${ci}`;
          return { ...col, id: colId, modules: (col.modules || []).map((mod, mi) => withModuleIds(mod, `${colId}~${mi}`)) };
        }),
      };
    }),
  };
}

defineBgStack();

/** Sets an element's inline style one property at a time, so no value can end the declaration and add a rule. */
const cssProps = directive(
  class extends Directive {
    private css?: string;
    render(_css: string) {
      return noChange;
    }
    update(part: AttributePart, [css]: [string]) {
      if (css !== this.css) {
        const el = part.element as HTMLElement;
        const { style } = el;
        if (el.hasAttribute('style')) style.cssText = '';
        splitDeclarations((this.css = css)).forEach((d) => setDeclaration(style, d));
        // an element with nothing to set carries no empty style attribute, as before
        if (!style.length) el.removeAttribute('style');
      }
      return noChange;
    }
  },
);

/** Domains the card picker's first card prefers, in order. */
const STUB_DOMAINS = ['light.', 'switch.', 'fan.', 'climate.', 'cover.', 'media_player.', 'sensor.'];

export class MagicCard extends LitElement {
  static styles = [...magicCardStyles, noticeStyles];

  static properties = {
    hass: { attribute: false },
    editMode: { attribute: false },
    preview: { attribute: false },
    selectedPath: { attribute: false },
    selectedFlow: { attribute: false },
    _config: { state: true },
    _resolvedConfig: { state: true },
    _themeShadow: { state: true },
    _templateNotice: { state: true },
  };

  hass?: HomeAssistant;

  /** Studio canvas mode: tags elements with editor paths, disables actions and template side effects. */
  editMode = false;

  /** Editor preview pause (card-pause 2.0.0): freezes all motion while editing; never remembered, survives setConfig. */
  get previewPaused(): boolean {
    return this._preview;
  }
  set previewPaused(on: boolean) {
    const old = this._preview;
    if (on === old) return;
    this._preview = on;
    if (this._pause) this._pause.preview = on;
    this.requestUpdate('previewPaused', old);
  }

  /** Set by HA's hui-card: the card is shown as a preview (card editor, dashboard in edit mode). */
  preview = false;

  /**
   * Studio canvas: editor path of the selected module ("row.col.module/slot.index/..."), so a tabs or
   * slider layout shows the tab / slide holding a selected child.
   */
  selectedPath?: string;

  /** Studio canvas: key of the selected flow (highlighted by the flows overlay). */
  selectedFlow?: string | null;

  private _config?: MagicCardConfig;

  private _resolvedConfig?: MagicCardConfig;
  /** The last render's config with the matching conditional_appearance rules applied (a rule can set `seasonal`). */
  private _look?: MagicCardConfig;

  /** A shaped card without its own box_shadow: the theme's card shadow as a drop-shadow (read after render). */
  private _themeShadow?: string;
  /** The last render was a shaped card without its own box_shadow. */
  private _readThemeShadow = false;

  /** Unwatch of the template-source subscription, and the name it watches. */
  private _unwatchTemplate?: () => void;
  private _watchedTemplate?: string;
  private _watchedConn?: unknown;
  /** The template could not be shown: the notice says why (status 'missing' | 'unavailable'). */
  private _templateNotice?: 'missing' | 'unavailable';
  private _lookWait = false;
  /** The last render resolved a `custom:` animation (adopt the shared sheet, sync sequences). */
  private _customRendered = false;
  /** A render met a design with animations before the `anim` chunk installed: one render-again callback per card is waiting. */
  private _animWait = false;
  private _offMotion?: () => void;
  /** Re-render on library changes; only once a custom animation was looked up. */
  private _unsubLibrary?: () => void;
  /** Custom sequences of the shadow root, by element (src/card/sequence-player.ts). */
  private readonly _sequences = new Map<Element, SequencePlayer>();
  /** This render's elements (card, rows, columns, module wrappers) with v2 animation data, by `data-mc-v2` index. */
  private _v2Render: Array<{ entries: ResolvedV2[]; stateObj?: HassEntity; entityId?: string }> = [];
  /** Wrappers the v2 runtime was applied to (released when they leave). */
  private _v2Applied = new Set<HTMLElement>();
  /** This render resolved a document that needs the v2 runtime chunk. */
  private _v2Need = false;
  /** The runtime chunk is loading for this card. */
  private _v2Waiting = false;
  /** This render plays a particles v2 document (load the chunk, apply its layers). */
  private _pNeed = false;
  /** Particle layers the particles chunk was applied to (released when they leave). */
  private _pApplied = new Set<HTMLElement>();
  /**
   * `preset: custom:<id>` documents: the library (started lazily, here), then the card's inline
   * `custom_animations`. Cards without custom references never call this, so they cost nothing.
   */
  private readonly _customLookup = (id: string): AnimationDoc | undefined => {
    this._customRendered = true;
    const a = animIfLoaded();
    if (!a) return undefined;
    a.animationLibrary.ensure(this.hass);
    if (!this._unsubLibrary && this.isConnected) this._unsubLibrary = a.animationLibrary.subscribe(this._onLibrary);
    return a.animationLibrary.custom(id, this._resolvedConfig ?? this._config);
  };
  /** A library change waits for its render (shouldUpdate must not drop it). */
  private _libDirty?: boolean;
  private readonly _onLibrary = (): void => {
    this._libDirty = true;
    this.requestUpdate();
  };
  /** Custom shapes: the provider's library, then the card's own `custom_shapes` copies; a library change re-renders. */
  private _unsubShapes?: () => void;
  private readonly _shapes: ShapeLookup = {
    library: (id) => {
      this._unsubShapes ??= watchShapes(() => {
        this._libDirty = true;
        this.requestUpdate();
      });
      return libraryShape(id);
    },
    inline: (id) => (this._resolvedConfig ?? this._config)?.custom_shapes?.[id],
  };
  /** Last fetched config of `_config.template`; re-merged with the local config on every setConfig. */
  private _templateConfig?: MagicCardConfig;
  private _boundRequestUpdate = () => this.requestUpdate();
  /** "On tap" animations of the elements under the pointer (src/card/tap-fx.ts). */
  private _onTapAnimations = (e: PointerEvent) => playTapAnimations(e, this);
  /** Pointer state per module wrapper (weak: a re-rendered wrapper takes its state with it). */
  private _holdTimers = new WeakMap<EventTarget, number>();
  /** Where a pointer went down on a module, to tell a tap / hold from a swipe or scroll. */
  private _downAt = new WeakMap<EventTarget, { x: number; y: number }>();
  /** Every pending hold / tap timer, cleared when the card is disconnected. */
  private _pendingTimers = new Set<number>();
  /**
   * Pointer / key events already taken by a module with actions: a layout module around it (which
   * may have actions of its own) ignores them, so a tap on a child never also runs the parent's
   * action. The event keeps bubbling (a slider still sees the swipe).
   */
  private _claimed = new WeakSet<Event>();
  /** First tap waiting for a possible second one (only when a double tap action is set). */
  private _tapTimers = new WeakMap<EventTarget, number>();
  private static readonly _DOUBLE_TAP_MS = 250;
  /** Jinja templates rendered by modules and template conditions (render_template subscriptions). */
  private readonly _templates = new TemplateController(
    () => this.requestUpdate(),
    () => this.hass?.connection,
  );
  /** Read-only websocket subscriptions modules render from (weather forecasts). */
  private readonly _subscriptions = new SubscriptionController(
    () => this.requestUpdate(),
    () => this.hass?.connection,
  );
  /** Browsed media (media-source ids) shown by the card, resolved and kept fresh. */
  private readonly _media = new MediaResolver(
    () => this.requestUpdate(),
    () => this.hass,
  );
  /** Editor paths of the modules being rendered (innermost last); children extend the top one. */
  private _pathStack: string[] = [];
  /** The card has background_layers or a layered module (layer-placement 1.0.0). */
  private _layerOn = false;
  private _preview = false;
  /** The viewer's Pause motion button and state (contract card-pause 1.0.0); made once the `pause` chunk has installed and a pause is wanted. */
  private _pause?: CardPause;
  /** Storage key of the config setConfig received, and whether that key was left paused (read once per config). */
  private _pauseKey = '';
  private _remembered = false;
  private _pauseWait = false;
  /** The looks per state and tap signs of the card's buttons; made once a button uses them and the chunk is there. */
  private _buttons?: ButtonStates;
  private _parts?: Parts;
  private _pauseReady = (): void => {
    if (this.isConnected) this.requestUpdate();
  };
  /**
   * The pause state when this card shows the button (or an editor preview pause) and the chunk is there; else undefined.
   * While the chunk loads the card renders without pause state and draws again when it has installed.
   */
  private _pauseFor(c: MagicCardConfig): CardPause | undefined {
    if (this._pause) return this._pause;
    if (!this._preview && !wantsPause(c) && !this.hasAttribute(PAUSE_WANT_ATTRIBUTE)) return undefined;
    const mod = pauseIfLoaded();
    if (!mod) {
      this._met.add('pause');
      if (!this._pauseWait) {
        this._pauseWait = true;
        lazyChunks.pause.whenReady(this._pauseReady);
        void lazyChunks.pause.load();
      }
      return undefined;
    }
    const pause = (this._pause = mod.api.create(this));
    pause.preview = this._preview;
    if (!this._pauseKey) this._remember(c);
    pause.config(this._pauseKey, this._remembered);
    return pause;
  }
  private _remember(config: object): void {
    this._pauseKey = pauseKey(config);
    this._remembered = rememberedPause(this._pauseKey);
  }
  /**
   * The pause before the `pause` chunk has installed (or when it never does): a pause the viewer left on holds from the
   * first paint, only while the card shows the button, and stays if the chunk fails. The editor preview pause holds
   * from the first render too, so an animated icon never starts moving before the chunk lands.
   */
  private _earlyPause(c: MagicCardConfig): boolean {
    const on = this._preview || (this._remembered && wantsPause(c));
    this.toggleAttribute(PAUSE_ATTRIBUTE, on);
    setCardPaused(this, on);
    return on;
  }
  /** Rows being rendered (innermost last) and the card: fill row / card backgrounds handed up. */
  private _frames: FillFrame[] = [];
  private _card: FillFrame = { flow: false, row: false, out: [] };
  /** What <mc-bg-stack> takes from the card (bg-stack 1.0.0). */
  private readonly _stackHost = createStackHost(this, () => this._renderContext, () => !!(this._resolvedConfig ?? this._config)?.layers_low_power);
  /** Entity-scope: the entity a module here follows (the card's, or the nearest sharing layout's). */
  private _scope?: string;
  /** UI state of layout modules (active tab, slide), per card and keyed by the module's path. */
  private readonly _uiState = new Map<string, unknown>();
  private readonly _renderContext: RenderContext = {
    instance: `card-${++cardInstances}`,
    template: (template, variables) => this._templates.get(template, variables),
    subscribe: <T>(msg: Record<string, unknown>) => this._subscriptions.get<T>(msg),
    media: (id) => this._media.get(id),
    requestUpdate: () => this.requestUpdate(),
    metChunk: (name) => void this._met.add(name),
    renderChild: (child, index, slot = 0, layer) => {
      const parent = this._pathStack[this._pathStack.length - 1];
      if (parent === undefined) return renderModuleContent(child, this.hass);
      return this._renderModule(child, `${parent}/${slot}.${index}`, layer);
    },
    // a row module's column renders like a card column (design, conditions, valign, editor slot path)
    renderColumn: (col, slot) => {
      const parent = this._pathStack[this._pathStack.length - 1];
      return parent === undefined ? undefined : this._renderColumn(col as ColumnConfig, 0, slot, parent);
    },
    childHidden: (child) => this._hid(child),
    childHasActions: (child) => hasRunnableActions(child.actions, this._entityOf(child)),
    nestedRow: () => {
      const f = this._frames[this._frames.length - 1];
      return f && { layered: f.row && f.flow, hoisted: () => f.out };
    },
    uiState: <T>(key: string) => {
      const id = `${this._pathStack[this._pathStack.length - 1] ?? ''}#${key}`;
      return {
        get: () => this._uiState.get(id) as T | undefined,
        set: (value: T) => {
          this._uiState.set(id, value);
        },
      };
    },
    selectedChild: () => {
      const own = this._pathStack[this._pathStack.length - 1];
      const sel = this.selectedPath;
      if (!this.editMode || own === undefined || !sel) return undefined;
      // a selected tab / column of this module ("path#slot"), or a child below it
      if (sel.startsWith(`${own}#`)) return { slot: Number(sel.slice(own.length + 1)), index: -1 };
      if (!sel.startsWith(`${own}/`)) return undefined;
      return parseChildChain(sel.slice(own.length + 1).split('#')[0])?.[0];
    },
    editMode: false,
  };
  /** Scoped `:hover` rules of the last render, by data-mc-hover id (empty: no hover anywhere). */
  private _hoverRules = new Map<string, HoverPart[]>();
  /** The <style> holding the hover rules; only created once some element has a hover design. */
  private _hoverStyleEl?: HTMLStyleElement;
  private _hoverKey = '';
  private _hoverSheet: CSSStyleSheet | null = null;
  /** Periodic refresh for clocks, time conditions, graph history. */
  private _tickTimer?: number;
  private _tickInterval?: number;
  /** Pop-up mode (config `popup`): hidden on the dashboard, shown in a top-layer dialog. Made once the `popup` chunk has installed and the config sets up a pop-up. */
  private _popupCtl?: PopupController;
  private _popupWait = false;
  private _popupReady = (): void => {
    if (this.isConnected) this.requestUpdate();
  };
  /**
   * A pop-up card on a live dashboard takes no room. It follows the config and the place alone, so it holds before the
   * chunk has loaded; if the chunk failed, the card shows its notice in the flow instead.
   */
  private get _popupHidden(): boolean {
    return popupHidden((this._resolvedConfig ?? this._config)?.popup, this._editorPlace()) && !this._popupFailed;
  }
  private get _popupFailed(): boolean {
    return failedChunkNames().has('popup') && !popupIfLoaded();
  }
  private get _popupOpen(): boolean {
    return !!this._popupCtl?.isOpen;
  }
  /** The controller when the chunk is there; else the card asks for the chunk once and draws again when it has installed. */
  private _popupFor(c: MagicCardConfig): PopupController | undefined {
    if (this._popupCtl) return this._popupCtl;
    if (!wantsPopup(c)) return undefined;
    const mod = popupIfLoaded();
    if (!mod) {
      this._met.add('popup');
      if (!this._popupWait) {
        this._popupWait = true;
        lazyChunks.popup.whenReady(this._popupReady);
        void lazyChunks.popup.load();
      }
      return undefined;
    }
    return (this._popupCtl = mod.api.create(this, {
      config: () => (this._resolvedConfig ?? this._config)?.popup,
      editorPlace: () => this._editorPlace(),
    }));
  }
  /** The card's `seasonal` setting of the config being rendered (a conditional rule can set it). */
  private _seasonalSetting(): MagicCardConfig['seasonal'] {
    return (this._look ?? this._resolvedConfig ?? this._config)?.seasonal;
  }
  /** Seasonal particles of one render pass, over the card's scene and all its seasonal presets. */
  private _budget?: SeasonalBudget;
  /** Undefined until the seasonal chunk has loaded (nothing seasonal is drawn before that). */
  private get _seasonalBudget(): SeasonalBudget | undefined {
    const api = seasonalApi();
    return (this._budget ??= api && new api.SeasonalBudget());
  }
  /** The card's seasonal scene (config `seasonal`): resolution, midnight timer, editor preview date. */
  private readonly _seasonal = new SeasonalSeam(this, {
    config: () => this._seasonalSetting(),
    hass: () => this.hass,
    editorPreview: () => {
      const place = this._editorPlace();
      return place === 'canvas' || place === 'card-editor';
    },
    idle: () => this._popupHidden && !this._popupOpen,
  });

  /** The editor is a lazy chunk; a rejection makes HA open its YAML editor instead. */
  static async getConfigElement(): Promise<HTMLElement> {
    if (!(await loadEditor())) throw new Error(t('card.magic-card.magic-card-the-visual-editor-could-not'));
    return document.createElement(EDITOR_TAG);
  }

  /** The card picker's first card: an entity of the user's own (a light first) as an icon with its name and state; the welcome text when there is none. */
  static getStubConfig(hass?: { states?: Record<string, unknown> }, entities?: string[], fallback?: string[]): MagicCardConfig {
    const states = hass?.states ?? {};
    const ids = [...(entities ?? []), ...(fallback ?? []), ...Object.keys(states)].filter((id) => id in states);
    return MagicCard.entityCard(STUB_DOMAINS.map((d) => ids.find((id) => id.startsWith(d))).find(Boolean) ?? ids[0]);
  }

  private static entityCard(entity?: string): MagicCardConfig {
    const modules = entity
      ? [
          { id: generateId('icon'), type: 'icon', use_entity_icon: true, icon_color: 'entity', size: '40px' },
          { id: generateId('info'), type: 'info' },
        ]
      : [{ id: generateId('text'), type: 'text', text: 'Welcome to Magic Card' }];
    return {
      type: `custom:${CARD_TAG}`,
      ...(entity && { entity }),
      grid_options: { columns: 6, rows: 'auto' }, // startSize() of these rows, which the entry chunk does not carry
      rows: [{ id: generateId('row'), share_entity: true, layout: '1', columns: [{ id: generateId('col'), share_entity: true, modules }] }],
    } as MagicCardConfig;
  }

  setConfig(config: MagicCardConfig): void {
    if (!config) {
      throw new Error(t('card.magic-card.no-configuration-provided'));
    }

    const validation = ConfigValidator.validate(config);
    if (!validation.valid) {
      throw new Error(t('card.magic-card.invalid-configuration-errors', { errors: validation.errors.join('; ') }));
    }

    const prevTemplate = this._config?.template;
    // a chunk met under the old config raises no notice under the new one
    this._met.clear();
    this._remember(config);
    this._pause?.config(this._pauseKey, this._remembered);

    // Every row / column / module (nested children included) gets a stable id
    this._config = withConfigIds({ ...config, rows: config.rows || [] });

    if (config.template !== prevTemplate) {
      this._templateConfig = undefined;
      this._templateNotice = undefined;
      this._resolvedConfig = undefined;
    }

    this._wantShapes(this._config);
    this._status?.config(this._config);
    if (wantsStatus(config)) this._statusUse();

    // Same template: re-merge the new local config (overrides may have changed) without refetching.
    if (this._templateConfig) lazyChunks.templates.whenReady(this._remerge);
    // lazy modules and the seasonal set: start their chunks now, all at once
    this._prefetch(this._resolvedConfig ?? this._config);
  }

  private _prefetchedCfg?: object;
  /** Start the chunks this config needs; a card with a seasonal scene renders once more when its chunk is ready. */
  private _prefetch(cfg: MagicCardConfig): void {
    prefetchLazy(cfg);
    if (cfg === this._prefetchedCfg || !LAZY_FEATURES.seasonal.needs(cfg)) return;
    this._prefetchedCfg = cfg;
    lazyChunks.seasonal.whenReady(this._chunkReady); // the same function each time: the chunk's waiting set holds it once, not one closure per edited config
  }
  private _chunkReady = (): void => {
    if (this.isConnected) this.requestUpdate();
  };

  /** Start the custom-shape builder chunk when the config uses `shape: custom`; one re-render when it lands. */
  private _shapeCfg?: object;
  /** The config uses `shape: custom` (its chunk may fail: the notice). */
  private _customShape = false;
  /** Chunks a render met that the needs table did not list for this config (renderIcon): their failure notice shows too. */
  private readonly _met = new Set<string>();
  private _offChunks?: () => void;
  private _wantShapes(cfg: object): void {
    if (cfg === this._shapeCfg || customShapesReady()) return;
    this._shapeCfg = cfg;
    this._customShape = JSON.stringify(cfg).includes('"shape":"custom"');
    if (this._customShape) void loadCustomShapes().then((ok) => ok && this.isConnected && this.requestUpdate());
  }

  /**
   * Height in units of 50 px, for the masonry view. Home Assistant asks while the card is not on the page, so its
   * answer is nearly always the estimate. A pop-up on a live dashboard takes no room (the next card goes right here).
   */
  getCardSize(): number {
    return this._popupHidden ? 0 : Math.ceil((this.offsetHeight || estimateHeight(this._resolvedConfig ?? this._config)) / 50);
  }

  /**
   * Sections view: HA merges these with the user's own `grid_options` (the user's win). A normal card starts half
   * wide with its content's height; a fixed size from the Layout tab stretches the card to the cell and clips what
   * does not fit. A live pop-up is one auto-height full-width cell that the card then takes out of the flow (see
   * PopupController). An empty object would make HA's Layout tab warn that the card does not support resizing.
   */
  getGridOptions(): Record<string, unknown> {
    return this._popupHidden ? { columns: 'full', rows: 'auto', min_rows: 0 } : { columns: 6, rows: 'auto', min_columns: 3, min_rows: 1 };
  }

  /** Older HA (before getGridOptions): 4 columns per section. */
  getLayoutOptions(): Record<string, unknown> {
    return this._popupHidden ? { grid_columns: 'full', grid_rows: 'auto', grid_min_rows: 0 } : { grid_columns: 2, grid_rows: 'auto', grid_min_columns: 1, grid_min_rows: 1 };
  }

  connectedCallback(): void {
    super.connectedCallback();
    // chunk styles that landed while this card was away, and from now on in the same task as they land
    trackHost(this);
    // a chunk failed or recovered: render again (the notice, or the feature)
    this._offChunks = onChunkChange(() => this.requestUpdate());
    // the v2 runtime and particles read reduced motion at render: a flip needs a render
    let reduced = reducedMotion();
    this._offMotion = onMotionChange((s) => {
      if (s.reduced !== reduced) this.requestUpdate();
      reduced = s.reduced;
    });
    this.addEventListener('mc-request-update', this._boundRequestUpdate);
    this.addEventListener('pointerdown', this._onTapAnimations);
    this._templates.hostConnected();
    this._subscriptions.hostConnected();
    this._media.hostConnected();
    this._status?.connected();
    if (this.hasUpdated) this._syncTicker();
    if (this.hasUpdated) this._syncTemplateWatch();
    if (this.hasUpdated) this._syncHoverStyles();
    // re-attached (masonry rebuild, cached view): sequences were stopped and the library dropped;
    // the render restarts both
    if (this.hasUpdated && this._customRendered) this._onLibrary();
  }

  /** Everything the rendered output depends on besides the config (cached per config object). */
  private _dependencies(): CardDependencies {
    const config = this._resolvedConfig ?? this._config;
    return config ? collectDependencies(config, { editMode: this.editMode }) : { entities: [], forwardHass: false };
  }

  /** Re-render on a timer when a module or a time condition asks for it, aligned to the interval. */
  private _syncTicker(): void {
    // a closed pop-up has nothing on screen to refresh
    const idle = this._popupHidden && !this._popupOpen;
    const interval = this.isConnected && !idle ? this._dependencies().refreshInterval : undefined;
    if (interval === this._tickInterval && (interval === undefined || this._tickTimer !== undefined)) return;
    if (this._tickTimer !== undefined) window.clearTimeout(this._tickTimer);
    this._tickTimer = undefined;
    this._tickInterval = interval;
    if (!interval) return;
    const schedule = () => {
      const delay = interval - (Date.now() % interval) + 20;
      this._tickTimer = window.setTimeout(() => {
        this.requestUpdate();
        schedule();
      }, delay);
    };
    schedule();
  }

  protected shouldUpdate(changedProperties: PropertyValues): boolean {
    // Module texts in the user's language from the first hass on (not only when it changes later).
    if (changedProperties.has('hass') && this.hass) setI18nLocale(this.hass);
    if (changedProperties.has('hass')) {
      this._statusStep(changedProperties.get('hass') as HomeAssistant | undefined);
      this._popupCtl?.hassChanged(changedProperties.get('hass') as HomeAssistant | undefined, this.hass);
    }
    if (this._libDirty || changedProperties.has('_config') || changedProperties.has('_resolvedConfig')) {
      return true;
    }
    if (changedProperties.has('hass') && (changedProperties.get('hass') as HomeAssistant | undefined)?.connected !== this.hass?.connected) return true;
    if (changedProperties.has('preview') || changedProperties.has('editMode')) {
      if (this._status) this._status.preview = this.preview || this.editMode;
      return true;
    }
    if (changedProperties.has('previewPaused')) return true;

    if (changedProperties.has('hass') && this.hass) {
      const oldHass = changedProperties.get('hass') as HomeAssistant | undefined;
      if (!oldHass) return true;

      // Sync language when it changes
      if (oldHass.language !== this.hass.language) return true;

      // Things every module may read (theme, locale, entity registry icons/names).
      if (
        oldHass.themes !== this.hass.themes ||
        oldHass.locale !== this.hass.locale ||
        oldHass.entities !== this.hass.entities
      ) {
        return true;
      }

      // A closed pop-up renders nothing but its (empty) dialog: no entity re-renders.
      if (this._popupHidden && !this._popupOpen) return false;

      // the seasonal scene's own entities (off switch, weather, sun): only when the scene changes
      if (this._seasonal.changed(oldHass)) return true;

      // Only re-render when an entity the card depends on changed (nested children included).
      const deps = this._dependencies();
      if (deps.entities.some((entityId) => oldHass.states[entityId] !== this.hass!.states[entityId])) {
        return true;
      }
      // Embedded HA cards track their own entities: hand them the new hass without re-rendering.
      if (deps.forwardHass) this._forwardHass();
      return false;
    }

    return true;
  }

  /** Embedded cards (custom-card module) get every hass update, like HA's own stacks do. */
  private _forwardHass(): void {
    const hass = this.hass;
    if (!hass) return;
    for (const el of this.renderRoot?.querySelectorAll<HTMLElement & { hass?: HomeAssistant }>('mc-embedded-card') ?? []) {
      el.hass = hass;
    }
  }

  /** The pause state of the render to come (set in willUpdate). */
  private _paused = false;

  /** Date.now() of the last connection drop as this card saw it (card-status 1.0.0). */
  lostAt?: number;
  private _status?: StatusController;
  /** Hands the status chunk the connection change; starts the chunk on the first drop. */
  private _statusStep(prev?: HomeAssistant): void {
    const gone = this.hass?.connected === false;
    const drop = gone && prev?.connected !== false && !this.preview && !this.editMode;
    if (drop) this.lostAt = Date.now();
    else if (!gone && prev?.connected === false && onDemandChunks.status.failed()) void onDemandChunks.status.retry();
    if (this._status) this._status.hassChanged(prev, this.hass);
    else if (drop) this._statusUse();
  }
  /** Make the controller once the chunk has installed; until then start the chunk and come back when it lands. */
  private _statusUse = (): void => {
    const chunk = onDemandChunks.status;
    const mod = statusIfLoaded();
    if (this._status) return;
    if (!mod) {
      chunk.whenReady(this._statusUse);
      void chunk.load();
      return;
    }
    const s = (this._status = mod.api.create(this));
    s.preview = this.preview || this.editMode;
    s.config(this._resolvedConfig ?? this._config);
    s.hassChanged(undefined, this.hass);
    this.requestUpdate();
  };

  /**
   * Before the render, so before the first paint: the pop-up controller and its host attributes, and the viewer's pause
   * on the host and the observer before any child is built.
   */
  protected willUpdate(): void {
    const config = this._resolvedConfig ?? this._config;
    if (!config) return;
    const popup = isPopupEnabled(config.popup);
    const popupCtl = this._popupFor(config);
    const popupHere = this._popupHidden;
    this.toggleAttribute('data-mc-popup-hidden', popupHere);
    this.toggleAttribute('data-mc-popup-editor', popup && !popupHere);
    // a card that renders only its notice or its closed pop-up has no pause
    if ((popup && this._popupFailed) || (popupHere && !popupCtl?.isOpen)) return;
    const pause = this._pauseFor(config);
    this._paused = pause ? pause.begin(config) : this._earlyPause(config);
  }

  protected updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    // the seasonal presets asked for another total: render again with the new share
    if (this._seasonalBudget?.settle()) this.requestUpdate();
    this._syncHoverStyles();
    this._syncRowFocus();
    this._libDirty = false;
    // custom animations and sequences exist only once the `anim` chunk resolved them
    const anim = animIfLoaded();
    if (anim && this._customRendered) anim.adoptAnimationSheet(this.renderRoot as ShadowRoot);
    if (anim && (this._customRendered || this._sequences.size)) anim.syncSequences(this.renderRoot, this._sequences);
    if (this._v2Need || this._v2Applied.size) this._syncRuntime();
    if (this._pNeed || this._pApplied.size) this._syncParticles();
    if (this._readThemeShadow) {
      // a shaped card's clip would cut off ha-card's box-shadow: the theme's, drawn as a drop-shadow
      const theme = boxShadowToDropShadow(getComputedStyle(this).getPropertyValue('--ha-card-box-shadow'));
      if (theme !== this._themeShadow) this._themeShadow = theme;
    }
    this._templates.end();
    this._subscriptions.end();
    this._media.end();
    this._syncTicker();
    holdOutOfFlow(this, this._popupHidden && this.isConnected);
    // a notice of a failed chunk shows: the css makes ha-card the scroll box (the attribute is on no other render)
    this.toggleAttribute('mc-fail', !!this.renderRoot?.querySelector('.mc-n'));
    this._syncDecor();

    if (this.editMode) return;

    this._syncTemplateWatch();
  }

  private _isEditorPreview(): boolean {
    return !!this.closest('hui-card-preview, hui-card-editor, hui-dialog-edit-card, hui-element-editor');
  }

  /**
   * Where an editor shows this card: the studio canvas, HA's card editor preview, a dashboard in
   * edit mode (HA's hui-card sets preview and editMode); undefined on a live dashboard.
   */
  private _editorPlace(): EditorPlace | undefined {
    if (this.editMode && this.parentElement?.classList.contains('card-host')) return 'canvas';
    if (this._isEditorPreview()) return 'card-editor';
    if (this.preview || this.editMode) return 'dashboard-edit';
    return undefined;
  }

  /**
   * Watch `config.template` through the template source (one shared subscription per name and page).
   * Starts and stops only when the connection or the name change, never on a new `hass` object.
   */
  private _syncTemplateWatch(): void {
    const name = this.isConnected && !this.editMode && this.hass ? this._config?.template : undefined;
    const conn = name ? this.hass!.connection : undefined;
    if (name === this._watchedTemplate && conn === this._watchedConn) return;
    this._unwatchTemplate?.();
    this._unwatchTemplate = undefined;
    this._watchedTemplate = name;
    this._watchedConn = conn;
    if (!name) return;
    // the card shows its own settings until the chunk and then the template arrive; a chunk that cannot load leaves them with the notice
    lazyChunks.templates.whenReady(this._templateReady);
    void lazyChunks.templates.load().then(() => {
      if (!lazyChunks.templates.failed() || this._watchedTemplate !== name) return;
      this._templateNotice = 'unavailable';
      this.requestUpdate();
    });
  }

  /** Merge the fetched template with this card's config (the chunk is installed whenever a template config is held). */
  private _remerge = (): void => {
    const m = templatesIfLoaded();
    if (m && this._templateConfig && this._config) this._resolvedConfig = withConfigIds(m.api.mergeTemplateWithOverrides(this._templateConfig, this._config));
  };

  /** The `templates` chunk has installed: watch the template this card is linked to (once per name and connection). */
  private _templateReady = (): void => {
    const name = this._watchedTemplate;
    const m = templatesIfLoaded();
    if (!name || !m || !this.hass || this._unwatchTemplate) return;
    this._templateNotice = undefined;
    this._unwatchTemplate = m.api.templateSource.watch(this.hass as never, name, (state) => {
      if (this._config?.template !== name) return;
      this._templateNotice = state.status === 'missing' || state.status === 'unavailable' ? state.status : undefined;
      if (state.status === 'ready') {
        // the stored config comes from the server: validate it, never cast (a bad one shows the notice)
        try {
          const tpl = { type: 'custom:magic-card', ...state.config };
          if (!ConfigValidator.validate(tpl).valid) throw new Error('invalid template config');
          this._templateConfig = tpl as unknown as MagicCardConfig;
          this._remerge();
          this._prefetch(this._resolvedConfig!);
        } catch (err) {
          console.warn('Magic Card: template config is invalid', name, err);
          this._templateNotice = 'unavailable';
          this._templateConfig = undefined;
          this._resolvedConfig = undefined;
        }
      } else if (state.status !== 'loading') {
        this._templateConfig = undefined;
        this._resolvedConfig = undefined;
      }
      this.requestUpdate();
    });
  };

  disconnectedCallback(): void {
    super.disconnectedCallback();
    untrackHost(this);
    this._offChunks?.();
    this._offMotion?.();
    this._offMotion = undefined;
    this.removeEventListener('mc-request-update', this._boundRequestUpdate);
    this.removeEventListener('pointerdown', this._onTapAnimations);
    this._templates.hostDisconnected();
    this._subscriptions.hostDisconnected();
    this._media.hostDisconnected();
    holdOutOfFlow(this, false);
    this._syncTicker();
    for (const timer of this._pendingTimers) window.clearTimeout(timer);
    this._pendingTimers.clear();
    this._holdTimers = new WeakMap();
    this._tapTimers = new WeakMap();
    this._downAt = new WeakMap();
    this._unwatchTemplate?.();
    this._unwatchTemplate = undefined;
    this._watchedTemplate = undefined;
    this._watchedConn = undefined;
    this._unsubLibrary?.();
    this._unsubLibrary = undefined;
    this._unsubShapes?.();
    this._unsubShapes = undefined;
    this._pause?.disconnected();
    this._status?.disconnected();
    animIfLoaded()?.stopSequences(this._sequences);
    const rt = runtimeIfLoaded();
    for (const el of this._v2Applied) rt?.release(el);
    this._v2Applied = new Set();
    for (const el of this._pApplied) particlesIfLoaded()?.release(el);
    this._pApplied = new Set();
  }

  protected render(): TemplateResult {
    this._customRendered = false;
    this._v2Render = [];
    this._v2Need = false;
    this._pNeed = false;
    this._templates.begin();
    this._subscriptions.begin();
    this._media.begin();
    this._renderContext.editMode = this.editMode;
    this._renderContext.customIcons = (this._resolvedConfig ?? this._config)?.custom_icons;
    this._renderContext.preview = this.editMode || this.preview || this._isEditorPreview();
    this._pathStack = [];
    this._hoverRules = new Map();
    // the card's margin is the host's padding: a hidden card or a pop-up leaves no space; written once, only on change
    this._margin = '';
    const out = withRenderContext(this._renderContext, () => this._renderCard());
    if (this.style.padding !== this._margin) this.style.padding = this._margin;
    return out;
  }

  private _margin = '';

  /** One status line when the linked template is missing or could not be loaded (the card shows its own settings). */
  private _renderTemplateNotice(): TemplateResult | typeof nothing {
    const name = this._config?.template;
    if (!name || !this._templateNotice) return nothing;
    return html`<div class="mc-template-notice" role="status" style="padding-block: 4px; font-size: 0.85em; line-height: 1.3; color: var(--secondary-text-color)">${this._templateNotice === 'missing'
      ? t('card.magic-card.template-name-wasn-t-found-showing-this', { name })
      : t('card.magic-card.template-name-couldn-t-be-loaded-showing', { name })}</div>`;
  }

  private _renderCard(): TemplateResult {
    const config = this._resolvedConfig ?? this._config;
    if (!config) {
      return html`<ha-card><div class="mc-error">${t('card.magic-card.no-configuration')}</div></ha-card>`;
    }
    this._wantShapes(config);
    // Google Fonts named in the config's designs / css: a stylesheet link each, once per page, only when Magic Card Utils allows them
    loadConfigFonts(config);
    const popup = isPopupEnabled(config.popup);
    const popupCtl = this._popupCtl;
    const popupHere = this._popupHidden;
    const titleId = `${this._renderContext.instance}-popup-title`;
    // the popup chunk failed: the pop-up cannot open, so the card shows only its notice
    if (popup && this._popupFailed) return html`<ha-card><div class="mc-card-content">${this._failNotices(config, nothing)}</div></ha-card>`;
    // a closed pop-up renders only its empty dialog: no rows, templates, subscriptions or timers (nothing until the chunk is there)
    if (popupHere && !popupCtl?.isOpen) return popupCtl ? popupCtl.renderDialog(nothing, '', titleId) : html``;

    // the scope first: the card's own display template reads entity / card_entity
    const pause = this._pause;
    const paused = this._paused;
    const scope = (this._scope = this._renderContext.entity = this._renderContext.cardEntity = effectiveEntity(config, undefined));
    if (!this.editMode && config.display?.conditions?.length && !this._evaluateDisplay(config.display)) {
      return popupHere && popupCtl ? popupCtl.renderDialog(nothing, '', titleId) : html``;
    }

    const scopeState = scope ? this.hass?.states[scope] : undefined;
    const resolved = (this._look = this._resolveCardAppearance(config));
    const cardStyle = this._buildCardStyle(resolved);
    // the card's own animations: motion / glow on ha-card, particle layers inside the content
    const anim = this._resolveAnim({ animations: resolved.animations }, scopeState, { allowIcon: false });
    const v2Index = this._v2(anim, scopeState, scope);
    const themeStyle = this._buildThemeStyle(resolved);
    // a shaped card: ha-card is clipped to the shape, its theme border drawn along it, the shadow on a wrapper
    const shape = resolveShape(resolved, this._shapes);
    // ha-card clips its edge (overflow: hidden): the card ring is drawn inside it
    const ring = resolveRing(resolved.ring, { states: this.hass?.states, defaultEntity: scope, clipped: true, shaped: !!shape });
    // the card's box_shadow, else the theme's card shadow (--ha-card-box-shadow, read in updated())
    const shadow = shape ? (resolved.box_shadow ? boxShadowToDropShadow(resolved.box_shadow) : this._themeShadow) : undefined;
    this._readThemeShadow = !!shape && !resolved.box_shadow;
    // where the rows sit in a card taller than them; spread needs two shown rows
    const cp = config.content_position;
    const pos = cp === 'center' || cp === 'spread' ? ' mc-pos-' + (config.rows.filter((r) => !this._hid(r as never))[1] ? cp : 'center') : '';
    // ha-card takes the card's corner radius too, so its outline (borders, glows, rings) matches the content
    const frame = cardFrame(resolved);
    if (!popupHere) this._margin = cssLengths(resolved.margin) ?? '';
    // a shaped card draws the border keys as its stroke (the width is ha-card's computed one)
    const frameStyle = frame.style;
    const stroke: ShapeStroke | undefined =
      !shape || frameStyle === 'none' || frameStyle === 'hidden'
        ? undefined
        : { ...CARD_STROKE, style: frameStyle === 'dashed' || frameStyle === 'dotted' ? frameStyle : 'solid', color: frame.color || CARD_STROKE.color };
    const haCardStyle = [themeStyle, ...frame.css, resolved.border_radius && `border-radius: ${resolved.border_radius}`, anim?.style, shape && 'border-color: transparent; box-shadow: none', paused && '--mc-paused: 1', pos && 'display: flex; flex-direction: column']
      .filter(Boolean)
      .join('; ');
    // the seasonal scene: a layer behind (or over) the rows and border decorations, which the
    // content's padding keeps clear of (like a shape's inset)
    const seasonal = this._seasonal.resolve();
    const dark = !!this.hass?.themes?.darkMode;
    const seasonalOpts = { shape, seed: this._seasonal.seed(config), dark };
    const insets = seasonalInsets({ animations: resolved.animations }, this._seasonalSetting());
    const contentPad = resolved.padding || 'var(--mc-padding)';
    const inlineContentStyle = shape
      ? [cardStyle, shapeElementStyle(undefined, contentPad, insets)].filter(Boolean).join('; ')
      : [cardStyle, insets && insetPaddingStyle(undefined, contentPad, { min: insets })].filter(Boolean).join('; ');
    // flow lines: only a card with flows gets the overlay (and the content's stacking for it)
    const hasFlowList = hasFlows(resolved);
    const flows = hasFlowList ? this._resolveFlows(resolved) : undefined;
    // a tank fill / sparkline behind the rows (the card needs its own entity)
    const valueBg = resolveValueBackground(resolved.value_background, { hass: this.hass, entity: scope });
    // the pop-up surface is not shaped: its ring keeps the rounded outline and the card's position
    const popupRing = shape ? resolveRing(resolved.ring, { states: this.hass?.states, defaultEntity: scope, clipped: true, shaped: false }) : ring;
    // the card's lightning (its scene or a card preset): nested layers skip theirs
    const flash = (!!seasonal && !!seasonalApi()?.sceneFlashes(seasonal.scenes)) || animFlashes(anim);
    // layer-placement / bg-stack: the card backdrop, and whether any module sits behind others or on top
    const backdrop = Array.isArray(resolved.background_layers) && resolved.background_layers.length ? resolved.background_layers : undefined;
    const layered = this._beginLayers(config, !!backdrop);
    const layerCss = layered && layerSlot.get() ? html`<style data-mc-layer-css>${layerSlot.get()!.css}</style>` : nothing;
    const lowPower = layered && resolved.layers_low_power;
    if (seasonal || flows?.some((f) => f.visible && f.active) || (backdrop && layersMove(backdrop, scope))) pause?.moving();
    const stack = backdrop ? html`<mc-bg-stack .layers=${backdrop} .hass=${this.hass} .host=${this._stackHost}></mc-bg-stack>` : nothing;
    const badge = backdrop && canGoStale(backdrop, scope) ? html`<div class="mc-bg-badge" inert></div>` : nothing;
    const rows = (animShape: ResolvedShape | undefined = shape) => {
      // each rendering of the content has the whole budget; the card's own scene takes its share first
      this._seasonalBudget?.begin();
      const grant = seasonal ? this._seasonalBudget?.own(seasonal.scenes, seasonal.intensity) : undefined;
      const opts = { ...seasonalOpts, grant };
      return html`${renderSeasonal(seasonal, 'back', { ...opts, shape: animShape })}${config.rows.map((row, ri) =>
        this._renderRow(row, ri),
      )}${renderAnimFx(anim, animShape, seasonalOpts.seed, dark, this._seasonalBudget)}${renderSeasonal(seasonal, 'front', opts)}${flows
        ? html`<mc-flows .flows=${flows} .selected=${this.editMode ? this.selectedFlow : undefined}
            ?dark=${dark}></mc-flows>`
        : nothing}`;
    };

    const inline = popupHere
      ? nothing
      : withShapeShadow(html`
          <ha-card style=${cssProps(haCardStyle)} data-mc-paused=${paused ? '' : nothing} data-mc-layers=${layered ? '' : nothing} data-mc-anim=${anim?.targets ?? nothing}
            data-mc-tap=${anim?.tap ? '' : nothing} data-mc-seq=${anim?.seq ?? nothing} data-mc-ring=${ring ? '' : nothing} data-mc-shape=${shape?.kind ?? nothing} data-mc-run=${anim?.run ?? nothing} data-mc-v2=${v2Index ?? nothing}>
            ${layerCss}<div class="mc-card-content${pos}" style=${cssProps(inlineContentStyle)} data-mc-anim-fx=${anim?.fx.length ? '' : nothing}
              data-mc-hover=${this._hover('card', resolved.hover, shape ? { shape: { padding: resolved.padding || 'var(--mc-padding)', card: true } } : undefined)}
              data-mc-pause-gap=${pauseGap(config) ?? nothing}
              data-mc-flows=${hasFlowList ? '' : nothing} data-mc-value-bg=${valueBg ? '' : nothing} data-mc-seasonal=${seasonal ? '' : nothing} data-mc-flash=${flash ? '' : nothing}
              data-mc-clip=${resolved.overflow ? '' : nothing} data-mc-layers=${layered ? '' : nothing} data-mc-low-power=${lowPower ? '' : nothing}>
              ${stack}${this._renderTemplateNotice()}${rows()}${renderValueBg(valueBg, this.hass)}${this._card.out.splice(0)}${this._failNotices(config, badge)}
            </div>${renderShape(shape, stroke, insets)}${renderRing(ring, shape)}${pause?.button(config, paused) ?? nothing}${this._status?.render() ?? nothing}
          </ha-card>
        `, shadow, !!shape);
    if (!popup || !popupCtl) return inline as TemplateResult;

    // the pop-up surface: the card's background, shadow and theme on ha-card, padding etc. inside
    const parts = splitDeclarations(cardStyle);
    const prop = (p: string) => p.slice(0, p.indexOf(':')).trim().toLowerCase();
    const onSurface = (p: string) => /^(background(-[a-z-]+)?|box-shadow)$/.test(prop(p));
    const surfaceStyle = [themeStyle, ...frame.css, anim?.style, ...parts.filter(onSurface), paused && '--mc-paused: 1'].filter(Boolean).join('; ');
    const contentStyle = [
      ...parts.filter((p) => !onSurface(p) && prop(p) !== 'border-radius'),
      insets && insetPaddingStyle(undefined, contentPad, { min: insets }),
    ].filter(Boolean).join('; ');
    const surface = popupCtl.isOpen
      ? html`
          <ha-card class="mc-popup-surface" tabindex="-1" style=${cssProps(surfaceStyle)} data-mc-paused=${paused ? '' : nothing} data-mc-layers=${layered ? '' : nothing}
            data-mc-anim=${anim?.targets ?? nothing} data-mc-tap=${anim?.tap ? '' : nothing} data-mc-seq=${anim?.seq ?? nothing} data-mc-ring=${popupRing ? '' : nothing} data-mc-run=${anim?.run ?? nothing} data-mc-v2=${v2Index ?? nothing}>
            ${layerCss}${popupCtl.renderHead(titleId)}
            <div class="mc-popup-body">
              <div class="mc-card-content" style=${cssProps(contentStyle)} data-mc-anim-fx=${anim?.fx.length ? '' : nothing}
                data-mc-hover=${this._hover('popup', resolved.hover)}
                data-mc-pause-gap=${pauseGap(config) ?? nothing}
                data-mc-flows=${hasFlowList ? '' : nothing} data-mc-seasonal=${seasonal ? '' : nothing}
                data-mc-flash=${flash ? '' : nothing} data-mc-clip=${resolved.overflow ? '' : nothing} data-mc-layers=${layered ? '' : nothing} data-mc-low-power=${lowPower ? '' : nothing}>${stack}${rows(undefined)}${this._card.out.splice(0)}${this._failNotices(config, badge)}</div>
            </div>${renderRing(popupRing)}${pause?.button(config, paused) ?? nothing}
          </ha-card>
        `
      : nothing;
    const label = displayString(config.popup?.title?.trim()) || config.name || t('card.magic-card.pop-up');
    const dialog = popupCtl.renderDialog(surface, label, titleId, resolved.border_radius);
    if (popupHere) return dialog;
    // in an editor the card stays inline, marked as a pop-up
    const id = popupCtl.popupId();
    return html`
      <div class="mc-popup-badge" aria-hidden="true">
        <ha-icon icon="mdi:dock-window"></ha-icon>${t('card.magic-card.pop-up')}${id ? html` · #${id}` : nothing}
      </div>
      ${inline}${dialog}
    `;
  }

  private _decorWait = false;
  private _decorReady = (): void => {
    if (this.isConnected) this.requestUpdate();
  };
  /**
   * A ring, shape or value background in the DOM needs the `decor` chunk (the config walk may have missed it, e.g. a ring
   * preset of a library animation): ask for it once. A shape's content inset is measured by the chunk's element, so the
   * card stays hidden until it has installed (or failed) and its content never moves in view.
   */
  private _syncDecor(): void {
    const decor = lazyChunks.decor;
    let hold = false;
    if (!decor.ready() && this.renderRoot?.querySelector('mc-ring,mc-shape,mc-value-bg')) {
      this._met.add('decor');
      if (!this._decorWait) {
        this._decorWait = true;
        decor.whenReady(this._decorReady);
        void decor.load();
      }
      hold = !decor.failed() && !!this.renderRoot.querySelector('mc-shape');
    }
    this.toggleAttribute('data-mc-decor-wait', hold);
  }

  /**
   * The card's flows resolved for the overlay (src/card/flows-resolve.ts, in the flows chunk); undefined until the chunk has
   * installed. A template label is rendered here (the card's render_template subscriptions); a Jinja one shows
   * nothing until it has a result (no raw Jinja on the line without a connection, e.g. the studio).
   */
  private _resolveFlows(c: MagicCardConfig): ResolvedFlow[] | undefined {
    const mod = flowsIfLoaded();
    if (!mod) {
      // flows the config walk did not reach: ask for the chunk and draw again when it is there
      this._met.add('flows');
      if (!this._flowsWait) {
        this._flowsWait = true;
        lazyChunks.flows.whenReady(this._flowsReady);
        void lazyChunks.flows.load();
      }
      return undefined;
    }
    // flow-look: a look flow drawn while the chunk is still loading is classic; resolve again once it arrives
    if (!this._lookWait && !lazyChunks['flow-look'].ready() && c.flows!.some((f) => hasFlowLook(f))) {
      this._lookWait = true;
      lazyChunks['flow-look'].whenReady(() => this.requestUpdate());
    }
    return mod.api.resolveCardFlows(c, this._resolvedConfig ?? this._config ?? c, this.hass, displayString);
  }
  private _flowsWait = false;
  private _flowsReady = (): void => {
    if (this.isConnected) this.requestUpdate();
  };

  private _resolveCardAppearance(c: MagicCardConfig): MagicCardConfig {
    const rules = c.conditional_appearance;
    if (!rules?.length) return c;

    let merged: MagicCardConfig = c;
    for (const rule of rules) {
      // like design rules: a rule without (complete) conditions changes nothing
      if (!rule || !ConditionsService.ruleMatches(rule, this.hass)) continue;

      const overrides = rule.overrides || {};
      const patch: Partial<MagicCardConfig> = {};
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined || value === '' || value === null) continue;
        (patch as Record<string, unknown>)[key] = value;
      }
      merged = { ...merged, ...patch };
    }
    return merged;
  }

  private _buildThemeStyle(c: MagicCardConfig): string {
    if (!this.hass) return '';
    if (c.use_page_theme !== false) return '';

    const selectedTheme = c.theme || this.hass.themes?.default_theme;
    if (!selectedTheme) return '';

    const vars = this.hass.themes?.themes?.[selectedTheme];
    if (!vars) return '';

    return Object.entries(vars)
      .map(([key, value]) => `${key.startsWith('--') ? key : `--${key}`}: ${String(value)}`)
      .join('; ');
  }

  private _buildCardStyle(c: MagicCardConfig): string {
    const parts: string[] = [];
    if (c.padding) parts.push(`padding: ${c.padding}`);

    const backgroundParts = [];
    // browsed media is a media-source id, resolved here (left out until it resolves)
    const backgroundImage = c.background_image ? mediaCssImage(this.hass, c.background_image) : '';
    if (backgroundImage) backgroundParts.push(backgroundImage);
    if (c.background) backgroundParts.push(c.background);

    if (backgroundParts.length > 0) {
      // two layers (an image over a gradient, url first): a space-joined pair is dropped by the browser
      parts.push(`background: ${backgroundParts.join(', ')}`);
    }

    if (backgroundImage) {
      parts.push(`background-size: cover`);
      parts.push(`background-position: center`);
      parts.push(`background-repeat: no-repeat`);
    }

    if (c.border_radius) parts.push(`border-radius: ${c.border_radius}`);
    if (c.box_shadow) parts.push(`box-shadow: ${c.box_shadow}`);
    if (c.card_height) parts.push(`min-height: ${c.card_height}`);
    if (c.overflow) parts.push(`overflow: ${c.overflow}`);
    // custom CSS last, so it wins over the fields above (like a design's css)
    const css = typeof c.css === 'string' ? c.css.trim().replace(/[;\s]+$/, '') : '';
    if (css) parts.push(css);
    return parts.join('; ');
  }

  /** Hidden on the dashboard: `hidden: true` (the studio's Hide) or its display conditions. */
  private _isHidden({ hidden, display }: { hidden?: unknown; display?: DisplayConfig }): boolean {
    return !!hidden || (!!display?.conditions?.length && !this._evaluateDisplay(display));
  }

  /** A grid row / column: its own entity (design, ring, value background, animations, actions, conditions) and the scope below it. */
  private _scoped<T>(node: EntityScopeNode, fn: (entity: string | undefined) => T): T {
    const up = this._scope;
    const entity = effectiveEntity(node, up);
    this._scope = childScope(node, up);
    try {
      return this._withEntity(entity, () => fn(entity));
    } finally {
      this._scope = up;
    }
  }

  /** Hidden on the live dashboard (display conditions, with the module's own entity); never in the studio. */
  private _hid = (c: CardModule): boolean => !this.editMode && this._withEntity(this._entityOf(c), () => this._isHidden(c));

  /** Start of a card render: layer-placement state; true when the card has layers. */
  private _beginLayers(config: MagicCardConfig, backdrop: boolean): boolean {
    this._frames = [];
    const any = !!config.rows?.some((r) => r?.columns?.some((c) => hasLayers(c?.modules)));
    this._layerOn = backdrop || any;
    this._card = { flow: false, row: false, out: [] };
    const rt = layerSlot.get();
    if (any && rt) this._card.flow = rt.scanFills(config.rows.flatMap((r) => (r?.columns ?? []).map((c) => c?.modules)), this._hid).flow;
    return this._layerOn;
  }

  /** A row, or a row module, is about to render its columns (undefined without layers). */
  private _pushFrame(lists: ReadonlyArray<CardModule[] | undefined>): FillFrame | undefined {
    const rt = layerSlot.get();
    if (!this._layerOn || !rt) return undefined;
    const { flow, row } = rt.scanFills(lists, this._hid);
    const frame = { flow, row, out: [] };
    this._frames.push(frame);
    return frame;
  }

  private _popFrame(frame: FillFrame): TemplateResult[] {
    this._frames.pop();
    return frame.out;
  }

  /** A column's modules in layer-placement order (fill row / card allowed: it is a card or row module column). */
  private _arrangeKids(mods: CardModule[]): Arranged {
    const rt = layerSlot.get();
    if (!rt) return inFlow(mods);
    const frame = this._frames[this._frames.length - 1];
    return rt.arrange(mods, {
      hidden: this._hid,
      hasActions: (c) => hasRunnableActions(c.actions, this._entityOf(c)),
      canHoist: true,
      rowHasFlow: frame?.flow,
      cardHasFlow: this._card.flow,
    });
  }

  /** The modules in flow and overlays; fill row / card backgrounds go to the row / card instead. */
  private _front(kids: Arranged, pathOf: (i: number) => string): TemplateResult[] {
    for (const h of kids.hoisted) {
      const frame = h.layer!.fill === 'row' ? this._frames[this._frames.length - 1] : undefined;
      (frame ?? this._card).out.push(this._renderModule(h.child, pathOf(h.index), h.layer));
    }
    return this._renderKids(kids.front, pathOf);
  }

  private _renderKids(list: ArrangedChild[], pathOf: (i: number) => string): TemplateResult[] {
    return list.map((k) => this._renderModule(k.child, pathOf(k.index), k.layer));
  }

  private _renderRow(row: RowConfig, ri: number): TemplateResult {
    return this._scoped(row, (scope) => this._renderRowAt(row, ri, scope));
  }

  private _renderRowAt(row: RowConfig, ri: number, scope: string | undefined): TemplateResult {
    const hidden = this._isHidden(row);
    if (hidden && !this.editMode) {
      return html``;
    }

    const gridTemplate = rowGridTemplate(row, DEFAULT_LAYOUT);
    const gap = row.gap || DEFAULT_GAP;
    const rowStyle = `grid-template-columns: ${gridTemplate}; gap: ${gap}${row.padding ? `; padding: ${row.padding}` : ''}`;
    const scopeState = scope ? this.hass?.states[scope] : undefined;
    const design = resolveConditionalDesign(row.design, this.hass, scope);
    const designStyle = designToStyle(design);
    const anim = this._resolveAnim(design, scopeState, { allowIcon: false });
    const { shape, border, stroke, shadow, style: shapeStyle, edge } = shapeParts(design, row.padding, seasonalInsets(design), this._shapes);
    // a shaped row clips its edge: the ring is drawn inside
    const ring = resolveRing(design?.ring, { states: this.hass?.states, defaultEntity: scope, clipped: !!shape, shaped: !!shape });
    const valueBg = resolveValueBackground(design?.value_background, { hass: this.hass, entity: scope });
    const frame = this._pushFrame(row.columns.map((c) => c?.modules));
    // row actions (not on the studio canvas) run on taps outside its modules' own actions and
    // controls. No role: a button role would hide the row's content from assistive tech. Focusable
    // (Enter / Space) only without interactive content of its own (set in updated()).
    const actor: Actor = { actions: row.actions, entity: scope, inherited: scope !== row.entity };
    const hasActions = !this.editMode && hasRunnableActions(row.actions, scope);
    const own = (e: Event) => !this._isRowControlEvent(e);

    return withShapeShadow(html`
      <div
        class="mc-row"
        data-mc-row-actions=${hasActions ? '' : nothing}
        @pointerdown=${hasActions ? (e: PointerEvent) => own(e) && this._onPointerDown(e, actor) : nothing}
        @pointerup=${hasActions ? (e: PointerEvent) => own(e) && this._onPointerUp(e, actor) : nothing}
        @pointermove=${hasActions ? (e: PointerEvent) => this._onPointerMove(e) : nothing}
        @pointercancel=${hasActions ? (e: PointerEvent) => this._onPointerCancel(e) : nothing}
        @pointerleave=${hasActions ? (e: PointerEvent) => this._onPointerCancel(e) : nothing}
        @keydown=${hasActions ? (e: KeyboardEvent) => e.composedPath()[0] === e.currentTarget && this._onKeyDown(e, actor) : nothing}
        data-mc-row=${this.editMode ? ri : nothing}
        data-mc-layers=${frame?.row && frame.flow ? '' : nothing}
        data-mc-hover=${this._hover(`row-${ri}`, design?.hover, { shape: shape && { design, padding: row.padding }, borderLength: border })}
        data-mc-hidden=${this.editMode && hidden ? '' : nothing}
        data-mc-anim=${anim?.targets ?? nothing}
        data-mc-tap=${anim?.tap ? '' : nothing} data-mc-seq=${anim?.seq ?? nothing} data-mc-run=${anim?.run ?? nothing} data-mc-v2=${this._v2(anim, scopeState, scope) ?? nothing}
        data-mc-anim-fx=${anim?.fx.length ? '' : nothing}
        data-mc-flash=${animFlashes(anim) ? '' : nothing}
        data-mc-border-fx=${border ? '' : nothing}
        data-mc-ring=${ring ? '' : nothing}
        data-mc-shape=${shape?.kind ?? nothing}
        data-mc-value-bg=${valueBg ? '' : nothing}
        style="${rowStyle}; ${designStyle}${[anim?.style, border?.style, shapeStyle].filter(Boolean).map((x) => `; ${x}`).join('')}"
      >
        ${row.columns.map((col, ci) => this._renderColumn(col, ri, ci))}${renderValueBg(valueBg, this.hass)}${renderAnimFx(anim, shape, row.id, this._dark, this._seasonalBudget)}${frame && this._popFrame(frame)}${renderBorderFx(border)}${renderShape(shape, stroke, edge)}${renderRing(ring, shape)}
      </div>
    `, shadow);
  }

  /** A card column, or (`nested`: the row module's path) a row module's column. */
  private _renderColumn(col: ColumnConfig, ri: number, ci: number, nested?: string): TemplateResult {
    return this._scoped(col, (scope) => this._renderColumnAt(col, ri, ci, nested, scope));
  }

  private _renderColumnAt(col: ColumnConfig, ri: number, ci: number, nested: string | undefined, scope: string | undefined): TemplateResult {
    const hidden = this._isHidden(col);
    if (hidden && !this.editMode) {
      return html``;
    }

    const gap = col.gap || (nested === undefined ? DEFAULT_GAP : NESTED_COLUMN_GAP);
    const colStyle = `gap: ${gap}${col.padding ? `; padding: ${col.padding}` : ''}`;
    const scopeState = scope ? this.hass?.states[scope] : undefined;
    const design = resolveConditionalDesign(col.design, this.hass, scope);
    const designStyle = designToStyle(design);
    const anim = this._resolveAnim(design, scopeState, { allowIcon: false });
    const { shape, border, stroke, shadow, style: shapeStyle, edge } = shapeParts(design, col.padding, seasonalInsets(design), this._shapes);
    const ring = resolveRing(design?.ring, { states: this.hass?.states, defaultEntity: scope, clipped: !!shape, shaped: !!shape });
    const valueBg = resolveValueBackground(design?.value_background, { hass: this.hass, entity: scope });
    const key = nested === undefined ? `${ri}.${ci}` : `${nested}#${ci}`;
    const pathOf = (mi: number) => (nested === undefined ? `${key}.${mi}` : `${nested}/${ci}.${mi}`);
    const kids = this._arrangeKids(col.modules || []);

    return withShapeShadow(html`
      <div
        class="mc-column"
        data-valign=${col.vertical_align || nothing}
        data-mc-col=${this.editMode && nested === undefined ? key : nothing}
        data-mc-slot=${this.editMode && nested !== undefined ? key : nothing}
        data-mc-hover=${this._hover(`col-${key}`, design?.hover, { shape: shape && { design, padding: col.padding }, borderLength: border })}
        data-mc-empty=${this.editMode && !col.modules?.length ? '' : nothing}
        data-mc-layers=${kids.layered ? '' : nothing}
        data-mc-hidden=${this.editMode && hidden ? '' : nothing}
        data-mc-anim=${anim?.targets ?? nothing}
        data-mc-tap=${anim?.tap ? '' : nothing} data-mc-seq=${anim?.seq ?? nothing} data-mc-run=${anim?.run ?? nothing} data-mc-v2=${this._v2(anim, scopeState, scope) ?? nothing}
        data-mc-anim-fx=${anim?.fx.length ? '' : nothing}
        data-mc-flash=${animFlashes(anim) ? '' : nothing}
        data-mc-border-fx=${border ? '' : nothing}
        data-mc-ring=${ring ? '' : nothing}
        data-mc-shape=${shape?.kind ?? nothing}
        data-mc-value-bg=${valueBg ? '' : nothing}
        style="${colStyle}; ${designStyle}${[anim?.style, border?.style, shapeStyle].filter(Boolean).map((x) => `; ${x}`).join('')}"
      >
        ${this._front(kids, pathOf)}${renderValueBg(valueBg, this.hass)}${renderAnimFx(anim, shape, col.id ?? key, this._dark, this._seasonalBudget)}${this._renderKids(kids.backgrounds, pathOf)}${renderBorderFx(border)}${renderShape(shape, stroke, edge)}${renderRing(ring, shape)}
      </div>
    `, shadow);
  }

  /**
   * One module with its wrapper: design, animations, border length, entity colour, actions, display
   * conditions and (studio canvas) its editor path. Layout children come through here as well, with
   * the path "row.col.module/slot.index/..." (see RenderContext.renderChild).
   */
  private _renderModule(source: CardModule, path: string, layer?: ResolvedLayer): TemplateResult {
    // entity-scope: render with the effective entity; the children follow the nearest sharing layout
    const up = this._scope;
    const entity = this._entityOf(source);
    // the same object while the id is unchanged (every config without a card entity), else a shallow copy
    const mod = (source.entity || undefined) === entity ? source : { ...source, entity };
    this._scope = childScope(source, up);
    // editor preview only: a module that follows an entity of the wrong kind says so (also in the dashboard edit mode, never in normal viewing)
    const needs = this.editMode && !entity && !!up && !source.entity && !!ModuleRegistry.get(source.type)?.metadata.inherit;
    try {
      return this._withEntity(entity, () => this._renderModuleAt(mod, path, entity !== undefined && entity !== source.entity, needs, layer));
    } finally {
      this._scope = up;
    }
  }

  private _entityOf(mod: CardModule): string | undefined {
    return effectiveEntity(mod, this._scope, ModuleRegistry.get(mod.type)?.metadata.inherit);
  }

  /** Run fn with the entity template variables and conditions read (RenderContext.entity). */
  private _withEntity<T>(entity: string | undefined, fn: () => T): T {
    const ctx = this._renderContext;
    const outer = ctx.entity;
    ctx.entity = entity;
    try {
      return fn();
    } finally {
      ctx.entity = outer;
    }
  }

  private _renderModuleAt(mod: CardModule, path: string, inherited: boolean, needs: boolean, layer?: ResolvedLayer): TemplateResult {
    const hidden = this._isHidden(mod);
    if (hidden && !this.editMode) {
      return html``;
    }

    // a button with a look per state or tap signs: drawn plain until its chunk is there
    const b = mod.type === 'button' ? (mod as ButtonModuleConfig) : undefined;
    const looks = b && (b.states || b.feedback);
    if (looks) this._buttons ??= buttonStatesIfLoaded()?.api.create(this);
    if (looks && !this._buttons) lazyChunks['button-states'].whenReady(this._chunkReady);
    const states = looks && this._buttons?.view(b, path);
    if (states) mod = states.mod;
    // moved parts and own layers, likewise
    const wants = wantsParts(mod);
    if (wants) this._parts ??= partsIfLoaded()?.api.create();
    if (wants && !this._parts) lazyChunks.parts.whenReady(this._chunkReady);
    const parts = wants ? this._parts?.view(mod, path, this.hass) : undefined;
    const design = resolveConditionalDesign(mod.design as DesignConfig, this.hass, mod.entity);
    const stateObj = mod.entity ? this.hass?.states[mod.entity] : undefined;
    const anim = this._resolveAnim(design, stateObj, { spinIcon: mod.type === 'icon' });
    const v2Index = this._v2(anim, stateObj, mod.entity);
    const { shape, border, stroke, shadow, style: shapeStyle, edge } = shapeParts(design, undefined, seasonalInsets(design), this._shapes);
    const ring = resolveRing(design?.ring, { states: this.hass?.states, defaultEntity: mod.entity, clipped: !!shape, shaped: !!shape });
    const valueBg = resolveValueBackground(design?.value_background, { hass: this.hass, entity: mod.entity });
    // `entity` design colours read this var (currentColor when unset); only set when one is used
    const entityColor = stateObj && designUsesEntityColor(design) ? entityStateColor(stateObj) : undefined;
    // a button / dropdown draws the design border and shadow on the control, unless a shape or a border length owns the outline
    const look = shape || border ? undefined : controlLook(mod.type, (mod as { button_style?: string }).button_style);
    const control = look && { ...look, base: design };
    const tabs = ModuleRegistry.get(mod.type)?.metadata.tabBar;
    const designStyle = [designToStyle(design, control, mod.type === 'button', tabs), anim?.style, border?.style, shapeStyle, entityColor && `--mc-entity-color: ${entityColor}`]
      .filter(Boolean)
      .join('; ');
    // only the configured actions: a module without them stays inert (and never claims its layout's tap)
    const actions = mod.actions;
    const acting: Actor = { actions: mod.actions, entity: mod.entity, inherited, hass: (states && states.hass) || undefined };
    // a layer with click-through drops its actions: taps reach what is under it
    const hasActions = !this.editMode && !layer?.clickThrough && hasRunnableActions(actions, mod.entity);
    this._pathStack.push(path);
    const frame = mod.type === 'row' ? this._pushFrame(childSlots(mod) ?? []) : undefined;
    // v2: the runtime's icon rig hint reaches the module's main icon through the render context
    const ctx = this._renderContext;
    const outerRig = ctx.iconRig;
    // the last entry with a rig: a custom clip's own document follows the one it replaces (drawn at rest)
    ctx.iconRig = anim?.v2?.filter((x) => x.hints.rig !== undefined).pop()?.hints.rig;
    let content: TemplateResult;
    try {
      content = renderModuleContent(mod, this.hass);
    } finally {
      this._pathStack.pop();
      if (frame) this._frames.pop();
      ctx.iconRig = outerRig;
    }
    const at = layer?.attrs;
    const media = layer?.media
      ? html`<div class="mc-layer-media">${content}</div>${layer.scrim ? html`<div class="mc-layer-scrim"></div>` : nothing}`
      : content;

    return withShapeShadow(html`
      <div
        class="mc-module-wrapper ${hasActions ? 'mc-hoverable' : ''}"
        data-mc-placement=${at?.['data-mc-placement'] ?? (mod.type === 'video-bg' && mod.placement === 'flow' ? 'flow' : nothing)}
        data-mc-anchor=${at?.['data-mc-anchor'] ?? nothing}
        data-mc-pass=${at?.['data-mc-pass'] ?? nothing}
        data-mc-blur=${at?.['data-mc-blur'] ?? nothing}
        ?inert=${!this.editMode && layer?.placement === 'background' && !hasActions}
        role=${hasActions ? ((mod as { interactive?: boolean }).interactive ? 'group' : 'button') : nothing}
        tabindex=${hasActions ? 0 : nothing}
        aria-label=${hasActions ? this._getActionLabel(mod) : nothing}
        data-mc-path=${this.editMode ? path : nothing}
        data-mc-hover=${this._hover(`mod-${path}`, design?.hover, { shape: shape && { design }, borderLength: border, control, parts: mod.type === 'button' ? design : undefined, tabs, color: entityColor })}
        data-mc-id=${mod.id || nothing}
        data-mc-hidden=${this.editMode && hidden ? '' : nothing}
        data-mc-needs=${needs ? t('card.magic-card.needs-another-device') : nothing}
        data-mc-anim=${anim?.targets ?? nothing}
        data-mc-tap=${anim?.tap ? '' : nothing} data-mc-seq=${anim?.seq ?? nothing}
        data-mc-run=${anim?.run ?? nothing} data-mc-v2=${v2Index ?? nothing}
        data-mc-anim-fx=${anim?.fx.length ? '' : nothing}
        data-mc-button=${(states && states.mark) || nothing}
        data-mc-parts=${parts?.mark ?? nothing}
        data-mc-flash=${animFlashes(anim) ? '' : nothing}
        data-mc-border-fx=${border ? '' : nothing}
        data-mc-ring=${ring ? '' : nothing}
        data-mc-shape=${shape?.kind ?? nothing}
        data-mc-value-bg=${valueBg ? '' : nothing}
        style=${layer?.style ? [designStyle, layer.style].filter(Boolean).join('; ') : designStyle}
        @pointerdown=${hasActions ? (e: PointerEvent) => this._onPointerDown(e, acting) : nothing}
        @pointerup=${hasActions ? (e: PointerEvent) => this._onPointerUp(e, acting) : nothing}
        @pointermove=${hasActions ? (e: PointerEvent) => this._onPointerMove(e) : nothing}
        @pointercancel=${hasActions ? (e: PointerEvent) => this._onPointerCancel(e) : nothing}
        @pointerleave=${hasActions ? (e: PointerEvent) => this._onPointerCancel(e) : nothing}
        @contextmenu=${hasActions ? (e: Event) => e.preventDefault() : nothing}
        @keydown=${hasActions ? (e: KeyboardEvent) => this._onKeyDown(e, acting) : nothing}
      >
        ${media}${renderValueBg(valueBg, this.hass)}${renderAnimFx(anim, shape, mod.id, this._dark, this._seasonalBudget)}${renderBorderFx(border)}${renderShape(shape, stroke, edge)}${renderRing(ring, shape)}${parts?.content ?? nothing}
      </div>
    `, layer ? undefined : shadow || (states && states.shadow) || undefined);
  }

  /**
   * The one seam to the animation resolve: a card / row / column / module design's animations once the `anim`
   * chunk has installed, else undefined, so the card is drawn plain until then and stays plain, with the failure notice,
   * when the chunk cannot load. The needs table starts the load from the config; a design that only shows up at render
   * time (a rule that resolves now) starts it here, once per card, and the card renders again when it has installed.
   */
  private _resolveAnim(design: DesignConfig | undefined, stateObj: HassEntity | undefined, opts: { allowIcon?: boolean; spinIcon?: boolean } = {}): ResolvedAnimations | undefined {
    const mod = animIfLoaded();
    if (mod) return mod.resolveAnimations(design, stateObj, { ...opts, states: this.hass?.states, custom: this._customLookup });
    if (!this._animWait && hasAnimations(design)) {
      this._animWait = true;
      lazyChunks.anim.whenReady(() => {
        this._animWait = false;
        this.requestUpdate();
      });
      void lazyChunks.anim.load();
    }
    return undefined;
  }

  /**
   * A card / row / column / module's v2 data for _syncRuntime: its `data-mc-v2` index (undefined
   * without any). Rows, columns and the card have no entity: their documents follow an entry's own.
   */
  private _v2(anim: ResolvedAnimations | undefined, stateObj?: HassEntity, entityId?: string): number | undefined {
    if (anim) this._pause?.moving();
    if (anim?.needsRuntime) this._v2Need = true;
    if (anim?.needsParticles) this._pNeed = true;
    return anim?.v2 ? this._v2Render.push({ entries: anim.v2, stateObj, entityId }) - 1 : undefined;
  }

  /**
   * v2 animation data (rigs, tracks, clips, bindings) after a render: load the runtime chunk the
   * first time (render again when it arrives; until then, or when it fails, the base animation
   * plays), then apply each document to its element (card, row, column or module wrapper) and release
   * the elements that are gone.
   */
  private _syncRuntime(): void {
    const jobs = this._v2Render;
    const rt = runtimeIfLoaded();
    if (!rt) {
      if (this._v2Need && !this._v2Waiting) {
        this._v2Waiting = true;
        void loadRuntime().then((loaded) => {
          this._v2Waiting = false;
          if (loaded && this.isConnected) this.requestUpdate();
        });
      }
      return;
    }
    const root = this.renderRoot as ShadowRoot;
    const lookup = (id: string): AnimationDoc | undefined => animIfLoaded()?.animationLibrary.custom(id, this._resolvedConfig ?? this._config);
    const seen = new Set<HTMLElement>();
    for (const el of root.querySelectorAll<HTMLElement>('[data-mc-v2]')) {
      const job = jobs[Number(el.dataset.mcV2)];
      if (!job) continue;
      seen.add(el);
      for (const e of job.entries) {
        // the entry's own entity (`entity:`) wins; else the module's
        const own = e.entityId !== undefined;
        rt.apply(el, e.v2, {
          hass: this.hass,
          stateObj: own ? e.stateObj : job.stateObj,
          entityId: own ? e.entityId : job.entityId,
          reducedMotion: reducedMotion(),
          shadowRoot: root,
          run: e.run,
          timing: e.timing,
          icon: e.icon,
          lookup,
        });
      }
      rt.commit(el, job.entries.map((e) => e.run));
    }
    // wrappers that had v2 documents: still on the page without any now, or gone
    for (const el of this._v2Applied) {
      if (seen.has(el)) continue;
      if (el.isConnected && this.renderRoot.contains(el)) rt.commit(el, []);
      else rt.release(el);
    }
    this._v2Applied = seen;
  }

  /**
   * particles v2 after a render: load the chunk the first time (render again when it arrives; the v1
   * fallback plays meanwhile or when it fails), then apply each v2 layer (re-bake for its size, live
   * engine, reduced motion still frame) and release the layers that are gone.
   */
  private _syncParticles(): void {
    const pm = particlesIfLoaded();
    if (!pm) {
      void loadParticles().then((m) => m && this.isConnected && this.requestUpdate());
      return;
    }
    const reduced = reducedMotion();
    const seen = new Set<HTMLElement>();
    for (const el of this.renderRoot.querySelectorAll<HTMLElement & { mcSim: NonNullable<FxLayer['sim']> }>('.mc-anim-fx[data-p]')) {
      const sim = el.mcSim;
      const w = el.parentElement!;
      seen.add(el);
      pm.apply(el, {
        ...sim,
        reducedMotion: reduced,
        mirror: animIfLoaded()?.animationLibrary.custom(sim.docId, this._resolvedConfig ?? this._config)?.mirror === 'mirror' && getComputedStyle(w).direction === 'rtl',
        // a geometry variant replaces the same doc's older bake for that geometry (sheet key without the spec hash);
        // content collider: `icon` = this module's own icon hook (not a nested module's; rows, columns
        // and the card have none: off), `text` = the first child that is not a decoration (all aria-hidden)
        useCss: (name, css) => animIfLoaded()?.useAnimationCss(name.startsWith('mcc-') ? sim.docId + (sim.part ? 'o' : '') + name.slice(name.lastIndexOf('-g')) : name, name, css),
        content: () =>
          sim.spec.sim.colliders.content === 'icon'
            ? [...w.querySelectorAll('.mc-anim-icon')].find((e) => e.closest('.mc-module-wrapper') === w)
            : (w.querySelector(':scope>:not([aria-hidden])') ?? undefined),
      });
      // apply always swaps the unbaked pool (-g0) for a bake: still -g0 means setup failed, so the v1 fallback plays
      if (el.dataset.fx!.endsWith('-g0')) {
        particlesFailed(sim.docId);
        this.requestUpdate();
      }
    }
    for (const el of this._pApplied) if (!seen.has(el)) pm.release(el);
    this._pApplied = seen;
  }

  /**
   * The failure notices of this card: one per failed chunk it needs, as the last child of the
   * content. Nothing renders until a chunk fails. They share the part of `rest`.
   */
  private _failNotices(config: MagicCardConfig, rest: unknown) {
    const names = [...failedChunkNames()].filter((n) => {
      if (n in LAZY_FEATURES) return !SLOT_NOTICE_CHUNKS.includes(n) && (LAZY_FEATURES[n as keyof typeof LAZY_FEATURES].needs(config) || this._met.has(n));
      return n === 'anim-runtime' ? this._v2Need : n === 'particles' ? this._pNeed : n === 'shape-custom' ? this._customShape : this._met.has(n);
    });
    return names.length
      ? html`${rest}${names.map((n) => chunkNotice(n in lazyChunks ? lazyChunks[n as keyof typeof lazyChunks] : onDemandChunks[n as keyof typeof onDemandChunks]))}`
      : rest;
  }

  /** The theme is dark (seasonal decorations soften their frost). */
  private get _dark(): boolean {
    return !!this.hass?.themes?.darkMode;
  }

  /**
   * The data-mc-hover id of an element with a hover design (its rule kept for the hover <style>);
   * nothing without one, so an element without hover gets no attribute and no rule.
   */
  private _hover(id: string, hover: Partial<DesignConfig> | undefined, target?: HoverTarget): string | typeof nothing {
    if (!hover) return nothing;
    const rule = hoverParts(id, hover, target);
    if (!rule.length) return nothing;
    this._hoverRules.set(id, rule);
    return id;
  }

  /**
   * Writes the hover rules into a <style> at the start of the shadow root (before Lit's content, so
   * renders never touch it). Reduced motion: hover elements change without transitions.
   */
  private _syncHoverStyles(): void {
    const root = this.renderRoot as ShadowRoot | undefined;
    if (!root) return;
    let el = this._hoverStyleEl;
    if (!this._hoverRules.size && !el) return;
    if (!el || el.getRootNode() !== root) {
      el = document.createElement('style');
      el.setAttribute('data-mc-hover-styles', '');
      root.prepend(el);
      this._hoverStyleEl = el;
      this._hoverKey = '';
    }
    const sheet = el.sheet;
    const key = JSON.stringify([...this._hoverRules.values()]);
    // a re-attached host gets a fresh, empty sheet for the same <style>
    if (!sheet || (key === this._hoverKey && sheet === this._hoverSheet)) return;
    this._hoverKey = key;
    this._hoverSheet = sheet;
    while (sheet.cssRules.length) sheet.deleteRule(0);
    if (!this._hoverRules.size) return;
    const put = (to: CSSStyleSheet | CSSMediaRule, selector: string, declarations: string[]) => {
      try {
        const { style } = to.cssRules[to.insertRule(`${selector} {}`, to.cssRules.length)] as CSSStyleRule;
        declarations.forEach((d) => setDeclaration(style, d));
      } catch {
        // a selector this browser cannot parse skips only its own rule
      }
    };
    for (const [selector, declarations] of [...this._hoverRules.values()].flat()) put(sheet, selector, declarations);
    try {
      put(sheet.cssRules[sheet.insertRule('@media (prefers-reduced-motion: reduce) {}', sheet.cssRules.length)] as CSSMediaRule, '[data-mc-hover]', ['transition: none !important']);
    } catch {
      // no reduced-motion rule where the browser refuses it
    }
  }

  /**
   * A row with actions is focusable (tabindex 0, Enter / Space run them) only when nothing inside it
   * is interactive: a module with actions or a control keeps the keyboard focus to itself.
   */
  private _syncRowFocus(): void {
    for (const row of this.renderRoot.querySelectorAll<HTMLElement>('.mc-row')) {
      const focusable = row.hasAttribute('data-mc-row-actions') && !row.querySelector(ROW_INTERACTIVE);
      if (focusable && row.getAttribute('tabindex') !== '0') row.setAttribute('tabindex', '0');
      else if (!focusable && row.hasAttribute('tabindex')) row.removeAttribute('tabindex');
    }
  }

  /** A row event that started on a control inside the row (an input, a button, an embedded card, ...). */
  private _isRowControlEvent(e: Event): boolean {
    const row = e.currentTarget as Element;
    for (const node of e.composedPath()) {
      if (node === row) return false;
      if (node instanceof Element && node.matches(ROW_TAP_EXCLUDE)) return true;
    }
    return false;
  }

  private _getActionLabel(mod: CardModule): string {
    const customLabel = displayString(mod.label || mod.name, mod.entity as string | undefined);
    return customLabel ? t('card.magic-card.activate-name', { name: customLabel }) : t('card.magic-card.activate-type-module', { type: mod.type });
  }

  private _onPointerDown(e: PointerEvent, mod: Actor): void {
    if (this._claimed.has(e)) return;
    this._claimed.add(e);
    const target = e.currentTarget as EventTarget;
    this._downAt.set(target, { x: e.clientX, y: e.clientY });
    const timer = this._timer(() => {
      this._holdTimers.delete(target);
      this._handleAction(e, mod, 'hold');
    }, 500);
    this._holdTimers.set(target, timer);
  }

  /** Moving further than a small tolerance is a swipe or scroll: no tap, no hold. */
  private _onPointerMove(e: PointerEvent): void {
    const target = e.currentTarget as EventTarget;
    const down = this._downAt.get(target);
    if (!down || !this._holdTimers.has(target)) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_MOVE_TOLERANCE_PX) {
      this._onPointerCancel(e);
    }
  }

  private _onPointerUp(e: PointerEvent, mod: Actor): void {
    if (this._claimed.has(e)) return;
    this._claimed.add(e);
    const target = e.currentTarget as EventTarget;
    const down = this._downAt.get(target);
    this._downAt.delete(target);
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_MOVE_TOLERANCE_PX) {
      this._onPointerCancel(e);
      return;
    }
    const timer = this._holdTimers.get(target);
    if (timer !== undefined) {
      this._clearTimer(timer);
      this._holdTimers.delete(target);
      this._onTap(e, mod, target);
    }
  }

  /**
   * A tap runs the tap action right away, unless a double tap action is set: then it waits for the
   * double-tap window and a second tap inside it runs only the double tap action.
   */
  private _onTap(e: Event, mod: Actor, target: EventTarget): void {
    const double = mod.actions?.double_tap_action;
    if (!double || double.action === 'none') {
      this._handleAction(e, mod, 'tap');
      return;
    }
    const pending = this._tapTimers.get(target);
    if (pending !== undefined) {
      this._clearTimer(pending);
      this._tapTimers.delete(target);
      this._handleAction(e, mod, 'double_tap');
      return;
    }
    this._tapTimers.set(
      target,
      this._timer(() => {
        this._tapTimers.delete(target);
        this._handleAction(e, mod, 'tap');
      }, MagicCard._DOUBLE_TAP_MS),
    );
  }

  private _timer(fn: () => void, ms: number): number {
    const id = window.setTimeout(() => {
      this._pendingTimers.delete(id);
      fn();
    }, ms);
    this._pendingTimers.add(id);
    return id;
  }

  private _clearTimer(id: number): void {
    window.clearTimeout(id);
    this._pendingTimers.delete(id);
  }

  private _onPointerCancel(e: PointerEvent): void {
    const target = e.currentTarget as EventTarget;
    const timer = this._holdTimers.get(target);
    if (timer !== undefined) {
      this._clearTimer(timer);
      this._holdTimers.delete(target);
    }
    this._downAt.delete(target);
  }

  private _onKeyDown(e: KeyboardEvent, mod: Actor): void {
    if (this._claimed.has(e)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      this._claimed.add(e);
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        this._handleAction(e, mod, 'double_tap');
        return;
      }
      if (e.shiftKey) {
        this._handleAction(e, mod, 'hold');
        return;
      }
      this._handleAction(e, mod, 'tap');
    }
  }

  private _evaluateDisplay(display: DisplayConfig): boolean {
    return ConditionsService.evaluate(display, this.hass);
  }

  private _handleAction(e: Event, mod: Actor, actionType: 'tap' | 'hold' | 'double_tap'): void {
    const actionKey = `${actionType}_action` as const;
    const action = mod.actions?.[actionKey];
    const hass = mod.hass || this.hass;
    if (!action || action.action === 'none') return;

    // Haptic feedback
    if (action.haptic) {
      this.dispatchEvent(
        new CustomEvent('haptic', {
          bubbles: true,
          composed: true,
          detail: action.haptic,
        }),
      );
    }

    const entity = action.use_module_entity !== false ? (action.entity || mod.entity) : action.entity;

    // an inherited entity toggles only the safe domains (a lock or cover reached by way of the card entity opens more-info)
    const kind = action.action === 'toggle' && mod.inherited && !action.entity && entity && !SAFE_TOGGLE_DOMAINS.has(entity.split('.')[0]) ? 'more-info' : action.action;
    switch (kind) {
      case 'more-info':
        if (entity) {
          this.dispatchEvent(
            new CustomEvent('hass-more-info', {
              bubbles: true,
              composed: true,
              detail: { entityId: entity },
            }),
          );
        }
        break;

      case 'toggle':
        // like HA's toggleEntity: groups via homeassistant, locks / covers / valves open and close, ...
        if (entity && hass) runServiceCall(hass, toggleCall(hass, entity));
        break;

      case 'navigate':
        if (action.navigation_path) {
          history.pushState(null, '', action.navigation_path);
          window.dispatchEvent(
            new Event('location-changed', { bubbles: true, composed: true }),
          );
        }
        break;

      case 'url':
        if (action.url_path) {
          try {
            const url = new URL(action.url_path, window.location.href);
            if (url.protocol === 'http:' || url.protocol === 'https:') {
              window.open(url.href, '_blank', 'noopener,noreferrer');
            } else {
              console.warn('Magic Card: Blocked unsafe URL protocol:', url.protocol);
            }
          } catch {
            console.warn('Magic Card: Invalid URL:', action.url_path);
          }
        }
        break;

      case 'perform-action':
        if (action.service) {
          const [domain, service] = action.service.split('.');
          const onModule = action.use_module_entity === true && mod.entity && !action.data?.entity_id && !action.service_data?.entity_id;
          hass?.callService(domain, service, {
            ...(onModule ? { entity_id: mod.entity } : {}),
            ...action.data,
            ...action.service_data,
          });
        }
        break;

      case 'assist':
        this.dispatchEvent(
          new CustomEvent('show-dialog', {
            bubbles: true,
            composed: true,
            detail: {
              dialogTag: 'ha-voice-command-dialog',
              dialogImport: () => undefined,
              dialogParams: {},
            },
          }),
        );
        break;

      case 'popup': {
        // through the URL like HA's navigate to "#id": any Magic Card with that pop-up ID opens. A card that is itself a
        // pop-up has the chunk loading already; an opener card fetches it on this tap, and if that fails the card shows
        // the chunk's failure notice with its retry button. The pop-up opens when the chunk arrives within a minute of
        // the tap or of a Try again; one that turns up later from a background retry opens nothing.
        const open = popupIfLoaded();
        if (open) open.api.navigate(action.hash);
        else {
          this._met.add('popup');
          this.requestUpdate();
          const at = Date.now();
          lazyChunks.popup.whenReady(() => this.isConnected && Date.now() - Math.max(at, retried) < 6e4 && popupIfLoaded()?.api.navigate(action.hash));
          void lazyChunks.popup.load();
        }
        break;
      }

      case 'close-popup':
        // no chunk loaded: no pop-up can be open
        popupIfLoaded()?.api.closeOpen();
        break;

      case 'fire-dom-event':
        this.dispatchEvent(
          new CustomEvent('ll-custom', {
            bubbles: true,
            composed: true,
            detail: action.data || {},
          }),
        );
        break;
    }
  }
}

if (!customElements.get(CARD_TAG)) customElements.define(CARD_TAG, MagicCard);
