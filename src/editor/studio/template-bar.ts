import { LitElement, html, css, nothing, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { HomeAssistant, MagicCardConfig } from '../../types';
import { editorSystem } from '../../css/editor-stack';
import { collectNotSynced } from '../state/template-sync';
import { MenuPopover } from '../../ui-kit/controllers/menu-popover';
import { t, tx } from '../i18n';

/**
 * Template link status + actions.
 * Fires (bubbles, composed): template-create, template-load, template-resync, template-save, template-unlink.
 */
@customElement('mc-template-bar')
export class TemplateBar extends LitElement {
  @property({ attribute: false }) config?: MagicCardConfig;
  @property({ attribute: false }) hass?: HomeAssistant;
  /** Studio topbar: chips + Manage only, no surface; unlinked state collapses into a "No template" menu chip. */
  @property({ type: Boolean, reflect: true }) compact = false;
  /** The template chip stays in view but cannot open its menu (the studio's Preview). */
  @property({ type: Boolean, reflect: true }) disabled = false;

  @state() private _menuOpen = false;

  private _menu = new MenuPopover(this, {
    menu: () => this.shadowRoot?.querySelector<HTMLElement>('.menu'),
    onClose: () => {
      this._menuOpen = false;
    },
    align: 'start',
  });

  private _fire(name: string): void {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true }));
  }

  private _closeMenu(refocus: boolean): void {
    this._menu.close(refocus);
  }

  private _act(name: string): void {
    this._closeMenu(true);
    this._fire(name);
  }

  private _toggleMenu = (e: Event): void => {
    this._menuOpen = true;
    this._menu.open(e.currentTarget as HTMLElement);
  };

  /**
   * The template chip is the menu button (link · name · chevron), next to the override chip;
   * in the pane, a "Re-sync N overrides" text button sits on the right while anything is overridden.
   */
  protected render(): TemplateResult {
    const name = this.config?.template;
    if (!name) {
      return html`
        <div class="tpl-bar">
          <div class="tpl-text">
            ${this.compact ? nothing : html`<span class="tpl-label">${t('card-editor.template-bar.not-linked-to-a-template')}</span>`}
            <button
              type="button"
              class="chip manage"
              aria-haspopup="menu"
              ?disabled=${this.disabled}
              aria-expanded=${this._menuOpen ? 'true' : 'false'}
              @click=${this._toggleMenu}
            >
              <ha-icon icon="mdi:link-variant-off"></ha-icon><span class="lbl">${t('card-editor.template-bar.no-template')}</span><ha-icon icon="mdi:chevron-down"></ha-icon>
            </button>
          </div>
          ${this._menuOpen
            ? html`
                <div class="menu" role="menu" aria-label=${t('card-editor.template-bar.template-actions')} @keydown=${this._menu.onKeydown}>
                  <button type="button" role="menuitem" @click=${() => this._act('template-load')}>
                    <ha-icon icon="mdi:folder-open-outline"></ha-icon>${t('card-editor.template-bar.load-template')}
                  </button>
                  <button type="button" role="menuitem" @click=${() => this._act('template-create')}>
                    <ha-icon icon="mdi:plus"></ha-icon>${t('card-editor.template-bar.create-template-from-this-card')}
                  </button>
                </div>
              `
            : nothing}
        </div>
      `;
    }
    const entries = this.config ? collectNotSynced(this.config) : [];
    const count = entries.reduce((n, e) => n + e.paths.length, 0);
    const overrides = t('card-editor.template-bar.n', { n: count });
    return html`
      <div class="tpl-bar linked">
        <div class="tpl-text">
          ${this.compact ? nothing : html`<span class="tpl-label">${t('card-editor.template-bar.template')}</span>`}
          <span class="chips">
            <button
              type="button"
              class="chip is-accent manage"
              title=${t('card-editor.template-bar.template-actions')}
              aria-haspopup="menu"
              ?disabled=${this.disabled}
              aria-expanded=${this._menuOpen ? 'true' : 'false'}
              @click=${this._toggleMenu}
            >
              <ha-icon icon="mdi:link-variant"></ha-icon><span class="nm">${name}</span><ha-icon icon="mdi:chevron-down"></ha-icon>
            </button>
            ${count > 0 ? html`<span class="chip is-warn">${overrides}</span>` : html`<span class="chip">${t('card-editor.template-bar.in-sync')}</span>`}
          </span>
        </div>
        ${!this.compact && count > 0
          ? html`
              <div class="tpl-actions">
                <button type="button" class="btn btn-text btn-sm" @click=${() => this._fire('template-resync')}>
                  <ha-icon icon="mdi:sync"></ha-icon>${t('card-editor.template-bar.re-sync-overrides', { overrides })}
                </button>
              </div>
            `
          : nothing}
        ${this._menuOpen ? this._renderMenu(name, entries, count) : nothing}
      </div>
    `;
  }

  private _renderMenu(name: string, entries: Array<{ location: string; paths: string[] }>, count: number): TemplateResult {
    return html`
      <div class="menu" role="menu" aria-label=${t('card-editor.template-bar.template-actions')} @keydown=${this._menu.onKeydown}>
        <p class="menu-note">
          ${tx('card-editor.template-bar.linked-to-template-name', { name: html`<span class="mono">${name}</span>` })}
          ${count ? t('card-editor.template-bar.n-locally', { n: count }) : t('card-editor.template-bar.fully-in-sync')}
        </p>
        ${entries.length
          ? html`
              <ul class="ovr">
                ${entries.map(
                  (e) => html`<li><span class="loc">${e.location}</span><span class="paths mono">${e.paths.map((p) => p.replace('design.', '')).join(', ')}</span></li>`,
                )}
              </ul>
            `
          : nothing}
        <button type="button" role="menuitem" ?disabled=${count === 0} @click=${() => this._act('template-resync')}>
          <ha-icon icon="mdi:sync"></ha-icon>${t('card-editor.template-bar.re-sync-overrides', { overrides: t('card-editor.template-bar.n', { n: count }) })}
        </button>
        <button type="button" role="menuitem" @click=${() => this._act('template-save')}>
          <ha-icon icon="mdi:content-save-outline"></ha-icon>${t('card-editor.template-bar.save-to-template')}
        </button>
        <hr />
        <button type="button" role="menuitem" class="danger" @click=${() => this._act('template-unlink')}>
          <ha-icon icon="mdi:link-variant-off"></ha-icon>${t('card-editor.template-bar.unlink-from-template')}
        </button>
      </div>
    `;
  }

  static styles = [
    editorSystem,
    css`
      :host {
        display: block;
      }
      .tpl-bar {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        padding: 12px;
        border-radius: var(--mc-radius-lg);
        background: var(--mc-surface-2);
      }
      .tpl-text {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        flex: 1 1 200px;
        min-width: 0;
        font-size: 0.8125rem;
        color: var(--mc-text-2);
      }
      .tpl-text .chip .nm {
        overflow-wrap: anywhere;
        white-space: normal;
        line-height: 1.25;
      }
      /* A long template name wraps inside its chip: give the lines room instead of touching the border. */
      .tpl-text .chip:has(.nm) {
        padding-block: 3px;
      }
      :host([compact]) .tpl-text .chip.manage:has(.nm) {
        padding-block: 0;
      }
      .tpl-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-inline-start: auto;
      }
      /* The chips stay together; when space runs out the "Template" label moves above them. */
      .chips {
        display: inline-flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .manage[aria-expanded='true'] {
        background: var(--mc-surface);
        color: var(--mc-text);
      }
      .manage ha-icon:last-child {
        transition: transform 0.15s ease-out;
      }
      .manage[aria-expanded='true'] ha-icon:last-child {
        transform: rotate(180deg);
      }
      .menu {
        top: calc(100% + 6px);
        left: 0;
        inset-inline: 0 auto;
        width: min(320px, 100%);
      }
      :host([compact]) .tpl-bar {
        padding: 0;
        background: none;
        border-radius: 0;
        gap: 8px;
      }
      :host([compact]) .tpl-text {
        flex: 0 1 auto;
      }
      :host([compact]) .tpl-actions {
        margin-inline-start: 0;
      }
      /* In the studio top bar the template chip is a bar item: hit-size tall and wide, bar focus ring (FRAME_BAR_SPEC). */
      :host([compact]) .manage {
        box-sizing: border-box;
        block-size: var(--bp-hit, 32px);
        min-inline-size: var(--bp-hit, 32px);
        padding-block: 0;
      }
      :host([compact]) .manage:focus-visible {
        outline: var(--bp-focus-w, 2px) solid var(--bp-acc, currentColor);
        outline-offset: var(--bp-focus-off, 2px);
      }
      :host([compact]) .manage .nm {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-inline-size: 16ch;
      }
      @media (max-width: 999px) {
        :host([compact]) .manage .nm {
          max-inline-size: 8ch;
        }
        /* the unlinked chip keeps its words for screen readers and shows its icons only */
        :host([compact]) .manage .lbl {
          position: absolute;
          inline-size: 1px;
          block-size: 1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }
      }
      :host([compact]) .menu {
        width: 320px;
        max-width: calc(100vw - 32px);
      }
      .menu-note {
        margin: 0;
      }
      .ovr {
        list-style: none;
        margin: 0 0 4px;
        padding: 0 12px 8px;
        display: grid;
        gap: 6px;
        font-size: 0.75rem;
        border-bottom: 1px solid var(--mc-divider);
      }
      .ovr li {
        display: grid;
        gap: 2px;
      }
      .ovr .loc {
        font-weight: 500;
        color: var(--mc-text);
      }
      .ovr .paths {
        font-size: 0.75rem;
        color: var(--mc-warn-ink);
        overflow-wrap: anywhere;
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    'mc-template-bar': TemplateBar;
  }
}
