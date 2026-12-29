import type { CustomShapeOptions } from './custom-shape';
import type { DrawingPart, SliderDrawings } from './slider-drawings';
import type { SliderLookConfig } from './slider-look';
import type { ThemeDoc } from './theme-editor';

/** Contract: Magic Card Utils library of saved icons, shapes, theme presets, sliders and designs. Version 1.9.0. Mirrors magic-card-utils
 * custom_components/magic_card_utils/library_contract.py (same version). */

export const MCU_LIBRARY_CONTRACT_VERSION = '1.9.0';
export const MCU_LIBRARY_CONTRACT_REVISION = 7;
/** Lowest contractRevision of <mc-library-view> that lists saved sliders. The Magic Card Utils panel compares it before it shows its Sliders list. */
export const SLIDERS_MIN_CONTRACT_REVISION = 9;
/** Lowest contractRevision of <mc-library-view> that lists saved designs of buttons and gauges. */
export const DESIGNS_MIN_CONTRACT_REVISION = 10;
export const PROVIDER_API_VERSION = 1;
export const ICON_PREFIX = 'mcu';
export const LIBRARY_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const ICON_MAX_BYTES = 32 * 1024;
export const SHAPE_MAX_BYTES = 8 * 1024;
export const MAX_ICONS = 500;
export const MAX_SHAPES = 200;
/** */
export const MAX_THEME_PRESETS = 100;
/** Compact JSON of one theme preset's doc. */
export const THEME_PRESET_MAX_BYTES = 32 * 1024;
/** One theme variable's string value. */
export const THEME_VALUE_MAX_CHARS = 1024;
export const MAX_SLIDERS = 100;
/** Compact JSON of one saved slider, UTF-8, without created_at and updated_at. */
export const SLIDER_MAX_BYTES = 48 * 1024;
/** The drawings of one saved slider together, UTF-8. */
export const SLIDER_DRAWINGS_MAX_BYTES = 32 * 1024;
export const MAX_DESIGNS = 100;
/** Compact JSON of one saved design, UTF-8, without created_at and updated_at. */
export const DESIGN_MAX_BYTES = 16 * 1024;
/** The settings a saved slider keeps in `values`: the look and the colours, and min, max and step when they are filled in.
 * What belongs to the card where the slider is used stays out: entities, direction, live, stops, snap and tick_every. */
export const SLIDER_VALUE_KEYS = [
  'track_style',
  'track_thickness',
  'track_radius',
  'segments',
  'segment_gap',
  'glass_blur',
  'fill_mode',
  'slider_color_to',
  'use_entity_color',
  'show_icon',
  'icon',
  'icon_position',
  'thumb',
  'thumb_size',
  'thumb_border',
  'thumb_border_color',
  'thumb_glow',
  'thumb_icon',
  'value_position',
  'ticks',
  'show_limits',
  'track_shape',
  'track_shape_options',
  'slider_animations',
  'slider_color',
  'track_color',
  'show_value',
  'severity',
  'range_style',
  'range',
  'range_gap',
  'min',
  'max',
  'step',
  'parts',
  'layers',
] as const;
/** */
export const AUTHOR_MAX_CHARS = 80;
/** */
export const DESCRIPTION_MAX_CHARS = 280;
/** Provider script size cap, unminified (it loads on every HA page). Its only DOM write is a Google Fonts
 * `<link rel="stylesheet" data-mc-font>` in document.head, and only while the Google Fonts switch is on. */
export const PROVIDER_MAX_BYTES = 10 * 1024;
export const CONNECTION_POLL_MS = 50;
export const CONNECTION_WAIT_MS = 30_000;
/** "Keep a copy in this card" is on by default up to this sanitised markup size. */
export const KEEP_COPY_DEFAULT_MAX_BYTES = 2 * 1024;
/** Same rule for a picked My animation (compact JSON of the doc). */
export const KEEP_COPY_ANIMATION_DEFAULT_MAX_BYTES = 8 * 1024;
/** Panel tabs, in order. */
export const MCU_PANEL_TABS = ['templates', 'animations', 'themes', 'library', 'editors'] as const;
/** Items per "Recent" list in the Editors tab. */
export const MCU_RECENT_ITEMS = 8;

