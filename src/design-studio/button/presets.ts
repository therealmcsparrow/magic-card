import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

/** A small still button: its off and on state next to each other. */
const still = (off: string, on: string, radius: number, extra = ''): string =>
  `<svg viewBox="0 0 56 40" width="56" height="40" aria-hidden="true" focusable="false"><rect x="2" y="8" width="24" height="24" rx="${radius}" ${off}/><rect x="30" y="8" width="24" height="24" rx="${radius}" ${on}/>${extra}</svg>`;
const GREY = 'fill="rgba(128,128,128,.35)"';

export const buttonPresets = (): PartPreset[] => [
  {
    id: 'plain',
    label: t('design-studio.button.preset-plain'),
    description: t('design-studio.button.preset-plain-help'),
    preview: still(GREY, GREY, 6),
    values: {},
  },
  {
    id: 'two-lines',
    label: t('design-studio.button.preset-two-lines'),
    description: t('design-studio.button.preset-two-lines-help'),
    preview: still(GREY, GREY, 8, '<path d="M7 18h14M9 23h10M35 18h14M37 23h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    values: { button_options: { press: 'shrink', second_line: true }, design: { border_radius: '14px' } },
  },
  {
    id: 'row',
    label: t('design-studio.button.preset-row'),
    description: t('design-studio.button.preset-row-help'),
    preview: `<svg viewBox="0 0 56 40" width="56" height="40" aria-hidden="true" focusable="false"><rect x="2" y="8" width="52" height="24" rx="8" ${GREY}/><circle cx="13" cy="20" r="6" fill="currentColor"/><path d="M24 17h22M24 23h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    values: {
      button_options: { second_line: true },
      design: { icon_position: 'left', content_align: 'start', icon_size: '32px', icon_gap: '14px', border_radius: '14px' },
    },
  },
  {
    id: 'keycap',
    label: t('design-studio.button.preset-keycap'),
    description: t('design-studio.button.preset-keycap-help'),
    preview: still('fill="#455a64"', 'fill="#455a64"', 7, '<path d="M2 32h24M30 32h24" stroke="#1c2733" stroke-width="3"/>'),
    values: {
      button_options: { press: 'sink' },
      design: { background: '#455a64', color: '#eceff1', border_radius: '8px', box_shadow: '0 3px 0 #1c2733' },
      icon_color: '#eceff1',
      states: { on: { icon_color: '#ffca28' } },
    },
  },
  {
    id: 'lit',
    label: t('design-studio.button.preset-lit'),
    description: t('design-studio.button.preset-lit-help'),
    preview: still(GREY, 'fill="#ffb300"', 7),
    values: {
      states: {
        on: { icon_color: '#3e2723', design: { background: '#ffb300', color: '#3e2723' } },
        unavailable: { design: { opacity: 0.5 } },
      },
    },
  },
  {
    id: 'glow',
    label: t('design-studio.button.preset-glow'),
    description: t('design-studio.button.preset-glow-help'),
    preview: still('fill="#1c2733"', 'fill="#1c2733" stroke="#4fc3f7" stroke-width="2"', 7, '<rect x="28" y="6" width="28" height="28" rx="9" fill="#4fc3f7" opacity=".3"/>'),
    values: {
      icon_color: '#90a4ae',
      design: { background: '#1c2733', color: '#eceff1', border_radius: '14px' },
      states: {
        on: { icon_color: '#4fc3f7', design: { box_shadow: '0 0 16px rgba(79, 195, 247, 0.7)' } },
        pressed: { design: { background: '#263849' } },
        unavailable: { design: { opacity: 0.5 } },
      },
    },
  },
  {
    id: 'outline',
    label: t('design-studio.button.preset-outline'),
    description: t('design-studio.button.preset-outline-help'),
    preview: still('fill="none" stroke="#9e9e9e" stroke-width="1.5"', 'fill="#43a047"', 12),
    values: {
      button_style: 'outline',
      design: { border_radius: '999px' },
      states: { on: { icon_color: '#ffffff', design: { background: '#2e7d32', color: '#ffffff' } } },
    },
  },
  {
    id: 'answer',
    label: t('design-studio.button.preset-answer'),
    description: t('design-studio.button.preset-answer-help'),
    preview: still('fill="#2e7d32"', 'fill="#c62828"', 7, '<path d="M8 20l4 4 8-8" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M37 15l10 10M47 15L37 25" stroke="#fff" stroke-width="2.5"/>'),
    values: {
      feedback: { enabled: true },
      states: {
        busy: { design: { opacity: 0.75 } },
        done: { icon_color: '#ffffff', design: { background: '#2e7d32', color: '#ffffff' } },
        failed: { icon_color: '#ffffff', design: { background: '#c62828', color: '#ffffff' } },
      },
    },
  },
];
