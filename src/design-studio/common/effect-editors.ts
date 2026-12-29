import { html, nothing, type TemplateResult } from 'lit';
import {
  BORDER_SIDES, BORDER_STYLES, EFFECT_LIMITS, GRADIENT_STOPS, GRADIENT_TYPES, SHADOWS_MAX,
  type BorderSide, type Gradient, type PartShadow,
} from '../../contracts/parts';
import { switchRow } from '../../ui-kit/templates/field';
import { t } from '../i18n';
import { colourField, numberField } from './fields';
import { ENTITY_COLOUR, selectField } from './layer-panel';

// Editors for the settings that are more than one value: a gradient, shadows, a border per side, corners and a text outline.

export interface EditorIo {
  /** Before every id. */
  prefix: string;
  /** A change that is a step of its own in the history. */
  own(write: () => void): void;
}

const TYPE_LABELS = { linear: () => t('design-studio.look.linear'), radial: () => t('design-studio.look.radial'), conic: () => t('design-studio.look.conic') };
const STYLE_LABELS = { solid: () => t('design-studio.look.solid'), dashed: () => t('design-studio.look.dashed'), dotted: () => t('design-studio.look.dotted'), double: () => t('design-studio.look.double') };
const SIDE_LABELS = { top: () => t('design-studio.look.top'), right: () => t('design-studio.look.right'), bottom: () => t('design-studio.look.bottom'), left: () => t('design-studio.look.left') };

const START: Gradient = { type: 'linear', angle: 180, stops: [{ color: '#ff9800', at: 0 }, { color: '#3f51b5', at: 100 }] };

const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;
const range = (l: readonly [number, number]): { min: number; max: number } => ({ min: l[0], max: l[1] });

const action = (role: string, label: string, click: () => void, off = false): TemplateResult =>
  html`<button type="button" class="btn btn-secondary btn-sm pp-remove" data-role=${role} aria-disabled=${off ? 'true' : nothing} @click=${() => !off && click()}>${label}</button>`;

const colour = (id: string, label: string, value: string | undefined, write: (v: string | undefined) => void): TemplateResult =>
  colourField({ id, label, value, entityColour: ENTITY_COLOUR, plain: true, write });

