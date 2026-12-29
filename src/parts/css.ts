import { css } from 'lit';

/** The boxes of the own layers and their motion, which only a viewer who has not asked for less of it gets. */
export const partsStyles = css`
  .mc-module-wrapper[data-mc-parts]:not([data-mc-placement]):not([data-mc-anchor]) {
    position: relative;
  }
  .mc-parts-box {
    position: absolute;
    left: var(--mc-px, 0px);
    top: var(--mc-py, 0px);
    width: var(--mc-pw, 0px);
    height: var(--mc-ph, 0px);
    z-index: 1;
    pointer-events: none;
  }
  .mc-parts-behind {
    z-index: -1;
  }
  /* a separator: layers lie on its line, above its effects, and the line does not run through their text */
  .mc-module-wrapper[data-mc-parts]:has(.mc-separator, .mc-separator-vertical) > .mc-parts-box:has(> .mc-parts-layer):not(.mc-parts-behind) {
    z-index: 2;
  }
  .mc-module-wrapper[data-mc-parts]:has(.mc-separator, .mc-separator-vertical) .mc-parts-move {
    --mc-halo: var(--ha-card-background, var(--card-background-color, #fff));
    text-shadow: 0 0 2px var(--mc-halo), 0 0 3px var(--mc-halo), 0 0 3px var(--mc-halo), 0 0 4px var(--mc-halo), 0 0 6px var(--mc-halo);
  }
  .mc-parts-layer,
  .mc-parts-move {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .mc-parts-layer {
    position: absolute;
    text-align: center;
    white-space: nowrap;
    line-height: 1.2;
  }
  .mc-parts-move,
  .mc-parts-svg {
    width: 100%;
    height: 100%;
  }
  .mc-parts-svg {
    background-position: center;
    background-repeat: no-repeat;
    background-size: contain;
    -webkit-mask-position: center;
    mask-position: center;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-size: contain;
    mask-size: contain;
  }
  @media (forced-colors: active) {
    .mc-parts-svg {
      forced-color-adjust: none;
    }
  }
  .mc-parts-fx {
    pointer-events: none;
  }
  /* colour cycle turns the hue, which white, black and grey do not have */
  .mc-parts-bg {
    --mca-color-cycle-bg-c: #f44;
    /* small shapes in the theme's accent would be lost on a surface of that same colour */
    --p: #fff;
    --mca-starfield-c: var(--p);
    --mca-meteor-shower-c: var(--p);
    --mca-bokeh-c: var(--p);
    --mca-matrix-rain-c: var(--p);
    --mca-smoke-c: var(--p);
    --mca-clouds-drift-c: var(--p);
    --mca-water-ripple-c: var(--p);
    --mca-fireworks-c: var(--p);
  }
  /* three bursts along a bar: a single one in the middle hides behind the fill */
  .mc-bar .mc-anim-fx[data-fx='fireworks'] > :nth-child(3n + 1) {
    left: 20%;
  }
  .mc-bar .mc-anim-fx[data-fx='fireworks'] > :nth-child(3n) {
    left: 80%;
  }
  :is(.mc-button-inner, .mc-clock, .mc-weather, .mc-forecast) > .mc-parts-fx > .mc-parts-bg,
  .mc-parts-bg[data-mc-area] > .mc-parts-bg {
    --p: currentColor;
    /* clouds are large and solid: the label has to stay readable in front of them */
    --mca-clouds-drift-c: color-mix(in srgb, currentColor 40%, transparent);
  }
  /* twice the class: the card's own rule for animated modules would put the box in the flow, without a height */
  i.mc-parts-fx,
  i.mc-parts-fx > i,
  .mc-parts-bg.mc-parts-bg,
  .mc-parts-bg > .mc-anim-fx {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    overflow: hidden;
    border-radius: inherit;
    pointer-events: none;
  }
  :is(.mc-button-inner, .mc-clock, .mc-weather, .mc-forecast) > .mc-parts-fx {
    z-index: -1;
  }
  /* these lie on the card itself, where white is not seen in a light theme */
  [data-mc-line],
  .mc-parts-box > .mc-parts-bg {
    --l: var(--primary-text-color, #fff);
  }
  @media (prefers-reduced-motion: no-preference) {
    i[data-mc-fill] {
      animation: 2s linear infinite;
    }
    i[data-mc-fill='stripes'] {
      background: linear-gradient(45deg, var(--c, var(--l, #fff)) 25%, #0000 0 50%, var(--c, var(--l, #fff)) 0 75%, #0000 0) 0 0 / 16px 16px;
      animation-name: mc-parts-stripes;
      opacity: 0.35;
    }
    i[data-mc-fill='shine'] {
      background: linear-gradient(105deg, #0000 40%, var(--c, var(--l, #fff)) 50%, #0000 60%) 0 0 / 300% 100%;
      animation-name: mc-parts-shine;
      opacity: 0.7;
    }
    i[data-mc-fill='wave'] {
      background: linear-gradient(90deg, #0000, var(--c, var(--l, #fff)), #0000) 0 0 / 60px 100%;
      animation-name: mc-parts-wave;
      opacity: 0.45;
    }
    i[data-mc-fill='glow'] {
      box-shadow: inset 0 0 8px 3px var(--c, var(--l, #fff));
      animation-name: mc-parts-glow;
      animation-timing-function: ease-in-out;
    }
    path[data-mc-fill] {
      fill: none;
      stroke: var(--c, var(--l, #fff));
      animation: mc-parts-dash 2s linear infinite;
    }
    path[data-mc-fill='stripes'] {
      stroke-dasharray: 3 3;
      --o: -6;
      opacity: 0.5;
    }
    path[data-mc-fill='wave'] {
      stroke-dasharray: 12 12;
      --o: -24;
      opacity: 0.45;
    }
    path[data-mc-fill='shine'] {
      stroke-dasharray: 15 115;
      --o: -130;
      opacity: 0.7;
    }
    path[data-mc-fill='glow'] {
      filter: drop-shadow(0 0 4px var(--c, var(--l, #fff)));
      animation: mc-parts-glow 2s ease-in-out infinite;
    }
    [data-mc-move='pulse'] {
      animation: mc-parts-pulse 2s ease-in-out infinite;
    }
    [data-mc-move='spin'] {
      animation: mc-parts-spin 2s linear infinite;
    }
    [data-mc-move='blink'] {
      animation: mc-parts-blink 2s steps(1, end) infinite;
    }
    [data-mc-move='float'] {
      animation: mc-parts-float 2s ease-in-out infinite;
    }
  }
  .mc-parts-box[offscreen] [data-mc-move] {
    animation-play-state: paused;
  }
  @keyframes mc-parts-skew {
    from,
    to {
      transform: skew(var(--mc-skx, 0deg), var(--mc-sky, 0deg));
    }
  }
  @keyframes mc-parts-pulse {
    50% {
      transform: scale(var(--mc-pulse, 1.15));
    }
  }
  @keyframes mc-parts-spin {
    to {
      transform: rotate(1turn);
    }
  }
  @keyframes mc-parts-blink {
    50% {
      clip-path: inset(50%);
    }
  }
  @keyframes mc-parts-stripes {
    to {
      background-position: 16px 0;
    }
  }
  @keyframes mc-parts-shine {
    from {
      background-position: 100% 0;
    }
  }
  @keyframes mc-parts-wave {
    to {
      background-position: 60px 0;
    }
  }
  @keyframes mc-parts-dash {
    to {
      stroke-dashoffset: var(--o);
    }
  }
  @keyframes mc-parts-glow {
    50% {
      opacity: 0.15;
    }
  }
  @keyframes mc-parts-float {
    50% {
      transform: translateY(-6%);
    }
  }
`;
