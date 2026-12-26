import { css } from 'lit';

/** The layout of the slider builder. The top bar, buttons and fields come from the shared studio styles. */
export const sliderBuilderStyles = css`
  :host {
    position: fixed;
    /* the inset and margin-inline shorthands came after Chromium 85 */
    top: 0;
    inset-inline-start: 0;
    inline-size: 100%;
    block-size: 100%;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--primary-background-color, #fafafa);
  }
  mc-ui-studio-frame {
    flex: 1 1 auto;
    min-block-size: 0;
    --mc-ground: var(--bp-bg);
    --mc-surface: var(--bp-sheet);
    --mc-surface-2: var(--bp-surf2);
    --mc-text: var(--bp-ink);
    --mc-text-2: var(--bp-mute);
    --mc-divider: var(--bp-line);
    --mc-field-border: var(--bp-edge);
    --mc-accent: var(--bp-acc);
    --mc-accent-tint: var(--bp-acc-soft);
    --mc-radius: var(--bp-r-s);
    --mc-font: var(--bp-font-ui);
    --mc-mono: var(--bp-font-mono);
  }

  .fr-bar {
    display: flex;
    flex: 1;
    flex-wrap: nowrap;
    align-items: center;
    gap: var(--bp-s-4);
    min-inline-size: 0;
    block-size: 100%;
  }
  .studio-title {
    margin: 0;
    font-size: var(--bp-t-bar);
  }
  .studio-title:focus-visible {
    outline: 2px solid var(--bp-acc);
    outline-offset: 2px;
  }
  .tname {
    flex: 0 1 16rem;
    min-inline-size: 6rem;
  }
  .tname .input {
    inline-size: 100%;
  }
  .tname .input[aria-invalid='true'] {
    border-color: var(--mc-error-ink, #b3261e);
  }
  .spacer {
    flex: 1;
  }
  .grp {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--bp-s-4);
  }
  .bar-btn.is-primary {
    background: var(--mc-accent-fill);
    color: var(--mc-on-accent, #fff);
  }

  .stage,
  .drawer {
    display: grid;
    gap: 16px;
    align-content: start;
    min-inline-size: 0;
    /* visually hidden inputs scroll with their row, not past the foot of the page */
    position: relative;
  }
  .stage p,
  .drawer p {
    margin: 0;
  }
  .stage {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 640px;
    margin: 0 auto;
  }
  .switches {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .notices {
    display: grid;
    gap: 12px;
  }
  .notices:empty {
    display: none;
  }
  .notices > div {
    display: grid;
    gap: 8px;
  }
  .as-copy {
    justify-self: start;
  }
  .colours {
    display: grid;
    gap: 12px;
  }
  .colours h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }
  .dlg p {
    margin: 0;
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  @media (max-width: 679px) {
    .fr-bar {
      flex-wrap: wrap;
      padding: var(--bp-s-3) 0;
    }
    .tname {
      flex: 1 1 8rem;
    }
    .spacer {
      display: none;
    }
    .grp {
      flex: 1 1 auto;
      justify-content: flex-end;
    }
  }
`;
