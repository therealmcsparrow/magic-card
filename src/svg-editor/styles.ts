import { css, type CSSResult } from 'lit';
import { editorTokens } from '../css/editor-system';
import { editorPrimitives } from '../ui-kit/css/primitives';
import { kitCss } from '../ui-kit/css/extras';
import { kitLip } from '../ui-kit/css/lip';

// Styles of <mc-svg-editor>: layout only (canvas stack, tree row drag states, responsive rules); the kit supplies tokens and primitives.
export const editorStyles: CSSResult[] = [
  editorTokens,
  editorPrimitives,
  ...kitCss,
  kitLip,
  css`
    :host {
      --art-accent: #d9622b;
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: block;
      font-family: var(--mc-font);
      font-size: 0.875rem;
      line-height: 1.4;
    }
    .sr,
    .skips button:not(:focus) {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .skips {
      position: absolute;
      z-index: 20;
      top: 8px;
      left: 8px;
      inset-inline: 8px auto;
      display: flex;
      gap: 4px;
    }
    .skips button:focus {
      background: var(--mc-surface);
      box-shadow: var(--mc-shadow-float);
    }
    .layer {
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--mc-ground);
    }
    h1,
    h2,
    h3,
    h4,
    p,
    ul {
      margin: 0;
    }
    .sentinel {
      position: absolute;
    }
    .banners,
    .result {
      position: absolute;
      z-index: 4;
      left: 12px;
      right: 12px;
      inset-inline: 12px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      pointer-events: none;
    }
    .banners {
      top: 12px;
    }
    .result {
      bottom: 12px;
    }
    .banners > *,
    .result > * {
      max-width: min(100%, 560px);
      pointer-events: auto;
      box-shadow: var(--mc-shadow-float);
    }
    /* the kit tints are see-through: back them with the surface so the drawing under a notice never shows through the text */
    .banners > .notice.notice,
    .result > .notice.notice {
      background: linear-gradient(var(--nt), var(--nt)) var(--mc-surface);
    }
    .notice.info {
      --nt: var(--mc-accent-tint);
    }
    .notice.success {
      --nt: var(--mc-success-tint);
    }
    .notice.warn {
      --nt: var(--mc-warn-tint);
    }
    .notice.error {
      --nt: var(--mc-error-tint);
    }
    .banners .notice > .icon-btn {
      align-self: flex-start;
      margin: -4px -6px -4px 0;
    }
    .banners details ul {
      padding-inline-start: 18px;
    }
    .center-msg {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 24px;
      overflow: auto;
    }
    .topbar .nm-label {
      font-size: 0.8125rem;
      white-space: nowrap;
    }
    .topbar .nm-field {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .topbar .nm-field .name {
      flex: 0 1 180px;
      min-width: 96px;
      max-width: 40vw;
    }

    /* the start window and the confirmations */
    .start {
      display: grid;
      gap: 12px;
    }
    .start .tiles {
      grid-template-columns: repeat(auto-fit, minmax(132px, 1fr));
    }
    .start .tile {
      min-height: 72px;
      font: inherit;
      font-size: 0.8125rem;
    }
    .start .tile[aria-expanded='true'] {
      border-color: var(--mc-accent);
      background: var(--mc-accent-tint);
    }
    .start #start-status:empty {
      margin-block-start: -12px;
    }
    .startform textarea {
      font-size: 1rem;
      resize: vertical;
      min-height: 9em;
    }

    .startform {
      display: grid;
      gap: 8px;
    }
    .acts {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .confirm,
    .dlg {
      display: grid;
      gap: 12px;
    }
    .foot {
      display: contents;
    }

    [data-layout='stacked'] .center {
      order: 1;
    }
    [data-layout='stacked'] .rail {
      order: 2;
    }
    [data-layout='stacked'] .stagebox {
      flex: none;
      min-height: max(320px, 70vh);
    }
    .insp {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-height: 0;
      overflow: auto;
      padding: 12px;
      background: var(--mc-surface);
    }
    .insp {
      padding: 12px 16px;
    }
    .center {
      grid-area: center;
      display: flex;
      flex-direction: column;
      gap: 8px;
      position: relative;
      min-width: 0;
      min-height: 0;
      padding: 8px;
      overflow: auto;
    }
    .center > .toolbar {
      align-self: flex-start;
      max-width: 100%;
    }
    .toolbar .zoom,
    .zoomp .zoom {
      min-width: 4ch;
      text-align: center;
      font: 0.75rem var(--mc-mono);
    }
    .toolbar [aria-expanded='true'] {
      background: var(--mc-accent-tint);
      color: var(--mc-accent-ink);
    }
    /* the notices are siblings of the stage inside this box: the stage keeps its pointer and key capture to itself */
    .stagebox {
      position: relative;
      display: flex;
      flex: 1 1 auto;
      min-height: 320px;
    }
    .stage {
      position: relative;
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      border-radius: var(--mc-radius-lg);
      background-color: var(--mc-canvas);
      background-image: linear-gradient(color-mix(in srgb, var(--mc-canvas-dot) 45%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--mc-canvas-dot) 45%, transparent) 1px, transparent 1px);
      background-size: 16px 16px;
      direction: ltr;
    }
    :host([dir='rtl']) .stage > .hint {
      direction: rtl;
    }
    .stage.tool-hand {
      cursor: grab;
    }
    .stage.tool-hand:active {
      cursor: grabbing;
    }
    .stage:not(.tool-select, .tool-node, .tool-pen, .tool-hand) {
      cursor: crosshair;
    }
    .stage > svg,
    .stage > mc-path-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    .stage > svg {
      pointer-events: none;
    }
    .stage > mc-path-canvas {
      border-radius: 0;
    }
    .board {
      fill: var(--mc-surface);
    }
    .ghost {
      opacity: 0.7;
    }
    .selbox,
    .rubber,
    .trail,
    .pvw path {
      fill: none;
      stroke: var(--mc-accent);
      stroke-width: 1.5;
      stroke-dasharray: 5 3;
    }
    .rubber,
    .pvw path {
      fill: var(--mc-accent-tint);
    }
    .trail {
      stroke-dasharray: none;
    }
    .pvw path {
      vector-effect: non-scaling-stroke;
    }
    .cross {
      stroke: var(--mc-accent);
      stroke-width: 1.5;
    }
    .stage > .hint {
      position: absolute;
      inset: auto 24px 24px;
      pointer-events: none;
    }
    .stage > .hint .empty {
      background: var(--mc-surface);
    }
    .stagebox > .opts {
      position: absolute;
      z-index: 4;
      top: 12px;
      inset-inline-end: 12px;
      padding: 8px;
      border-radius: var(--mc-radius);
      background: var(--mc-surface);
      box-shadow: var(--mc-shadow-float);
    }
    .opts,
    .pointbar,
    .pad {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 8px 12px;
    }
    .opts .field,
    .pointbar .field {
      width: 96px;
    }
    .grid2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .row-u {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .layers,
    .lib,
    .libmsg,
    .pt-panel {
      display: grid;
      gap: 12px;
    }
    .lib .rows .row .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .lib .rows .row {
      flex-wrap: nowrap;
    }
    /* seven borderless icon buttons on one line at the panel's own width: they shrink from 28 to 24 px (never smaller) */
    .layers > .acts {
      flex-wrap: nowrap;
      gap: 2px;
    }
    .layers > .acts .icon-btn {
      flex: 0 1 28px;
      min-width: 24px;
      height: 28px;
      --mdc-icon-size: 18px;
    }

    /* the shape picker over the canvas */
    .picker {
      position: absolute;
      z-index: 11;
      top: 8px;
      inset-inline-start: 64px;
      width: 340px;
      max-width: calc(100% - 72px);
      max-height: calc(100% - 16px);
      overflow: auto;
      padding: 12px;
      display: grid;
      gap: 12px;
      background: var(--mc-surface);
      border: 1px solid var(--mc-divider);
      border-radius: var(--mc-radius-lg);
      box-shadow: var(--mc-shadow-float);
    }
    .picker.sheet {
      position: fixed;
      top: auto;
      inset-inline: 0;
      bottom: 0;
      width: auto;
      max-width: none;
      max-height: 60vh;
      border-radius: var(--mc-radius-xl, 16px) var(--mc-radius-xl, 16px) 0 0;
    }
    .pick-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .picker .tiles {
      grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
    }

    /* the layer tree: kit rows, nowrap, borderless 24 px buttons */
    .tree {
      display: grid;
      gap: 2px;
    }
    .tree .row {
      flex-wrap: nowrap;
      gap: 0;
      scroll-margin-block: 48px;
      -webkit-touch-callout: none;
      font-size: 0.8125rem;
      font-weight: 500;
    }
    .tree .row .icon-btn.xs {
      width: 24px;
      height: 24px;
    }
    .tree .row .icon-btn[aria-pressed='true'] {
      background: transparent;
    }
    .tree .row .icon-btn:focus-visible {
      outline-offset: -2px;
    }
    .tree .row .chip {
      flex: none;
      margin-inline-start: 4px;
    }
    .grip {
      touch-action: none;
      cursor: grab;
    }
    .row.off .nm {
      opacity: 0.55;
    }
    .row.dragging {
      opacity: 0.5;
    }
    .tree.dragging {
      user-select: none;
      cursor: grabbing;
    }
    .row.drop-before {
      box-shadow: inset 0 2px 0 var(--mc-accent);
    }
    .row.drop-after {
      box-shadow: inset 0 -2px 0 var(--mc-accent);
    }
    .row.drop-into {
      outline: 2px solid var(--mc-accent);
      outline-offset: -2px;
    }
    .row.drop-no {
      outline: 2px dashed currentColor;
      outline-offset: -2px;
      cursor: not-allowed;
    }
    .dstat {
      min-height: 1.4em;
    }
    .dstat.is-no {
      font-weight: 600;
    }
    .nm {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .rename {
      flex: 1;
      min-width: 0;
      min-height: 28px;
      padding: 2px 8px;
    }

    /* the preview popover */
    .pv {
      display: grid;
      gap: 12px;
      width: min(100%, 336px);
    }
    .pv-g {
      display: grid;
      gap: 6px;
    }
    .pv-row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 12px;
    }
    .pv-tile {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 40px;
      min-height: 40px;
      padding: 8px;
      border: 1px solid var(--mc-divider);
      border-radius: var(--mc-radius);
    }
    .help-list {
      display: grid;
      gap: 6px;
      padding-inline-start: 18px;
      font-size: 0.8125rem;
    }
    .pop-body {
      display: grid;
      gap: 8px;
    }
    .pop-body:focus {
      outline: none;
    }
    .bool-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    @media (max-width: 300px) {
      .bool-grid {
        grid-template-columns: 1fr;
      }
    }
    /* the image editor inside <mc-ui-studio-frame>: the frame lays out the bar, rail, stage and drawer */
    mc-ui-studio-frame {
      flex: 1;
      min-block-size: 0;
      --bp-layers-w: 56px;
    }
    .ftop,
    .zoomp {
      display: contents;
    }
    .frail {
      display: flex;
      justify-content: center;
      padding-block: 8px;
    }
    .frail .rail {
      flex-direction: column;
      inline-size: 56px;
      padding: 0;
      border: 0;
      overflow: visible;
    }
    .zoomp {
      pointer-events: auto;
    }
    .center.fstage {
      grid-area: auto;
      inline-size: 100%;
      block-size: 100%;
      min-inline-size: 0;
      max-inline-size: 100%;
      min-block-size: 0;
      gap: 0;
      padding: 0;
      overflow: hidden;
    }
    .fstage .stagebox,
    [data-layout='stacked'] .fstage .stagebox {
      flex: 1 1 auto;
      min-height: 0;
    }
    .fstage .stage {
      border-radius: 0;
      background: none;
    }
    .fover {
      position: absolute;
      z-index: 5;
      inset-block-start: 8px;
      inset-inline: 8px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      pointer-events: none;
    }
    .fover > *,
    .fover .img-meter :is(button, a, .kib) {
      pointer-events: auto;
    }
    .fover > .img-meter {
      align-self: stretch;
      padding: 0 4px;
      border: 0;
      background: none;
      pointer-events: none;
    }
    .fover .img-meter .bar {
      background: transparent;
      box-shadow: inset 0 0 0 1px var(--bp-edge, var(--mc-divider));
    }
    .fstage > .dims {
      position: absolute;
      z-index: 2;
      margin: 0;
      transform: translateX(-100%);
      white-space: nowrap;
      pointer-events: none;
      color: var(--bp-mute, inherit);
    }
    .dims {
      font: 0.75rem var(--mc-mono);
      opacity: 0.75;
    }
    .tabs {
      position: sticky;
      inset-block-start: calc(-1 * var(--bp-s-2, 8px));
      z-index: 2;
      display: flex;
      gap: 4px;
      margin-block: calc(-1 * var(--bp-s-2, 8px)) 0;
      padding-block: var(--bp-s-2, 8px) 12px;
      background: var(--bp-sheet);
    }
    .tabs [role='tab'] {
      flex: 1;
      min-block-size: 32px;
      border: 1px solid var(--mc-divider);
      border-radius: var(--mc-radius);
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .tabs [aria-selected='true'] {
      background: var(--bp-acc-soft);
      color: var(--bp-acc);
    }
    mc-ui-studio-frame .switch {
      background: var(--bp-mute);
    }
    mc-ui-studio-frame .switch::after {
      background: var(--bp-sheet);
    }
    mc-ui-studio-frame .switch[aria-checked='true'] {
      background: var(--bp-acc);
    }
    mc-ui-studio-frame .switch[aria-checked='true']::after {
      background: var(--bp-acc-ink);
    }
    .insp .seg {
      flex-wrap: wrap;
      overflow-x: visible;
    }
    .insp .seg > button {
      flex: 1 1 auto;
      justify-content: center;
    }
    .ftop .topbar {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      gap: var(--bp-s-4, 8px);
      min-block-size: 0;
      padding: 0;
      border: 0;
      background: none;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .ftop .topbar::-webkit-scrollbar {
      display: none;
    }
    /* the reason a button is disabled is read out through aria-describedby and never takes room in the bar */
    .ftop .topbar .help {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .ftop .topbar .title:not(.sr) {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ftop .topbar h1.title {
      flex: none;
    }
    .ftop .topbar .nm-field {
      min-width: auto;
    }
    [data-layout='stacked'] .ftop .topbar,
    [data-layout='compact'] .ftop .topbar {
      flex-wrap: wrap;
      gap: var(--bp-s-3, 4px);
      padding-block: var(--bp-s-3, 4px);
    }
    /* the name field gives way to the buttons beside it before the bar takes another row or scrolls */
    .layer:not([data-layout='wide']) .ftop .nm-field {
      flex: 0 1 340px;
    }
    .layer:not([data-layout='wide']) .ftop .nm-field .name {
      flex: 1 1 96px;
      inline-size: auto;
    }
    .layer:not([data-layout='wide']) .ftop .name .input {
      inline-size: 0;
      min-inline-size: 100%;
    }
    /* in the smallest windows the label sits above the field */
    .layer[data-layout='compact'] .ftop .nm-field {
      flex: 1 1 152px;
    }
    .layer[data-layout='stacked'] .ftop .nm-field {
      flex: 1 1 calc(100% - 48px);
    }
    .layer[data-layout='compact'] .ftop .nm-field .name,
    .layer[data-layout='stacked'] .ftop .nm-field .name {
      max-width: none;
    }
    .layer[data-layout='compact'] .ftop .nm-field,
    .layer[data-layout='stacked'] .ftop .nm-field {
      flex-wrap: wrap;
      gap: 0 8px;
    }
    .layer[data-layout='compact'] .ftop .nm-label,
    .layer[data-layout='stacked'] .ftop .nm-label {
      flex: 1 0 100%;
    }
    [data-layout='stacked'] .ftop .topbar .spacer,
    [data-layout='compact'] .ftop .topbar .spacer {
      display: none;
    }
    .ftop .topbar .spacer {
      margin-inline-start: calc(-1 * var(--bp-s-4, 8px));
    }
    .ftop .topbar .name .input {
      block-size: var(--bp-hit, 32px);
    }
    /* Done keeps the accent fill; size, icon and focus ring come from the shared bar button */
    .ftop .bar-btn.is-primary,
    .ftop .bar-btn.is-primary:hover {
      background: var(--mc-accent-fill);
      color: var(--mc-on-accent);
    }
    .ftop .bar-btn.is-primary:hover {
      box-shadow: inset 0 0 0 999px rgba(255, 255, 255, 0.1);
    }
    .tabs [role='tab']:focus-visible {
      outline: 2px solid var(--mc-accent);
      outline-offset: 2px;
    }
    .drawer-body .insp,
    .drawer-body .layers {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 0;
      background: none;
      overflow: visible;
    }
    @media (prefers-reduced-motion: reduce) {
      .insp,
      .tabs [role='tab'] {
        transition: none;
      }
    }
    @media (forced-colors: active) {
      .row[aria-selected='true'] {
        outline: 3px solid Highlight;
      }
    }
  `,
];
