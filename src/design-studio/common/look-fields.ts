import { html, nothing, type TemplateResult } from 'lit';
import { LAYER_BOX, LAYER_LIMITS, PART_LIMITS, PART_SHADOWS, type Gradient, type PartLook, type PartShadow } from '../../contracts/parts';
import { switchRow } from '../../ui-kit/templates/field';
import { t } from '../i18n';
import type { Bag } from '../plugin';
import { bordersEditor, borderStyleField, cornersEditor, gradientEditor, outlineEditor, shadowsEditor, type EditorIo } from './effect-editors';
import { colourField, numberField } from './fields';
import { ENTITY_COLOUR, fontField, selectField } from './layer-panel';

// The settings of one look in their groups: of a part, of an own layer, or of a rule of either.

export type GroupName = 'place' | 'text' | 'colour' | 'border' | 'effects' | 'looks';

export interface LookIo extends EditorIo {
  look: Bag;
  /** Whether this look has that setting. */
  takes(key: string): boolean;
  write(patch: Bag): void;
  hass: unknown;
  /** An own layer: it has limits and standards of its own. */
  layer?: boolean;
  /** A surface: its shadows have a spread and can lie inside. */
  boxShadows?: boolean;
  modifiedOnly: boolean;
  /** A rule: it can hide, and what it changes stays also when it is the standard value. */
  ruled?: boolean;
  isOpen(group: string): boolean | undefined;
  setOpen(group: string, open: boolean): void;
  unlinked: boolean;
  unlink(v: boolean): void;
  /** More content of a group, and whether something of it is set. */
  extra?: Partial<Record<GroupName, { used: boolean; body: unknown }>>;
}

const GROUP_KEYS: Record<GroupName, readonly string[]> = {
  place: ['x', 'y', 'w', 'h', 'scale', 'rotate', 'skew_x', 'skew_y', 'hidden'],
  text: ['font_family', 'font_size', 'font_weight', 'letter_spacing', 'text_outline'],
  colour: ['color', 'background', 'gradient', 'opacity'],
  border: ['border_width', 'border_color', 'border_style', 'radius', 'corners', 'borders', 'padding'],
  effects: ['shadow', 'shadows', 'blur', 'brightness', 'saturate', 'hue'],
  looks: ['looks'],
};
const HEADINGS: Record<GroupName, () => string> = {
  place: () => t('design-studio.look.group-place'),
  text: () => t('design-studio.look.group-text'),
  colour: () => t('design-studio.look.group-colour'),
  border: () => t('design-studio.look.group-border'),
  effects: () => t('design-studio.look.group-effects'),
  looks: () => t('design-studio.look.group-looks'),
};
const SHADOW_LABELS = { none: () => t('design-studio.parts.shadow-none'), soft: () => t('design-studio.parts.shadow-soft'), strong: () => t('design-studio.parts.shadow-strong'), glow: () => t('design-studio.parts.shadow-glow') };

/** A fold-out group, closed unless something in it is set. */
export function group(io: Pick<LookIo, 'prefix' | 'isOpen' | 'setOpen' | 'modifiedOnly'>, name: GroupName, used: boolean, body: () => unknown): TemplateResult | typeof nothing {
  if (io.modifiedOnly && !used) return nothing;
  return html`<mc-ui-disclosure
    data-group="${io.prefix}-${name}"
    level="5"
    .heading=${HEADINGS[name]()}
    .open=${io.isOpen(name) ?? used}
    @mc-toggle=${(e: CustomEvent<{ open: boolean }>) => {
      e.stopPropagation();
      io.setOpen(name, e.detail.open);
    }}
  >
    <div class="pp-settings">${body()}</div>
  </mc-ui-disclosure>`;
}

