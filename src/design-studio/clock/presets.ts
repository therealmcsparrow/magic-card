import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

export const clockPresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.clock.preset-classic'),
    description: t('design-studio.clock.preset-classic-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="8" y="18" width="40" height="13" rx="2" fill="currentColor"/><rect x="14" y="36" width="28" height="5" rx="2" fill="currentColor"/></svg>',
    values: {},
  },
  {
    id: 'large',
    label: t('design-studio.clock.preset-large'),
    description: t('design-studio.clock.preset-large-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="2" y="16" width="52" height="22" rx="2" fill="currentColor"/></svg>',
    values: { show_date: false, parts: { time: { font_size: 56, font_weight: 200, letter_spacing: 1 } } },
  },
  {
    id: 'seconds',
    label: t('design-studio.clock.preset-seconds'),
    description: t('design-studio.clock.preset-seconds-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="4" y="18" width="34" height="11" rx="2" fill="currentColor"/><rect x="40" y="21" width="12" height="8" rx="2" fill="currentColor"/><rect x="6" y="35" width="44" height="5" rx="2" fill="currentColor"/></svg>',
    values: { show_seconds: true, date_format: 'long', parts: { time: { font_size: 36 }, date: { font_size: 13 } } },
  },
  {
    id: 'calendar',
    label: t('design-studio.clock.preset-calendar'),
    description: t('design-studio.clock.preset-calendar-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="14" y="16" width="28" height="8" rx="2" fill="currentColor"/><rect x="4" y="30" width="48" height="10" rx="2" fill="currentColor"/></svg>',
    values: { date_format: 'long', parts: { time: { font_size: 22, font_weight: 400 }, date: { font_size: 18, font_weight: 600 } } },
  },
  {
    id: 'dial',
    label: t('design-studio.clock.preset-dial'),
    description: t('design-studio.clock.preset-dial-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="28" cy="28" r="23" stroke-width="2"/><path d="M28 28V15M28 28l10 6" stroke-width="3"/></svg>',
    values: { clock_face: 'analogue', date_format: 'long' },
  },
  {
    id: 'station',
    label: t('design-studio.clock.preset-station'),
    description: t('design-studio.clock.preset-station-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false" fill="none" stroke-linecap="round"><circle cx="28" cy="28" r="25" fill="#fff" stroke="#222" stroke-width="3"/><path d="M28 28V14M28 28h14" stroke="#222" stroke-width="3"/><path d="M28 32L18 17" stroke="#d32f2f" stroke-width="1.5"/></svg>',
    values: {
      clock_face: 'analogue', marks: 'minutes', numerals: 'all', show_seconds: true, second_hand: 'smooth', show_date: false,
      parts: { face: { color: '#ffffff' }, marks: { color: '#222222' }, hour: { color: '#222222' }, minute: { color: '#222222' }, second: { color: '#d32f2f' } },
    },
  },
  {
    id: 'navy',
    label: t('design-studio.clock.preset-navy'),
    description: t('design-studio.clock.preset-navy-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="2" y="6" width="52" height="44" rx="8" fill="#1f2a44"/><rect x="10" y="18" width="36" height="12" rx="2" fill="#fff"/><rect x="16" y="36" width="24" height="5" rx="2" fill="#c8d2f0"/></svg>',
    values: { parts: { background: { color: '#1f2a44', radius: 16, shadow: 'soft' }, time: { color: '#ffffff' }, date: { color: '#c8d2f0' } } },
  },
  {
    id: 'neon',
    label: t('design-studio.clock.preset-neon'),
    description: t('design-studio.clock.preset-neon-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="2" y="6" width="52" height="44" rx="8" fill="#0b1020" stroke="#00e5ff" stroke-width="2"/><rect x="10" y="20" width="36" height="12" rx="2" fill="#00e5ff"/></svg>',
    values: { show_seconds: true, parts: { background: { color: '#0b1020', radius: 12, border_width: 2, border_color: '#00e5ff' }, time: { color: '#00e5ff', shadow: 'glow' }, date: { color: '#80f2ff' } } },
  },
  {
    id: 'aurora',
    label: t('design-studio.clock.preset-aurora'),
    description: t('design-studio.clock.preset-aurora-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="2" y="6" width="52" height="44" rx="10" fill="#4db6ac" fill-opacity=".45"/><rect x="10" y="20" width="36" height="12" rx="2" fill="currentColor"/></svg>',
    values: { parts: { background: { radius: 18, effects: [{ type: 'aurora' }] }, time: { font_size: 44 } } },
  },
];
