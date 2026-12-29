import { css, html, nothing, type LitElement, type ReactiveController, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { LIBRARY_CHANGED_EVENT, type SliderSummary } from '../../contracts/mcu-library';
import type { SliderDrawings } from '../../contracts/slider-drawings';
import { drawingUrl, usableDrawings } from '../../slider-look/drawings';
import type { HomeAssistant } from '../../types';
import { RovingFocus } from '../../ui-kit/controllers/roving-focus';
import { t } from '../i18n';
import { getSliders, listSliders } from './library';

// My sliders: the sliders saved in Magic Card Utils as one compact list. Nothing is shown while there are none, whatever
// the reason. The drawings of a slider are only fetched once its button is in view.

/** The server answers for so many sliders at once. */
const BATCH = 100;

const text = (v: unknown): v is string => typeof v === 'string' && v !== '';

export class MySliders implements ReactiveController {
  private _items: SliderSummary[] = [];
  private _pics = new Map<string, SliderDrawings | undefined>();
  private _asked = new Set<string>();
  /** The slider that has the tab stop. */
  private _stop?: string;
  private _hass?: HomeAssistant;
  /** The latest request for the list; an older answer is dropped. */
  private _turn = 0;
  private _io?: IntersectionObserver;
  private _watch = false;
  private _refocus = -1;
  private _roving = new RovingFocus({ items: 'button', grid: true });

  constructor(
    private readonly _host: LitElement & { hass?: HomeAssistant },
    private readonly _pick: (id: string, name: string) => void,
  ) {
    _host.addController(this);
  }

  hostConnected(): void {
    window.addEventListener(LIBRARY_CHANGED_EVENT, this._changed);
    this._watch = true;
  }

  hostDisconnected(): void {
    window.removeEventListener(LIBRARY_CHANGED_EVENT, this._changed);
    this._turn++;
    this._io?.disconnect();
    this._io = this._hass = undefined;
    this._asked.clear();
  }

  hostUpdate(): void {
    const hass = this._host.hass;
    const old = this._hass;
    this._hass = hass;
    // the first hass, and the connection coming back
    if (hass && (!old || (old.connected === false && hass.connected))) this.load();
  }

  hostUpdated(): void {
    if (this._refocus >= 0) {
      const all = this._buttons();
      (all[Math.min(this._refocus, all.length - 1)] ?? this._host.renderRoot.querySelector('mc-ui-chip-group')?.shadowRoot?.querySelector<HTMLElement>('[tabindex="0"]'))?.focus();
      this._refocus = -1;
    }
    if (!this._watch || !this._items.length) return;
    this._watch = false;
    this._io?.disconnect();
    this._io = new IntersectionObserver((entries) => void this._fetch(entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement)));
    for (const b of this._buttons()) if (this._waiting(b.dataset.id!)) this._io.observe(b);
  }

  load(): void {
    const turn = ++this._turn;
    listSliders(this._host.hass).then(
      (list) => {
        if (turn !== this._turn) return;
        const byId = new Map(list.filter((s) => text(s?.id) && text(s.name)).map((s) => [s.id, s]));
        const next = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        const at = this._buttons().indexOf((this._host.renderRoot as ShadowRoot).activeElement as HTMLElement);
        // the button that has the focus goes with its slider: the next one takes over
        if (at >= 0 && !byId.has(this._items[at].id)) this._refocus = at;
        this._items = next;
        this._watch = true;
        this._host.requestUpdate();
      },
      // no Magic Card Utils, an older one, a refusal or a lost connection: the list stays as it is
      () => undefined,
    );
  }

  private _changed = (e: Event): void => {
    const d = (e as CustomEvent<{ kind?: string; ids?: unknown } | undefined>).detail;
    if (d?.kind !== 'sliders') return;
    for (const id of Array.isArray(d.ids) ? d.ids : [...this._asked]) {
      this._asked.delete(id);
      this._pics.delete(id);
    }
    this.load();
  };

  private _buttons = (): HTMLElement[] => Array.from(this._host.renderRoot.querySelectorAll<HTMLElement>('.mine button'));

  /** The slider has drawings that were not asked for yet. */
  private _waiting = (id: string): boolean => !this._asked.has(id) && !this._pics.has(id) && !!this._items.find((s) => s.id === id)?.parts?.length;

  private async _fetch(seen: HTMLElement[]): Promise<void> {
    seen.forEach((b) => this._io?.unobserve(b));
    const ids = seen.map((b) => b.dataset.id!).filter(this._waiting).slice(0, BATCH);
    if (!ids.length) return;
    ids.forEach((id) => this._asked.add(id));
    try {
      const got = await getSliders(this._host.hass, ids);
      // a slider that changed in the meantime is no longer asked for: its old drawings are dropped
      for (const s of got) if (this._asked.has(s?.id)) this._pics.set(s.id, usableDrawings(s.drawings));
      this._host.requestUpdate();
    } catch {
      // the button does without its picture until the list is loaded again
      ids.forEach((id) => this._asked.delete(id));
    }
  }

  private _picture(id: string): TemplateResult | typeof nothing {
    const d = this._pics.get(id);
    if (!d) return nothing;
    return html`<span class="mine-pic">
      ${(['track', 'fill', 'handle'] as const).map((p) => (d[p] ? html`<img class=${p} src=${drawingUrl(d[p]!.svg, p !== 'handle')} alt="" />` : nothing))}
    </span>`;
  }

  render(): TemplateResult | typeof nothing {
    if (!this._items.length) return nothing;
    const stop = this._items.find((s) => s.id === this._stop) ?? this._items[0];
    return html`<div class="field" data-section="mine">
      <div class="field-head"><span class="lbl" id="sl-mine">${t('look-editor.my-sliders.my-sliders')}</span></div>
      <div class="mine" role="group" aria-labelledby="sl-mine" @keydown=${this._roving.onKeydown}>
        ${repeat(
          this._items,
          (s) => s.id,
          (s) => html`<button
            type="button"
            data-id=${s.id}
            title=${s.name}
            tabindex=${s === stop ? '0' : '-1'}
            @focus=${() => {
              this._stop = s.id;
              this._host.requestUpdate();
            }}
            @click=${() => this._pick(s.id, s.name)}
          >
            ${this._picture(s.id)}<span class="mine-name" dir="auto">${s.name}</span>
          </button>`,
        )}
      </div>
      <p class="help">${t('look-editor.my-sliders.range-help')}</p>
    </div>`;
  }
}

