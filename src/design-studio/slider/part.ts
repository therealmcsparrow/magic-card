import { html, nothing, type TemplateResult } from 'lit';
import type { SliderPresetId } from '../../contracts/look-editor';
import type { SavedSlider } from '../../contracts/mcu-library';
import type { DrawingPart } from '../../contracts/slider-drawings';
import { resolveAnimations } from '../../anim-studio/resolve';
import { pickColour, shownColour } from '../../editor/entity-colour-field';
import { t as look } from '../../look-editor/i18n';
import { applyPreset, changedCount, patchTo, resetLook } from '../../look-editor/slider/logic';
import { lookListStyles, renderLookList, type LookListFold, type LookListSection, type LookListState } from '../../look-editor/slider/look-list';
import { SLIDER_PRESETS } from '../../look-editor/slider/presets';
import { applySaved, refusedDrawings, toSaved } from '../../look-editor/slider/saved';
import { provideAnimChunk as provideToParts } from '../../parts/effects';
import { provideAnimChunk } from '../../slider-look/animations';
import { resolveLook } from '../../slider-look/resolve';
import { hasSliderLook } from '../../contracts/slider-look.needs';
import type { PartName } from '../../contracts/parts';
import { PartPanel, partPanelStyles, type Undrawn, type PartGroups, BOX, SURFACE } from '../common/part-panel';
import type { SliderModuleConfig } from '../../types';
import { seg } from '../../ui-kit/templates/choice';
import { field } from '../../ui-kit/templates/field';
import { notice } from '../../ui-kit/templates/status';
import { buildCustom } from '../../utils/shape-custom';
import { useCustomBuilder } from '../../utils/shape-custom-loader';
import { t } from '../i18n';
import { isContinuous, type Bag, type DesignConfig, type StudioHost, type StudioPart } from '../plugin';
import { LIMIT_KEYS, limitFields, startFields, type Start } from './limits';
import { DRAWING_NAMES, DrawingFields, drawingFieldStyles } from './drawing-field';
import { SLIDER_PREVIEW_TAG, SliderPreview, TEST_ENTITY, testHass } from './preview';

// The slider in the design studio: its look, drawings and presets, on a light that does not exist.

// the preview draws a custom track shape at once: the builder of those outlines is part of this file
useCustomBuilder(buildCustom);
// and so are the animations in the track and the fill, whose keyframes are in the styles of the preview
const animChunk = { module: () => ({ resolveAnimations }), load: async () => true, whenReady: (cb: () => void) => cb() };
provideAnimChunk(animChunk);
provideToParts(animChunk);
if (!customElements.get(SLIDER_PREVIEW_TAG)) customElements.define(SLIDER_PREVIEW_TAG, SliderPreview);

const EMPTY = { type: 'slider' } as SliderModuleConfig;

/** The one field that differs between two lists of animations or ranges when it is typed or dragged, as a name for the history. */
function typedField(list: 'slider_animations' | 'severity', before: unknown, after: unknown): string {
  if (!Array.isArray(before) || !Array.isArray(after) || before.length !== after.length) return '';
  const changed = after.flatMap((a: Bag, i) => {
    const b = before[i] as Bag;
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => ({ name: `${list}.${i}.${k}`, key: k, value: a[k] }));
  });
  const [one] = changed;
  return changed.length === 1 && (isContinuous(one.key, one.value) || /^(?:duration|delay|state|from)$/.test(one.key)) ? one.name : '';
}

/** The settings and drawings in each section, for Modified only. */
const KEYS: Record<Exclude<LookListSection, 'stops' | 'presets'> | 'colours', readonly string[]> = {
  colours: ['slider_color', 'track_color', 'use_entity_color'],
  fill: ['track_style', 'track_thickness', 'track_radius', 'segments', 'segment_gap', 'glass_blur', 'fill_mode', 'slider_color_to', 'show_icon', 'icon', 'icon_position'],
  handle: ['thumb', 'thumb_size', 'thumb_border', 'thumb_border_color', 'thumb_glow', 'thumb_icon'],
  value: ['value_position', 'show_value', 'ticks', 'show_limits'],
  shape: ['track_shape', 'track_shape_options'],
  animations: ['slider_animations'],
};
const PARTS: Partial<Record<string, readonly DrawingPart[]>> = { fill: ['track', 'fill'], handle: ['handle'] };

