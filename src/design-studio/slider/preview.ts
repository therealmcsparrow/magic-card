import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { ENTITY_PAINT_KEYS } from '../../contracts/entity-colour';
import { hasSliderLook } from '../../contracts/slider-look.needs';
import { animationStyles } from '../../css/animations';
import { controlsViewStyles } from '../../css/controls-styles';
import { mcVariables } from '../../css/tokens';
import { Parts, styles as partsStyles } from '../../parts';
import { withRenderContext, type RenderContext } from '../../services/render-context';
import { sliderLookView } from '../../slider-look/view';
import type { HomeAssistant, SliderModuleConfig } from '../../types';
import { entityPaint, paintKeys } from '../../utils/entity-color';
import { formatControlValue, numericControl } from '../../utils/entity-control';
import { safeColor } from '../../utils/safe-css';
import { renderTrack } from '../../utils/slider-track';
import { previewTheme } from '../common/preview-theme';
import { forced } from '../common/state-preview';
import { PartSelection, selectionStyles, type PartTarget } from '../common/selection';
import { t } from '../i18n';

// The slider as a card draws it, on a light that does not exist: moving it only changes the test value kept here.

export const SLIDER_PREVIEW_TAG = 'mc-design-slider-preview';
/** The made-up light. A light, because it has a colour the slider can follow. */
export const TEST_ENTITY = 'light.magic_card_design_studio';
/** The made-up numbers: what a slider with its own scale or with two handles is tested on. */
export const TEST_NUMBERS = ['input_number.magic_card_design_studio', 'input_number.magic_card_design_studio_high'] as const;
const START_PCT = 60;
/** Where the made-up numbers start, as parts of the scale. */
const START_AT: [number, number] = [0.3, 0.7];

type ServiceData = { brightness_pct?: number };

/** A Home Assistant with only the made-up light. `set` gets the new value in percent; nothing else is ever sent. */
export function testHass(real: unknown, pct: number, set: (pct: number) => void = () => undefined): HomeAssistant {
  const { language, locale } = (real ?? {}) as { language?: unknown; locale?: unknown };
  const on = pct > 0;
  return {
    language,
    locale,
    states: {
      [TEST_ENTITY]: {
        entity_id: TEST_ENTITY,
        state: on ? 'on' : 'off',
        attributes: {
          friendly_name: t('design-studio.preview.test-light'),
          supported_color_modes: ['rgb'],
          color_mode: on ? 'rgb' : undefined,
          brightness: on ? Math.round((pct / 100) * 255) : undefined,
          rgb_color: on ? [255, 170, 60] : undefined,
        },
      },
    },
    callService: async (_domain: string, service: string, data?: ServiceData) => set(service === 'turn_off' ? 0 : (data?.brightness_pct ?? pct)),
  } as unknown as HomeAssistant;
}

interface Scale {
  min: number;
  max: number;
  step: number;
}

/** A Home Assistant with two made-up numbers. `set` gets the number that changed; nothing else is ever sent. */
function numberHass(real: unknown, values: readonly number[], scale: Scale, set: (index: number, value: number) => void = () => undefined): HomeAssistant {
  const { language, locale } = (real ?? {}) as { language?: unknown; locale?: unknown };
  return {
    language,
    locale,
    states: Object.fromEntries(
      TEST_NUMBERS.map((id, i) => [id, { entity_id: id, state: String(values[i]), attributes: { friendly_name: t('design-studio.slider.test-number'), ...scale } }]),
    ),
    callService: async (_domain: string, _service: string, data?: { entity_id?: string; value?: number }) => set(data?.entity_id === TEST_NUMBERS[1] ? 1 : 0, Number(data?.value)),
  } as unknown as HomeAssistant;
}

export class SliderPreview extends LitElement {
  static styles = [
    mcVariables,
    controlsViewStyles,
    animationStyles,
    partsStyles,
    previewTheme,
    selectionStyles,
    css`
      /* room for the handles below the frame */
      :host {
        margin-block-end: 16px;
      }
      .slot {
        position: relative;
        box-sizing: border-box;
        inline-size: 100%;
        max-inline-size: 420px;
        min-inline-size: 0;
        display: grid;
        justify-items: center;
      }
      .mc-module-wrapper {
        inline-size: 100%;
        min-inline-size: 0;
        display: grid;
        justify-items: center;
      }
      .mc-slider-container {
        display: flex;
        align-items: center;
        gap: var(--mc-gap-sm);
        width: 100%;
      }
      .mc-slider-container > .mc-tile-slider {
        border-radius: var(--mc-slider-radius);
      }
      .mc-slider-container--vertical {
        flex-direction: column;
        width: auto;
        height: var(--mc-slider-vertical-height);
      }
      .mc-slider-container--horizontal {
        flex-direction: row;
        width: 100%;
      }
      .mc-tile-slider:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
      }
    `,
  ];