export function gradientEditor(io: EditorIo, value: Gradient | undefined, write: (v: Gradient | undefined) => void): TemplateResult {
  const id = `${io.prefix}-gradient`;
  if (!value) return action(`${id}-add`, t('design-studio.look.add-gradient'), () => io.own(() => write(START)));
  const { stops } = value;
  const put = (i: number, patch: Partial<Gradient['stops'][number]>): void => write({ ...value, stops: stops.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const [min, max] = GRADIENT_STOPS;
  return html`<fieldset class="pp-when" data-role=${id}>
    <legend>${t('design-studio.look.gradient')}</legend>
    ${selectField({ id: `${id}-type`, label: t('design-studio.look.gradient-type'), value: value.type, options: GRADIENT_TYPES.map((g) => [g, TYPE_LABELS[g]()] as const), write: (v) => write({ ...value, type: v as Gradient['type'] }) })}
    ${value.type === 'radial'
      ? nothing
      : numberField({ id: `${id}-angle`, label: t('design-studio.look.angle'), ...range(EFFECT_LIMITS.angle), value: value.angle, standard: 180, write: (angle) => write(clean({ ...value, angle })) })}
    ${stops.map(
      (s, i) => html`<fieldset class="pp-when" data-stop=${i}>
        <legend>${t('design-studio.look.stop', { n: i + 1 })}</legend>
        ${colour(`${id}-${i}-color`, t('design-studio.parts.colour'), s.color, (color) => color && put(i, { color }))}
        ${numberField({ id: `${id}-${i}-at`, label: t('design-studio.look.position'), ...range(EFFECT_LIMITS.at), value: s.at, required: true, write: (at) => at !== undefined && put(i, { at }) })}
        ${action(`${id}-${i}-delete`, t('design-studio.look.delete-stop', { n: i + 1 }), () => io.own(() => write({ ...value, stops: stops.filter((_, j) => j !== i) })), stops.length <= min)}
      </fieldset>`,
    )}
    ${action(`${id}-add-stop`, t('design-studio.look.add-stop'), () => io.own(() => write({ ...value, stops: [...stops, { ...stops[stops.length - 1], at: 100 }] })), stops.length >= max)}
    ${action(`${id}-remove`, t('design-studio.look.remove-gradient'), () => io.own(() => write(undefined)))}
  </fieldset>`;
}

/** `box`: a surface, which alone has a spread and an inner shadow. */
export function shadowsEditor(io: EditorIo, value: PartShadow[] | undefined, box: boolean, write: (v: PartShadow[] | undefined) => void): TemplateResult {
  const id = `${io.prefix}-shadows`;
  const list = value ?? [];
  const put = (i: number, patch: Partial<PartShadow>): void => write(list.map((s, j) => (j === i ? clean({ ...s, ...patch }) : s)));
  const number = (i: number, key: 'x' | 'y' | 'blur' | 'spread', label: string, limits: readonly [number, number]): TemplateResult =>
    numberField({ id: `${id}-${i}-${key}`, label, ...range(limits), value: list[i][key], standard: 0, required: key === 'x' || key === 'y', write: (v) => put(i, { [key]: v }) });
  return html`<fieldset class="pp-when" data-role=${id}>
    <legend>${t('design-studio.look.shadows')}</legend>
    ${list.map(
      (s, i) => html`<fieldset class="pp-when" data-shadow=${i}>
        <legend>${t('design-studio.look.shadow-n', { n: i + 1 })}</legend>
        <div class="two">
          ${number(i, 'x', t('design-studio.parts.move-x'), EFFECT_LIMITS.offset)} ${number(i, 'y', t('design-studio.parts.move-y'), EFFECT_LIMITS.offset)}
          ${number(i, 'blur', t('design-studio.look.blur'), EFFECT_LIMITS.shadow_blur)}
          ${box ? number(i, 'spread', t('design-studio.look.spread'), EFFECT_LIMITS.spread) : nothing}
        </div>
        ${colour(`${id}-${i}-color`, t('design-studio.parts.colour'), s.color, (color) => color && put(i, { color }))}
        ${box ? switchRow({ id: `${id}-${i}-inset`, label: t('design-studio.look.inset'), checked: s.inset === true, onChange: (v) => put(i, { inset: v || undefined }) }) : nothing}
        ${action(`${id}-${i}-delete`, t('design-studio.look.delete-shadow', { n: i + 1 }), () => io.own(() => write(list.length > 1 ? list.filter((_, j) => j !== i) : undefined)))}
      </fieldset>`,
    )}
    ${action(`${id}-add`, t('design-studio.look.add-shadow'), () => io.own(() => write([...list, { x: 0, y: 4, blur: 8, color: 'rgba(0,0,0,0.4)' }])), list.length >= SHADOWS_MAX)}
  </fieldset>`;
}

type Borders = Partial<Record<(typeof BORDER_SIDES)[number], BorderSide>>;

export function bordersEditor(io: EditorIo, value: Borders | undefined, write: (v: Borders | undefined) => void): TemplateResult {
  const id = `${io.prefix}-borders`;
  const put = (side: (typeof BORDER_SIDES)[number], patch: Partial<BorderSide>): void => {
    const next: Borders = { ...value, [side]: clean({ ...value?.[side], ...patch }) };
    if (!Object.keys(next[side]!).length) delete next[side];
    write(Object.keys(next).length ? next : undefined);
  };
  return html`<fieldset class="pp-when" data-role=${id}>
    <legend>${t('design-studio.look.borders')}</legend>
    ${BORDER_SIDES.map((side) => {
      const b = value?.[side];
      return html`<fieldset class="pp-when" data-side=${side}>
        <legend>${SIDE_LABELS[side]()}</legend>
        <div class="two">
          ${numberField({ id: `${id}-${side}-width`, label: t('design-studio.parts.border-width'), ...range(EFFECT_LIMITS.side_width), value: b?.width, write: (width) => put(side, { width }) })}
          ${selectField({
            id: `${id}-${side}-style`,
            label: t('design-studio.look.border-style'),
            value: b?.style ?? '',
            options: [['', t('design-studio.look.same-as-all')] as const, ...BORDER_STYLES.map((s) => [s, STYLE_LABELS[s]()] as const)],
            write: (v) => put(side, { style: (v || undefined) as BorderSide['style'] }),
          })}
        </div>
        ${colourField({ id: `${id}-${side}-color`, label: t('design-studio.parts.border-colour'), value: b?.color, entityColour: ENTITY_COLOUR, write: (color) => put(side, { color }) })}
      </fieldset>`;
    })}
  </fieldset>`;
}

export const borderStyleField = (io: EditorIo, value: string | undefined, write: (v: string | undefined) => void): TemplateResult =>
  selectField({
    id: `${io.prefix}-border_style`,
    label: t('design-studio.look.border-style'),
    value: value ?? '',
    options: [['', t('design-studio.parts.shadow-standard')] as const, ...BORDER_STYLES.map((s) => [s, STYLE_LABELS[s]()] as const)],
    write: (v) => write(v || undefined),
  });

const CORNER_LABELS = [
  () => t('design-studio.look.corner-top-left'), () => t('design-studio.look.corner-top-right'),
  () => t('design-studio.look.corner-bottom-right'), () => t('design-studio.look.corner-bottom-left'),
];

/** One roundness for all corners until they are unlinked. `radius` is set when the part has that one setting for all. */
export function cornersEditor(
  io: EditorIo,
  o: { corners: number[] | undefined; radius: number | undefined; hasRadius: boolean; unlinked: boolean },
  unlink: (v: boolean) => void,
  write: (patch: { corners?: number[] | undefined; radius?: number | undefined }) => void,
): TemplateResult {
  const id = `${io.prefix}-corners`;
  const four = o.corners ?? Array<number>(4).fill(o.radius ?? 0);
  const open = o.unlinked || (!!o.corners && new Set(o.corners).size > 1);
  const toggle = (v: boolean): void => {
    unlink(v);
    io.own(() => {
      if (v) write({ corners: four });
      else if (o.corners) write(o.hasRadius ? { radius: four[0], corners: undefined } : { corners: Array<number>(4).fill(four[0]) });
    });
  };
  const number = (field: string, label: string, value: number | undefined, set: (v: number | undefined) => void): TemplateResult =>
    numberField({ id: field, label, ...range(EFFECT_LIMITS.corner), value, standard: 0, write: set });
  return html`${switchRow({ id: `${id}-each`, label: t('design-studio.look.each-corner'), checked: open, onChange: toggle })}
  ${open
    ? html`<div class="two">
        ${four.map((n, i) => number(`${id}-${i}`, CORNER_LABELS[i](), n, (v) => write({ corners: four.map((x, j) => (j === i ? (v ?? 0) : x)) })))}
      </div>`
    : o.hasRadius
      ? number(`${io.prefix}-radius`, t('design-studio.parts.radius'), o.corners?.[0] ?? o.radius, (v) => write({ radius: v, corners: undefined }))
      : number(`${id}-all`, t('design-studio.parts.radius'), o.corners?.[0], (v) => write({ corners: v === undefined ? undefined : Array<number>(4).fill(v) }))}`;
}

export function outlineEditor(io: EditorIo, value: { width: number; color: string } | undefined, write: (v: { width: number; color: string } | undefined) => void): TemplateResult {
  const id = `${io.prefix}-outline`;
  return html`${numberField({ id: `${id}-width`, label: t('design-studio.look.outline-width'), ...range(EFFECT_LIMITS.outline_width), step: 0.5, value: value?.width, write: (width) => write(width === undefined ? undefined : { width, color: value?.color ?? '#000000' }) })}
  ${value ? colour(`${id}-color`, t('design-studio.look.outline-colour'), value.color, (color) => color && write({ width: value.width, color })) : nothing}`;
}
