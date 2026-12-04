// Contract: studio frame. Version 1.4.0 (1.2.0 adds the optional `fixed-drawer` and `centre-stage` attributes; 1.3.0 adds the optional `edge-to-edge` attribute and `FrameMeasure.origin`;
// 1.4.0 adds the opt-in sidebar toggles and `toggles-disabled`, the start sidebar state, the sidebar slide with its frozen stage and announcements, the empty-selection hints
// (in the stage below the push breakpoint), the bar spec with its segment rule and the ruler's one import() site). Part of the ui kit (re-exported by ./ui-kit from ui-kit 1.4.0).
// The shared shell of every studio: top bar, rulers, measured grid stage with a zoom pill, and an end-side drawer (pushes the stage at 1024 px+, full-height sheet below).
// The frame owns layout, rulers, grid, drawer, pin, "Modified only" and the sheet; the studio owns every field, tool and string (all words come in through `strings`).
// With `toggles` the frame also owns both sidebar toggle buttons, the start sidebar's open state and the focus return to the toggles.

export const STUDIO_FRAME_CONTRACT_VERSION = '1.4.0';

export const UI_STUDIO_FRAME_TAG = 'mc-ui-studio-frame';

/** Frame width (px) at and above which the drawer pushes the stage; below it the drawer is a full-height sheet. */
export const FRAME_WIDE_MIN_PX = 1024;

/** Studios that use the frame. One id each; also the value of the frame's `studio` attribute. */
export const FRAME_STUDIOS = [
  'card-studio', 'anim-studio', 'image-animator', 'image-editor', 'icon-editor', 'look-editor', 'shape-studio', 'theme-editor',
] as const;
export type FrameStudioId = (typeof FRAME_STUDIOS)[number];

/** Named slots. `start` (layers, tree, variables), `zoom` and `drawer-actions` are optional. */
export const FRAME_SLOTS = ['top', 'start', 'stage', 'zoom', 'drawer', 'drawer-actions'] as const;
export type FrameSlot = (typeof FRAME_SLOTS)[number];

/** Colour scheme. The studio passes hass.themes.darkMode; the frame never reads the OS setting itself. */
export type FrameScheme = 'light' | 'dark';

/** Why the drawer opened or closed. */
export type FrameDrawerReason = 'user' | 'stage' | 'escape' | 'pin' | 'selection';

/** Every word the frame shows or announces. Required: the frame has no fallback copy. */
export interface StudioFrameStrings {
  /** aria-label of the pin button (aria-pressed carries the state). */
  pin: string;
  /** Label of the "Modified only" switch. */
  modifiedOnly: string;
  /** Shown in the drawer when "Modified only" is on and no field differs from its default. */
  noneModified: string;
  /** aria-label of the drawer close button (wide) and the sheet back button (narrow). */
  close: string;
  /** Accessible name of the drawer region; the selection label follows it. */
  drawer: string;
  /** aria-label of the zoom pill group. */
  zoom: string;
  /** (1.4.0) Name and visible label of the start sidebar toggle (e.g. "Layers"). Required with `toggles` when the start slot is used. */
  startToggle?: string;
  /** (1.4.0) Name and visible label of the drawer toggle (e.g. "Settings"). Required with `toggles`. */
  drawerToggle?: string;
  /** (1.4.0) Said once by the frame's polite live region when a slide freezes the stage ("Preview paused"). */
  previewPaused?: string;
  /** (1.4.0) Said once when the stage is live again after the slide ("Preview live"). */
  previewLive?: string;
  /**
   * (1.4.0) One plain line in the drawer while `empty` is set ("Pick something in the tree to edit it"). Below
   * FRAME_WIDE_MIN_PX, while the sheet is closed, the same line shows at the top start corner of the stage.
   */
  emptyHint?: string;
  /** (1.4.0) Quiet start-here line at the top of the start sidebar while `empty` is set. */
  startHint?: string;
}

/**
 * (1.4.0) Frame width (px) at and above which the sidebar toggles show their text label beside the icon.
 * Below it they are icon-only; the accessible name stays the same string, so the visible label is always inside it.
 */
export const FRAME_TOGGLE_LABEL_MIN_PX = 1280;

/**
 * (1.4.0) The one top bar spec every studio meets. Every focusable bar item (frame toggles and slotted `bar-btn` buttons)
 * is `hit` tall and at least `hit` wide, items sit `gap` apart, icons are `icon` px and share one baseline (vertically centred in `hit`).
 * Values are token names so the coarse-pointer sizes follow the blueprint media block.
 * Segment rule: a segmented control in the bar (tabs, radios or pressed buttons of one setting) is one element with the
 * kit class `bar-seg` (KIT_BAR_SEGMENT_CLASS) whose buttons each carry `bar-btn`. Each segment meets `hit` and `icon` like
 * any bar item; segments of one group sit `segGap` px apart, and the group sits `gap` from its neighbours.
 */
export const FRAME_BAR_SPEC = { hit: '--bp-hit', gap: '--bp-s-4', icon: 18, segGap: 0 } as const;