export const CMD = {
  iconsList: 'magic_card_utils/icons_list',
  iconsGet: 'magic_card_utils/icons_get',
  iconsSave: 'magic_card_utils/icons_save',
  iconsDelete: 'magic_card_utils/icons_delete',
  shapesList: 'magic_card_utils/shapes_list',
  shapesSave: 'magic_card_utils/shapes_save',
  shapesDelete: 'magic_card_utils/shapes_delete',
  themePresetsList: 'magic_card_utils/theme_presets_list',
  themePresetsSave: 'magic_card_utils/theme_presets_save',
  themePresetsDelete: 'magic_card_utils/theme_presets_delete',
  slidersList: 'magic_card_utils/sliders_list',
  slidersGet: 'magic_card_utils/sliders_get',
  slidersSave: 'magic_card_utils/sliders_save',
  slidersDelete: 'magic_card_utils/sliders_delete',
  designsList: 'magic_card_utils/designs_list',
  designsGet: 'magic_card_utils/designs_get',
  designsSave: 'magic_card_utils/designs_save',
  designsDelete: 'magic_card_utils/designs_delete',
  subscribe: 'magic_card_utils/subscribe_library',
} as const;

/** Optional credit and text, on icons, shapes, theme presets, sliders and designs. */
export interface ItemMeta {
  author?: string;
  description?: string;
}

export interface IconSummary {
  id: string;
  name: string;
  keywords?: string[];
  updated_at: string;
}

export interface SavedIconInput extends ItemMeta {
  id: string;
  name: string;
  keywords?: string[];
  /** Sanitised markup from the SVG editor (sanitizeSvg output, viewBox included). */
  svg: string;
  /** Home Assistant form: every filled, non-accent shape in one path. */
  path: string;
  /** Accent shapes in one path (Home Assistant draws it at reduced opacity). */
  secondary_path?: string;
  view_box: string;
}

export interface SavedIcon extends SavedIconInput {
  created_at: string;
  updated_at: string;
}

export interface SavedShapeInput extends ItemMeta {
  id: string;
  name: string;
  /** Without `ref`. Free paths carry the editor's computed `padding` (custom-shape 1.0.0). */
  shape: Omit<CustomShapeOptions, 'ref'>;
}

export interface SavedShape extends SavedShapeInput {
  created_at: string;
  updated_at: string;
}

/** A My theme preset. description is the picker blurb. */
export interface SavedThemePresetInput extends ItemMeta {
  id: string;
  name: string;
  doc: ThemeDoc;
}

export interface SavedThemePreset extends SavedThemePresetInput {
  created_at: string;
  updated_at: string;
}

export type SliderValueKey = (typeof SLIDER_VALUE_KEYS)[number];

type KeptSliderKey = Exclude<keyof SliderLookConfig, 'drawings' | 'live' | 'stops' | 'snap' | 'tick_every'> | 'slider_color' | 'track_color' | 'show_value' | 'min' | 'max' | 'step' | 'parts' | 'layers';
type Never<T extends never> = T;
/** Does not compile while SLIDER_VALUE_KEYS misses a setting of the look, or names one that is not part of it. */
export type SliderValueKeysComplete = Never<Exclude<KeptSliderKey, SliderValueKey> | Exclude<SliderValueKey, KeptSliderKey>>;

export interface SavedSliderInput extends ItemMeta {
  /** Left out for a new slider: Magic Card Utils makes one. */
  id?: string;
  name: string;
  /** Plain JSON: text, finite numbers, booleans, and lists or objects of those. */
  values: Partial<Record<SliderValueKey, unknown>>;
  drawings?: SliderDrawings;
}

export interface SavedSlider extends SavedSliderInput {
  id: string;
  created_at: string;
  updated_at: string;
}

/** What the list and the library events carry: the parts that have a drawing, without the drawings. */
export interface SliderSummary extends Omit<SavedSlider, 'drawings'> {
  parts: DrawingPart[];
}

/** The settings of a button or gauge that make up its look. */
export const BUTTON_VALUE_KEYS = ['button_options', 'button_style', 'icon', 'icon_color', 'use_entity_color', 'show_state', 'design', 'states', 'feedback', 'parts', 'layers'] as const;
export const GAUGE_VALUE_KEYS = [
  'gauge_style', 'start_angle', 'end_angle', 'cap', 'range_gap', 'minor_ticks', 'value_position', 'needle', 'needle_style', 'needle_color', 'track_color', 'range_style', 'show_name', 'show_unit',
  'show_min_max', 'ticks', 'thickness', 'size', 'value_size', 'value_range_color', 'severity', 'design', 'parts', 'layers',
] as const;

export const BAR_VALUE_KEYS = ['bar_height', 'bar_color', 'bar_background', 'show_value', 'direction', 'severity', 'bar_options', 'design', 'parts', 'layers'] as const;
export const GRAPHS_VALUE_KEYS = ['line_color', 'line_width', 'fill', 'fill_color', 'show_points', 'show_labels', 'curve', 'line_style', 'grid_lines', 'show_extremes', 'show_last',
  'lower_bound', 'upper_bound', 'severity', 'design', 'parts', 'layers'] as const;
