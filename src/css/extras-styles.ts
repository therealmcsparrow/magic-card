import { css } from 'lit';

export const extrasViewStyles = css`
  .mc-clock-time {
    overflow-wrap: anywhere;
    font-size: 2rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .mc-clock-dial {
    width: 9rem;
    max-width: 100%;
    height: auto;
    aspect-ratio: 1;
    overflow: visible;
    fill: none;
    stroke-linecap: round;
  }

  .mc-clock-face {
    stroke: var(--divider-color, #8884);
    stroke-width: 2;
  }

  .mc-clock-marks {
    stroke: var(--mc-design-color, var(--primary-text-color));
    stroke-width: 1.2;
  }

  .mc-clock-numerals {
    fill: var(--mc-design-color, var(--primary-text-color));
    font-size: 9px;
    text-anchor: middle;
    dominant-baseline: central;
  }

  .mc-clock-hour {
    stroke: var(--mc-design-color, var(--primary-text-color));
    stroke-width: 4.5;
  }

  .mc-clock-minute {
    stroke: var(--mc-design-color, var(--primary-text-color));
    stroke-width: 3;
  }

  .mc-clock-second {
    stroke: var(--primary-color, #03a9f4);
    stroke-width: 1.2;
  }

  .mc-clock-sweep {
    transform-origin: 50px 50px;
    animation: mc-clock-sweep 60s linear infinite;
  }

  @keyframes mc-clock-sweep {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .mc-clock-date {
    overflow-wrap: anywhere;
    font-size: var(--mc-font-size-sm);
    color: var(--mc-design-color, var(--mc-text-secondary));
  }

  .mc-weather-now {
    display: flex;
    align-items: center;
    gap: var(--mc-gap-md);
  }

  .mc-weather-now.mc-weather-now--column {
    flex-direction: column;
    text-align: center;
  }

  .mc-weather-temp {
    font-size: 2rem;
    font-weight: 600;
  }

  .mc-weather-condition {
    font-size: var(--mc-font-size-md);
    color: var(--mc-design-color, var(--mc-text-secondary));
  }

  .mc-forecast-templow {
    font-size: var(--mc-font-size-sm);
    color: var(--mc-design-color, var(--mc-text-secondary));
  }

  .mc-forecast-range {
    display: block;
    position: relative;
    width: 100%;
    min-width: 32px;
    height: 6px;
    overflow: hidden;
    border-radius: 3px;
    background: var(--mc-border);
    color: var(--mc-primary);
  }

  .mc-forecast-range-fill {
    position: absolute;
    inset-block: 0;
    min-width: 4px;
    border-radius: inherit;
    background: currentColor;
  }

  /* long day names need more room than a column has; further days scroll */
  .mc-forecast.mc-forecast--long > .mc-forecast-item {
    flex: 0 0 auto;
  }

  /* one day per row; fixed widths keep every temperature bar the same length */
  .mc-forecast.mc-forecast--list {
    flex-direction: column;
    overflow-x: visible;
  }

  .mc-forecast.mc-forecast--list > .mc-forecast-item {
    flex: none;
    flex-direction: row;
    flex-wrap: wrap;
    min-width: 0;
    gap: var(--mc-gap-sm);

    > .mc-forecast-label:first-child {
      order: -3;
      width: 3.5em;
      text-align: start;
    }

    > :not(span) {
      order: -2;
    }

    > .mc-forecast-templow {
      order: -1;
      width: 3.5em;
      text-align: end;
    }

    > .mc-forecast-temp {
      order: 1;
      width: 3.5em;
      text-align: end;
    }

    > .mc-forecast-range {
      width: 30%;
    }

    > .mc-forecast-precip,
    > .mc-forecast-wind {
      order: 2;
      margin-inline-start: auto;
    }
  }

  .mc-forecast.mc-forecast--list.mc-forecast--long > .mc-forecast-item > .mc-forecast-label:first-child {
    width: 6.5em;
  }

  .mc-forecast-empty {
    font-size: var(--mc-font-size-sm);
    color: var(--mc-design-color, var(--mc-text-secondary));
  }

  .mc-video-bg-media {
    width: 100%;
    display: block;
  }

  /* Video background placeholder */
  .mc-video-bg-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 120px;
    background: var(--mc-border);
    border-radius: var(--mc-radius-md);
  }

  .mc-video-bg-placeholder ha-icon {
    --mdc-icon-size: var(--mc-icon-size-lg);
    color: var(--mc-text-secondary);
  }

  .mc-camera-fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    background: var(--mc-border);
    color: var(--mc-text-secondary);
    font-size: var(--mc-font-size-md);
  }

  .mc-camera-fallback ha-icon {
    margin-right: var(--mc-gap-sm);
  }

  .mc-graphs-meta {
    flex: none;
    white-space: nowrap;
  }

  /* No line yet (loading, no entity, no numeric history): a quiet empty area, never a fake curve */
  .mc-graphs-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1px dashed var(--mc-border);
    font-size: var(--mc-font-size-xs);
    color: var(--mc-design-color, var(--mc-text-secondary));
  }

  /* Image fallback */
  .mc-image-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--mc-border);
    color: var(--mc-text-secondary);
  }
`;