/** (1.4.0) Which sidebar a toggle or slide is about. */
export type FrameSide = 'start' | 'drawer';

/** (1.4.0) Icons of the two toggles, as Lit renderables (KitTemplate) so each studio keeps its glyphs. */
export interface FrameToggleIcons {
  start?: unknown;
  drawer: unknown;
}

/** (1.4.0) detail of FRAME_START_EVENT. */
export interface FrameStartChange {
  open: boolean;
  reason: 'user' | 'escape' | 'selection';
}

/**
 * (1.4.0) detail of FRAME_SLIDE_EVENT. A slide runs only at wide widths without reduced motion: the sidebar panel fades
 * in or out with opacity over the stage, without moving, while the grid columns keep their old values, so the stage keeps
 * its size and its start corner (top-left LTR, top-right RTL). On the opacity transitionend the columns take their new
 * values in one step.
 * 'start' fires before the first frame; 'end' fires once the first frame with the committed columns has painted, in its
 * own task, so a studio's 'end' work never shares a task with the commit. A studio with a live preview pauses its own
 * preview work (resize observers, re-measure, re-render, playback ticks that write layout) from 'start' to 'end', and
 * does no full re-render of itself inside the toggle's click task. Under reduced motion (computed duration 0) the
 * columns commit at once and no slide event, freeze or announcement happens. Below FRAME_WIDE_MIN_PX nothing slides
 * (the drawer and the start sidebar are sheets) and no FRAME_SLIDE_EVENT fires.
 */
export interface FrameSlideChange {
  phase: 'start' | 'end';
  side: FrameSide;
  open: boolean;
}

/** Ruler and callout geometry the studio reports in stage units (px at 100 %). */
export interface FrameMeasure {
  /** Stage width and height shown on the rulers. */
  width: number;
  height: number;
  /** Grid step in stage units; 0 hides the grid lines but keeps the stage ground. */
  grid: number;
  /** Selection box for the selection and width callouts; null when nothing is selected. */
  selection: { x: number; y: number; width: number; height: number } | null;
  /** Zoom as a factor (1 = 100 %): screen px per stage unit. */
  zoom: number;
  /**
   * Where stage unit 0,0 sits on screen, in px from the top-left corner of the stage content. Set it, together with the `edge-to-edge` attribute,
   * when the studio's own canvas pans and zooms: the frame then puts 0 on the rulers and the callouts at that point and sizes no box.
   * Omit it for a stage whose content starts at the top-left of the frame's content box; the rulers then start at that box's edge.
   */
  origin?: { x: number; y: number };
}

/** detail of FRAME_DRAWER_EVENT. */
export interface FrameDrawerChange {
  open: boolean;
  reason: FrameDrawerReason;
}
/** detail of FRAME_MODIFIED_EVENT. */
export interface FrameModifiedChange {
  on: boolean;
}
/** detail of FRAME_PIN_EVENT. */
export interface FramePinChange {
  pinned: boolean;
}

/** Fired (bubbles, composed) after the drawer opened or closed. */
export const FRAME_DRAWER_EVENT = 'mc-frame-drawer';
/** Fired after the user flipped "Modified only". The studio re-renders its drawer with only modified fields. */
export const FRAME_MODIFIED_EVENT = 'mc-frame-modified';
/** Fired after the user flipped the pin. */
export const FRAME_PIN_EVENT = 'mc-frame-pin';
/** (1.4.0) Fired (bubbles, composed) after the start sidebar opened or closed through `toggles`. */
export const FRAME_START_EVENT = 'mc-frame-start';
/** (1.4.0) Fired (bubbles, composed) at the start and end of a sidebar slide. */
export const FRAME_SLIDE_EVENT = 'mc-frame-slide';

/**
 * (1.4.0) Developer ruler: an overlay that outlines every top bar item and flags one that is off FRAME_BAR_SPEC.
 * Built in only when the build defines STUDIO_RULER_BUILD_FLAG true (development builds); production folds the flag to
 * false, so the ruler code is not in any shipped file. In a development build it shows while localStorage holds
 * STUDIO_RULER_STORAGE_KEY = '1'.
 */
export const STUDIO_RULER_BUILD_FLAG = '__MC_STUDIO_RULER__';
export const STUDIO_RULER_STORAGE_KEY = 'mc-studio-ruler';
/** (1.4.0) The one registered import() site of the ruler overlay (listed in the lint's registered import sites). */
export const STUDIO_RULER_IMPORT_SITE = 'src/ui-kit/frame/ruler-gate.ts';

/**
 * The frame element. State lives in memory only: pin and "Modified only" start off each time a studio opens.
 * Rulers, grid and callouts are aria-hidden. Escape closes an unpinned drawer or the sheet and returns focus to
 * the element passed to openDrawer. Drawer motion is 0 ms under prefers-reduced-motion.
 */