export const CLOCK_VALUE_KEYS = ['show_seconds', 'show_date', 'date_format', 'format_12h', 'clock_face', 'marks', 'numerals', 'second_hand', 'leading_zero', 'date_place',
  'design', 'parts', 'layers'] as const;
export const WEATHER_VALUE_KEYS = ['animated_icons', 'show_temperature', 'show_condition', 'show_forecast', 'forecast_days', 'weather_layout', 'item_gap', 'day_names',
  'design', 'parts', 'layers'] as const;
export const FORECAST_VALUE_KEYS = ['animated_icons', 'num_forecasts', 'show_temperature', 'show_precipitation', 'show_wind', 'forecast_layout', 'item_gap', 'day_names', 'temp_bar',
  'design', 'parts', 'layers'] as const;
export const LIGHT_VALUE_KEYS = ['show_brightness', 'show_color_temp', 'show_color', 'show_effect', 'compact', 'light_options', 'design', 'parts', 'layers'] as const;
export const SEPARATOR_VALUE_KEYS = ['separator_style', 'separator_color', 'separator_width', 'direction', 'line_shape', 'design', 'parts', 'layers'] as const;

/** The modules whose look is saved as a design, with the settings each saves. A slider has a store of its own. */
export const DESIGN_VALUE_KEYS = {
  button: BUTTON_VALUE_KEYS,
  gauge: GAUGE_VALUE_KEYS,
  bar: BAR_VALUE_KEYS,
  graphs: GRAPHS_VALUE_KEYS,
  clock: CLOCK_VALUE_KEYS,
  weather: WEATHER_VALUE_KEYS,
  forecast: FORECAST_VALUE_KEYS,
  separator: SEPARATOR_VALUE_KEYS,
  light: LIGHT_VALUE_KEYS,
} as const satisfies Record<string, readonly string[]>;
export type SavedDesignModule = keyof typeof DESIGN_VALUE_KEYS;

/** A saved look: only settings of DESIGN_VALUE_KEYS of its module, without the entity, actions or range of a card. */
export interface SavedDesignInput {
  id?: string;
  name: string;
  author?: string;
  description?: string;
  module: SavedDesignModule;
  values: Record<string, unknown>;
}

export interface SavedDesign extends SavedDesignInput {
  id: string;
  created_at: string;
  updated_at: string;
}

export type LibraryKind = 'icons' | 'shapes' | 'theme_presets' | 'sliders' | 'designs';

export type LibraryEvent =
  | { action: 'saved'; kind: 'icons'; icon: IconSummary }
  | { action: 'saved'; kind: 'shapes'; shape: SavedShape }
  | { action: 'saved'; kind: 'theme_presets'; theme_preset: SavedThemePreset }
  | { action: 'saved'; kind: 'sliders'; slider: SliderSummary }
  | { action: 'saved'; kind: 'designs'; design: SavedDesign }
  | { action: 'deleted'; kind: LibraryKind; id: string };

export type LibraryErrorCode = 'invalid_format' | 'not_found' | 'conflict' | 'library_full' | 'not_loaded' | 'save_failed' | 'unauthorized';

/** Card level (types.ts MagicCardConfig): sanitised icon markup by saved-icon id. */
export type CustomIconsConfig = Record<string, string>;

/** window.customIcons[ICON_PREFIX].getIcon result. */
export interface ProviderIcon {
  path: string;
  secondaryPath?: string;
  viewBox: string;
  /** Absent in BLANK_ICON (unknown name or error). */
  mc_svg?: string;
}

/** What getIcon resolves for an unknown name or on any error. */
export const BLANK_ICON: Readonly<ProviderIcon> = Object.freeze({ path: '', viewBox: '0 0 24 24' });

export interface MagicCardUtilsWindow {
  apiVersion: number;
  /** Resolves once the library subscription is up; shapes load lazily on first get / ids. */
  ready: Promise<void>;
  /** get: undefined and ids: [] until the lazy shapes_list lands (then mcu-library-changed, kind shapes). */
  shapes: { get(id: string): CustomShapeOptions | undefined; ids(): string[] };
}

export interface LibraryChangedDetail {
  kind: 'icons' | 'shapes';
  ids: string[];
}
// The event name lives in mcu-library.needs.ts, which magic-card.js imports; re-exported unchanged.
export { LIBRARY_CHANGED_EVENT } from './mcu-library.needs';
