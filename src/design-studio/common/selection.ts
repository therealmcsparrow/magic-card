import { css, html, nothing, type ReactiveController, type ReactiveControllerHost, type TemplateResult } from 'lit';
import { LAYER_BOX, LAYER_LIMITS, PART_LIMITS, PART_NAMES, type OwnLayer, type PartLook, type PartName, type PartsModule, type LookCondition, partSettings, type LookRule } from '../../contracts/parts';
import { gaugeLayout } from '../../modules/controls/gauge-arc';
import { SLIDER_LOOK_DEFAULTS } from '../../contracts/slider-look.defaults';
import { BOXES } from '../../parts';
import { shown } from '../../parts/layers';
import { minBox } from '../../parts/size';
import { PART_TARGETS } from '../../parts/style';
import { MODULE_PARTS } from '../../parts/targets';
import { skewed } from '../../parts/shape';
import { layerValues, partValues } from '../../parts/values';
import type { CardModule, GaugeModuleConfig, HomeAssistant, SliderModuleConfig } from '../../types';
import { t } from '../i18n';
import {
  boundsOf, contains, cornerOf, limited, rectOf, resizeRect, rotatePoint, roundTo, scaleFactor, snapMove, snapPoint, turned, unionBounds, wrapDegrees,
  type Bounds, type Corner, type Guide, type Point, type Rect,
} from './geometry';

// The selection over a preview: pick a part or own layer, then move, size and turn it. The preview never changes a
// setting itself: it says what should change and draws whatever it is given back.

/** `rule` and `show`: the rule of `looks` that is edited, and the state the preview is to show for it. */
export type PartTarget = ({ kind: 'part'; name: PartName } | { kind: 'layer'; id: string }) & { rule?: number; show?: LookCondition };

/** Settings of the slider itself: its track is clipped to a box that these shape. */
type TrackPatch = { track_thickness?: number; track_radius?: number };
export type PartPatch = Partial<Pick<PartLook, 'x' | 'y' | 'w' | 'h' | 'scale' | 'rotate' | 'radius' | 'border_width'>> & Partial<Pick<OwnLayer, 'w' | 'h'>> & TrackPatch;

/** detail of `mc-part-select`; no target: nothing is selected. */
export interface PartSelect {
  target?: PartTarget;
}

/** detail of `mc-part-edit`: `done` is false while the drag goes on. Without a patch the drag was given up. */
export interface PartEdit {
  target: PartTarget;
  patch?: PartPatch;
  done: boolean;
}

const selections = new WeakMap<HTMLElement, PartSelection>();
/** The selection of a preview. */
export const selectionOf = (preview: HTMLElement): PartSelection | undefined => selections.get(preview);

/** A layer's id; one without takes its place in the list. */
export const layerKey = (layer: Pick<OwnLayer, 'id'>, index: number): string => layer.id ?? `#${index}`;

const keyOf = (target: PartTarget | undefined): string => (!target ? '' : target.kind === 'part' ? `part:${target.name}` : `layer:${target.id}`);

/** A setting that says what a part or layer does anyway is left out. */
const STANDARD: Record<string, number> = { x: 0, y: 0, scale: 1, rotate: 0 };

/** The rules with a patch over the look of one of them: in a rule a standard value counts, it undoes the base. */
const ruledBy = <T extends object>(rules: LookRule<T>[], index: number, patch: PartPatch): LookRule<T>[] => rules.map((r, i) => (i === index ? { ...r, look: { ...r.look, ...patch } } : r));

/** What an edit changes in the settings of a module: `parts` or `layers`, undefined when none is left, or the thickness or corners of a slider's track. */
export function applyPartEdit(
  config: { parts?: Partial<Record<PartName, PartLook>>; layers?: OwnLayer[] },
  target: PartTarget,
  patch: PartPatch,
): { parts?: Partial<Record<PartName, PartLook>> } | { layers?: OwnLayer[] } | TrackPatch {
  if (patch.track_thickness !== undefined || patch.track_radius !== undefined) return patch as TrackPatch;
  if (target.kind === 'layer') {
    return {
      layers: config.layers?.map((layer, i) => {
        if (layerKey(layer, i) !== target.id) return layer;
        if (target.rule !== undefined && layer.looks?.[target.rule]) return { ...layer, looks: ruledBy(layer.looks, target.rule, patch) };
        const next = { ...layer, ...patch } as OwnLayer;
        if (next.rotate === 0) delete next.rotate;
        return next;
      }),
    };
  }
  const own = config.parts?.[target.name];
  if (target.rule !== undefined && own?.looks?.[target.rule]) {
    return { parts: { ...config.parts, [target.name]: { ...own, looks: ruledBy(own.looks, target.rule, patch) } } };
  }
  const look = { ...own, ...patch } as Record<string, unknown>;
  for (const [key, standard] of Object.entries({ ...STANDARD, w: 100, h: 100 })) if (key in patch && look[key] === standard) delete look[key];
  const parts: Record<string, unknown> = { ...config.parts, [target.name]: look };
  if (!Object.keys(look).length) delete parts[target.name];
  return { parts: Object.keys(parts).length ? (parts as Partial<Record<PartName, PartLook>>) : undefined };
}