  @property({ attribute: false }) config: SliderModuleConfig = { type: 'slider' } as SliderModuleConfig;
  /** Only its language and number format are read. */
  @property({ attribute: false }) hass?: unknown;
  @property({ type: Boolean, reflect: true }) dark = false;
  @property({ type: Boolean }) vertical = false;
  /** Parts and own layers can be picked, moved, sized and turned; the slider then takes no pointer. */
  @property({ type: Boolean, reflect: true }) edit = false;
  @property({ attribute: false }) selected?: PartTarget;

  @state() private _pct = START_PCT;
  /** The made-up numbers as parts of the scale, so that they stay on it when the scale changes. */
  @state() private _at = START_AT;
  private readonly _parts = new Parts(() => this.requestUpdate());
  private readonly _context: RenderContext = {
    template: () => ({}) as ReturnType<RenderContext['template']>,
    requestUpdate: () => this.requestUpdate(),
    instance: 'design-studio',
  } as RenderContext;
  private readonly _selection = new PartSelection(this, {
    type: 'slider',
    slot: () => this.renderRoot?.querySelector<HTMLElement>('.slot') ?? null,
    root: () => this.renderRoot?.querySelector<HTMLElement>('.slot'),
    module: () => ({ ...this.config, direction: this.vertical ? 'vertical' : 'horizontal' }),
    hass: () => this._shownHass(),
  });

  /** A design with its own scale or two handles is tested on numbers, any other on a light. */
  private get _numbers(): boolean {
    const { range, min, max, step } = this.config;
    return range === true || min !== undefined || max !== undefined || step !== undefined;
  }

  private _testHass(): HomeAssistant {
    if (!this._numbers) return testHass(this.hass, this._pct, (pct) => (this._pct = pct));
    const min = this.config.min ?? 0;
    const max = Math.max(min, this.config.max ?? 100);
    const step = this.config.step ?? 1;
    const values = this._at.map((f) => Math.round((min + Math.round((f * (max - min)) / step) * step) * 1000) / 1000);
    return numberHass(this.hass, values, { min, max, step }, (i, v) => {
      const next: [number, number] = [...this._at];
      next[i] = max > min ? (v - min) / (max - min) : 0;
      this._at = next;
    });
  }

  /** The test values, in the state of the rule that is being edited. */
  private _shownHass(): HomeAssistant {
    return forced(this._testHass(), this._numbers ? TEST_NUMBERS[0] : TEST_ENTITY, this.selected?.show);
  }

  /** The plain slider, for a config without a look. */
  private _plain(c: SliderModuleConfig, hass: HomeAssistant): TemplateResult {
    const ctrl = numericControl(hass, hass.states[c.entity!], undefined, c);
    const value = this._numbers ? Number(hass.states[TEST_NUMBERS[0]].state) : this._pct;
    const text = formatControlValue(hass, ctrl, value, c);
    const track = safeColor(c.track_color);
    return html`<div class="mc-module mc-slider mc-slider-container mc-slider-container--${this.vertical ? 'vertical' : 'horizontal'}">
      ${renderTrack({
        value,
        min: ctrl.min,
        max: ctrl.max,
        step: ctrl.step,
        vertical: this.vertical,
        label: t('design-studio.preview.test-light'),
        valueText: text,
        style: `--mc-slider-color: ${safeColor(c.slider_color) || 'var(--primary-color)'};${track ? ` --mc-slider-background: ${track};` : ''}`,
        onCommit: (v) => (this._numbers ? (this._at = [(v - ctrl.min) / (ctrl.max - ctrl.min || 1), this._at[1]]) : (this._pct = v)),
      })}
      ${c.show_value !== false ? html`<span class="mc-slider-value">${text}</span>` : nothing}
    </div>`;
  }

  protected render(): TemplateResult {
    const hass = this._shownHass();
    const entity = this._numbers ? TEST_NUMBERS[0] : TEST_ENTITY;
    const config = { ...this.config, id: 'design-studio', type: 'slider', entity, entity_high: this.config.range ? TEST_NUMBERS[1] : undefined, direction: this.vertical ? 'vertical' : 'horizontal' } as SliderModuleConfig;
    const c = paintKeys(config, ENTITY_PAINT_KEYS, (v) => entityPaint(v, hass.states[entity]));
    const parts = withRenderContext(this._context, () => this._parts.view(c, 'r', hass));
    return html`<div class="slot">
      <div class="mc-module-wrapper" data-mc-parts=${parts?.mark ?? nothing}>
        ${withRenderContext(this._context, () => (hasSliderLook(config) ? sliderLookView.renderPreview(c, hass) : this._plain(c, hass)))}${parts?.content ?? nothing}
      </div>
      ${this._selection.render()}
    </div>`;
  }
}