/** The names of the settings that can be left out of a saved slider. */
function settingName(path: string): string {
  if (path.endsWith('.trigger_entity')) return t('design-studio.slider.play-entity');
  switch (path.split('.')[0]) {
    case 'range':
      return t('design-studio.slider.two-handles');
    case 'range_gap':
      return t('design-studio.slider.least-distance');
    case 'min':
      return t('design-studio.slider.minimum');
    case 'max':
      return t('design-studio.slider.maximum');
    case 'step':
      return t('design-studio.slider.step');
    case 'severity':
    case 'range_style':
      return t('design-studio.slider.values-and-ranges');
    case 'slider_color':
      return look('look-editor.mc-slider-look-editor.slider-colour');
    case 'slider_color_to':
      return look('look-editor.mc-slider-look-editor.end-colour');
    case 'track_color':
      return t('design-studio.slider.track-colour');
    case 'thumb_border_color':
      return look('look-editor.mc-slider-look-editor.border-colour');
    case 'icon':
      return look('look-editor.mc-slider-look-editor.icon');
    case 'thumb_icon':
      return t('design-studio.slider.handle-icon');
    case 'track_shape':
    case 'track_shape_options':
      return look('look-editor.mc-slider-look-editor.shape');
    case 'slider_animations':
      return look('look-editor.mc-slider-look-editor.background-animations');
    default:
      return path;
  }
}

const GROUPS: PartGroups = { track: SURFACE, fill: SURFACE, handle: SURFACE, value: BOX, icon: BOX, ticks: BOX };

/** The parts that the look of a slider leaves out. */
function undrawn(name: PartName, c: Bag): Undrawn | undefined {
  const config = c as unknown as SliderModuleConfig;
  const look = resolveLook(config);
  const plain = !hasSliderLook(config);
  if ((name === 'handle_high' || name === 'value_high') && !config.range) return { why: t('design-studio.slider.needs-two-handles'), patch: { range: true } };
  switch (name) {
    case 'handle':
    case 'handle_high':
      return !config.drawings?.handle && (plain || look.thumb === 'none') ? { why: t('design-studio.parts.no-handle'), patch: { thumb: 'circle' } } : undefined;
    case 'value':
    case 'value_high':
      return (plain ? config.show_value === false : look.position === 'hidden') ? { why: t('design-studio.parts.value-is-off'), patch: { show_value: undefined, value_position: undefined } } : undefined;
    case 'icon':
      return plain || !look.showIcon ? { why: t('design-studio.parts.icon-is-off'), patch: { show_icon: true } } : undefined;
    case 'ticks':
      return look.ticks || look.limits ? undefined : { why: t('design-studio.parts.no-ticks'), patch: { ticks: true } };
    default:
      return undefined;
  }
}

class SliderPart implements StudioPart {
  readonly empty = EMPTY as unknown as DesignConfig;
  private _vertical = false;
  /** The parts whose stored drawing cannot be used: a save goes without it. */
  private _refused: DrawingPart[] = [];
  private _open = new Set<LookListFold>(['fill']);
  private readonly _listState: LookListState = { update: () => this._host.update() };
  private readonly _drawings: DrawingFields;
  private readonly _panel: PartPanel;

  constructor(private readonly _host: StudioHost) {
    this._panel = new PartPanel(_host, 'slider', undrawn, GROUPS);
    this._drawings = new DrawingFields(_host.element, {
      drawings: () => this._config.drawings,
      setDrawings: (drawings) => _host.change({ drawings }),
      pickImage: () => (_host.backend?.pickImage ? () => _host.backend!.pickImage!() : undefined),
    });
  }

  private get _config(): SliderModuleConfig {
    return this._panel.config() as unknown as SliderModuleConfig;
  }

