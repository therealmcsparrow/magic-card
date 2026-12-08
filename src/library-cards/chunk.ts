import { css, html, nothing, svg } from 'lit';
import type { TemplateResult } from 'lit';
import { LIBRARY_CARDS_REVISION } from '../contracts/preset-transfer';
import type { LibraryCard, LibraryCards, LibraryCardsView } from '../contracts/preset-transfer';

// Chunk entry of dist/magic-card-library-cards.js (preset-transfer 2.1.0): the card layout of <mc-library-view>. It holds no text; the view passes translated strings.

const styles = css`
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
    gap: 14px;
    align-content: start;
    padding: 4px;
  }
  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    box-sizing: border-box;
    padding: 10px;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 12px;
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color, #212121);
  }
  .card.tap {
    cursor: pointer;
  }
  .card:hover {
    border-color: var(--secondary-text-color, #727272);
  }
  .card.picked {
    background: var(--secondary-background-color, #f5f5f5);
  }
  /* Selected: a dark border, an accent ring, a check mark and a heavier name; the border and the mark keep 3:1 whatever the accent. */
  .card.selected {
    border-color: var(--primary-text-color, #212121);
    box-shadow: 0 0 0 3px var(--primary-color, #03a9f4);
  }
  .card.selected .card-name {
    font-weight: 700;
  }
  .card:focus-visible,
  .card button:focus-visible {
    outline: 2px solid var(--primary-text-color, #212121);
    outline-offset: 2px;
  }
  .card.wide {
    grid-column: 1 / -1;
  }
  .card-preview {
    position: relative;
    display: grid;
    place-items: center;
    height: 128px;
    overflow: hidden;
    border-radius: 8px;
    background: var(--secondary-background-color, #f5f5f5);
    color: var(--primary-text-color, #212121);
    pointer-events: none;
  }
  .card-preview > img,
  .card-preview > svg {
    max-width: 80%;
    max-height: 80%;
  }
  .card-preview > img {
    object-fit: contain;
  }
  .card-preview > svg.glyph {
    width: 64px;
    height: 64px;
  }
  .card-preview > .art {
    position: absolute;
    inset: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .card-preview > .art > * {
    flex: 1 1 auto;
    width: 100%;
    height: 100%;
    margin: 0 !important;
  }
  .card-preview ha-icon {
    --mdc-icon-size: 44px;
    color: var(--secondary-text-color, #727272);
  }
  .card-check,
  .mark {
    position: absolute;
    top: 6px;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
  }
  .card-check {
    inset-inline-start: 6px;
    background: var(--card-background-color, #fff);
    cursor: pointer;
    pointer-events: auto;
  }
  .mark {
    inset-inline-end: 6px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--primary-text-color, #212121);
    color: var(--card-background-color, #fff);
  }
  .mark svg {
    display: block;
  }
  .card-text {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .card-text.edit {
    gap: 8px;
  }
  .card-name {
    overflow: hidden;
    font-size: 1rem;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-sub {
    overflow: hidden;
    color: var(--secondary-text-color, #727272);
    font-size: 0.8125rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-block-start: auto;
  }
  .card-actions .btn {
    flex: 1 1 auto;
  }
  .card-actions .more {
    margin-inline-start: auto;
    color: var(--primary-text-color, #212121);
  }
  @media (pointer: coarse) {
    .card-check {
      width: 44px;
      height: 44px;
    }
    .card-actions .more {
      width: 44px;
      height: 44px;
    }
  }
  @media (forced-colors: active) {
    .card {
      border-color: CanvasText;
    }
    .card.selected {
      border: 3px solid Highlight;
      padding: 8px;
      box-shadow: none;
    }
    .mark {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }
    .card:focus-visible,
    .card button:focus-visible {
      outline: 3px solid Highlight;
    }
  }
`;

const TICK = svg`<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"></path>`;
const DOTS = svg`<circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle>`;
const BOX_RE = /^-?[\d.]+(?:[\s,]+-?[\d.]+){3}$/;
const D_RE = /^[MmLlHhVvCcSsQqTtAaZz\d\s.,+eE-]*$/;

/** A saved icon's path in its view box (only plain path data and a numeric box are drawn). */
const glyph = (p: { box: string; d: string; d2?: string }): TemplateResult | typeof nothing =>
  BOX_RE.test(p.box) && D_RE.test(p.d) && D_RE.test(p.d2 ?? '')
    ? html`<svg class="glyph" viewBox=${p.box} aria-hidden="true" focusable="false" fill="currentColor"><path d=${p.d}></path>${p.d2 ? svg`<path d=${p.d2} opacity=".4"></path>` : nothing}</svg>`
    : nothing;