export function lookGroups(io: LookIo): TemplateResult {
  const { look, prefix } = io;
  const l = look as PartLook;
  // with "Modified only", only what is set
  const has = (key: string): boolean => io.takes(key) && (!io.modifiedOnly || look[key] !== undefined);
  const set = (key: string) => (v: unknown): void => io.write({ [key]: v });
  const limits = (key: string): readonly [number, number] => (io.layer ? (LAYER_LIMITS as Record<string, readonly [number, number]>)[key] : undefined) ?? PART_LIMITS[key as keyof typeof PART_LIMITS];
  const number = (key: string, label: string, standard?: number, step?: number): TemplateResult | typeof nothing => {
    if (!has(key)) return nothing;
    const [min, max] = limits(key);
    return numberField({ id: `${prefix}-${key}`, label, min, max, step, standard, value: look[key] as number | undefined, write: set(key) });
  };
  const colour = (key: 'color' | 'background' | 'border_color', label: string): TemplateResult | typeof nothing =>
    has(key) ? colourField({ id: `${prefix}-${key}`, label, value: l[key], entityColour: ENTITY_COLOUR, write: set(key) }) : nothing;
  // the size is shown as a percentage, so 100 is the size of its own
  const [low, high] = PART_LIMITS.scale;
  const layer = io.layer === true;

  const groups: Record<GroupName, () => unknown> = {
    place: () => html`${io.ruled && has('hidden') ? switchRow({ id: `${prefix}-hidden`, label: t('design-studio.look.hidden'), checked: l.hidden === true, onChange: set('hidden') }) : nothing}
      <div class="two">
        ${number('x', layer ? t('design-studio.parts.place-x') : t('design-studio.parts.move-x'), layer ? LAYER_BOX.x : 0)}
        ${number('y', layer ? t('design-studio.parts.place-y') : t('design-studio.parts.move-y'), layer ? LAYER_BOX.y : 0)}
        ${has('scale')
          ? numberField({ id: `${prefix}-scale`, label: t('design-studio.parts.size'), min: low * 100, max: high * 100, standard: 100, value: l.scale === undefined ? undefined : Math.round(l.scale * 100), write: (v) => io.write({ scale: v === undefined ? undefined : v / 100 }) })
          : nothing}
        ${number('w', t('design-studio.parts.width'), layer ? LAYER_BOX.w : 100)} ${number('h', t('design-studio.parts.height'), layer ? LAYER_BOX.h : 100)}
        ${number('rotate', t('design-studio.parts.turn'), 0)}
        ${number('skew_x', t('design-studio.look.skew-x'), 0)} ${number('skew_y', t('design-studio.look.skew-y'), 0)}
      </div>`,
    text: () => html`${has('font_family') ? fontField({ id: `${prefix}-font_family`, label: t('design-studio.parts.font'), hass: io.hass, value: l.font_family, write: set('font_family') }) : nothing}
      <div class="two">
        ${number('font_size', t('design-studio.parts.font-size'))} ${number('font_weight', t('design-studio.parts.font-weight'), undefined, 100)}
        ${number('letter_spacing', t('design-studio.parts.letter-spacing'), undefined, 0.5)}
      </div>
      ${has('text_outline') ? outlineEditor(io, l.text_outline, set('text_outline')) : nothing}`,
    colour: () => html`${colour('color', t('design-studio.parts.colour'))} ${colour('background', t('design-studio.parts.background'))}
      ${has('gradient') ? gradientEditor(io, look.gradient as Gradient | undefined, set('gradient')) : nothing}
      ${number('opacity', t('design-studio.parts.opacity'), 1, 0.05)}`,
    border: () => {
      const corners = io.takes('corners') && (!io.modifiedOnly || l.corners !== undefined || l.radius !== undefined);
      return html`<div class="two">${number('border_width', t('design-studio.parts.border-width'))} ${corners ? nothing : number('radius', t('design-studio.parts.radius'))} ${number('padding', t('design-studio.parts.padding'))}</div>
        ${colour('border_color', t('design-studio.parts.border-colour'))}
        ${has('border_style') ? borderStyleField(io, l.border_style, set('border_style')) : nothing}
        ${corners ? cornersEditor(io, { corners: l.corners, radius: l.radius, hasRadius: io.takes('radius'), unlinked: io.unlinked }, (v) => io.unlink(v), (patch) => io.write(patch)) : nothing}
        ${has('borders') ? bordersEditor(io, l.borders, set('borders')) : nothing}`;
    },
    effects: () => html`${has('shadow')
        ? selectField({
            id: `${prefix}-shadow`,
            label: t('design-studio.parts.shadow'),
            value: l.shadow ?? '',
            options: [['', t('design-studio.parts.shadow-standard')] as const, ...PART_SHADOWS.map((s) => [s, SHADOW_LABELS[s]()] as const)],
            write: (v) => io.write({ shadow: v || undefined }),
          })
        : nothing}
      ${has('shadows') ? shadowsEditor(io, look.shadows as PartShadow[] | undefined, io.boxShadows === true, set('shadows')) : nothing}
      <div class="two">
        ${number('blur', t('design-studio.look.blur'), 0, 0.5)} ${number('brightness', t('design-studio.look.brightness'), 1, 0.1)}
        ${number('saturate', t('design-studio.look.saturate'), 1, 0.1)} ${number('hue', t('design-studio.look.hue'), 0)}
      </div>`,
    // all of it is what the panel adds
    looks: () => nothing,
  };

  return html`${(Object.keys(groups) as (keyof typeof groups)[]).map((name) => {
    const extra = io.extra?.[name];
    if (!GROUP_KEYS[name].some((k) => io.takes(k)) && !extra) return nothing;
    const used = GROUP_KEYS[name].some((k) => look[k] !== undefined) || !!extra?.used;
    return group(io, name, used, () => html`${groups[name]()}${extra && (!io.modifiedOnly || extra.used) ? extra.body : nothing}`);
  })}`;
}
