import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { HomeAssistant } from '../../types';
import type { PartsModule } from '../../contracts/parts';
import { previewTheme } from './preview-theme';
import { PartSelection, selectionStyles, type PartTarget } from './selection';
import { forced } from './state-preview';

// One module on a real magic-card, with a Home Assistant that holds only a made-up entity.

export type CardElement = HTMLElement & { setConfig(c: unknown): void; hass?: unknown; updateComplete?: Promise<unknown> };
type State = { state: string; attributes: Record<string, unknown> };

/** A Home Assistant with one entity and the language of the real one. Nothing is ever sent; `call` hears of a service call. */
export function previewHass(real: unknown, id: string, entity: State, call: (service: string) => Promise<void> = async () => undefined): HomeAssistant {
  const { language, locale } = (real ?? {}) as { language?: string; locale?: { language?: string } };
  return {
    language: language ?? 'en',
    locale: locale ?? { language: language ?? 'en', number_format: 'language', time_format: 'language' },
    entities: {},
    themes: { themes: {}, darkMode: false },
    states: { [id]: { entity_id: id, last_changed: '', last_updated: '', ...entity } },
    callWS: async () => ({}),
    callService: async (_domain: string, service: string) => call(service),
  } as unknown as HomeAssistant;
}

export class CardPreview extends LitElement {
  static styles = [
    previewTheme,
    selectionStyles,
    css`
      .slot {
        position: relative;
        box-sizing: border-box;
        inline-size: 100%;
        max-inline-size: 420px;
        min-inline-size: 0;
        --ha-card-border-width: 0;
        --ha-card-box-shadow: none;
      }
      /* a small tile among others: the room is for the module */
      :host([inert]) {
        padding-inline: 4px;
      }
      :host([inert]) magic-card {
        --mc-padding: 4px;
      }
    `,
  ];

  /** The module to draw, with an id. An equal one does not set the card up again. */
  @property({ attribute: false, hasChanged: (a, b) => JSON.stringify(a) !== JSON.stringify(b) }) module: Record<string, unknown> = {};
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ type: Boolean, reflect: true }) dark = false;
  /** Parts and own layers can be picked, moved, sized and turned; the card then takes no pointer. */
  @property({ type: Boolean, reflect: true }) edit = false;
  @property({ attribute: false }) selected?: PartTarget;

  protected _selection?: PartSelection;

  @state() protected _card?: CardElement;

  constructor() {
    super();
    // what the card would open or run belongs to a real dashboard, not to the page of the studio
    for (const type of ['hass-more-info', 'hass-action', 'll-custom', 'location-changed']) this.addEventListener(type, (e) => e.stopPropagation());
  }

  /** Gives this preview the selection overlay. */
  protected selectable(type: PartsModule): PartSelection {
    return (this._selection = new PartSelection(this, {
      type,
      slot: () => this.renderRoot?.querySelector<HTMLElement>('.slot') ?? null,
      root: () => this._card?.shadowRoot,
      module: () => this.module,
      hass: () => this.shownHass(),
    }));
  }

  /** The made-up Home Assistant, in the state of the rule that is being edited. */
  shownHass(): HomeAssistant | undefined {
    return forced(this.hass, this.module.entity, this.selected?.show, this.module.attribute);
  }

  /** The module as the card gets it. */
  protected drawn(): Record<string, unknown> {
    return this.module;
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (!customElements.get('magic-card')) void customElements.whenDefined('magic-card').then(() => this.requestUpdate());
  }

  protected willUpdate(changed: PropertyValues): void {
    if (!customElements.get('magic-card')) return;
    const fresh = !this._card;
    if (fresh) this._card = document.createElement('magic-card') as CardElement;
    if (fresh || changed.has('module') || changed.has('edit')) this._card!.setConfig({ type: 'custom:magic-card', rows: [{ id: 'r', layout: '1', columns: [{ id: 'c', modules: [this.drawn()] }] }] });
    const shown = (changed.get('selected') as PartTarget | undefined)?.show !== undefined || this.selected?.show !== undefined;
    const hass = this.shownHass();
    if (hass && (fresh || changed.has('hass') || changed.has('dark') || (changed.has('selected') && shown))) {
      this._card!.hass = { ...hass, themes: { ...hass.themes, darkMode: this.dark } };
    }
  }

  /** What lies over the card. */
  protected overlay(): TemplateResult | typeof nothing {
    return nothing;
  }

  protected render(): TemplateResult {
    return html`<div class="slot">${this._card ?? nothing}${this._selection?.render() ?? nothing}${this.overlay()}</div>`;
  }
}