const PART_LABELS: Record<PartName, () => string> = {
  face: () => t('design-studio.selection.part-face'),
  marks: () => t('design-studio.selection.part-marks'),
  hour: () => t('design-studio.selection.part-hour'),
  minute: () => t('design-studio.selection.part-minute'),
  second: () => t('design-studio.selection.part-second'),
  icon: () => t('design-studio.selection.part-icon'),
  label: () => t('design-studio.selection.part-label'),
  state: () => t('design-studio.selection.part-state'),
  arc: () => t('design-studio.selection.part-arc'),
  ranges: () => t('design-studio.selection.part-ranges'),
  ticks: () => t('design-studio.selection.part-ticks'),
  needle: () => t('design-studio.selection.part-needle'),
  value: () => t('design-studio.selection.part-value'),
  unit: () => t('design-studio.selection.part-unit'),
  name: () => t('design-studio.selection.part-name'),
  limits: () => t('design-studio.selection.part-limits'),
  track: () => t('design-studio.selection.part-track'),
  fill: () => t('design-studio.selection.part-fill'),
  handle: () => t('design-studio.selection.part-handle'),
  handle_high: () => t('design-studio.selection.part-handle-high'),
  value_high: () => t('design-studio.selection.part-value-high'),
  background: () => t('design-studio.selection.part-background'),
  line: () => t('design-studio.selection.part-line'),
  area: () => t('design-studio.selection.part-area'),
  points: () => t('design-studio.selection.part-points'),
  meta: () => t('design-studio.selection.part-meta'),
  time: () => t('design-studio.selection.part-time'),
  date: () => t('design-studio.selection.part-date'),
  temperature: () => t('design-studio.selection.part-temperature'),
  condition: () => t('design-studio.selection.part-condition'),
  forecast: () => t('design-studio.selection.part-forecast'),
  day: () => t('design-studio.selection.part-day'),
  low: () => t('design-studio.selection.part-low'),
  rain: () => t('design-studio.selection.part-rain'),
  wind: () => t('design-studio.selection.part-wind'),
  range: () => t('design-studio.selection.part-range'),
  brightness: () => t('design-studio.selection.part-brightness'),
  brightness_fill: () => t('design-studio.selection.part-brightness-fill'),
  color: () => t('design-studio.selection.part-colour'),
  effect: () => t('design-studio.selection.part-effect'),
};
const LAYER_LABELS: Record<OwnLayer['kind'], () => string> = {
  text: () => t('design-studio.selection.layer-text'),
  icon: () => t('design-studio.selection.layer-icon'),
  svg: () => t('design-studio.selection.layer-svg'),
};

/** What a part or layer is called. */
export function targetName(target: PartTarget, layers: OwnLayer[] = []): string {
  if (target.kind === 'part') return PART_LABELS[target.name]();
  const layer = layers.find((l, i) => layerKey(l, i) === target.id);
  return layer ? layer.name || LAYER_LABELS[layer.kind]() : target.id;
}

const CORNER_LABELS: Record<Corner, (name: string) => string> = {
  nw: (name) => t('design-studio.selection.size-top-left', { name }),
  ne: (name) => t('design-studio.selection.size-top-right', { name }),
  se: (name) => t('design-studio.selection.size-bottom-right', { name }),
  sw: (name) => t('design-studio.selection.size-bottom-left', { name }),
};

/** A handle under the frame that changes one length in px. */
interface Grip {
  mode: 'radius' | 'thickness';
  key: 'radius' | 'border_width' | 'track_radius' | 'track_thickness';
  now: number;
  limits: readonly [number, number];
  /** The value follows a pointer that moves sideways, not up and down. */
  sideways?: boolean;
  /** The change of the value for a pointer that moved by `d`. */
  by: (d: Point) => number;
}

/** One thing that can be selected, where it is drawn now. */
interface Item {
  key: string;
  target: PartTarget;
  rect: Rect;
  /** What it turns and grows about. */
  pivot: Point;
  /** A click or tap on the preview finds it. */
  pickable: boolean;
  /** A locked layer: a right-click still finds it, to unlock it. */
  locked?: boolean;
  /** Its frame has handles. */
  editable: boolean;
  /** x, y, rotate and scale of a part; x, y, w, h and rotate of a layer, with their standards. */
  now: Required<Pick<PartPatch, 'x' | 'y' | 'rotate'>> & PartPatch;
  grips: Grip[];
  /** The width and height can be dragged one at a time. */
  sides?: boolean;
  /** The slant of the frame, in degrees. */
  skew?: Point;
}

type Side = 'e' | 's';
type Mode = 'move' | 'turn' | Grip['mode'] | Corner | Side;

interface SelectionHost extends ReactiveControllerHost, HTMLElement {
  edit: boolean;
  selected?: PartTarget;
}

export interface SelectionSource {
  type: PartsModule;
  /** The positioned element the overlay lies in. */
  slot: () => HTMLElement | null;
  /** Where the wrapper of the module is drawn. */
  root: () => ParentNode | null | undefined;
  /** The settings as drawn, a drag that goes on included. */
  module: () => Record<string, unknown>;
  hass: () => HomeAssistant | undefined;
}