  get name(): string {
    return t('design-studio.slider.name');
  }

  get about(): string {
    return this._panel.about(t('design-studio.slider.about-the-preview'));
  }

  open(item: SavedSlider | undefined): DesignConfig {
    this._refused = refusedDrawings(item);
    return this._panel.open((item ? applySaved(EMPTY, item) : EMPTY) as unknown as DesignConfig);
  }

  stored(item: SavedSlider): void {
    this._refused = refusedDrawings(item);
  }

  toInput(config: DesignConfig, name: string, dropped: string[]): ReturnType<typeof toSaved> {
    return toSaved(config as unknown as SliderModuleConfig, name, dropped);
  }

  reset(): void {
    this._drawings.reset();
    this._panel.reset();
  }

  field(patch: Bag, config: DesignConfig): string {
    const keys = Object.keys(patch);
    const [key] = keys;
    if (keys.length !== 1 || this._panel.dragged) return '';
    if (key === 'parts' || key === 'layers') return this._panel.field(patch, config);
    if (key === 'slider_animations' || key === 'severity') return typedField(key, config[key], patch[key]);
    return isContinuous(key, patch[key]) ? key : '';
  }

  settingName(path: string): string {
    return this._panel.settingName(path) ?? settingName(path);
  }

  /** A starting design takes the place of the look and of the ranges and limits; the colours stay. */
  private _pickStart(start: Start): void {
    const next: Bag = { ...resetLook(this._config) };
    for (const k of LIMIT_KEYS) delete next[k];
    this._replace(JSON.parse(JSON.stringify({ ...next, ...start.values })) as SliderModuleConfig, look('look-editor.mc-slider-look-editor.name-look-applied-count', { name: start.label(), count: Object.keys(start.values).length }));
  }

  private _replace(config: SliderModuleConfig, text: string): void {
    this._host.replace(config as unknown as DesignConfig, text);
  }

  private _pickPreset(id: SliderPresetId): void {
    const c = this._config;
    const next = applyPreset(c, id);
    const name = look(SLIDER_PRESETS.find((p) => p.id === id)!.label);
    if (!Object.keys(patchTo(c, next)).length) return this._host.say(look('look-editor.mc-slider-look-editor.name-look-is-already-applied', { name }));
    this._replace(next, look('look-editor.mc-slider-look-editor.name-look-applied-count', { name, count: changedCount(c, next) }));
  }

  notices(): TemplateResult {
    const own = Object.values(this._config.drawings ?? {}).some((d) => d.colour !== 'slider');
    const refused = this._refused.filter((part) => !this._config.drawings?.[part]);
    return html`${refused.length
      ? html`<div data-role="refused">
          ${refused.map((part) =>
            notice({ tone: 'warn', text: [DRAWING_NAMES[part](), `${look('look-editor.own-drawings.this-drawing-cannot-be-shown')} ${t('design-studio.slider.saving-removes-this-drawing')}`] }),
          )}
        </div>`
      : nothing}
    ${own ? html`<div data-role="contrast">${notice({ tone: 'info', text: t('design-studio.slider.contrast-is-not-checked') })}</div>` : nothing}`;
  }

  switches(): TemplateResult {
    return html`${this._panel.modeSwitch()}<div data-role="direction">
      ${seg({
        role: 'radiogroup',
        label: t('design-studio.slider.direction'),
        items: [
          { value: 'horizontal', label: t('design-studio.slider.horizontal') },
          { value: 'vertical', label: t('design-studio.slider.vertical') },
        ],
        value: this._vertical ? 'vertical' : 'horizontal',
        onChange: (v) => {
          this._vertical = v === 'vertical';
          this._host.update();
        },
      })}
    </div>`;
  }

  preview(): TemplateResult {
    return html`<mc-design-slider-preview .config=${this._config} .hass=${this._host.hass} .dark=${this._host.dark} .vertical=${this._vertical}
      .edit=${this._panel.editing}
      .selected=${this._panel.selected}
      @mc-part-select=${this._panel.onSelect}
      @mc-part-edit=${this._panel.onEdit}
    ></mc-design-slider-preview>`;
  }

