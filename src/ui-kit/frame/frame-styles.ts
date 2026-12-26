import { css, CSSResult } from 'lit';
import { inlineSides } from '../css/rtl';

// Layout, rulers, grid, zoom pill, push drawer and sheet of <mc-ui-studio-frame>; colours and sizes come from kitBlueprint.
// The inset and padding-inline shorthands, inset-block-* and inset-inline-* and :is() came after Chromium 85, the oldest browser: physical sides or inlineSides.
export const frameStyles: CSSResult = /* @__PURE__ */ css`
  :host {
    display: block;
    position: relative;
    block-size: 100%;
    min-block-size: 0;
    overflow-x: clip;
    background: var(--bp-bg);
    color: var(--bp-ink);
    font: var(--bp-t-body) / var(--bp-lh) var(--bp-font-ui);
  }
  :host([data-bp-w="mid"]) {
    --bp-drawer-w: 320px;
    --bp-layers-w: 220px;
  }
  :host([data-bp-w="narrow"]),
  :host([data-bp-w="tiny"]) {
    --bp-ruler: 16px;
  }
  :host([dir="rtl"]) {
    --bp-slide-from: -100%;
  }
  [hidden] {
    display: none !important;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  :focus-visible {
    outline: var(--bp-focus-w) solid var(--bp-acc);
    outline-offset: var(--bp-focus-off);
  }
  @media (forced-colors: active) {
    :focus-visible {
      outline-color: Highlight;
    }
  }

  .shell {
    display: flex;
    flex-direction: column;
    block-size: 100%;
    min-block-size: 0;
    min-width: 0;
    scroll-padding: var(--bp-bar-h) var(--bp-s-6) var(--bp-s-9);
  }
  [data-bp="bar"] {
    flex: none;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: var(--bp-s-4);
    min-block-size: var(--bp-bar-h);
    padding: 0 var(--bp-s-5);
    border-block-end: 1px solid var(--bp-line);
    background: var(--bp-sheet);
    overflow-x: auto;
    scrollbar-width: none;
  }
  [data-bp="bar"]::-webkit-scrollbar {
    display: none;
  }
  [data-bp="bar"] slot {
    display: contents;
  }
  [data-bp="toggle-drawer"] {
    margin-inline-start: auto;
  }
  .ico {
    display: inline-grid;
    place-items: center;
    inline-size: 18px;
    block-size: 18px;
  }
  .ico:empty {
    display: none;
  }
  .bar-btn {
    box-sizing: border-box;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: var(--bp-s-3, 4px);
    block-size: var(--bp-hit, 32px);
    min-inline-size: var(--bp-hit, 32px);
    padding: 0 var(--bp-s-4, 8px);
    border: 0;
    border-radius: var(--bp-r-s, 6px);
    background: none;
    color: inherit;
    font: inherit;
    white-space: nowrap;
    cursor: pointer;
  }
  .bar-btn:hover {
    background: var(--bp-surf2, var(--mc-surface-variant, rgba(127, 127, 127, 0.14)));
  }
  .bar-btn[aria-pressed="true"],
  .bar-btn[aria-expanded="true"] {
    background: var(--bp-acc-soft, rgba(127, 127, 127, 0.14));
    color: var(--bp-acc, inherit);
  }
  .bar-btn[aria-disabled="true"] {
    opacity: 0.45;
    cursor: default;
  }
  .bar-btn[aria-disabled="true"]:hover {
    background: none;
  }
  .bar-btn:focus-visible {
    outline: var(--bp-focus-w, 2px) solid var(--bp-acc, currentColor);
    outline-offset: var(--bp-focus-off, 2px);
  }
  .bar-btn svg {
    inline-size: 18px;
    block-size: 18px;
  }

  .work {
    flex: 1;
    min-width: 0;
    min-block-size: 0;
    position: relative;
    display: grid;
    grid-template-columns: 0px minmax(0, 1fr) 0px;
  }
  /* The columns are written out per state: a custom property that changes here would restyle everything inside the studio. */
  .work[data-start] {
    grid-template-columns: var(--bp-layers-w) minmax(0, 1fr) 0px;
  }
  .work[data-open] {
    grid-template-columns: 0px minmax(0, 1fr) var(--bp-drawer-w);
  }
  .work[data-start][data-open] {
    grid-template-columns: var(--bp-layers-w) minmax(0, 1fr) var(--bp-drawer-w);
  }
  .work[data-narrow],
  .work[data-start][data-narrow],
  .work[data-open][data-narrow],
  .work[data-start][data-open][data-narrow] {
    grid-template-columns: 0px minmax(0, 1fr) 0px;
  }
  .work[data-start][data-narrow][data-rail],
  .work[data-start][data-open][data-narrow][data-rail] {
    grid-template-columns: var(--bp-rail-w, 72px) minmax(0, 1fr) 0px;
  }

  [data-bp="start"] {
    grid-column: 1;
    grid-row: 1;
    display: none;
    min-width: 0;
    min-inline-size: 0;
    overflow: hidden;
    background: var(--bp-sheet);
    border-inline-end: 1px solid var(--bp-line);
  }
  .work[data-start] [data-bp="start"] {
    display: flex;
    flex-direction: column;
  }
  .work[data-start][data-narrow]:not([data-rail]) [data-bp="start"],
  [data-bp="sheet"] {
    position: fixed;
    top: 0;
    right: 0; /* physical */
    bottom: 0;
    left: 0; /* physical */
    z-index: 20;
    border: 0;
  }

  :host([toggles]) .work[data-start][data-narrow]:not([data-rail]) [data-bp="start"] {
    top: var(--bp-bar-h);
  }
  .start-hint,
  .hint {
    margin: 0;
    padding: var(--bp-s-7) var(--bp-s-6);
    color: var(--bp-mute);
    font-size: var(--bp-t-label);
  }
  .hint {
    padding: var(--bp-s-7) 0;
  }
  .live {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Sidebar slide: the panel fades over the stage with opacity while the grid columns keep their old values. */
  [data-bp="start"],
  [data-bp="drawer"] {
    transition: opacity var(--bp-dur-sheet) ease;
  }
  [data-bp="start"][data-slide],
  [data-bp="drawer"][data-slide] {
    position: absolute;
    top: 0;
    bottom: 0;
    z-index: 4;
  }
  [data-bp="start"][data-slide] {
    display: flex;
    flex-direction: column;
    ${inlineSides('inset', '0', 'auto')}
    inline-size: var(--bp-layers-w);
  }
  [data-bp="drawer"][data-slide] {
    ${inlineSides('inset', 'auto', '0')}
    inline-size: var(--bp-drawer-w);
  }
  [data-bp="start"][data-slide="from"],
  [data-bp="start"][data-slide="out"],
  [data-bp="drawer"][data-slide="from"],
  [data-bp="drawer"][data-slide="out"] {
    opacity: 0;
  }

  [data-bp="stage"] {
    grid-column: 2;
    grid-row: 1;
    position: relative;
    min-width: 0;
    min-inline-size: 0;
    min-block-size: 0;
    display: grid;
    grid-template-columns: var(--bp-ruler) minmax(0, 1fr);
    grid-template-rows: var(--bp-ruler) minmax(0, 1fr);
    background: var(--bp-bg);
  }
  :host([data-sliding]) [data-bp="start"],
  :host([data-sliding]) [data-bp="drawer"] {
    pointer-events: none;
  }
  .shield,
  .zoomrow {
    position: absolute;
    top: 0;
    right: 0; /* physical */
    bottom: 0;
    left: 0; /* physical */
  }
  [data-bp="stage"] .shield {
    display: none;
    z-index: 30;
  }
  :host([data-sliding]) [data-bp="stage"] .shield {
    display: block;
  }
  [data-bp="stage"][data-rulers="off"] {
    grid-template-columns: 0 minmax(0, 1fr);
    grid-template-rows: 0 minmax(0, 1fr);
  }
  .corner {
    display: grid;
    place-items: center;
    overflow: hidden;
    font: var(--bp-t-ruler) var(--bp-font-mono);
    color: var(--bp-mute);
    border-inline-end: 1px solid var(--bp-hair2);
    border-block-end: 1px solid var(--bp-hair2);
  }
  [data-bp="ruler"] {
    position: relative;
    overflow: hidden;
    direction: ltr;
    color: var(--bp-mute);
    font: var(--bp-t-ruler) var(--bp-font-mono);
    pointer-events: none;
    user-select: none;
  }
  [data-bp="ruler"][data-axis="x"] {
    border-block-end: 1px solid var(--bp-hair2);
    background: repeating-linear-gradient(90deg, var(--bp-hair2) 0 1px, transparent 1px var(--bp-tick, 10px)) var(--bp-ro, 0px) bottom / calc(100% + var(--bp-tick, 10px)) 5px no-repeat;
  }
  [data-bp="ruler"][data-axis="y"] {
    border-inline-end: 1px solid var(--bp-hair2);
    background: repeating-linear-gradient(180deg, var(--bp-hair2) 0 1px, transparent 1px var(--bp-tick, 10px)) right top var(--bp-ro, 0px) / 5px calc(100% + var(--bp-tick, 10px)) no-repeat; /* physical */
  }
  [data-bp="ruler"] span {
    position: absolute;
  }
  [data-bp="ruler"][data-axis="x"] span {
    top: 2px;
    margin-inline-start: 3px;
  }
  [data-bp="ruler"][data-axis="y"] span {
    margin-top: 2px;
    margin-inline-start: 2px;
  }
  :host([data-bp-w="tiny"]) [data-bp="ruler"] span,
  :host([data-bp-w="narrow"]) [data-bp="ruler"] span {
    display: none;
  }

  [data-bp="grid"] {
    grid-column: 2;
    grid-row: 2;
    pointer-events: none;
    background-image: linear-gradient(var(--bp-hair) 1px, transparent 1px), linear-gradient(90deg, var(--bp-hair) 1px, transparent 1px);
    background-size: var(--bp-grid-step, var(--bp-grid)) var(--bp-grid-step, var(--bp-grid));
  }
  [data-bp="grid"][data-lines="off"] {
    background-image: none;
  }
  [data-bp="stage"][data-rulers="off"] [data-bp="grid"],
  [data-bp="stage"][data-rulers="off"] .field {
    grid-column: 1 / -1;
    grid-row: 1 / -1;
  }
  .field {
    grid-column: 2;
    grid-row: 2;
    position: relative;
    min-width: 0;
    min-inline-size: 0;
    min-block-size: 0;
    overflow: auto;
    scroll-padding: var(--bp-s-9) var(--bp-s-6) 96px;
    padding: 56px var(--bp-s-10) 64px;
  }
  :host([data-bp-w="narrow"]) .field,
  :host([data-bp-w="tiny"]) .field {
    padding: 48px var(--bp-s-6) 64px;
  }
  :host([centre-stage]) .field {
    display: grid;
    /* room for the selection frame and its handles beside the card */
    padding-left: 8px; /* physical */
    padding-right: 8px; /* physical */
  }
  :host([edge-to-edge]) .field {
    display: grid;
    padding: 0;
    overflow: hidden;
    scroll-padding: 0;
  }
  :host([edge-to-edge]) .content {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    justify-items: stretch;
    align-content: stretch;
    margin: 0;
    max-inline-size: none;
    min-block-size: 0;
  }
  .content {
    position: relative;
    display: grid;
    justify-items: start;
    align-content: start;
    margin: auto;
    max-inline-size: 100%;
  }
  [data-bp="callout"] {
    position: absolute;
    pointer-events: none;
    border: 1px solid var(--bp-acc);
    border-radius: var(--bp-r-xs);
  }
  [data-bp="callout"] output {
    position: absolute;
    top: -20px;
    padding: 0 var(--bp-s-3);
    border-radius: 4px;
    background: var(--bp-acc);
    color: var(--bp-acc-ink);
    font: var(--bp-t-meta) var(--bp-font-mono);
    white-space: nowrap;
  }
  :host([centre-stage]) [data-bp="callout"] output,
  :host([edge-to-edge]) [data-bp="callout"] output {
    top: auto;
    bottom: -20px;
    ${inlineSides('inset', '-1px', 'auto')}
  }
  [data-bp="width-callout"] {
    position: absolute;
    top: -28px;
    right: 0; /* physical */
    left: 0; /* physical */
    display: flex;
    align-items: center;
    gap: var(--bp-s-3);
    color: var(--bp-mute);
    font: var(--bp-t-meta) var(--bp-font-mono);
    pointer-events: none;
  }
  :host([centre-stage]) [data-bp="width-callout"],
  :host([edge-to-edge]) [data-bp="width-callout"] {
    overflow: hidden;
    white-space: nowrap;
  }
  [data-bp="width-callout"]::before,
  [data-bp="width-callout"]::after {
    content: "";
    flex: 1;
    block-size: 1px;
    background: var(--bp-line);
  }

  .zoomrow {
    grid-column: 1 / -1;
    grid-row: 1 / -1;
    z-index: 3;
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    padding: 0 14px 12px;
    pointer-events: none;
  }
  [data-bp="zoom"] {
    display: flex;
    align-items: center;
    gap: var(--bp-s-1);
    padding: 3px;
    border: 1px solid var(--bp-line);
    border-radius: var(--bp-r-pill);
    background: var(--bp-sheet);
    box-shadow: var(--bp-shadow-pill);
    pointer-events: auto;
  }
  [data-bp="zoom"][data-empty] {
    display: none;
  }
  [data-bp="zoom"] slot {
    display: contents;
  }

  [data-bp="drawer"] {
    grid-column: 3;
    grid-row: 1;
    min-width: 0;
    min-inline-size: 0;
    overflow: hidden;
    border-inline-start: 1px solid var(--bp-line);
  }
  .panel {
    display: flex;
    flex-direction: column;
    background: var(--bp-sheet);
    color: var(--bp-ink);
  }
  .head {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--bp-s-3);
    min-block-size: var(--bp-bar-h);
    padding: var(--bp-s-4) var(--bp-s-6);
    border-block-end: 1px solid var(--bp-line);
  }
  .head h2 {
    flex: 1;
    min-inline-size: 0;
    margin: 0;
    overflow: hidden;
    font: 600 var(--bp-t-head) var(--bp-font-ui);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ib {
    flex: none;
    display: grid;
    place-items: center;
    inline-size: var(--bp-hit);
    block-size: var(--bp-hit);
    padding: 0;
    border: 0;
    border-radius: var(--bp-r-s);
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .ib:hover {
    background: var(--bp-surf2);
  }
  .ib[aria-pressed="true"] {
    background: var(--bp-acc-soft);
    color: var(--bp-acc);
    box-shadow: inset 0 0 0 2px var(--bp-acc);
  }
  svg {
    display: block;
    flex: none;
  }
  :host([dir="rtl"]) svg[data-dir="mirror"] {
    transform: scaleX(-1);
  }
  .filt {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--bp-s-4);
    padding: var(--bp-s-4) var(--bp-s-6);
    border-block-end: 1px solid var(--bp-line);
    font-size: var(--bp-t-label);
  }
  .filt slot {
    display: contents;
  }
  [data-bp="modified-only"] {
    display: inline-flex;
    align-items: center;
    gap: var(--bp-s-4);
    min-block-size: var(--bp-hit);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .track {
    position: relative;
    flex: none;
    inline-size: 38px;
    block-size: 22px;
    border: 1px solid var(--bp-edge);
    border-radius: var(--bp-r-pill);
    background: var(--bp-surf2);
  }
  .track::after {
    content: "";
    position: absolute;
    top: 2px;
    ${inlineSides('inset', '2px', 'auto')}
    inline-size: 16px;
    block-size: 16px;
    border-radius: 50%;
    background: var(--bp-mute);
    transition: transform var(--bp-dur);
  }
  [aria-checked="true"] .track {
    border-color: var(--bp-acc);
    background: var(--bp-acc);
  }
  [aria-checked="true"] .track::after {
    background: var(--bp-acc-ink);
    transform: translateX(16px);
  }
  :host([dir="rtl"]) [aria-checked="true"] .track::after {
    transform: translateX(-16px);
  }
  .body {
    flex: 1;
    min-block-size: 0;
    min-width: 0;
    overflow: auto;
    scroll-padding: var(--bp-s-9) 0;
    padding: var(--bp-s-2) var(--bp-s-6) var(--bp-s-9);
  }
  .none {
    padding: var(--bp-s-7) 0;
    color: var(--bp-mute);
    font-size: var(--bp-t-label);
  }
  .none:empty {
    display: none;
  }

  [data-bp="sheet"][hidden] {
    display: none;
  }
  .stage-hint {
    position: absolute;
    top: var(--bp-s-7);
    right: var(--bp-s-6); /* physical */
    left: var(--bp-s-6); /* physical */
    margin: 0;
    color: var(--bp-mute);
    font-size: var(--bp-t-label);
    text-align: center;
    pointer-events: none;
  }
  [data-bp="sheet"] {
    block-size: 100vh;
    block-size: 100dvh;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    animation: bp-sheet-in var(--bp-dur-sheet) ease-out;
  }
  @keyframes bp-sheet-in {
    from {
      transform: translateX(var(--bp-slide-from, 100%));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      scroll-behavior: auto;
    }
  }
`;