const SNAP = 5;
/** Movement in px before a press becomes a drag. */
const SLOP = 3;
/** Smallest hit area of a thing, and smallest frame, so the handles stay apart. */
const HIT = 16;
const FRAME = 40;
const SCALE_STEP = 0.01;
const TURN_STEP = 15;
/** A border is at most 12 px wide, too little to follow the pointer. */
const BORDER_PACE = 0.25;
const radiusGrip = (now: number): Grip => ({ mode: 'radius', key: 'radius', now, limits: PART_LIMITS.radius, by: (d) => d.x });
const borderGrip = (now: number): Grip => ({ mode: 'thickness', key: 'border_width', now, limits: PART_LIMITS.border_width, by: (d) => d.y * BORDER_PACE });
const TRACK_THICKNESS = [2, 96] as const;
const TRACK_RADIUS = [0, 48] as const;
const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export class PartSelection implements ReactiveController {
  private _items: Item[] = [];
  private _box?: Bounds;
  private _guides: Guide[] = [];
  /** Of the repetitions of a module that draws its parts more than once: the one they are framed in. */
  private _repeat = 0;
  private _drag?: { key: string; cancel: () => void };
  private _mutations?: MutationObserver;
  private _sizes?: ResizeObserver;
  private _watched?: Node;

  constructor(
    private readonly _host: SelectionHost,
    private readonly _source: SelectionSource,
  ) {
    _host.addController(this);
    selections.set(_host, this);
  }

  private get _on(): boolean {
    // a small tile among others is only looked at
    return this._host.edit && !this._host.inert && !this._host.hasAttribute('inert');
  }

  hostConnected(): void {
    // watching starts again with the next render
    this._host.requestUpdate();
  }

  hostUpdate(): void {
    if (this._drag && (!this._on || keyOf(this._host.selected) !== this._drag.key)) this._drag.cancel();
  }

  hostUpdated(): void {
    if (!this._on) {
      this._unwatch();
      return;
    }
    this._watch();
    this.measure();
  }

  hostDisconnected(): void {
    this._drag?.cancel();
    this._unwatch();
  }

  /** The card draws later than the preview, and its files come on demand. */
  private _watch(): void {
    const root = this._source.root() as Node | null | undefined;
    if (!root || root === this._watched) return;
    this._unwatch();
    this._watched = root;
    this._mutations = new MutationObserver(() => this.measure());
    this._mutations.observe(root, { childList: true, subtree: true, attributes: true, characterData: true });
    if (typeof ResizeObserver !== 'undefined') {
      this._sizes = new ResizeObserver(() => this.measure());
      this._sizes.observe(this._host);
      if (root instanceof Element) this._sizes.observe(root);
    }
  }

  private _unwatch(): void {
    this._mutations?.disconnect();
    this._sizes?.disconnect();
    this._watched = undefined;
  }

  /** Reads where everything is drawn now. */
  measure(): void {
    const before = JSON.stringify([this._items, this._box]);
    this._read();
    if (JSON.stringify([this._items, this._box]) !== before) this._host.requestUpdate();
  }

  private _read(): void {
    this._items = [];
    this._box = undefined;
    const slot = this._source.slot();
    const wrapper = this._source.root()?.querySelector<HTMLElement>('.mc-module-wrapper');
    const boxElement = wrapper?.querySelector(BOXES[this._source.type]);
    if (!slot || !wrapper || !boxElement) return;
    const origin = slot.getBoundingClientRect();
    // a preview that is shown enlarged or reduced: back to its own pixels
    const zoom = slot.offsetWidth ? origin.width / slot.offsetWidth || 1 : 1;
    const local = (r: Bounds): Bounds => ({ left: (r.left - origin.left) / zoom, top: (r.top - origin.top) / zoom, width: r.width / zoom, height: r.height / zoom });
    const box = minBox(local(boxElement.getBoundingClientRect()), MODULE_PARTS[this._source.type].min);
    if (!box.width || !box.height) return;
    this._box = box;
    const layers = this._layers(box, wrapper);
    const parts = this._parts(box, wrapper, boxElement, local);
    // the topmost first: layers over the control, the parts with the smallest first, layers behind, the button's surface
    const area = (i: Item): number => i.rect.w * i.rect.h;
    const surface = (i: Item): boolean => i.target.kind === 'part' && i.target.name === 'background';
    parts.sort((a, b) => area(a) - area(b));
    this._items = [...layers.front, ...parts.filter((i) => !surface(i)), ...layers.behind, ...parts.filter(surface)];
  }

  private _repeats(wrapper: Element): Element[] {
    const { each } = MODULE_PARTS[this._source.type];
    return each ? [...wrapper.querySelectorAll(each)] : [];
  }

  /** A press or a right-click chooses the repetition under it: first by its parts, which may be moved, then by its box. */
  private _choose(at: Pick<MouseEvent, 'clientX' | 'clientY'>): void {
    const wrapper = this._source.root()?.querySelector<HTMLElement>('.mc-module-wrapper');
    const all = wrapper ? this._repeats(wrapper) : [];
    if (!all.length) return;
    const on = (el: Element): boolean => {
      const r = el.getBoundingClientRect();
      return at.clientX >= r.left && at.clientX <= r.right && at.clientY >= r.top && at.clientY <= r.bottom;
    };
    const targets = Object.values(PART_TARGETS[this._source.type]).flat();
    let i = all.findIndex((one) => targets.some((t) => [...one.querySelectorAll(t.sel)].some(on) || [...wrapper!.querySelectorAll(t.sel)].some((el) => el !== one && one.contains(el) && on(el))));
    if (i < 0) i = all.findIndex(on);
    if (i >= 0) this._repeat = i;
  }

  private _layers(box: Bounds, wrapper: Element): { front: Item[]; behind: Item[] } {
    const module = this._source.module();
    const hass = this._source.hass();
    const stateObj = hass?.states[module.entity as string];
    const front: Item[] = [];
    const behind: Item[] = [];
    this._drawnLayers().forEach((drawn, i) => {
      const layer = this._ruled(drawn, { kind: 'layer', id: layerKey(drawn, i) });
      const { skew_x = 0, skew_y = 0, x = LAYER_BOX.x, y = LAYER_BOX.y, w = LAYER_BOX.w, h = LAYER_BOX.h, rotate = 0 } = layer;
      const rect = rectOf({ left: box.left + (x / 100) * box.width, top: box.top + (y / 100) * box.height, width: (w / 100) * box.width, height: (h / 100) * box.height }, rotate);
      const id = layerKey(layer, i);
      const free = !layer.locked && !layer.hidden;
      (layer.behind ? behind : front).unshift({
        key: `layer:${id}`,
        target: { kind: 'layer', id },
        rect,
        pivot: { x: rect.cx, y: rect.cy },
        pickable: free && !!wrapper.querySelector('.mc-parts-layer') && shown(layer, { hass, mod: module as unknown as CardModule, stateObj }),
        locked: layer.locked && !layer.hidden,
        editable: free,
        now: { x, y, w, h, rotate },
        grips: [],
        sides: free,
        skew: slant(skew_x, skew_y),
      });
    });
    return { front, behind };
  }

  /** The settings as a rule that is edited changes them, which is what the preview shows. */
  private _ruled<T extends { looks?: LookRule<object>[] }>(look: T, target: PartTarget): T {
    const selected = this._host.selected;
    const rule = selected?.rule !== undefined && keyOf(selected) === keyOf(target) ? look.looks?.[selected.rule] : undefined;
    return rule ? { ...look, ...rule.look } : look;
  }

  private _drawnLayers(): OwnLayer[] {
    return layerValues(this._source.module().layers) ?? [];
  }

  private _parts(box: Bounds, wrapper: Element, boxElement: Element, local: (r: Bounds) => Bounds): Item[] {
    const { type } = this._source;
    const module = this._source.module();
    const looks = partValues(type, module.parts) ?? {};
    const items: Item[] = [];
    for (const name of PART_NAMES[type] as readonly PartName[]) {
      const targets = (PART_TARGETS[type][name] ?? []).filter((x) => x.kind !== 'copy' && x.kind !== 'carrier' && !x.faded);
      let elements = [...new Set(targets.flatMap((x) => [...wrapper.querySelectorAll(x.sel)]))];
      // a unit with a place of its own is drawn as a second text
      const own = name === 'unit' ? wrapper.querySelector('.mc-gauge-unit-own .mc-gauge-unit') : null;
      if (own) elements = [own];
      const repeats = this._repeats(wrapper);
      if (repeats.length) {
        const one = repeats[Math.min(this._repeat, repeats.length - 1)];
        elements = elements.filter((el) => one.contains(el) || !repeats.some((other) => other.contains(el)));
      }
      if (!elements.length) continue;
      const look: PartLook = this._ruled(looks[name] ?? {}, { kind: 'part', name });
      const { x = 0, y = 0, scale = 1, rotate = 0, w = 100, h = 100, skew_x = 0, skew_y = 0 } = look;
      const sx = (scale * w) / 100;
      const sy = (scale * h) / 100;
      const kind = targets[0].kind;
      const placed = kind === 'dial' || kind === 'text' ? this._inDrawing(kind, elements, boxElement as SVGSVGElement, look, local) : undefined;
      let rect = placed?.rect;
      let pivot = placed?.pivot;
      if (!rect) {
        const drawn = elements.map((el) => local(el.getBoundingClientRect())).filter((r) => r.width > 0 || r.height > 0);
        let bounds = unionBounds(drawn);
        if (!bounds) continue;
        // the fill of a plain slider is as long as its track and clipped by it; the frame keeps that size where the fill is moved to
        if (kind === 'surface' && look.scale === undefined && look.rotate === undefined && look.w === undefined && look.h === undefined && !skewed(look)) {
          const track = name.endsWith('_fill') ? elements[0].closest('.mc-tile-slider') : null;
          const edge = track ? local(track.getBoundingClientRect()) : box;
          bounds = clip(bounds, { ...edge, left: edge.left + (box.width * x) / 100, top: edge.top + (box.height * y) / 100, width: edge.width, height: edge.height });
        }
        // a line of a pixel cannot be picked
        rect = rectOf(MODULE_PARTS[type].min ? minBox(bounds, 12) : bounds);
        const [one] = elements as HTMLElement[];
        // the box around a turned element is larger than the element itself
        if ((rotate || skewed(look)) && elements.length === 1 && one.offsetWidth) rect = { ...rect, w: one.offsetWidth * sx, h: one.offsetHeight * sy, rotate };
        // it grows and turns about the middle of its element, not of its arc
        if (one.dataset?.arc) pivot = { x: rect.cx, y: rect.cy };
        rect = arcIn(rect, one.dataset?.arc);
      }
      pivot ??= name === 'ticks' && type === 'slider' ? { x: box.left + box.width * (0.5 + x / 100), y: box.top + box.height * (0.5 + y / 100) } : { x: rect.cx, y: rect.cy };
      const editable = !look.hidden && name !== 'background';
      const sized = editable && partSettings(type, name).includes('w');
      items.push({
        key: `part:${name}`,
        target: { kind: 'part', name },
        rect,
        pivot,
        pickable: !look.hidden,
        editable,
        now: { x, y, scale, rotate, w, h },
        grips: name === 'background' ? [] : this._partGrips(name, kind, look, elements[0]),
        sides: sized,
        // the size is a CSS scale outside the slant, which changes the angles that are seen
        skew: slant(skew_x, skew_y, sx / sy),
      });
    }
    return items;
  }

  private _partGrips(name: PartName, kind: string, look: PartLook, element: Element): Grip[] {
    if (kind !== 'box' && kind !== 'surface') return [];
    if (name === 'track' && this._source.type === 'slider') return this._trackGrips(element);
    const grips: Grip[] = [];
    // corners show only on something with a surface or a border
    // an arc has ends, not corners
    if (!element.hasAttribute('data-arc') && (kind === 'surface' || look.background !== undefined || look.border_width || look.border_color !== undefined)) grips.push(radiusGrip(look.radius ?? cornersOf(element as HTMLElement)));
    grips.push(borderGrip(look.border_width ?? 0));
    return grips;
  }

  private _trackGrips(element: Element): Grip[] {
    const module = this._source.module() as unknown as SliderModuleConfig;
    if (module.drawings?.track) return [];
    const style = module.track_style ?? 'standard';
    const sideways = module.direction === 'vertical';
    // the box round the track has its corners; the segments have their own, 4 px unless set
    const corners = style === 'segmented' ? 4 : cornersOf(element.closest<HTMLElement>('.mc-sl-box, .mc-tile-slider') ?? (element as HTMLElement));
    return [
      { ...radiusGrip(module.track_radius ?? corners), key: 'track_radius', limits: TRACK_RADIUS },
      // the track grows to both sides, so its edge stays under the pointer
      { mode: 'thickness', key: 'track_thickness', now: module.track_thickness ?? (SLIDER_LOOK_DEFAULTS.track_thickness as Record<string, number>)[style], limits: TRACK_THICKNESS, sideways, by: (d) => 2 * (sideways ? d.x : d.y) },
    ];
  }

  /** A part of the gauge's drawing, from its own measures: exact also when it is turned. */
  private _inDrawing(kind: 'dial' | 'text', elements: Element[], svg: SVGSVGElement, look: PartLook, local: (r: Bounds) => Bounds): { rect?: Rect; pivot?: Point } {
    const arc = gaugeLayout(this._source.module() as unknown as GaugeModuleConfig).arc;
    const height = Number(svg.getAttribute('viewBox')?.split(/\s+/)[3]) || 100;
    const drawing = local(svg.getBoundingClientRect());
    const unit = Math.min(drawing.width / 100, drawing.height / height);
    const left = drawing.left + (drawing.width - 100 * unit) / 2;
    const top = drawing.top + (drawing.height - height * unit) / 2;
    const toSlot = (p: Point): Point => ({ x: left + p.x * unit, y: top + p.y * unit });
    const shift = { x: look.x ?? 0, y: ((look.y ?? 0) / 100) * height };
    const dial = { x: arc.cx, y: arc.cy };
    const boxes = elements.flatMap((el) => {
      const b = (el as SVGGraphicsElement).getBBox?.();
      if (!b || !(b.width || b.height)) return [];
      const stroke = Number(el.getAttribute('stroke-width')) / 2 || 0;
      return [{ left: b.x - stroke, top: b.y - stroke, width: b.width + 2 * stroke, height: b.height + 2 * stroke }];
    });
    const union = unionBounds(boxes);
    if (!union) return kind === 'dial' ? { pivot: toSlot({ x: dial.x + shift.x, y: dial.y + shift.y }) } : {};
    const middle = { x: union.left + union.width / 2, y: union.top + union.height / 2 };
    const about = kind === 'dial' ? dial : middle;
    const scale = look.scale ?? 1;
    const wide = (scale * (look.w ?? 100)) / 100;
    const high = (scale * (look.h ?? 100)) / 100;
    const grown = { x: about.x + (middle.x - about.x) * wide, y: about.y + (middle.y - about.y) * high };
    const at = rotatePoint(grown, look.rotate ?? 0, about);
    const centre = toSlot({ x: at.x + shift.x, y: at.y + shift.y });
    return {
      rect: { cx: centre.x, cy: centre.y, w: union.width * wide * unit, h: union.height * high * unit, rotate: look.rotate ?? 0 },
      pivot: toSlot({ x: about.x + shift.x, y: about.y + shift.y }),
    };
  }

  private get _current(): Item | undefined {
    const key = keyOf(this._host.selected);
    return key ? this._items.find((i) => i.key === key) : undefined;
  }

  /** What a right-click or long press is on; `onFrame`: it is on the frame of the selection. */
  targetAt(at: Pick<MouseEvent, 'clientX' | 'clientY'>, onFrame: boolean): PartTarget | undefined {
    if (!this._on) return undefined;
    if (!onFrame) this._choose(at);
    this.measure();
    if (!this._source.slot()) return undefined;
    const p = this._point(at);
    const under = (i: Item): boolean => contains(i.rect, p, HIT);
    const hit = this._items.find((i) => i.pickable && under(i)) ?? this._items.find((i) => i.locked && under(i));
    const current = this._current;
    // as with a click: the selected one stays, unless what is found lies over it
    if (onFrame && current && !(hit && this._items.indexOf(hit) < this._items.indexOf(current))) return current.target;
    return hit?.target;
  }

  /** Gives up the drag that goes on. */
  cancel(): void {
    this._drag?.cancel();
  }

  private _select(target: PartTarget | undefined): void {
    if (keyOf(target) === keyOf(this._host.selected)) return;
    this._host.selected = target;
    this._host.dispatchEvent(new CustomEvent<PartSelect>('mc-part-select', { detail: { target } }));
  }

  private _send(target: PartTarget, patch: PartPatch | undefined, done: boolean): void {
    this._host.dispatchEvent(new CustomEvent<PartEdit>('mc-part-edit', { detail: { target, patch, done } }));
  }

  /** A pointer position in the pixels of the slot. */
  private _point(e: Pick<MouseEvent, 'clientX' | 'clientY'>): Point {
    const slot = this._source.slot()!;
    const r = slot.getBoundingClientRect();
    const zoom = slot.offsetWidth ? r.width / slot.offsetWidth || 1 : 1;
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
  }

  private readonly _down = (e: PointerEvent): void => {
    if (e.button !== 0 || this._drag) return;
    e.preventDefault();
    // a drag on the frame keeps the repetition it is in
    if (!(e.currentTarget as HTMLElement).classList?.contains('sel-frame')) this._choose(e);
    this.measure();
    const p = this._point(e);
    const current = this._current;
    const hit = this._items.find((i) => i.pickable && contains(i.rect, p, HIT));
    if (current && (e.currentTarget as HTMLElement).classList.contains('sel-frame')) {
      const above = hit && this._items.indexOf(hit) < this._items.indexOf(current) ? hit : undefined;
      // a drag on the frame moves the selected one, also under another; a click picks the one on top
      if (current.editable || !above) {
        this._focus();
        if (current.editable) this._start(e, 'move', current, above && (() => this._pick(above)));
        return;
      }
    }
    this._pick(hit);
    if (hit?.editable) this._start(e, 'move', hit);
  };

  private _pick(item: Item | undefined): void {
    this._select(item?.target);
    if (item) this._focus();
  }

  /** Arrow keys work at once on what was clicked. */
  private _focus(): void {
    void this._host.updateComplete.then(() => this._host.shadowRoot?.querySelector<HTMLElement>('.sel-frame')?.focus({ preventScroll: true }));
  }

  private _handle(e: PointerEvent, mode: Mode): void {
    e.stopPropagation();
    if (e.button !== 0 || this._drag) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).focus({ preventScroll: true });
    this.measure();
    const item = this._current;
    if (item?.editable) this._start(e, mode, item);
  }

  /** A drag from press to release is one change; Escape, a lost pointer or a second finger gives it up. `click`: released in place. */
  private _start(e: PointerEvent, mode: Mode, item: Item, click?: () => void): void {
    const box = this._box!;
    const from = this._point(e);
    const surface = this._host.shadowRoot?.querySelector<HTMLElement>('.sel-surface');
    const targets = [box, ...this._items.filter((i) => i.key !== item.key && i.pickable).map((i) => boundsOf(i.rect))];
    let patch: PartPatch | undefined;
    const move = (ev: PointerEvent): void => {
      if (ev.pointerId !== e.pointerId) return;
      const to = this._point(ev);
      if (!patch && Math.hypot(to.x - from.x, to.y - from.y) < SLOP) return;
      patch = this._dragged(item, mode, box, targets, from, to, ev);
      this._send(item.target, patch, false);
      this._host.requestUpdate();
    };
    const up = (ev: PointerEvent): void => {
      if (ev.pointerId !== e.pointerId) return;
      stop();
      if (patch) this._send(item.target, patch, true);
      else click?.();
    };
    const cancel = (): void => {
      stop();
      if (patch) this._send(item.target, undefined, true);
    };
    const lost = (ev: PointerEvent): void => {
      if (ev.pointerId === e.pointerId) cancel();
    };
    const second = (ev: PointerEvent): void => {
      if (ev.pointerId !== e.pointerId) cancel();
    };
    const key = (ev: KeyboardEvent): void => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopPropagation();
      cancel();
    };
    const stop = (): void => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', lost);
      window.removeEventListener('pointerdown', second, true);
      window.removeEventListener('keydown', key, true);
      surface?.removeEventListener('lostpointercapture', lost);
      this._drag = undefined;
      this._guides = [];
      this._host.requestUpdate();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', lost);
    window.addEventListener('pointerdown', second, true);
    window.addEventListener('keydown', key, true);
    surface?.addEventListener('lostpointercapture', lost);
    try {
      surface?.setPointerCapture?.(e.pointerId);
    } catch {
      // the pointer is already gone; the drag ends with its release
    }
    this._drag = { key: item.key, cancel };
  }

  private _dragged(item: Item, mode: Mode, box: Bounds, targets: Bounds[], from: Point, to: Point, e: PointerEvent): PartPatch {
    const d = { x: to.x - from.x, y: to.y - from.y };
    this._guides = [];
    if (mode === 'turn') return { rotate: turned(item.now.rotate, item.pivot, from, to, e.shiftKey ? TURN_STEP : 0) };
    const grip = item.grips.find((g) => g.mode === mode);
    if (grip) return { [grip.key]: limited(grip.now + grip.by(rotatePoint(d, -item.rect.rotate)), grip.limits, 0) };
    if (mode === 'move') {
      if (!e.altKey) {
        const b = boundsOf(item.rect);
        const s = snapMove({ ...b, left: b.left + d.x, top: b.top + d.y }, targets, SNAP);
        d.x += s.dx;
        d.y += s.dy;
        this._guides = s.guides;
      }
      return this._moved(item, (d.x / box.width) * 100, (d.y / box.height) * 100);
    }
    if (mode === 'e' || mode === 's') return this._stretched(item, mode, box, rotatePoint(d, -item.rect.rotate));
    if (item.target.kind === 'part') return { scale: limited((item.now.scale ?? 1) * scaleFactor(item.pivot, from, to), PART_LIMITS.scale, 2) };
    // the sides of a turned or slanted layer are not parallel to the guides
    if (!e.altKey && !item.rect.rotate && !item.skew) {
      const corner = cornerOf(item.rect, mode as Corner);
      const s = snapPoint({ x: corner.x + d.x, y: corner.y + d.y }, targets, SNAP);
      d.x += s.dx;
      d.y += s.dy;
      this._guides = s.guides;
    }
    return this._sized(item, mode as Corner, box, d);
  }

  private _moved(item: Item, dx: number, dy: number): PartPatch {
    const limits = item.target.kind === 'part' ? PART_LIMITS : LAYER_LIMITS;
    return { x: limited(item.now.x + dx, limits.x, 1), y: limited(item.now.y + dy, limits.y, 1) };
  }

  /** A layer with one corner moved by `d` px. */
  private _sized(item: Item, corner: Corner, box: Bounds, d: Point): PartPatch {
    const size = (i: 0 | 1): { w: number; h: number } => ({ w: (LAYER_LIMITS.w[i] / 100) * box.width, h: (LAYER_LIMITS.h[i] / 100) * box.height });
    const r = resizeRect(item.rect, corner, d, size(0), size(1));
    return {
      x: limited(((r.cx - r.w / 2 - box.left) / box.width) * 100, LAYER_LIMITS.x, 1),
      y: limited(((r.cy - r.h / 2 - box.top) / box.height) * 100, LAYER_LIMITS.y, 1),
      w: limited((r.w / box.width) * 100, LAYER_LIMITS.w, 1),
      h: limited((r.h / box.height) * 100, LAYER_LIMITS.h, 1),
    };
  }

  /** One side moved by `d` px along the part's own axes: a part grows about its middle, a layer keeps its left and top. */
  private _stretched(item: Item, side: Side, box: Bounds, d: Point): PartPatch {
    const along = side === 'e' ? { x: d.x, y: 0 } : { x: 0, y: d.y };
    if (item.target.kind === 'layer') return this._sized(item, 'se', box, rotatePoint(along, item.rect.rotate));
    const key = side === 'e' ? 'w' : 'h';
    const size = side === 'e' ? item.rect.w : item.rect.h;
    return { [key]: limited(item.now[key]! * (1 + (2 * (along.x || along.y)) / size), PART_LIMITS[key], 0) };
  }

  private _key(e: KeyboardEvent, mode: Mode): void {
    const arrow = ARROWS[e.key];
    const item = this._current;
    const box = this._box;
    if (!arrow || e.ctrlKey || e.metaKey || e.altKey || !item?.editable || !box || this._drag) return;
    e.preventDefault();
    e.stopPropagation();
    const [ax, ay] = arrow;
    const steps = e.shiftKey ? 10 : 1;
    // right and up: more
    const more = ax || -ay;
    const grip = item.grips.find((g) => g.mode === mode);
    let patch: PartPatch;
    if (grip) patch = { [grip.key]: limited(grip.now + more * steps, grip.limits, 0) };
    else if (mode === 'move') patch = this._moved(item, ax * steps, ay * steps);
    else if (mode === 'turn') patch = { rotate: Math.round(wrapDegrees(item.now.rotate + more * (e.shiftKey ? TURN_STEP : 1))) };
    else if ((mode === 'e' || mode === 's') && item.target.kind === 'part') {
      const key = mode === 'e' ? 'w' : 'h';
      patch = { [key]: limited(item.now[key]! + more * steps, PART_LIMITS[key], 0) };
    } else if (mode === 'e' || mode === 's') {
      const d = mode === 'e' ? { x: (more * steps * box.width) / 100, y: 0 } : { x: 0, y: (more * steps * box.height) / 100 };
      patch = this._stretched(item, mode, box, d);
    } else if (item.target.kind === 'part') patch = { scale: limited((item.now.scale ?? 1) + more * steps * SCALE_STEP, PART_LIMITS.scale, 2) };
    else patch = this._sized(item, mode as Corner, box, rotatePoint({ x: (ax * steps * box.width) / 100, y: (ay * steps * box.height) / 100 }, item.rect.rotate));
    if (Object.entries(patch).some(([k, v]) => (grip ? grip.now : item.now[k as keyof PartPatch]) !== v)) this._send(item.target, patch, true);
  }

  private _corner(item: Item, corner: Corner, name: string): TemplateResult {
    const part = item.target.kind === 'part';
    const scale = Math.round((item.now.scale ?? 1) * 100);
    const size = part ? `${scale}%` : t('design-studio.selection.size-value', { width: roundTo(item.now.w!, 1), height: roundTo(item.now.h!, 1) });
    return html`<div
      class="sel-handle sel-corner"
      data-corner=${corner}
      role="slider"
      tabindex="0"
      aria-label=${CORNER_LABELS[corner](name)}
      aria-valuemin=${part ? PART_LIMITS.scale[0] * 100 : LAYER_LIMITS.w[0]}
      aria-valuemax=${part ? PART_LIMITS.scale[1] * 100 : LAYER_LIMITS.w[1]}
      aria-valuenow=${part ? scale : item.now.w!}
      aria-valuetext=${size}
      @pointerdown=${(e: PointerEvent) => this._handle(e, corner)}
      @keydown=${(e: KeyboardEvent) => this._key(e, corner)}
    ></div>`;
  }

  private _side(item: Item, side: Side, name: string): TemplateResult {
    const key = side === 'e' ? 'w' : 'h';
    const limits = item.target.kind === 'part' ? PART_LIMITS[key] : LAYER_LIMITS[key];
    const now = roundTo(item.now[key]!, 1);
    const label = side === 'e' ? t('design-studio.selection.widen', { name }) : t('design-studio.selection.heighten', { name });
    return html`<div
      class="sel-handle sel-side"
      data-side=${side}
      role="slider"
      tabindex="0"
      title=${label}
      aria-label=${label}
      aria-orientation=${side === 's' ? 'vertical' : 'horizontal'}
      aria-valuemin=${limits[0]}
      aria-valuemax=${limits[1]}
      aria-valuenow=${now}
      aria-valuetext=${`${now}%`}
      @pointerdown=${(e: PointerEvent) => this._handle(e, side)}
      @keydown=${(e: KeyboardEvent) => this._key(e, side)}
    ></div>`;
  }

  private _grip(item: Item, grip: Grip, name: string): TemplateResult {
    const label = grip.mode === 'radius' ? t('design-studio.selection.corner-radius', { name }) : t('design-studio.selection.thickness', { name });
    const now = roundTo(grip.now, 1);
    return html`<div
      class="sel-handle sel-grip sel-${grip.mode} ${grip.sideways ? 'sel-sideways' : ''}"
      style=${item.grips.length > 1 ? `left: calc(50% ${grip.mode === 'radius' ? '-' : '+'} 22px)` : nothing}
      role="slider"
      tabindex="0"
      title=${label}
      aria-label=${label}
      aria-valuemin=${grip.limits[0]}
      aria-valuemax=${grip.limits[1]}
      aria-valuenow=${now}
      aria-valuetext=${`${now} px`}
      @pointerdown=${(e: PointerEvent) => this._handle(e, grip.mode)}
      @keydown=${(e: KeyboardEvent) => this._key(e, grip.mode)}
    ></div>`;
  }

  private _frame(item: Item): TemplateResult {
    const { cx, cy, w, h, rotate } = item.rect;
    const width = Math.max(w, FRAME);
    const height = Math.max(h, FRAME);
    const name = targetName(item.target, this._drawnLayers());
    const { skew } = item;
    // the frame slants with the part; its handles are turned back so they keep their shape
    const slanted = skew ? ` skew(${skew.x}deg, ${skew.y}deg)` : '';
    return html`<div
      class="sel-frame${item.editable ? '' : ' sel-fixed'}"
      data-target=${item.key}
      role=${item.editable ? 'button' : 'img'}
      tabindex="0"
      aria-label=${item.editable ? t('design-studio.selection.move', { name }) : name}
      style="left: ${cx - width / 2}px; top: ${cy - height / 2}px; width: ${width}px; height: ${height}px; transform: rotate(${rotate}deg)${slanted};${skew ? ` --sel-unskew: ${unskew(skew)};` : ''}"
      @pointerdown=${this._down}
      @keydown=${(e: KeyboardEvent) => this._key(e, 'move')}
    >
      ${item.editable
        ? html`${item.sides ? (['e', 's'] as const).map((side) => this._side(item, side, name)) : nothing}${(['nw', 'ne', 'se', 'sw'] as const).map((c) => this._corner(item, c, name))}${item.grips.map((g) => this._grip(item, g, name))}<div
              class="sel-handle sel-turn"
              role="slider"
              tabindex="0"
              aria-label=${t('design-studio.selection.turn', { name })}
              aria-valuemin=${PART_LIMITS.rotate[0]}
              aria-valuemax=${PART_LIMITS.rotate[1]}
              aria-valuenow=${item.now.rotate}
              aria-valuetext=${t('design-studio.selection.degrees', { value: item.now.rotate })}
              @pointerdown=${(e: PointerEvent) => this._handle(e, 'turn')}
              @keydown=${(e: KeyboardEvent) => this._key(e, 'turn')}
            ></div>`
        : nothing}
    </div>`;
  }

  /** The overlay, to be put in the slot after the drawing. */
  render(): TemplateResult | typeof nothing {
    if (!this._on) return nothing;
    const item = this._current;
    // the places of a card are left and top, also in a language written from right to left
    return html`<div class="sel" dir="ltr">
      <div class="sel-surface" @pointerdown=${this._down}></div>
      ${this._guides.map((g) => html`<div class="sel-guide sel-guide-${g.axis}" style="${g.axis === 'x' ? 'left' : 'top'}: ${g.at}px"></div>`)}
      ${item ? this._frame(item) : nothing}
    </div>`;
  }
}