function art(c: LibraryCard): TemplateResult | typeof nothing {
  const p = c.preview;
  if (p?.src) return html`<img src=${p.src} alt="" loading="lazy" />`;
  if (p?.node) return html`<div class="art">${p.node}</div>`;
  const g = p?.path && glyph(p.path);
  return g ? g : html`<ha-icon icon=${c.placeholder} aria-hidden="true"></ha-icon>`;
}

function card(c: LibraryCard, v: LibraryCardsView): TemplateResult {
  const on = v.on;
  const nid = `card-name-${c.id}`;
  const sid = `card-sel-${c.id}`;
  // a click or key on the card itself; the tick box, the buttons and the editing fields act on their own
  const own = (e: Event): boolean => !(e.target as Element).closest('.card-check, .card-actions, .edit, a');
  const onKey = (e: KeyboardEvent): void => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      on.open(c.id);
    } else if (e.key === ' ') {
      e.preventDefault();
      on.tap(c.id);
    }
  };
  const more = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    on.more(c.id, e.currentTarget as HTMLElement);
  };
  return html`<div
    class="card tap${c.selected ? ' selected' : ''}${c.picked ? ' picked' : ''}${c.wide ? ' wide' : ''}"
    part="card${c.selected ? ' card-selected' : ''}"
    role="listitem"
    tabindex="0"
    data-card=${c.id}
    aria-labelledby=${nid}
    aria-describedby=${c.selected ? sid : nothing}
    @click=${(e: Event) => own(e) && on.tap(c.id)}
    @dblclick=${(e: Event) => own(e) && on.open(c.id)}
    @keydown=${onKey}
  >
    ${c.wide ??
    html`<div class="card-preview" part="card-preview">
        ${art(c)}
        <label class="card-check" part="card-check"><input type="checkbox" class="check" aria-label=${c.checkLabel} .checked=${c.picked} @change=${(e: Event) => on.check(c.id, (e.target as HTMLInputElement).checked)} /></label>
        ${c.selected ? html`<span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" focusable="false">${TICK}</svg></span>` : nothing}
      </div>
      ${c.edit
        ? html`<div class="card-text edit">${c.edit}</div>`
        : html`<div class="card-text">
              <b class="card-name" part="card-name" id=${nid} title=${c.name}><bdi>${c.name}</bdi></b>${c.selected ? html`<span class="sr-only" id=${sid}>${c.selectedLabel}</span>` : nothing}
              <small class="card-sub" part="card-sub">${c.sub}</small>
            </div>
            <div class="card-actions" part="card-actions">
              ${c.primary ? html`<button type="button" class="btn btn-primary btn-sm" part="card-primary" aria-label=${c.primary.aria} @click=${() => on.primary(c.id)}>${c.primary.label}</button>` : nothing}
              <button
                type="button"
                class="icon-btn more"
                part="card-more"
                aria-haspopup="menu"
                aria-expanded=${v.menu?.id === c.id ? 'true' : 'false'}
                aria-label=${c.moreLabel}
                title=${c.moreLabel}
                @click=${(e: Event) => on.more(c.id, e.currentTarget as HTMLElement)}
                @keydown=${more}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">${DOTS}</svg>
              </button>
            </div>`}`}
  </div>`;
}

function render(v: LibraryCardsView): TemplateResult {
  const m = v.menu;
  return html`<div class="cards" role="list" aria-label=${v.label}>${v.cards.map((c) => card(c, v))}</div>${m
      ? html`<mc-ui-menu
          .items=${m.items}
          .anchor=${m.anchor}
          .opener=${m.anchor}
          label=${m.label}
          align="end"
          @mc-menu-pick=${(e: CustomEvent<{ id: string }>) => {
            e.stopPropagation();
            v.on.pick(m.id, e.detail.id);
          }}
          @mc-menu-close=${(e: CustomEvent<{ reason: string }>) => {
            e.stopPropagation();
            v.on.close(e.detail.reason);
          }}
        ></mc-ui-menu>`
      : nothing}`;
}

export const cards: LibraryCards = { revision: LIBRARY_CARDS_REVISION, styles, render };
