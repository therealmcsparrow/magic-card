import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

export const weatherPresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.weather.preset-classic'),
    description: t('design-studio.weather.preset-classic-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="16" cy="20" r="9" fill="#ffb300"/><rect x="30" y="14" width="22" height="10" rx="2" fill="currentColor"/><rect x="30" y="28" width="18" height="4" rx="2" fill="currentColor"/></svg>',
    values: {},
  },
  {
    id: 'compact',
    label: t('design-studio.weather.preset-compact'),
    description: t('design-studio.weather.preset-compact-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="18" cy="28" r="8" fill="#ffb300"/><rect x="30" y="23" width="20" height="10" rx="2" fill="currentColor"/></svg>',
    values: { show_condition: false, parts: { icon: { font_size: 36 }, temperature: { font_size: 26 } } },
  },
  {
    id: 'days',
    label: t('design-studio.weather.preset-days'),
    description: t('design-studio.weather.preset-days-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="16" cy="20" r="9" fill="#ffb300"/><rect x="30" y="14" width="22" height="10" rx="2" fill="currentColor"/><rect x="5" y="38" width="7" height="12" rx="2" fill="currentColor"/><rect x="15" y="38" width="7" height="12" rx="2" fill="currentColor"/><rect x="25" y="38" width="7" height="12" rx="2" fill="currentColor"/><rect x="35" y="38" width="7" height="12" rx="2" fill="currentColor"/><rect x="45" y="38" width="7" height="12" rx="2" fill="currentColor"/></svg>',
    values: { show_forecast: true, forecast_days: 5 },
  },
  {
    id: 'large',
    label: t('design-studio.weather.preset-large'),
    description: t('design-studio.weather.preset-large-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="16" cy="28" r="13" fill="#ffb300"/><rect x="32" y="18" width="22" height="18" rx="2" fill="currentColor"/></svg>',
    values: { show_condition: false, parts: { icon: { font_size: 72 }, temperature: { font_size: 52, font_weight: 200 } } },
  },
  {
    id: 'column',
    label: t('design-studio.weather.preset-column'),
    description: t('design-studio.weather.preset-column-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="28" cy="16" r="10" fill="#ffb300"/><rect x="17" y="31" width="22" height="10" rx="2" fill="currentColor"/><rect x="12" y="46" width="32" height="5" rx="2" fill="currentColor" fill-opacity=".5"/></svg>',
    values: { weather_layout: 'column', parts: { icon: { font_size: 64 }, temperature: { font_size: 34 } } },
  },
  {
    id: 'week',
    label: t('design-studio.weather.preset-week'),
    description: t('design-studio.weather.preset-week-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="16" cy="17" r="8" fill="#ffb300"/><rect x="30" y="12" width="20" height="10" rx="2" fill="currentColor"/><rect x="4" y="33" width="4" height="4" rx="1" fill="currentColor"/><circle cx="6" cy="43" r="2.5" fill="#ffb300"/><rect x="11" y="33" width="4" height="4" rx="1" fill="currentColor"/><circle cx="13" cy="43" r="2.5" fill="#ffb300"/><rect x="18" y="33" width="4" height="4" rx="1" fill="currentColor"/><circle cx="20" cy="43" r="2.5" fill="#ffb300"/><rect x="25" y="33" width="4" height="4" rx="1" fill="currentColor"/><circle cx="27" cy="43" r="2.5" fill="#ffb300"/><rect x="32" y="33" width="4" height="4" rx="1" fill="currentColor"/><circle cx="34" cy="43" r="2.5" fill="#ffb300"/><rect x="39" y="33" width="4" height="4" rx="1" fill="currentColor"/><circle cx="41" cy="43" r="2.5" fill="#ffb300"/><rect x="46" y="33" width="4" height="4" rx="1" fill="currentColor"/><circle cx="48" cy="43" r="2.5" fill="#ffb300"/></svg>',
    values: { show_forecast: true, forecast_days: 7, day_names: 'narrow', item_gap: 2 },
  },
  {
    id: 'blue',
    label: t('design-studio.weather.preset-blue'),
    description: t('design-studio.weather.preset-blue-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="2" y="6" width="52" height="44" rx="8" fill="#1f4e8c"/><circle cx="16" cy="20" r="9" fill="#ffb300"/><rect x="30" y="14" width="20" height="10" rx="2" fill="#fff"/><rect x="30" y="28" width="16" height="4" rx="2" fill="#dbe7ff"/></svg>',
    values: { parts: { background: { color: '#1f4e8c', radius: 16, shadow: 'soft' }, temperature: { color: '#ffffff' }, condition: { color: '#dbe7ff' } } },
  },
  {
    id: 'framed',
    label: t('design-studio.weather.preset-framed'),
    description: t('design-studio.weather.preset-framed-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="16" cy="20" r="9" fill="#ffb300"/><rect x="30" y="14" width="22" height="10" rx="2" fill="currentColor"/><rect x="3" y="35" width="50" height="18" rx="6" fill="none" stroke="currentColor" stroke-opacity=".6"/><rect x="10" y="39" width="8" height="10" rx="2" fill="currentColor"/><rect x="24" y="39" width="8" height="10" rx="2" fill="currentColor"/><rect x="38" y="39" width="8" height="10" rx="2" fill="currentColor"/></svg>',
    values: { show_forecast: true, forecast_days: 3, parts: { forecast: { border_width: 1, border_color: '#9e9e9e', radius: 12, padding: 4 } } },
  },
  {
    id: 'aurora',
    label: t('design-studio.weather.preset-aurora'),
    description: t('design-studio.weather.preset-aurora-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="2" y="6" width="52" height="44" rx="10" fill="#4db6ac" fill-opacity=".45"/><circle cx="16" cy="20" r="9" fill="#ffb300"/><rect x="30" y="18" width="20" height="10" rx="2" fill="currentColor"/></svg>',
    values: { parts: { background: { radius: 18, effects: [{ type: 'aurora' }] } } },
  },
];