const tan = (deg: number): number => Math.tan((deg * Math.PI) / 180);
const atan = (n: number): number => roundTo((Math.atan(n) * 180) / Math.PI, 2);

/** The part of a surface's rectangle that its arc takes: left, top, width and height as shares of it. */
function arcIn(rect: Rect, share: string | undefined): Rect {
  if (!share) return rect;
  const [x, y, w, h] = share.split(' ').map(Number);
  const middle = rotatePoint({ x: rect.cx + (x + w / 2 - 0.5) * rect.w, y: rect.cy + (y + h / 2 - 0.5) * rect.h }, rect.rotate ?? 0, { x: rect.cx, y: rect.cy });
  return { ...rect, cx: middle.x, cy: middle.y, w: w * rect.w, h: h * rect.h };
}

/** The slant a frame can show; none when it would fold the frame to a line. `ratio`: how much wider than high the part is scaled. */
function slant(x: number, y: number, ratio = 1): Point | undefined {
  const p = tan(x) * ratio;
  const q = tan(y) / ratio;
  return (x || y) && Math.abs(1 - p * q) >= 0.2 ? { x: atan(p), y: atan(q) } : undefined;
}

function unskew({ x, y }: Point): string {
  const det = 1 - tan(x) * tan(y);
  return `matrix(${[1 / det, -tan(y) / det, -tan(x) / det, 1 / det, 0, 0].map((n) => roundTo(n, 4)).join(', ')})`;
}

