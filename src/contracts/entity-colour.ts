// Contract: entity colour values for module colours. Version 1.1.0. Slider colour fields get the same "use entity
// colour" option as other colour fields, including `entity N%` and a colour from an entity attribute. The colour
// fields of other modules (1.1.0) take `entity` and `entity N%`. Provider: src/utils/entity-color.ts
// (magic-card.js), the pure functions entityPaint() below and paintModule().

export const ENTITY_COLOUR_CONTRACT = '1.1.0';

/** Grammar of an entity colour value with an optional attribute (slider keys only). */
export const ENTITY_PAINT_RE = /^entity(?:\.([a-z0-9_]{1,64}))?(?:\s+(\d+(?:\.\d+)?)%)?$/;

/** Parsed value: attribute (absent = the state colour) and opacity 0-100. */
export interface EntityPaintValue {
  attr?: string;
  opacity: number;
}

/** Slider keys that accept the grammar (resolved by the slider module before rendering). */
export const ENTITY_PAINT_KEYS = ['slider_color', 'track_color', 'slider_color_to', 'thumb_border_color'] as const;

/** Module type -> colour keys that accept `entity` / `entity N%` (resolved before the module's view draws). */
export const MODULE_PAINT_KEYS: Readonly<Record<string, readonly string[]>> = {
  icon: ['icon_color'],
  button: ['icon_color'],
  bar: ['bar_color', 'bar_background'],
  graphs: ['line_color', 'fill_color'],
  gauge: ['track_color', 'needle_color'],
  separator: ['separator_color'],
};

/** Keys holding a list of colour ranges, whose `color` accepts the same values. */
export const RANGE_KEYS = ['severity'] as const;

/**
 * src/utils/entity-color.ts. CSS for an entity colour value of `stateObj`; undefined when `value`
 * is not an entity value or gives no colour (the caller then falls back as for an unset key).
 */
export type EntityPaint = (value: unknown, stateObj: { entity_id: string; state: string; attributes?: Record<string, unknown> } | undefined) => string | undefined;
