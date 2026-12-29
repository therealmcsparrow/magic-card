import { css } from 'lit';

/** The box around a preview, in the colours a Home Assistant without a theme of its own gives a card. */
export const previewTheme = css`
  :host {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    min-inline-size: 0;
    padding: 24px 16px;
    border-radius: 12px;
    border: 1px solid var(--divider-color);
    color-scheme: light;
    color: var(--primary-text-color);
    background: var(--card-background-color);
    --primary-color: #03a9f4;
    --card-background-color: #ffffff;
    --ha-card-background: #ffffff;
    --primary-background-color: #fafafa;
    --secondary-background-color: #e5e5e5;
    --primary-text-color: #212121;
    --secondary-text-color: #5f6368;
    --text-primary-color: #ffffff;
    --divider-color: rgba(0, 0, 0, 0.12);
    --error-color: #db4437;
  }
  :host([dark]) {
    color-scheme: dark;
    --card-background-color: #1c1c1c;
    --ha-card-background: #1c1c1c;
    --primary-background-color: #111111;
    --secondary-background-color: #202020;
    --primary-text-color: #e1e1e1;
    --secondary-text-color: #9b9b9b;
    --divider-color: rgba(225, 225, 225, 0.12);
  }
`;
