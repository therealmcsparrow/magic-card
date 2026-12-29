import { css } from 'lit';

export const lightLookStyles = css`
  .mc-light--look .mc-light-info {
    min-width: 0;
  }

  .mc-light--look .mc-light-header > .mc-light-control {
    flex: 1;
    min-width: 0;
  }

  .mc-light--vertical .mc-light-header {
    flex-direction: column;
    text-align: center;
  }

  .mc-light--vertical .mc-light-header > .mc-light-control {
    align-self: stretch;
    flex: none;
  }

  .mc-light-toggle--circle,
  .mc-light-toggle--rounded,
  .mc-light-toggle--square {
    width: 42px;
    height: 42px;
    margin: 0;
    flex: none;
    background: color-mix(in srgb, currentColor 20%, transparent);
  }

  .mc-light-toggle--rounded {
    border-radius: 12px;
  }

  .mc-light-toggle--square {
    border-radius: 0;
  }

  .mc-light-power,
  .mc-light-tab {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    min-width: 32px;
    min-height: 32px;
    padding: 0;
    border: 1px solid var(--mc-border);
    border-radius: var(--mc-radius-sm);
    background: none;
    color: inherit;
    cursor: pointer;
  }

  .mc-light-power[aria-pressed='true'],
  .mc-light-tab[aria-pressed='true'] {
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 20%, transparent);
    border-color: var(--primary-color, #03a9f4);
  }

  .mc-light-power:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .mc-light-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--mc-gap-sm);
  }

  .mc-light--look button:focus-visible,
  .mc-light--look select:focus-visible,
  .mc-light--look input:focus-visible,
  .mc-light--look .mc-tile-slider:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: 2px;
  }

  /* a transparent border keeps a low slider at least 24 px high to touch */
  .mc-light--sized .mc-tile-slider {
    height: var(--mc-light-slider-height);
    border-block: calc(max(0px, 24px - var(--mc-light-slider-height)) / 2) solid transparent;
  }

  .mc-light--thick .mc-tile-slider {
    --mc-slider-radius: 14px;
  }

  .mc-light--thick:not(.mc-light--sized) .mc-tile-slider {
    height: 48px;
  }

  .mc-light--thick .mc-tile-slider-bar::after {
    display: none;
  }

  .mc-light-track-temperature .mc-tile-slider-background,
  .mc-light-hue .mc-tile-slider-background,
  .mc-light-saturation .mc-tile-slider-background {
    opacity: 1;
  }

  .mc-light-track-temperature .mc-tile-slider-background {
    background: linear-gradient(to right, #ffa040, #fff3e0, #cfe2ff);
  }

  .mc-light-hue .mc-tile-slider-background {
    background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  }

  .mc-light-saturation .mc-tile-slider-background {
    background: linear-gradient(to right, #fff, hsl(var(--mc-light-hue, 0) 100% 50%));
  }

  .mc-light-track-temperature .mc-tile-slider[data-mc-rtl] .mc-tile-slider-background,
  .mc-light-hue .mc-tile-slider[data-mc-rtl] .mc-tile-slider-background,
  .mc-light-saturation .mc-tile-slider[data-mc-rtl] .mc-tile-slider-background {
    transform: scaleX(-1);
  }

  .mc-light-track-temperature .mc-tile-slider-bar,
  .mc-light-hue .mc-tile-slider-bar,
  .mc-light-saturation .mc-tile-slider-bar {
    background-color: transparent;
  }

  .mc-light-track-temperature .mc-tile-slider-bar::after,
  .mc-light-hue .mc-tile-slider-bar::after,
  .mc-light-saturation .mc-tile-slider-bar::after {
    display: block;
    background: #fff;
    box-shadow: 0 0 2px 1px rgb(0 0 0 / 60%);
  }

  .mc-light-swatches {
    display: flex;
    flex-wrap: wrap;
    gap: var(--mc-gap-sm);
  }

  .mc-light-swatch {
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid var(--mc-border);
    border-radius: 50%;
    cursor: pointer;
  }

  .mc-light-swatch:disabled {
    cursor: default;
    opacity: 0.5;
  }

  @media (prefers-reduced-motion: reduce) {
    .mc-light--look .mc-tile-slider-bar {
      transition: none;
    }
  }
`;
