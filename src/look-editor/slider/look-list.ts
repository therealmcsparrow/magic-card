import { css, html, nothing, type TemplateResult } from 'lit';
import type { AnimationConfig, HassEntity, HomeAssistant, SliderModuleConfig } from '../../types';
import type { SliderPresetId } from '../../contracts/look-editor';
import type { DrawingPart } from '../../contracts/slider-drawings';
import { SLIDER_LOOK_DEFAULTS } from '../../contracts/slider-look.defaults';
import { SLIDER_ANIMATIONS_MAX, type SliderAnimation, type SliderStop, type SliderThumb, type SliderTrackStyle } from '../../contracts/slider-look';
import { field, switchRow } from '../../ui-kit/templates/field';
import { seg } from '../../ui-kit/templates/choice';
import { notice } from '../../ui-kit/templates/status';
import { numericControl } from '../../utils/entity-control';
import { entityStateColor, isEntityColor, moduleEntityId } from '../../utils/entity-color';
import { withEntryIds } from '../../utils/entry-ids';
import { t } from '../i18n';
import { MAX_TEXT_CHARS } from './saved-values';
import { usableDrawings } from '../../slider-look/drawings';
import { SLIDER_PRESETS, TRACK_TILES } from './presets';
import {
  MAX_STOPS, STOP_LABEL_CHARS, applyPreset, drawnHandle, evenStops, hiddenRefused, levelUnreadable, lookStatus, nextStopValue, noHandle, patchTo,
  positionPatch, readStops, sortStops, stopInRange, thumbPatch, valuePosition, withKeys, type ValuePosition,
} from './logic';

// The settings list of a slider look: presets, then a folding section per group. It works on a config alone, so any
// screen can show it; hass and an entity only add what a card knows.

type Bag = Record<string, unknown>;

export type LookListSection = 'presets' | 'fill' | 'handle' | 'value' | 'shape' | 'stops' | 'animations';
export type LookListFold = Exclude<LookListSection, 'presets'>;

/** What a list remembers between two renders. The caller keeps one object per list and renders again on `update`. */
export interface LookListState {
  /** Hidden was chosen without a handle and refused. */
  refused?: boolean;
  /** The number typed in Add evenly. */
  evenly?: number;
  update(): void;
}

export interface LookListHost {
  config: SliderModuleConfig;
  /** One edit, only called when it changes the config. A key with the value undefined is to be removed (see withKeys). */
  change(patch: Record<string, unknown>): void;
  /** The sections shown, always in the order of LookListSection. */
  sections: readonly LookListSection[];
  /** Extra content for one part: the track and the fill in Track and fill, the handle in Handle. */
  drawing?(part: DrawingPart): TemplateResult | typeof nothing;
  /** The way back to the template of a linked card, under the setting with these keys. */
  reset?(keys: readonly string[], label: string): TemplateResult | typeof nothing;
  hass?: HomeAssistant;
  /** The entity the slider controls; falls back to config.entity. */
  entity?: string;
  /** Settings that are left out of their section, because the caller does not keep them. */
  leaveOut?: readonly ('live' | 'tick_every' | 'trigger_entity')[];
  /** Applies a preset in place of the list, which otherwise sends it as one change. */
  pickPreset?(id: SliderPresetId): void;
  /** Shown between the presets and the sections. */
  notices?: TemplateResult | typeof nothing;
  /** Whether a section is open, and the user's wish to fold it. Without them each section starts closed and folds itself. */
  isOpen?(section: LookListFold): boolean;
  onToggle?(section: LookListFold, open: boolean): void;
  /** Tells the user about a second setting that an edit changed. */
  say?(text: string): void;
  /** Without it Hidden explains itself whenever there is no handle. */
  state?: LookListState;
}

/** The layout of the list. Needs editorSystem and kitNotice beside it, and an element with the class `look` around the list. */
export const lookListStyles = css`
  .look {
    display: grid;
    gap: 12px;
    min-inline-size: 0;
  }
  .look p {
    margin: 0;
  }
  .body {
    display: grid;
    gap: 12px;
    padding-block-start: 8px;
  }
  .two {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
    gap: 12px;
    /* a field without a help line keeps its own height next to one that has it */
    align-items: start;
  }
  .stop {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto;
    gap: 8px;
    align-items: end;
  }
  .stop-err {
    grid-column: 1 / -1;
    margin: 0;
  }
  .inline {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: end;
  }
  .inline .input {
    inline-size: 6rem;
  }
`;