  private _colour(key: 'slider_color' | 'track_color', label: string): TemplateResult {
    const c = this._config;
    // the made-up light stands for the entity of the card that uses the slider
    const shown = shownColour({ ...c, entity: TEST_ENTITY } as SliderModuleConfig, key);
    const write = (value: string | undefined): void => this._host.change(patchTo(c, pickColour(c, key, value, false, TEST_ENTITY)));
    const light = testHass(this._host.hass, 60).states[TEST_ENTITY];
    return field({
      id: `sl-${key}`,
      label,
      onReset: shown === undefined ? undefined : () => write(undefined),
      resetLabel: look('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() }),
      control: html`<mc-color-picker
        id=${`sl-${key}`}
        .value=${shown ?? ''}
        .label=${label}
        .allowEntity=${true}
        .allowAttribute=${true}
        .entityColor=${'rgb(255, 170, 60)'}
        .entityAttributes=${light.attributes}
        @value-changed=${(e: CustomEvent<{ value: string }>) => write(e.detail.value || undefined)}
      ></mc-color-picker>`,
    });
  }

  private _shows(section: keyof typeof KEYS): boolean {
    const c = this._config as unknown as Bag;
    return !this._host.modifiedOnly || KEYS[section].some((k) => c[k] !== undefined) || !!PARTS[section]?.some((p) => this._config.drawings?.[p]);
  }

  get menu(): PartPanel['menu'] {
    return this._panel.menu;
  }

  drawer(): TemplateResult {
    return this._panel.drawer(() => this._settings());
  }

  private _settings(): TemplateResult {
    const all = !this._host.modifiedOnly;
    const sections = (['fill', 'handle', 'value', 'shape', 'animations'] as const).filter((s) => this._shows(s));
    const colours = this._shows('colours');
    const limits = all || LIMIT_KEYS.some((k) => this._config[k] !== undefined);
    return html`
      ${colours
        ? html`<section class="colours" data-section="colours" aria-labelledby="sb-colours">
            <h2 id="sb-colours">${t('design-studio.studio.colours')}</h2>
            ${this._colour('slider_color', look('look-editor.mc-slider-look-editor.slider-colour'))}
            ${this._colour('track_color', t('design-studio.slider.track-colour'))}
          </section>`
        : nothing}
      ${all ? startFields((start) => this._pickStart(start)) : nothing}
      <div class="look">
        ${renderLookList({
          config: this._config,
          change: (patch) => this._host.change(patch),
          sections: all ? ['presets', ...sections] : sections,
          drawing: (part) => this._drawings.render(part),
          hass: testHass(this._host.hass, 60),
          entity: TEST_ENTITY,
          leaveOut: ['live', 'tick_every', 'trigger_entity'],
          pickPreset: (id) => this._pickPreset(id),
          notices: all
            ? html`<div>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  data-role="empty"
                  aria-disabled=${Object.keys(this._config).length > 1 ? nothing : 'true'}
                  @click=${() => Object.keys(this._config).length > 1 && this._replace(EMPTY, t('design-studio.studio.all-settings-cleared'))}
                >
                  ${t('design-studio.studio.start-empty')}
                </button>
              </div>`
            : nothing,
          isOpen: (s) => this._open.has(s),
          onToggle: (s, open) => {
            if (open) this._open.add(s);
            else this._open.delete(s);
            this._host.update();
          },
          say: (text) => this._host.say(text),
          state: this._listState,
        })}
      </div>
      ${limits ? limitFields(this._config, (patch) => this._host.change(patch)) : nothing}
      ${!all && !this._panel.used && !limits && !colours && !sections.length ? html`<p class="help" role="status">${look('look-editor.element.none-modified')}</p>` : nothing}`;
  }
}

export const styles = [lookListStyles, drawingFieldStyles, partPanelStyles];
export const create = (host: StudioHost): StudioPart => new SliderPart(host) as unknown as StudioPart;

declare global {
  interface HTMLElementTagNameMap {
    'mc-design-slider-preview': SliderPreview;
  }
}
