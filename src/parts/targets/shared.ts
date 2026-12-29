import { html, type TemplateResult } from 'lit';
import type { PartLook, PartName } from '../../contracts/parts';
import { gaugeLayout } from '../../modules/controls/gauge-arc';
import type { CardModule, GaugeModuleConfig, HassEntity } from '../../types';
import { entityPaint } from '../../utils/entity-color';
import type { Reading } from '../layers';
import type { Inside } from '../size';
import { scaleOf, skew } from '../shape';

// What the file of each module says about its parts: the elements, and what differs from the common way.

/** How a part takes a colour and a move. */
type Kind =
  /** HTML with text or an icon. */
  | 'box'
  /** HTML that is a surface: its colour is its fill. */
  | 'surface'
  /** Elements of the gauge's drawing that move together about the middle of the dial. */
  | 'dial'
  /** A text in the gauge's drawing, moving about itself. */
  | 'text'
  /** A piece of a text in the drawing: it cannot be moved on its own. */
  | 'piece'
  /** The copy of that text which shows only the piece: it takes the move and the shadow, the piece takes the rest. */
  | 'copy'
  /** What a part is drawn in: it takes the place, and nothing else. */
  | 'carrier';

export interface Target {
  kind: Kind;
  /** Under the mark. */
  sel: string;
  /** Declarations for this colour, and for the background when it is not the background of a box. */
  color?: (c: string) => string[];
  background?: (c: string) => string[];
  /** Elements of the drawing that take the colour (as stroke or fill) or the background (as stroke) in place of `sel`. */
  paint?: [string, 'stroke' | 'fill' | 'background'][];
  /** Elements that have their own opacity, hidden until they are used. */
  faded?: boolean;
  /** Places, sizes and turns in place of the common way of its kind. */
  move?: (look: PartLook, mod: CardModule) => string[];
}

/** The fill effects and backgrounds of one part that play now. */
export interface PartFx {
  name: PartName;
  look: PartLook;
  /** `type` is one of FILL_EFFECTS; `style` holds its colour and duration. */
  fills: { type: string; style: string }[];
  /** The layers of the animated backgrounds. */
  backs: TemplateResult[];
  reading: Reading;
  /** The mark selector of the module. */
  at: string;
}

/** What is added for them. One `inside` per selector, over all parts of the module. */
export interface PartDrawing {
  css?: string;
  inside?: Inside[];
  /** For the box over the control. */
  over?: TemplateResult;
}

export interface ModuleParts {
  /** The element the places and sizes are measured on. */
  box: string;
  /** The smallest width and height in px of the box the places are measured in. */
  min?: number;
  /** The selector of what is drawn more than once, each with the same parts (the days of a forecast). */
  each?: string;
  /** The elements of each part, under the wrapper of the module. */
  targets: Partial<Record<PartName, Target[]>>;
  /** How the fill effects and backgrounds of a part are drawn. */
  draw?: (fx: PartFx) => PartDrawing;
  /** Before the selectors of `paint`. */
  paintIn?: string;
  /** More rules for one part that has a look. */
  extra?: (at: string, name: PartName, look: PartLook, mod: CardModule, stateObj?: HassEntity) => string;
  /** True when a rule of this part reads the size of the box; without it, when the part is moved. */
  needSize?: (name: PartName, look: PartLook) => boolean;
  /** The number layers and animations read, when it is not the one of the entity or its attribute. */
  value?: (r: Reading) => number | undefined;
}

export const moved = (l: PartLook): boolean => l.x !== undefined || l.y !== undefined;

/** A background behind the content of a surface, in front of its own colour. */
export const surfaceBacks = ({ at, backs }: PartFx, sel: string): PartDrawing =>
  backs.length ? { css: `${at} ${sel}{position:relative;isolation:isolate}`, inside: [{ sel, content: html`${backs}` }] } : {};

/** A background you can see keeps the text off its edges, unless the look says how far itself. */
export const backPadding = (at: string, sel: string, { color, border_width, border_color, borders, gradient, shadows, effects }: PartLook): string =>
  (color ?? border_width ?? border_color ?? borders ?? gradient ?? shadows ?? effects) === undefined ? '' : `${at} ${sel}{padding:10px 14px;box-sizing:border-box}`;

export const own = (prop: string) => (c: string): string[] => [`${prop}:${c}`];
export const surface = (name: string) => (c: string): string[] => [`${name}:${c}`, `background-color:${c}`];
export const target = (kind: Kind, sel: string, extra: Partial<Target> = {}): Target => ({ kind, sel, ...extra });
export const boxes = (...sels: string[]): Target[] => sels.map((s) => target('box', s));

export const round = (n: number): number => Math.round(n * 10000) / 10000;
/** A colour as configured; `entity` becomes the colour of the entity, or nothing when it has none. */
export const paintOf = (value: string | undefined, stateObj: HassEntity | undefined): string | undefined =>
  value === undefined ? undefined : /^\s*entity\b/.test(value) ? entityPaint(value, stateObj) : value;

export function move(look: PartLook, t: Target, mod: CardModule): string[] {
  if (t.move) return t.move(look, mod);
  const { x, y, rotate } = look;
  if (t.kind === 'piece') return [];
  const out: string[] = [];
  const placed = x !== undefined || y !== undefined;
  const fx = round((x ?? 0) / 100);
  const fy = round((y ?? 0) / 100);
  // the drawing is 100 wide, so a percentage of its width is that many units
  if (placed) {
    out.push(
      t.kind === 'dial' || t.kind === 'text' || t.kind === 'copy'
        ? `translate:${round(x ?? 0)}px calc(var(--mc-vbh,0px) * ${fy})`
        : `translate:calc(var(--mc-pw,0px) * ${fx}) calc(var(--mc-ph,0px) * ${fy})`,
    );
  }
  const size = scaleOf(look);
  if (size !== undefined) out.push(`scale:${size}`);
  if (rotate !== undefined) out.push(`rotate:${rotate}deg`);
  out.push(...skew(look));
  if (!out.length && !look.effects) return out;
  if (t.kind === 'dial') {
    const { arc } = gaugeLayout(mod as GaugeModuleConfig);
    out.push('transform-box:view-box', `transform-origin:${arc.cx}px ${arc.cy}px`);
  } else if (t.kind === 'text') out.push('transform-box:fill-box', 'transform-origin:center');
  // the box of the copy is that of the whole text, so the middle of the unit is measured
  else if (t.kind === 'copy') out.push('transform-box:view-box', 'transform-origin:var(--mc-ux,50px) var(--mc-uy,50px)');
  return out;
}