const AUTO_ATTRS = new Set(['brightness', 'color_temp', 'color_temp_kelvin']);
/** Add evenly starts at this many stops. */
const EVENLY = 3;
const evenlyOf = (el: HTMLInputElement): number => Number(el.value) || EVENLY;

// ── the entity ──

const entityOf = (h: LookListHost): string | undefined => h.entity ?? h.config.entity;
const isLight = (h: LookListHost): boolean => !!entityOf(h)?.startsWith('light.');

function stateOf(h: LookListHost): HassEntity | undefined {
  const e = entityOf(h);
  return e ? h.hass?.states?.[e] : undefined;
}

function rangeOf(h: LookListHost): { min: number; max: number; step: number } {
  const c = h.config;
  const so = stateOf(h);
  if (!so) return { min: c.min ?? 0, max: c.max ?? 100, step: c.step ?? 1 };
  return numericControl(h.hass, so, c.attribute, { min: c.min, max: c.max, step: c.step });
}

// ── writes ──

function refuse(h: LookListHost, on: boolean): void {
  if (!h.state || !!h.state.refused === on) return;
  h.state.refused = on;
  h.state.update();
}

function set(h: LookListHost, patch: Bag): void {
  if (JSON.stringify(withKeys(h.config, patch)) === JSON.stringify(h.config)) return;
  refuse(h, false);
  h.change(patch);
}

function pickPreset(h: LookListHost, id: SliderPresetId): void {
  refuse(h, false);
  if (h.pickPreset) h.pickPreset(id);
  else set(h, patchTo(h.config, applyPreset(h.config, id)));
}

// ── field helpers ──

