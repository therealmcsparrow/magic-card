"use strict";export const __webpack_esm_ids__=[3922];export const __webpack_esm_modules__={7419(e,r,a){var i=a(2618);a(2797);const t=i.AH`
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
`,c=i.JW`<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"></path>`,o=i.JW`<circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle>`,d=/^-?[\d.]+(?:[\s,]+-?[\d.]+){3}$/,l=/^[MmLlHhVvCcSsQqTtAaZz\d\s.,+eE-]*$/,n={revision:1,styles:t,render:function(e){const r=e.menu;return i.qy`<div class="cards" role="list" aria-label=${e.label}>${e.cards.map(r=>function(e,r){const a=r.on,t=`card-name-${e.id}`,n=`card-sel-${e.id}`,s=e=>!e.target.closest(".card-check, .card-actions, .edit, a");return i.qy`<div
    class="card tap${e.selected?" selected":""}${e.picked?" picked":""}${e.wide?" wide":""}"
    part="card${e.selected?" card-selected":""}"
    role="listitem"
    tabindex="0"
    data-card=${e.id}
    aria-labelledby=${t}
    aria-describedby=${e.selected?n:i.s6}
    @click=${r=>s(r)&&a.tap(e.id)}
    @dblclick=${r=>s(r)&&a.open(e.id)}
    @keydown=${r=>{r.target===r.currentTarget&&("Enter"===r.key?(r.preventDefault(),a.open(e.id)):" "===r.key&&(r.preventDefault(),a.tap(e.id)))}}
  >
    ${e.wide??i.qy`<div class="card-preview" part="card-preview">
        ${function(e){const r=e.preview;return r?.src?i.qy`<img src=${r.src} alt="" loading="lazy" />`:r?.node?i.qy`<div class="art">${r.node}</div>`:r?.path&&(e=>d.test(e.box)&&l.test(e.d)&&l.test(e.d2??"")?i.qy`<svg class="glyph" viewBox=${e.box} aria-hidden="true" focusable="false" fill="currentColor"><path d=${e.d}></path>${e.d2?i.JW`<path d=${e.d2} opacity=".4"></path>`:i.s6}</svg>`:i.s6)(r.path)||i.qy`<ha-icon icon=${e.placeholder} aria-hidden="true"></ha-icon>`}(e)}
        <label class="card-check" part="card-check"><input type="checkbox" class="check" aria-label=${e.checkLabel} .checked=${e.picked} @change=${r=>a.check(e.id,r.target.checked)} /></label>
        ${e.selected?i.qy`<span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" focusable="false">${c}</svg></span>`:i.s6}
      </div>
      ${e.edit?i.qy`<div class="card-text edit">${e.edit}</div>`:i.qy`<div class="card-text">
              <b class="card-name" part="card-name" id=${t} title=${e.name}><bdi>${e.name}</bdi></b>${e.selected?i.qy`<span class="sr-only" id=${n}>${e.selectedLabel}</span>`:i.s6}
              <small class="card-sub" part="card-sub">${e.sub}</small>
            </div>
            <div class="card-actions" part="card-actions">
              ${e.primary?i.qy`<button type="button" class="btn btn-primary btn-sm" part="card-primary" aria-label=${e.primary.aria} @click=${()=>a.primary(e.id)}>${e.primary.label}</button>`:i.s6}
              <button
                type="button"
                class="icon-btn more"
                part="card-more"
                aria-haspopup="menu"
                aria-expanded=${r.menu?.id===e.id?"true":"false"}
                aria-label=${e.moreLabel}
                title=${e.moreLabel}
                @click=${r=>a.more(e.id,r.currentTarget)}
                @keydown=${r=>{"ArrowDown"!==r.key&&"ArrowUp"!==r.key||(r.preventDefault(),a.more(e.id,r.currentTarget))}}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">${o}</svg>
              </button>
            </div>`}`}
  </div>`}(r,e))}</div>${r?i.qy`<mc-ui-menu
          .items=${r.items}
          .anchor=${r.anchor}
          .opener=${r.anchor}
          label=${r.label}
          align="end"
          @mc-menu-pick=${a=>{a.stopPropagation(),e.on.pick(r.id,a.detail.id)}}
          @mc-menu-close=${r=>{r.stopPropagation(),e.on.close(r.detail.reason)}}
        ></mc-ui-menu>`:i.s6}`}};a.d(r,["cards",0,n])}};