import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { ENTITY_PAINT_KEYS } from '../../contracts/entity-colour';
import { hasSliderLook } from '../../contracts/slider-look.needs';
import { animationStyles } from '../../css/animations';
import { controlsViewStyles } from '../../css/controls-styles';
import { mcVariables } from '../../css/tokens';
import { withRenderContext, type RenderContext } from '../../services/render-context';
import { sliderLookView } from '../../slider-look/view';
import type { HomeAssistant, SliderModuleConfig } from '../../types';
import { entityPaint, paintKeys } from '../../utils/entity-color';
import { formatControlValue, numericControl } from '../../utils/entity-control';
import { safeColor } from '../../utils/safe-css';
import { renderTrack } from '../../utils/slider-track';
import { t } from '../i18n';

// The slider as a card draws it, on a light that does not exist: moving it only changes the test value kept here.

export const SLIDER_PREVIEW_TAG = 'mc-design-slider-preview';
/** The made-up light. A light, because it has a colour the slider can follow. */
export const TEST_ENTITY = 'light.magic_card_design_studio';
const START_PCT = 60;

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

export class SliderPreview extends LitElement {
  static styles = [
    mcVariables,
    controlsViewStyles,
    animationStyles,
    css`
      /* the colours a Home Assistant without a theme of its own gives a card */
      :host {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        min-inline-size: 0;
        padding: 24px 16px;
        border-radius: 12px;
        border: 1px solid var(--divider-color);
        color-scheme: light;
        color: var(--primary-text-color);
        background: var(--card-background-color);
        --primary-color: #03a9f4;
        --card-background-color: #ffffff;
        --ha-card-background: #ffffff;
        --primary-background-color: #fafafa;
        --secondary-background-color: #e5e5e5;
        --primary-text-color: #212121;
        --secondary-text-color: #5f6368;
        --text-primary-color: #ffffff;
        --divider-color: rgba(0, 0, 0, 0.12);
        --error-color: #db4437;
      }
      :host([dark]) {
        color-scheme: dark;
        --card-background-color: #1c1c1c;
        --ha-card-background: #1c1c1c;
        --primary-background-color: #111111;
        --secondary-background-color: #202020;
        --primary-text-color: #e1e1e1;
        --secondary-text-color: #9b9b9b;
        --divider-color: rgba(225, 225, 225, 0.12);
      }
      .slot {
        box-sizing: border-box;
        inline-size: 100%;
        max-inline-size: 420px;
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

  @state() private _pct = START_PCT;
  private readonly _context: RenderContext = {
    template: () => ({}) as ReturnType<RenderContext['template']>,
    requestUpdate: () => this.requestUpdate(),
    instance: 'design-studio',
  } as RenderContext;

  /** The plain slider, for a config without a look. */
  private _plain(c: SliderModuleConfig, hass: HomeAssistant): TemplateResult {
    const light = hass.states[TEST_ENTITY];
    const ctrl = numericControl(hass, light, undefined, {});
    const text = formatControlValue(hass, ctrl, this._pct, c);
    const track = safeColor(c.track_color);
    return html`<div class="mc-module mc-slider mc-slider-container mc-slider-container--${this.vertical ? 'vertical' : 'horizontal'}">
      ${renderTrack({
        value: this._pct,
        min: 0,
        max: 100,
        step: 1,
        vertical: this.vertical,
        label: t('design-studio.preview.test-light'),
        valueText: text,
        style: `--mc-slider-color: ${safeColor(c.slider_color) || 'var(--primary-color)'};${track ? ` --mc-slider-background: ${track};` : ''}`,
        onCommit: (v) => (this._pct = v),
      })}
      ${c.show_value !== false ? html`<span class="mc-slider-value">${text}</span>` : nothing}
    </div>`;
  }

  protected render(): TemplateResult {
    const hass = testHass(this.hass, this._pct, (pct) => (this._pct = pct));
    const config = { ...this.config, id: 'design-studio', type: 'slider', entity: TEST_ENTITY, direction: this.vertical ? 'vertical' : 'horizontal' } as SliderModuleConfig;
    const c = paintKeys(config, ENTITY_PAINT_KEYS, (v) => entityPaint(v, hass.states[TEST_ENTITY]));
    return html`<div class="slot">${withRenderContext(this._context, () => (hasSliderLook(config) ? sliderLookView.renderPreview(c, hass) : this._plain(c, hass)))}</div>`;
  }
}