function fieldOf(h: LookListHost, key: string, label: string, control: TemplateResult, help?: string, id = `sl-${key}`): TemplateResult {
  const isSet = (h.config as Bag)[key] !== undefined;
  return field({
    id,
    label,
    help,
    control: html`${control}${h.reset?.([key], label)}`,
    onReset: isSet ? () => set(h, { [key]: undefined }) : undefined,
    resetLabel: t('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() }),
  });
}

function num(h: LookListHost, key: string, label: string, o: { placeholder: number | string; min: number; max: number; step?: number; help?: string; disabled?: boolean }): TemplateResult {
  const id = `sl-${key}`;
  const v = (h.config as Bag)[key];
  return fieldOf(
    h,
    key,
    label,
    html`<input
      class="input"
      id=${id}
      type="number"
      min=${o.min}
      max=${o.max}
      step=${o.step ?? 1}
      placeholder=${String(o.placeholder)}
      ?disabled=${o.disabled}
      aria-describedby=${o.help ? `${id}-help` : nothing}
      .value=${v === undefined ? '' : String(v)}
      @change=${(e: Event) => {
        const el = e.target as HTMLInputElement;
        const s = el.value.trim();
        if (s === '') return set(h, { [key]: undefined });
        const n = Number(s);
        if (!Number.isFinite(n)) return;
        const clamped = Math.min(o.max, Math.max(o.min, n));
        el.value = String(clamped);
        set(h, { [key]: clamped });
      }}
    />`,
    o.help,
  );
}

function toggle(h: LookListHost, key: string, label: string, on: boolean, o: { help?: string; disabled?: boolean; write?: (v: boolean) => Bag } = {}): TemplateResult {
  const isSet = (h.config as Bag)[key] !== undefined;
  return html`${switchRow({
    id: `sl-${key}`,
    label,
    help: o.help,
    checked: on,
    disabled: o.disabled,
    // a value equal to the default removes the key (rule 2)
    onChange: (v) => set(h, o.write ? o.write(v) : { [key]: v === (SLIDER_LOOK_DEFAULTS as Bag)[key] ? undefined : v }),
  })}${isSet && !o.disabled
    ? html`<button type="button" class="btn btn-text btn-sm" @click=${() => set(h, { [key]: undefined })}>${t('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() })}</button>`
    : nothing}${h.reset?.([key], label)}`;
}

function color(h: LookListHost, key: string, label: string): TemplateResult {
  const entity = !!(h.entity ?? moduleEntityId(h.config));
  const v = ((h.config as Bag)[key] as string | undefined) ?? '';
  return fieldOf(
    h,
    key,
    label,
    html`<mc-color-picker id=${`sl-${key}`} .value=${v} .label=${label} .allowEntity=${entity || 'none'} .allowAttribute=${entity} .entityColor=${entityStateColor(stateOf(h)) ?? 'currentColor'} .entityAttributes=${stateOf(h)?.attributes} @value-changed=${(e: CustomEvent<{ value: string }>) => set(h, { [key]: e.detail.value || undefined })}></mc-color-picker>`,
  );
}

function icon(h: LookListHost, key: string, label: string): TemplateResult {
  const v = ((h.config as Bag)[key] as string | undefined) ?? '';
  return fieldOf(
    h,
    key,
    label,
    html`<mc-icon-picker id=${`sl-${key}`} .hass=${h.hass} .value=${v} @value-changed=${(e: CustomEvent<{ value: string }>) => set(h, { [key]: e.detail.value || undefined })}></mc-icon-picker>`,
  );
}

function section(h: LookListHost, name: LookListFold, heading: string, summary: string, body: TemplateResult): TemplateResult {
  return html`<mc-ui-disclosure
    data-section=${name}
    level="5"
    .heading=${heading}
    .summary=${summary}
    .open=${h.isOpen?.(name) ?? false}
    @mc-toggle=${(e: CustomEvent<{ open: boolean }>) => {
      e.stopPropagation();
      h.onToggle?.(name, e.detail.open);
    }}
  >
    <div class="body">${body}</div>
  </mc-ui-disclosure>`;
}

// ── labels ──

function styleLabel(s: SliderTrackStyle): string {
  switch (s) {
    case 'thin': return t('look-editor.mc-slider-look-editor.thin');
    case 'pill': return t('look-editor.mc-slider-look-editor.pill');
    case 'segmented': return t('look-editor.mc-slider-look-editor.segmented');
    case 'glass': return t('look-editor.mc-slider-look-editor.glass');
    case 'big-fill': return t('look-editor.mc-slider-look-editor.big-fill');
    default: return t('look-editor.mc-slider-look-editor.standard');
  }
}

function thumbLabel(s: SliderThumb): string {
  switch (s) {
    case 'circle': return t('look-editor.mc-slider-look-editor.circle');
    case 'pill': return t('look-editor.mc-slider-look-editor.pill');
    case 'square': return t('look-editor.mc-slider-look-editor.square');
    case 'none': return t('look-editor.mc-slider-look-editor.none');
    default: return t('look-editor.mc-slider-look-editor.line');
  }
}

function positionLabel(p: ValuePosition): string {
  switch (p) {
    case 'bubble': return t('look-editor.mc-slider-look-editor.in-a-bubble-while-dragging');
    case 'track': return t('look-editor.mc-slider-look-editor.in-the-track');
    case 'hidden': return t('look-editor.mc-slider-look-editor.hidden');
    default: return t('look-editor.mc-slider-look-editor.beside-the-slider');
  }
}

/** The colour source in force: the light, a gradient or Auto built on it, or Slider colour (contract precedence). */
function fillSource(h: LookListHost): string {
  const c = h.config;
  const light = isLight(h) && (!!c.use_entity_color || isEntityColor(c.slider_color));
  const base = light ? t("look-editor.mc-slider-look-editor.light-s-colour") : t('look-editor.mc-slider-look-editor.slider-colour');
  if (c.fill_mode === 'gradient') return light ? t("look-editor.mc-slider-look-editor.gradient-light-s-colour-to-end-colour") : t('look-editor.mc-slider-look-editor.gradient');
  if (c.fill_mode === 'auto') return light ? t("look-editor.mc-slider-look-editor.auto-from-the-light-s-colour") : t('look-editor.mc-slider-look-editor.auto');
  return base;
}

// ── sections ──

/** The settings a drawing leaves without effect, said next to them. */
const noEffect = (of: string, text: string): TemplateResult => html`<p class="help" data-no-effect=${of}>${text}</p>`;

function trackTiles(h: LookListHost, style: SliderTrackStyle): TemplateResult {
  return html`<div class="field">
    <div class="field-head"><span class="lbl">${t('look-editor.mc-slider-look-editor.track-style')}</span></div>
    <mc-ui-tile-group
      .label=${t('look-editor.mc-slider-look-editor.track-style')}
      .items=${TRACK_TILES.map((x) => ({ value: x.value, label: styleLabel(x.value), preview: x.preview }))}
      .value=${style}
      @mc-pick=${(e: CustomEvent<{ value: string }>) => set(h, { track_style: e.detail.value === 'standard' ? undefined : e.detail.value })}
    ></mc-ui-tile-group>
    ${h.reset?.(['track_style'], t('look-editor.mc-slider-look-editor.track-style'))}
  </div>`;
}

function trackSection(h: LookListHost): TemplateResult {
  const c = h.config;
  const autoOk = c.attribute ? AUTO_ATTRS.has(c.attribute) : isLight(h);
  const style = c.track_style ?? 'standard';
  const mode = c.fill_mode ?? 'solid';
  const th = (SLIDER_LOOK_DEFAULTS.track_thickness as Record<string, number>)[style];
  const vertical = c.direction === 'vertical';
  const own = usableDrawings(c.drawings);
  const fillItems = [
    { value: 'solid', label: t('look-editor.mc-slider-look-editor.solid') },
    { value: 'gradient', label: t('look-editor.mc-slider-look-editor.gradient') },
    { value: 'auto', label: t('look-editor.mc-slider-look-editor.auto'), disabledReason: autoOk ? undefined : t('look-editor.mc-slider-look-editor.auto-works-with-brightness-and-colour') },
  ];
  return section(
    h,
    'fill',
    t('look-editor.mc-slider-look-editor.track-and-fill'),
    `${styleLabel(style)} · ${fillSource(h)}`,
    html`
      ${trackTiles(h, style)}${h.drawing?.('track')}
      <div class="field">
        <div class="field-head"><span class="lbl">${t('look-editor.mc-slider-look-editor.fill')}</span></div>
        ${seg({ role: 'radiogroup', label: t('look-editor.mc-slider-look-editor.fill'), full: true, items: fillItems, value: mode, onChange: (v) => set(h, { fill_mode: v === 'solid' ? undefined : v }) })}
        ${h.reset?.(['fill_mode'], t('look-editor.mc-slider-look-editor.fill'))}
        ${mode === 'auto' && !autoOk ? html`<p class="help" role="status">${t('look-editor.mc-slider-look-editor.auto-works-with-brightness-and-colour')}</p>` : nothing}
        ${mode === 'auto' ? html`<p class="help">${t('look-editor.mc-slider-look-editor.brightness-dark-to-bright-in-the-slider')}</p>` : nothing}
        <p class="help" id="sl-source">${t('look-editor.mc-slider-look-editor.colour-source-source', { source: fillSource(h) })} ${t("look-editor.mc-slider-look-editor.the-light-s-colour-if-that-is-on-or")}</p>
      </div>
      ${mode === 'gradient' ? color(h, 'slider_color_to', t('look-editor.mc-slider-look-editor.end-colour')) : nothing}${h.drawing?.('fill')}${h.reset?.(['drawings'], t('look-editor.mc-slider-look-editor.own-drawings'))}
      <div class="two">
        ${num(h, 'track_thickness', t('look-editor.mc-slider-look-editor.thickness-px'), { placeholder: th, min: 2, max: 96, help: (c.track_thickness ?? th) < 6 ? t('look-editor.mc-slider-look-editor.the-touch-area-stays-at-least-40-px') : undefined })}
        ${num(h, 'track_radius', t('look-editor.mc-slider-look-editor.track-corners-px'), { placeholder: style === 'pill' ? 999 : style === 'big-fill' ? 20 : t('look-editor.mc-slider-look-editor.auto-2'), min: 0, max: 48 })}
      </div>
      ${own?.track
        ? noEffect('track', t('look-editor.mc-slider-look-editor.the-drawing-takes-the-place-of-the-track'))
        : own?.fill && style === 'segmented'
          ? noEffect('segments', t('look-editor.mc-slider-look-editor.the-fill-drawing-takes-the-place-of'))
          : nothing}
      <p class="help">${t("look-editor.mc-slider-look-editor.the-module-s-own-corners-are-in-the")}</p>
      <div class="two">
        ${num(h, 'segments', t('look-editor.mc-slider-look-editor.segments'), { placeholder: t('look-editor.mc-slider-look-editor.auto-2'), min: 2, max: 20, disabled: style !== 'segmented', help: style !== 'segmented' ? t('look-editor.mc-slider-look-editor.used-by-the-segmented-track-style') : undefined })}
        ${num(h, 'segment_gap', t('look-editor.mc-slider-look-editor.gap-px'), { placeholder: SLIDER_LOOK_DEFAULTS.segment_gap, min: 1, max: 8, disabled: style !== 'segmented' })}
      </div>
      ${style === 'glass' ? toggle(h, 'glass_blur', t('look-editor.mc-slider-look-editor.blur-behind'), !!c.glass_blur, { help: t('look-editor.mc-slider-look-editor.blurs-what-is-behind-the-track-off-gives') }) : nothing}
      ${style === 'big-fill'
        ? html`
            ${toggle(h, 'show_icon', t('look-editor.mc-slider-look-editor.entity-icon'), c.show_icon !== false, { write: (v) => ({ show_icon: v ? undefined : false }) })}
            ${c.show_icon !== false ? icon(h, 'icon', t('look-editor.mc-slider-look-editor.icon')) : nothing}
            <div class="field">
              <div class="field-head"><span class="lbl">${t('look-editor.mc-slider-look-editor.icon-position')}</span></div>
              ${seg({
                role: 'radiogroup',
                label: t('look-editor.mc-slider-look-editor.icon-position'),
                full: true,
                items: [
                  { value: 'start', label: t('look-editor.mc-slider-look-editor.start') },
                  { value: 'center', label: t('look-editor.mc-slider-look-editor.centre'), disabledReason: vertical ? undefined : t('look-editor.mc-slider-look-editor.centre-needs-a-vertical-slider') },
                ],
                value: c.icon_position ?? 'start',
                onChange: (v) => set(h, { icon_position: v === 'start' ? undefined : v }),
              })}
              ${h.reset?.(['icon_position'], t('look-editor.mc-slider-look-editor.icon-position'))}
              ${vertical ? nothing : html`<p class="help">${t('look-editor.mc-slider-look-editor.centre-needs-a-vertical-slider')}</p>`}
            </div>
          `
        : nothing}
      ${h.leaveOut?.includes('live') ? nothing : toggle(h, 'live', t('look-editor.mc-slider-look-editor.update-while-dragging'), !!c.live, { help: t('look-editor.mc-slider-look-editor.sends-at-most-4-changes-a-second-the') })}
    `,
  );
}

function thumbSection(h: LookListHost): TemplateResult {
  const c = h.config;
  const thumb = c.thumb ?? 'line';
  const shaped = thumb === 'circle' || thumb === 'pill' || thumb === 'square';
  const size = (SLIDER_LOOK_DEFAULTS.thumb_size as Record<string, number>)[thumb];
  const items = (['line', 'circle', 'pill', 'square', 'none'] as SliderThumb[]).map((v) => ({ value: v, label: thumbLabel(v) }));
  return section(
    h,
    'handle',
    t('look-editor.mc-slider-look-editor.handle'),
    thumbLabel(thumb),
    html`
      ${seg({
        role: 'radiogroup',
        label: t('look-editor.mc-slider-look-editor.handle'),
        full: true,
        items,
        value: thumb,
        onChange: (v) => {
          const { patch, movedValue } = thumbPatch(h.config, v);
          set(h, patch);
          if (movedValue) h.say?.(t('look-editor.mc-slider-look-editor.value-shown-beside-the-slider-because'));
        },
      })}
      ${h.reset?.(['thumb'], t('look-editor.mc-slider-look-editor.handle'))}
      ${noHandle(c) ? html`<p class="help">${t('look-editor.mc-slider-look-editor.the-track-still-moves-and-can-be-used')}</p>` : nothing}
      ${levelUnreadable(c) ? notice({ tone: 'warn', text: t('look-editor.mc-slider-look-editor.with-no-handle-and-no-value-shown-the') }) : nothing}
      ${drawnHandle(c) ? noEffect('handle', t('look-editor.mc-slider-look-editor.the-drawing-takes-the-place-of-the-handle')) : nothing}
      ${h.drawing?.('handle')}
      ${shaped
        ? html`
            ${num(h, 'thumb_size', t('look-editor.mc-slider-look-editor.size-px'), { placeholder: size, min: 4, max: 64, help: (c.thumb_size ?? size) < 24 ? t('look-editor.mc-slider-look-editor.the-touch-area-stays-at-least-40-px') : thumb === 'pill' ? t('look-editor.mc-slider-look-editor.the-long-side-the-short-side-is-0-57') : undefined })}
            <div class="two">
              ${num(h, 'thumb_border', t('look-editor.mc-slider-look-editor.border-px'), { placeholder: 0, min: 0, max: 6 })}
              ${num(h, 'thumb_glow', t('look-editor.mc-slider-look-editor.glow-px'), { placeholder: 0, min: 0, max: 30 })}
            </div>
            ${color(h, 'thumb_border_color', t('look-editor.mc-slider-look-editor.border-colour'))} ${icon(h, 'thumb_icon', t('look-editor.mc-slider-look-editor.icon'))}
          `
        : nothing}
    `,
  );
}

function valueSection(h: LookListHost): TemplateResult {
  const c = h.config;
  const pos = valuePosition(c);
  if (h.state && !noHandle(c)) h.state.refused = false;
  const options = (['beside', 'bubble', 'track', 'hidden'] as ValuePosition[]).map((v) => ({ value: v, label: positionLabel(v) }));
  return section(
    h,
    'value',
    t('look-editor.mc-slider-look-editor.value-display'),
    positionLabel(pos),
    html`
      ${field({
        id: 'sl-where',
        label: t('look-editor.mc-slider-look-editor.where'),
        control: html`<div class="select">
          <select
            class="input"
            id="sl-where"
            aria-describedby="sl-where-help"
            @change=${(e: Event) => {
              const el = e.target as HTMLSelectElement;
              const next = el.value as ValuePosition;
              if (hiddenRefused(h.config, next)) {
                el.value = pos; // the select shows the real state again
                refuse(h, true);
                return;
              }
              set(h, positionPatch(next));
            }}
          >
            ${options.map((o) => html`<option value=${o.value} ?selected=${o.value === pos}>${o.label}</option>`)}
          </select>
          <ha-icon icon="mdi:chevron-down"></ha-icon>
        </div>${h.reset?.(['value_position', 'show_value'], t('look-editor.mc-slider-look-editor.where'))}`,
      })}
      <p class="help" id="sl-where-help">${t('look-editor.mc-slider-look-editor.hidden-is-the-same-as-turning-show-value')} ${t('look-editor.mc-slider-look-editor.touch-screens-have-no-hover-so-the-value')}</p>
      ${(h.state ? h.state.refused : noHandle(c)) ? html`<p class="help error" role="status">${t('look-editor.mc-slider-look-editor.hidden-needs-a-handle')}</p>` : nothing}
      ${toggle(h, 'ticks', t('look-editor.mc-slider-look-editor.ticks'), !!c.ticks)}
      ${c.ticks && !h.leaveOut?.includes('tick_every') ? num(h, 'tick_every', t('look-editor.mc-slider-look-editor.tick-every'), { placeholder: t('look-editor.mc-slider-look-editor.auto-2'), min: 0, max: 100000, step: 0.1 }) : nothing}
      ${toggle(h, 'show_limits', t('look-editor.mc-slider-look-editor.min-and-max-labels'), !!c.show_limits)}
    `,
  );
}

function shapeSection(h: LookListHost): TemplateResult {
  const c = h.config;
  return section(
    h,
    'shape',
    t('look-editor.mc-slider-look-editor.shape'),
    c.track_shape ?? t('look-editor.mc-slider-look-editor.none'),
    html`
      <mc-shape-editor
        .shape=${c.track_shape}
        .options=${c.track_shape_options}
        .label=${t('look-editor.mc-slider-look-editor.slider-shape')}
        .hass=${h.hass}
        .onChange=${(p: { shape?: string; shape_options?: unknown }) => set(h, { track_shape: p.shape === 'none' ? undefined : p.shape, track_shape_options: p.shape_options })}
      ></mc-shape-editor>
      ${h.reset?.(['track_shape', 'track_shape_options'], t('look-editor.mc-slider-look-editor.shape'))}
      <p class="help">${t('look-editor.mc-slider-look-editor.the-track-and-fill-follow-this-shape-the')}</p>
    `,
  );
}

function setStops(h: LookListHost, stops: SliderStop[]): void {
  set(h, { stops: stops.length ? stops : undefined });
}

function stopsSection(h: LookListHost): TemplateResult {
  const c = h.config;
  const stops = readStops(c);
  const { min, max, step } = rangeOf(h);
  const sorted = stops.every((s, i) => i === 0 || stops[i - 1].value <= s.value);
  return section(
    h,
    'stops',
    t('look-editor.mc-slider-look-editor.stops'),
    stops.length ? t('look-editor.mc-slider-look-editor.n-3', { n: stops.length }) : t('look-editor.mc-slider-look-editor.none'),
    html`
      ${toggle(h, 'snap', t('look-editor.mc-slider-look-editor.snap-to-stops'), !!c.snap)}
      ${stops.map((s, i) => {
        const bad = !stopInRange(s, min, max);
        const errId = `sl-stop-${i}-err`;
        return html`<div class="stop" role="group" aria-label=${t('look-editor.mc-slider-look-editor.stop-n', { n: i + 1 })}>
          <div class="field">
            <div class="field-head"><label for="sl-stop-${i}-v">${t('look-editor.mc-slider-look-editor.value')}</label></div>
            <input
              class="input"
              id="sl-stop-${i}-v"
              type="number"
              step="any"
              aria-invalid=${bad ? 'true' : 'false'}
              aria-describedby=${bad ? errId : nothing}
              .value=${Number.isFinite(s.value) ? String(s.value) : ''}
              @change=${(e: Event) => {
                const n = Number((e.target as HTMLInputElement).value);
                if (Number.isFinite(n)) setStops(h, stops.map((x, j) => (j === i ? { ...x, value: n } : x)));
              }}
            />
          </div>
          <div class="field">
            <div class="field-head"><label for="sl-stop-${i}-l">${t('look-editor.mc-slider-look-editor.label')}</label></div>
            <input
              class="input"
              id="sl-stop-${i}-l"
              type="text"
              .value=${s.label ?? ''}
              @change=${(e: Event) => {
                const label = (e.target as HTMLInputElement).value;
                setStops(h, stops.map((x, j) => (j === i ? { value: x.value, ...(label ? { label } : {}) } : x)));
              }}
            />
          </div>
          <button type="button" class="icon-btn" aria-label=${t('look-editor.mc-slider-look-editor.delete-stop-n', { n: i + 1 })} @click=${() => setStops(h, stops.filter((_x, j) => j !== i))}>
            <ha-icon icon="mdi:delete-outline"></ha-icon>
          </button>
          ${bad ? html`<p class="help error stop-err" id=${errId} role="alert">${t('look-editor.mc-slider-look-editor.stop-outside-the-range')}</p>` : nothing}
        </div>`;
      })}
      ${stops.length ? html`<p class="help">${t('look-editor.mc-slider-look-editor.n-characters-of-each-label-show-on-the', { n: STOP_LABEL_CHARS })}</p><p class="help">${t('look-editor.mc-slider-look-editor.jinja-templates-work-in-each-label-field', { example: '{{ states(entity) }}' })}</p>` : nothing}
      <div class="inline">
        <button type="button" class="btn btn-secondary btn-sm" ?disabled=${stops.length >= MAX_STOPS} @click=${() => setStops(h, [...stops, { value: nextStopValue(stops, min, max, step) }])}>${t('look-editor.mc-slider-look-editor.add-stop')}</button>
        <button type="button" class="btn btn-secondary btn-sm" ?disabled=${sorted} @click=${() => setStops(h, sortStops(stops))}>${t('look-editor.mc-slider-look-editor.sort-by-value')}</button>
      </div>
      <div class="field">
        <div class="field-head"><label for="sl-evenly">${t('look-editor.mc-slider-look-editor.add-evenly')}</label></div>
        <div class="inline">
          <input class="input" id="sl-evenly" type="number" min="2" max=${MAX_STOPS} step="1" aria-describedby="sl-evenly-help" .value=${String(h.state?.evenly ?? EVENLY)} @input=${(e: Event) => {
            if (!h.state) return;
            h.state.evenly = evenlyOf(e.target as HTMLInputElement);
            h.state.update();
          }} />
          <button type="button" class="btn btn-secondary btn-sm" @click=${(e: Event) => setStops(h, evenStops(min, max, evenlyOf((e.currentTarget as HTMLElement).previousElementSibling as HTMLInputElement)))}>${t('look-editor.mc-slider-look-editor.apply')}</button>
        </div>
        <p class="help" id="sl-evenly-help">${t('look-editor.mc-slider-look-editor.replaces-the-stops-with-this-many-spread', { min, max })}</p>
      </div>
      ${h.reset?.(['stops'], t('look-editor.mc-slider-look-editor.stops'))}
      ${stops.length >= MAX_STOPS ? html`<p class="help">${t('look-editor.mc-slider-look-editor.n-stops-is-the-most', { n: MAX_STOPS })}</p>` : nothing}
    `,
  );
}

/** The entries the list can show, each with an id. An entry the slider cannot play stays, so it can be changed or deleted. */
const animationsOf = (c: SliderModuleConfig): SliderAnimation[] =>
  withEntryIds((Array.isArray(c.slider_animations) ? c.slider_animations : []).filter((x) => typeof (x as SliderAnimation | null)?.preset === 'string'));

function animationsSection(h: LookListHost): TemplateResult {
  const list = animationsOf(h.config);
  const count = list.length;
  return section(
    h,
    'animations',
    t('look-editor.mc-slider-look-editor.background-animations'),
    count ? t('look-editor.mc-slider-look-editor.n-animations', { n: count }) : t('look-editor.mc-slider-look-editor.none'),
    html`
      <mc-animation-list
        .animations=${list}
        .groups=${['Backgrounds']}
        .targets=${[
          { value: 'track', label: t('look-editor.mc-slider-look-editor.track') },
          { value: 'fill', label: t('look-editor.mc-slider-look-editor.fill') },
        ]}
        .max=${SLIDER_ANIMATIONS_MAX}
        .maxState=${MAX_TEXT_CHARS}
        .noTriggerEntity=${!!h.leaveOut?.includes('trigger_entity')}
        .hass=${h.hass}
        .defaultEntity=${entityOf(h) ?? ''}
        .allowEntityColor=${true}
        .entityColor=${entityStateColor(stateOf(h)) ?? 'currentColor'}
        .onChange=${(next: AnimationConfig[]) => set(h, { slider_animations: next.length ? next : undefined })}
      ></mc-animation-list>
      ${h.reset?.(['slider_animations'], t('look-editor.mc-slider-look-editor.background-animations'))}
      ${count ? html`<p class="help">${t('look-editor.mc-slider-look-editor.animation-colours')}</p>` : nothing}
      ${count >= SLIDER_ANIMATIONS_MAX ? html`<p class="help">${t('look-editor.mc-slider-look-editor.n-animations-is-the-most', { n: SLIDER_ANIMATIONS_MAX })}</p>` : nothing}
    `,
  );
}

function presets(h: LookListHost): TemplateResult {
  const status = lookStatus(h.config);
  return html`<div data-section="presets">
    <mc-ui-chip-group
      .label=${t('look-editor.mc-slider-look-editor.presets')}
      .items=${SLIDER_PRESETS.map((p) => ({ value: p.id, label: t(p.label), description: t(p.description), preview: p.preview }))}
      .value=${status.kind === 'preset' ? status.id : undefined}
      @mc-pick=${(e: CustomEvent<{ value: SliderPresetId }>) => pickPreset(h, e.detail.value)}
    ></mc-ui-chip-group>
  </div>`;
}

const FOLDS: [LookListFold, (h: LookListHost) => TemplateResult][] = [
  ['fill', trackSection], ['handle', thumbSection], ['value', valueSection], ['shape', shapeSection], ['stops', stopsSection], ['animations', animationsSection],
];

/**
 * The settings of a slider look. The caller renders again with the new config after change(). Show one list per shadow
 * root: the ids of its fields are fixed.
 */
export function renderLookList(h: LookListHost): TemplateResult {
  return html`${h.sections.includes('presets') ? presets(h) : nothing} ${h.notices ?? nothing}
    ${FOLDS.map(([name, draw]) => (h.sections.includes(name) ? draw(h) : nothing))}`;
}