export interface StudioFrameElement extends HTMLElement {
  studio: FrameStudioId;
  scheme: FrameScheme;
  strings: StudioFrameStrings;
  /** Name of the current selection; the drawer and sheet header always show it. */
  selectionLabel: string;
  measure: FrameMeasure | null;
  /** Rulers and grid on (default true). A studio without a measured stage (theme editor list view) may turn them off. */
  rulers: boolean;
  /**
   * Attribute `start-mode`. 'sheet' (default): below FRAME_WIDE_MIN_PX the `start` slot becomes a full-screen fixed sheet.
   * 'rail': the `start` slot stays an in-flow narrow column (--bp-rail-w, 72px) at every width.
   */
  startMode: 'sheet' | 'rail';
  /** Attribute `fixed-drawer` (default false): no pin button, the drawer is not closed by stage work or Escape at 1024 px and wider. */
  fixedDrawer?: boolean;
  /** Attribute `centre-stage` (default false): the stage content is centred in the stage, horizontally and vertically, while it fits. */
  centreStage?: boolean;
  /** Attribute `edge-to-edge` (default false): the stage content fills the whole stage, with no padding and no scrolling, for a studio whose canvas pans and zooms itself. */
  edgeToEdge?: boolean;
  /**
   * (1.4.0) Attribute `toggles` (default false). On: the frame renders the start toggle first and the drawer toggle last
   * in its bar, around the `top` slot. Each is a <button> with aria-expanded and aria-controls pointing at its own start
   * column or drawer in the frame's shadow root, named by strings.startToggle / drawerToggle, labelled at
   * FRAME_TOGGLE_LABEL_MIN_PX and wider. The target is in the shadow tree at every width: below FRAME_WIDE_MIN_PX the
   * drawer target is the sheet, kept in the tree with `hidden` while closed, so aria-controls always resolves.
   * No start toggle while the `start` slot is empty. When a sidebar closes with focus
   * inside it (its toggle, its close button or Escape), focus moves to that sidebar's toggle. The studio stops rendering
   * its own sidebar buttons. Tab order is fixed by the shadow tree: bar, start, stage, drawer.
   */
  toggles?: boolean;
  /**
   * (1.4.0) Attribute `toggles-disabled` (default false), for a mode in which the sidebars stay closed (card studio
   * Preview). Both toggles stay rendered and focusable with aria-disabled="true", so the Tab order does not change; a
   * click or Enter does nothing (no state change, no slide, no announcement). The studio closes the sidebars itself
   * when it sets the attribute. Never hide a toggle instead.
   */
  togglesDisabled?: boolean;
  /** (1.4.0) Icons of the toggles; required with `toggles`. */
  toggleIcons?: FrameToggleIcons;
  /**
   * (1.4.0) Attribute `start-open` (default true). With `toggles` the frame shows or hides the start column from this
   * value; the studio keeps its `start` slot child rendered. Without `toggles` the frame ignores it (the studio hides its child, as in 1.3.0).
   */
  startOpen?: boolean;
  /**
   * (1.4.0) Attribute `empty` (default false): nothing is selected. With strings.emptyHint the drawer body shows that one
   * line in place of the `drawer` slot, and with strings.startHint the start column shows its quiet line on top. Below
   * FRAME_WIDE_MIN_PX the stage also shows the emptyHint line while the sheet is closed (the editing area is the sheet
   * there), and the start sheet shows startHint on top when opened. Clear it on
   * the first selection. A studio with its own start view (theme editor) never sets it.
   */
  empty?: boolean;
  /**
   * (1.4.0) True from a slide's 'start' until its 'end' goes out, including the frame that commits the columns. It turns
   * false just before the last pending 'end' is dispatched, so a listener of that 'end' reads false; an 'end' that goes out
   * while another slide is still pending reads true.
   */
  readonly sliding?: boolean;
  readonly drawerOpen: boolean;
  readonly pinned: boolean;
  readonly modifiedOnly: boolean;
  /** True below FRAME_WIDE_MIN_PX (frame width, not the viewport). */
  readonly narrow: boolean;
  /** Opens the drawer (sheet when narrow). `opener` gets focus back on close. */
  openDrawer(opener?: HTMLElement | null, reason?: FrameDrawerReason): void;
  closeDrawer(reason?: FrameDrawerReason): void;
  /** The studio calls this when the user starts work on the stage (drag, draw, edit in place). Closes an unpinned drawer. */
  stageWork(): void;
  /** (1.4.0) Open or close the start sidebar (with `toggles`); fires FRAME_START_EVENT on a change. */
  setStartOpen(open: boolean, reason?: FrameStartChange['reason']): void;
}

/** Fonts the studios load from their own lazy chunk; never from a third-party host. */
export const STUDIO_FONT_FAMILIES = { sans: 'MC Space Grotesk', mono: 'MC Space Mono' } as const;

/** src/ui-kit/fonts/load.ts (card editor) and load-lazy.ts (standalone bundles). Idempotent; resolves false (system fallbacks stay) when the chunk or a face fails. */
export type LoadStudioFonts = () => Promise<boolean>;

/** Lazy font chunk of the animation studio and theme editor bundles; the card editor carries the faces in its own chunk. */
export const STUDIO_FONTS_CHUNK = 'magic-card-studio-fonts.js';

declare global {
  interface HTMLElementTagNameMap {
    'mc-ui-studio-frame': StudioFrameElement;
  }
}
