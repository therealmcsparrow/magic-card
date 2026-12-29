import { css } from 'lit';

/** The motion of the tap signs, only for a viewer who has not asked for less motion. */
export const buttonStateStyles = css`
  .mc-button-live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: no-preference) {
    [data-mc-button~='spin'] .mc-anim-icon {
      animation: mc-button-spin 1s linear infinite;
    }
    [data-mc-button~='failed'] .mc-button-inner {
      animation: mc-button-shake 0.4s ease-in-out;
    }
  }
  @keyframes mc-button-spin {
    to {
      transform: rotate(1turn);
    }
  }
  @keyframes mc-button-shake {
    20%,
    60% {
      transform: translateX(-4px);
    }
    40%,
    80% {
      transform: translateX(4px);
    }
  }
`;
