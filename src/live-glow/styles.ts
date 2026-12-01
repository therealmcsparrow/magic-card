import { css } from 'lit';

// The bloom is one radial gradient on the target's ::before (four sides, not inset: Chromium 85) that reads the bloom
// token; the target becomes a positioned, isolated box only while it is on, at zero specificity so a position the card
// set itself wins. A Quiet target stands still while its entity is off.
export const styles = css`
  :where([mc-live='on']) {
    position: relative;
    isolation: isolate;
  }
  [mc-live='on']::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: -1;
    pointer-events: none;
    border-radius: inherit;
    background: radial-gradient(circle, var(--mc-glow-bloom, transparent) 0%, transparent 70%);
  }
  [mc-live-quiet][mc-live='off'],
  [mc-live-quiet][mc-live='off'] * {
    animation: none !important;
  }
`;
