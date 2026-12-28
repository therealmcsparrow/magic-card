import { css } from 'lit';

/** The layout of the design studio. The top bar, buttons and fields come from the shared studio styles. */
export const designStudioStyles = css`
  :host {
    position: fixed;
    /* physical sides: inset, inset-inline-start and inset-inline-end came after Chromium 85 */
    top: 0;
    left: 0; /* physical */
    right: 0; /* physical */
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

  /* without color-mix() the fills of the kit are no colour, and Save and Discard would be white on white */
  @supports not (color: color-mix(in srgb, red 50%, blue)) {
    :host {
      --mc-error-fill: #b3261e;
    }
    mc-ui-studio-frame {
      --mc-accent-fill: var(--bp-acc);
      --mc-on-accent: var(--bp-acc-ink);
    }
  }

  /* without popover the message is not on the top layer: keep it above the settings sheet of the frame */
  mc-ui-toast::part(toast) {
    z-index: 21;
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
    flex: none;
    margin: 0;
    font-size: var(--bp-t-bar);
    white-space: nowrap;
  }
  .vr {
    flex: none;
    inline-size: 1px;
    block-size: 24px;
    background: var(--bp-line);
  }
  .chips {
    display: flex;
    flex: none;
    gap: var(--bp-s-3);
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
  /* the drawer clips what sticks out, and scrolls sideways for it */
  .drawer .field-reset {
    margin-inline-end: 0;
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

  @media (max-width: 1023px) {
    .vr,
    .studio-kind {
      display: none;
    }
    /* out of sight, still the heading of the page */
    .studio-title:not(:focus-visible) {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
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