export const mySlidersStyles = css`
  .mine {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(8.5rem, 45%), 1fr));
    gap: 8px;
    /* three rows and part of the fourth, which shows that there is more */
    max-block-size: 176px;
    padding: 3px;
    overflow-y: auto;
  }
  .mine button {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    min-inline-size: 0;
    min-block-size: 44px;
    padding: 4px 8px;
    border: 1px solid var(--mc-divider, rgba(0, 0, 0, 0.12));
    border-radius: var(--mc-radius, 8px);
    background: var(--mc-surface, #fff);
    color: var(--mc-text, #212121);
    font: inherit;
    font-size: 0.8125rem;
    line-height: 1.25;
    cursor: pointer;
  }
  @media (hover: hover) {
    .mine button:hover {
      border-color: var(--mc-field-border, #8a8f98);
    }
  }
  .mine button:focus-visible {
    outline: 2px solid var(--mc-focus, var(--mc-accent, #03a9f4));
    outline-offset: 1px;
  }
  .mine-name {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    min-inline-size: 0;
    overflow: hidden;
    overflow-wrap: anywhere;
  }
  .mine-pic {
    display: grid;
    flex: none;
    align-items: center;
    justify-items: center;
    box-sizing: border-box;
    inline-size: 44px;
    block-size: 24px;
    padding: 2px;
    border-radius: 4px;
    /* a middle grey: a black and a white drawing both show */
    background: #9aa0a6;
  }
  .mine-pic img {
    grid-area: 1 / 1;
    inline-size: 100%;
    block-size: 10px;
  }
  .mine-pic .handle {
    inline-size: 20px;
    block-size: 20px;
    object-fit: contain;
  }
`;
