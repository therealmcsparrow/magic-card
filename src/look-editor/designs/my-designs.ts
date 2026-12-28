import { html, nothing, type LitElement, type ReactiveController, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { LIBRARY_CHANGED_EVENT, type SavedDesign, type SavedDesignModule } from '../../contracts/mcu-library';
import type { HomeAssistant } from '../../types';
import { RovingFocus } from '../../ui-kit/controllers/roving-focus';
import { t } from '../i18n';
import { listDesigns } from './library';

// My designs: the designs of one module saved in Magic Card Utils as one compact list. Nothing is shown while there are
// none, whatever the reason. It takes the styles of My sliders (`mySlidersStyles`).

export class MyDesigns implements ReactiveController {
  /** The library has answered, so designs can be saved too. */
  available = false;
  private _items: SavedDesign[] = [];
  /** The design that has the tab stop. */
  private _stop?: string;
  private _hass?: HomeAssistant;
  /** The latest request for the list; an older answer is dropped. */
  private _turn = 0;
  private _refocus = -1;
  private _roving = new RovingFocus({ items: 'button', grid: true });

  constructor(
    private readonly _host: LitElement & { hass?: HomeAssistant },
    private readonly _module: SavedDesignModule,
    private readonly _pick: (design: SavedDesign) => void,
  ) {
    _host.addController(this);
  }

  hostConnected(): void {
    window.addEventListener(LIBRARY_CHANGED_EVENT, this._changed);
  }

  hostDisconnected(): void {
    window.removeEventListener(LIBRARY_CHANGED_EVENT, this._changed);
    this._turn++;
    this._hass = undefined;
  }

  hostUpdate(): void {
    const hass = this._host.hass;
    const old = this._hass;
    this._hass = hass;
    // the first hass, and the connection coming back
    if (hass && (!old || (old.connected === false && hass.connected))) this.load();
  }

  hostUpdated(): void {
    if (this._refocus < 0) return;
    const all = this._buttons();
    all[Math.min(this._refocus, all.length - 1)]?.focus();
    this._refocus = -1;
  }

  has(name: string): boolean {
    return this._items.some((d) => d.name.toLowerCase() === name.toLowerCase());
  }

  load(): void {
    const turn = ++this._turn;
    listDesigns(this._host.hass, this._module).then(
      (list) => {
        if (turn !== this._turn) return;
        const at = this._buttons().indexOf((this._host.renderRoot as ShadowRoot).activeElement as HTMLElement);
        // the button that has the focus goes with its design: the next one takes over
        if (at >= 0 && !list.some((d) => d.id === this._items[at]?.id)) this._refocus = at;
        this.available = true;
        this._items = list;
        this._host.requestUpdate();
      },
      // no Magic Card Utils, an older one, a refusal or a lost connection: the list stays as it is
      () => undefined,
    );
  }

  private _changed = (e: Event): void => {
    if ((e as CustomEvent<{ kind?: string } | undefined>).detail?.kind === 'designs') this.load();
  };

  private _buttons = (): HTMLElement[] => Array.from(this._host.renderRoot.querySelectorAll<HTMLElement>('.mine button'));

  render(): TemplateResult | typeof nothing {
    if (!this._items.length) return nothing;
    const stop = this._items.find((d) => d.id === this._stop) ?? this._items[0];
    return html`<div class="field" data-section="mine">
      <div class="field-head"><span class="lbl" id="ds-mine">${t('look-editor.my-designs.my-designs')}</span></div>
      <div class="mine" role="group" aria-labelledby="ds-mine" @keydown=${this._roving.onKeydown}>
        ${repeat(
          this._items,
          (d) => d.id,
          (d) => html`<button
            type="button"
            data-id=${d.id}
            title=${d.name}
            tabindex=${d === stop ? '0' : '-1'}
            @focus=${() => {
              this._stop = d.id;
              this._host.requestUpdate();
            }}
            @click=${() => this._pick(d)}
          >
            <span class="mine-name" dir="auto">${d.name}</span>
          </button>`,
        )}
      </div>
    </div>`;
  }
}
