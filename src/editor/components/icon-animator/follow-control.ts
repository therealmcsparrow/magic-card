import type { TemplateResult } from 'lit';
import type { IconAnimatorHost } from './loader';
import { readDirection } from '../../../ui-kit/controllers/direction';
import { t, m } from '../../../icon-anim/i18n';

// Fixed or Follows entity for a Quiet or Glow icon (lazy icon-animator chunk). Fires `follows-change` with { follows }.

export const FOLLOW_CONTROL_TAG = 'mc-follow-control';

const CHOICES = ['fixed', 'entity'] as const;
const LABELS = { fixed: m('icon-animator.follow-control.fixed'), entity: m('icon-animator.follow-control.follows-entity') };

/** Define <mc-follow-control> with the card bundle's modules from `h` (loader.ts `host`). */
export function defineFollowControl(h: IconAnimatorHost): void {
  if (customElements.get(FOLLOW_CONTROL_TAG)) return;
  const { html, css } = h;

  class FollowControl extends h.LitElement {
    static properties = { follows: {} };

    static styles = [
      h.editorSystem,
      css`
        :host {
          display: grid;
          gap: 4px;
          min-width: 0;
        }
        .fc-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }
        .fc-label {
          font-size: 0.8125rem;
        }
        .choices {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .opt {
          min-height: 32px;
          padding: 4px 12px;
          border: 1px solid var(--mc-text-2, var(--secondary-text-color, #727272));
          border-radius: var(--mc-radius, 8px);
          background: transparent;
          color: var(--mc-text, var(--primary-text-color, #212121));
          font: inherit;
          font-size: 0.8125rem;
          cursor: pointer;
        }
        .opt[aria-checked='true'] {
          padding: 3px 11px;
          border: 2px solid var(--mc-accent-ink, #01579b);
          background: var(--mc-accent-tint, color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent));
          font-weight: 700;
        }
        .opt:focus-visible {
          outline: 2px solid var(--mc-accent-ink, #01579b);
          outline-offset: 2px;
        }
        .fc-help {
          margin: 0;
          font-size: 0.75rem;
          color: var(--mc-text-2);
        }
      `,
    ];

    /** 'entity' while the icon follows its entity; absent is Fixed. */
    follows?: 'entity';

    private _set(next: 'entity' | undefined): void {
      this.follows = next;
      this.dispatchEvent(new CustomEvent('follows-change', { detail: { follows: next }, bubbles: true, composed: true }));
    }

    private _onKey(e: KeyboardEvent): void {
      const i = this.follows === 'entity' ? 1 : 0;
      const fwd = readDirection(e.currentTarget as HTMLElement) === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const back = fwd === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
      const to = ({ [fwd]: i + 1, ArrowDown: i + 1, [back]: i - 1, ArrowUp: i - 1, Home: 0, End: 1 } as Record<string, number>)[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = CHOICES[(to + 2) % 2];
      const group = e.currentTarget as HTMLElement;
      this._set(next === 'entity' ? 'entity' : undefined);
      void this.updateComplete.then(() => group.querySelector<HTMLElement>(`[data-val="${next}"]`)?.focus());
    }

    protected render(): TemplateResult {
      const on = this.follows === 'entity' ? 'entity' : 'fixed';
      return html`<div class="fc-row">
          <span class="fc-label" id="fc-label">${t('icon-animator.follow-control.behaviour')}</span>
          <div class="choices" role="radiogroup" aria-labelledby="fc-label" aria-describedby="fc-help" @keydown=${this._onKey}>
            ${CHOICES.map(
              (c) => html`<button type="button" class="opt" role="radio" data-val=${c} aria-checked=${c === on ? 'true' : 'false'} tabindex=${c === on ? '0' : '-1'} @click=${() => this._set(c === 'entity' ? 'entity' : undefined)}>
                ${t(LABELS[c])}
              </button>`,
            )}
          </div>
        </div>
        <p class="fc-help" id="fc-help">${t('icon-animator.follow-control.help')}</p>`;
    }
  }
  customElements.define(FOLLOW_CONTROL_TAG, FollowControl);
}