/** The corner radius an element has of itself, in px; a round end counts as half its height. */
function cornersOf(element: HTMLElement): number {
  const radius = getComputedStyle(element).borderTopLeftRadius || '0';
  const side = Math.min(element.offsetWidth, element.offsetHeight) || 0;
  const px = radius.includes('%') ? (parseFloat(radius) / 100) * side : parseFloat(radius);
  return Math.round(Math.min(px || 0, side / 2));
}

function clip(b: Bounds, to: Bounds): Bounds {
  const left = Math.max(b.left, to.left);
  const top = Math.max(b.top, to.top);
  const width = Math.min(b.left + b.width, to.left + to.width) - left;
  const height = Math.min(b.top + b.height, to.top + to.height) - top;
  return width > 0 && height > 0 ? { left, top, width, height } : b;
}

export const selectionStyles = css`
  .sel {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
  }
  .sel-surface {
    position: absolute;
    /* the padding round a preview counts as beside the control */
    inset: -24px -16px;
    pointer-events: auto;
  }
  .sel-frame {
    position: absolute;
    box-sizing: border-box;
    outline: 2px solid var(--primary-color);
    box-shadow: 0 0 0 3px var(--card-background-color);
    pointer-events: auto;
    touch-action: none;
    cursor: move;
    /* handles stay this far from the middle, so a small part can still be moved and held */
    --sel-reach: 26px;
  }
  .sel-fixed {
    outline-style: dashed;
    cursor: default;
  }
  .sel-frame:focus-visible {
    outline-width: 3px;
    outline-color: var(--primary-text-color);
  }
  .sel-handle {
    position: absolute;
    inline-size: 28px;
    block-size: 28px;
    margin: -14px 0 0 -14px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    touch-action: none;
  }
  .sel-handle::before {
    content: '';
    box-sizing: border-box;
    inline-size: 12px;
    block-size: 12px;
    background: var(--card-background-color);
    border: 2px solid var(--primary-text-color);
  }
  .sel-handle {
    transform: var(--sel-unskew, none);
  }
  .sel-side[data-side='e'] {
    left: max(100%, 50% + var(--sel-reach)) /* physical */;
    top: 50%;
    cursor: ew-resize;
  }
  .sel-side[data-side='s'] {
    left: 50% /* physical */;
    top: max(100%, 50% + var(--sel-reach));
    cursor: ns-resize;
  }
  .sel-side::before {
    border-radius: 2px;
    inline-size: 8px;
    block-size: 16px;
  }
  .sel-side[data-side='s']::before {
    inline-size: 16px;
    block-size: 8px;
  }
  .sel-handle:focus-visible {
    outline: 2px solid var(--primary-color);
  }
  .sel-corner[data-corner='nw'] {
    left: min(0%, 50% - var(--sel-reach)) /* physical */;
    top: min(0%, 50% - var(--sel-reach));
    cursor: nwse-resize;
  }
  .sel-corner[data-corner='ne'] {
    left: max(100%, 50% + var(--sel-reach)) /* physical */;
    top: min(0%, 50% - var(--sel-reach));
    cursor: nesw-resize;
  }
  .sel-corner[data-corner='se'] {
    left: max(100%, 50% + var(--sel-reach)) /* physical */;
    top: max(100%, 50% + var(--sel-reach));
    cursor: nwse-resize;
  }
  .sel-corner[data-corner='sw'] {
    left: min(0%, 50% - var(--sel-reach)) /* physical */;
    top: max(100%, 50% + var(--sel-reach));
    cursor: nesw-resize;
  }
  .sel-turn {
    left: 50% /* physical */;
    top: calc(min(0%, 50% - var(--sel-reach)) - 28px);
    cursor: grab;
  }
  .sel-turn::before {
    border-radius: 50%;
  }
  .sel-grip {
    left: 50% /* physical */;
    top: calc(max(100%, 50% + var(--sel-reach)) + 28px);
  }
  .sel-radius {
    cursor: ew-resize;
  }
  .sel-radius::before {
    border-start-start-radius: 100%;
  }
  .sel-thickness {
    cursor: ns-resize;
  }
  .sel-thickness::before {
    inline-size: 16px;
    block-size: 8px;
  }
  .sel-sideways {
    cursor: ew-resize;
  }
  .sel-sideways::before {
    inline-size: 8px;
    block-size: 16px;
  }
  .sel-guide {
    position: absolute;
    border: 0 dashed var(--error-color);
  }
  .sel-guide-x {
    top: -24px;
    bottom: -24px;
    border-inline-start-width: 1px;
  }
  .sel-guide-y {
    inset-inline: -16px;
    border-block-start-width: 1px;
  }
  @media (pointer: coarse) {
    .sel-frame {
      --sel-reach: 36px;
    }
    .sel-handle {
      inline-size: 40px;
      block-size: 40px;
      margin: -20px 0 0 -20px;
    }
    .sel-turn {
      top: calc(min(0%, 50% - var(--sel-reach)) - 36px);
    }
    .sel-grip {
      top: calc(max(100%, 50% + var(--sel-reach)) + 36px);
    }
  }
  @media (forced-colors: active) {
    .sel-frame {
      outline-color: Highlight;
    }
    .sel-handle::before {
      background: Canvas;
      border-color: CanvasText;
    }
    .sel-guide {
      border-color: Highlight;
    }
  }
`;
