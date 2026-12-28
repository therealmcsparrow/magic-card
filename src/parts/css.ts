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
  .mc-parts-shape {
    box-sizing: border-box;
  }
  @media (forced-colors: active) {
    .mc-parts-shape,
    .mc-parts-svg {
      forced-color-adjust: none;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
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
  @keyframes mc-parts-pulse {
    50% {
      transform: scale(1.15);
    }
  }
  @keyframes mc-parts-spin {
    to {
      transform: rotate(1turn);
    }
  }
  @keyframes mc-parts-blink {
    50% {
      opacity: 0;
    }
  }
  @keyframes mc-parts-float {
    50% {
      transform: translateY(-6%);
    }
  }
`;
