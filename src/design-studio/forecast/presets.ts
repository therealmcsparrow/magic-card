import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

export const forecastPresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.forecast.preset-classic'),
    description: t('design-studio.forecast.preset-classic-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="6" y="10" width="10" height="4" rx="2" fill="currentColor"/><circle cx="11" cy="23" r="5" fill="#ffb300"/><rect x="6" y="34" width="10" height="6" rx="2" fill="currentColor"/><rect x="23" y="10" width="10" height="4" rx="2" fill="currentColor"/><circle cx="28" cy="23" r="5" fill="#ffb300"/><rect x="23" y="34" width="10" height="6" rx="2" fill="currentColor"/><rect x="40" y="10" width="10" height="4" rx="2" fill="currentColor"/><circle cx="45" cy="23" r="5" fill="#ffb300"/><rect x="40" y="34" width="10" height="6" rx="2" fill="currentColor"/></svg>',
    values: {},
  },
  {
    id: 'week',
    label: t('design-studio.forecast.preset-week'),
    description: t('design-studio.forecast.preset-week-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="3.0" y="12" width="5" height="4" rx="2" fill="currentColor"/><circle cx="5.5" cy="25" r="2.5" fill="#ffb300"/><rect x="3.0" y="34" width="5" height="6" rx="2" fill="currentColor"/><rect x="10.4" y="12" width="5" height="4" rx="2" fill="currentColor"/><circle cx="12.9" cy="25" r="2.5" fill="#ffb300"/><rect x="10.4" y="34" width="5" height="6" rx="2" fill="currentColor"/><rect x="17.8" y="12" width="5" height="4" rx="2" fill="currentColor"/><circle cx="20.3" cy="25" r="2.5" fill="#ffb300"/><rect x="17.8" y="34" width="5" height="6" rx="2" fill="currentColor"/><rect x="25.200000000000003" y="12" width="5" height="4" rx="2" fill="currentColor"/><circle cx="27.700000000000003" cy="25" r="2.5" fill="#ffb300"/><rect x="25.200000000000003" y="34" width="5" height="6" rx="2" fill="currentColor"/><rect x="32.6" y="12" width="5" height="4" rx="2" fill="currentColor"/><circle cx="35.1" cy="25" r="2.5" fill="#ffb300"/><rect x="32.6" y="34" width="5" height="6" rx="2" fill="currentColor"/><rect x="40.0" y="12" width="5" height="4" rx="2" fill="currentColor"/><circle cx="42.5" cy="25" r="2.5" fill="#ffb300"/><rect x="40.0" y="34" width="5" height="6" rx="2" fill="currentColor"/><rect x="47.400000000000006" y="12" width="5" height="4" rx="2" fill="currentColor"/><circle cx="49.900000000000006" cy="25" r="2.5" fill="#ffb300"/><rect x="47.400000000000006" y="34" width="5" height="6" rx="2" fill="currentColor"/></svg>',
    values: { num_forecasts: 7, show_precipitation: false },
  },
  {
    id: 'detailed',
    label: t('design-studio.forecast.preset-detailed'),
    description: t('design-studio.forecast.preset-detailed-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="6" y="6" width="10" height="4" rx="2" fill="currentColor"/><circle cx="11" cy="18" r="5" fill="#ffb300"/><rect x="6" y="27" width="10" height="5" rx="2" fill="currentColor"/><rect x="6" y="36" width="10" height="4" rx="2" fill="#1976d2"/><rect x="6" y="44" width="10" height="4" rx="2" fill="currentColor"/><rect x="23" y="6" width="10" height="4" rx="2" fill="currentColor"/><circle cx="28" cy="18" r="5" fill="#ffb300"/><rect x="23" y="27" width="10" height="5" rx="2" fill="currentColor"/><rect x="23" y="36" width="10" height="4" rx="2" fill="#1976d2"/><rect x="23" y="44" width="10" height="4" rx="2" fill="currentColor"/><rect x="40" y="6" width="10" height="4" rx="2" fill="currentColor"/><circle cx="45" cy="18" r="5" fill="#ffb300"/><rect x="40" y="27" width="10" height="5" rx="2" fill="currentColor"/><rect x="40" y="36" width="10" height="4" rx="2" fill="#1976d2"/><rect x="40" y="44" width="10" height="4" rx="2" fill="currentColor"/></svg>',
    values: { show_wind: true },
  },
  {
    id: 'tiles',
    label: t('design-studio.forecast.preset-tiles'),
    description: t('design-studio.forecast.preset-tiles-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="4" y="4" width="14" height="48" rx="4" fill="none" stroke="currentColor" stroke-opacity=".5"/><rect x="6" y="10" width="10" height="4" rx="2" fill="currentColor"/><circle cx="11" cy="23" r="5" fill="#ffb300"/><rect x="6" y="34" width="10" height="6" rx="2" fill="currentColor"/><rect x="21" y="4" width="14" height="48" rx="4" fill="none" stroke="currentColor" stroke-opacity=".5"/><rect x="23" y="10" width="10" height="4" rx="2" fill="currentColor"/><circle cx="28" cy="23" r="5" fill="#ffb300"/><rect x="23" y="34" width="10" height="6" rx="2" fill="currentColor"/><rect x="38" y="4" width="14" height="48" rx="4" fill="none" stroke="currentColor" stroke-opacity=".5"/><rect x="40" y="10" width="10" height="4" rx="2" fill="currentColor"/><circle cx="45" cy="23" r="5" fill="#ffb300"/><rect x="40" y="34" width="10" height="6" rx="2" fill="currentColor"/></svg>',
    values: { parts: { day: { border_width: 1, border_color: '#9e9e9e', radius: 12 } } },
  },
  {
    id: 'pills',
    label: t('design-studio.forecast.preset-pills'),
    description: t('design-studio.forecast.preset-pills-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="4" y="4" width="14" height="48" rx="7" fill="#1f4e8c"/><rect x="6" y="10" width="10" height="4" rx="2" fill="#fff"/><circle cx="11" cy="23" r="5" fill="#ffb300"/><rect x="6" y="34" width="10" height="6" rx="2" fill="#fff"/><rect x="21" y="4" width="14" height="48" rx="7" fill="#1f4e8c"/><rect x="23" y="10" width="10" height="4" rx="2" fill="#fff"/><circle cx="28" cy="23" r="5" fill="#ffb300"/><rect x="23" y="34" width="10" height="6" rx="2" fill="#fff"/><rect x="38" y="4" width="14" height="48" rx="7" fill="#1f4e8c"/><rect x="40" y="10" width="10" height="4" rx="2" fill="#fff"/><circle cx="45" cy="23" r="5" fill="#ffb300"/><rect x="40" y="34" width="10" height="6" rx="2" fill="#fff"/></svg>',
    values: { parts: { day: { background: '#1f4e8c', color: '#ffffff', radius: 30 }, label: { color: '#dbe7ff' }, low: { color: '#dbe7ff' }, rain: { color: '#dbe7ff' }, wind: { color: '#dbe7ff' } } },
  },
  {
    id: 'rain',
    label: t('design-studio.forecast.preset-rain'),
    description: t('design-studio.forecast.preset-rain-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="6" y="34" width="10" height="14" rx="2" fill="#1976d2"/><rect x="23" y="20" width="10" height="28" rx="2" fill="#1976d2"/><rect x="40" y="28" width="10" height="20" rx="2" fill="#1976d2"/></svg>',
    values: { show_temperature: false, parts: { rain: { color: '#1976d2', font_size: 14, font_weight: 600 } } },
  },
  {
    id: 'days',
    label: t('design-studio.forecast.preset-days'),
    description: t('design-studio.forecast.preset-days-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="4" y="10" width="10" height="4" rx="2" fill="currentColor"/><circle cx="20" cy="12" r="3" fill="#ffb300"/><rect x="28" y="10" width="24" height="4" rx="2" fill="currentColor" fill-opacity=".25"/><rect x="32" y="10" width="12" height="4" rx="2" fill="#1976d2"/><rect x="4" y="26" width="10" height="4" rx="2" fill="currentColor"/><circle cx="20" cy="28" r="3" fill="#ffb300"/><rect x="28" y="26" width="24" height="4" rx="2" fill="currentColor" fill-opacity=".25"/><rect x="28" y="26" width="12" height="4" rx="2" fill="#1976d2"/><rect x="4" y="42" width="10" height="4" rx="2" fill="currentColor"/><circle cx="20" cy="44" r="3" fill="#ffb300"/><rect x="28" y="42" width="24" height="4" rx="2" fill="currentColor" fill-opacity=".25"/><rect x="38" y="42" width="12" height="4" rx="2" fill="#1976d2"/></svg>',
    values: { forecast_layout: 'list', temp_bar: true, day_names: 'long', item_gap: 4, show_precipitation: false },
  },
  {
    id: 'spread',
    label: t('design-studio.forecast.preset-spread'),
    description: t('design-studio.forecast.preset-spread-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="10" cy="12" r="5" fill="#ffb300"/><rect x="4" y="26" width="12" height="5" rx="2" fill="currentColor"/><rect x="4" y="40" width="12" height="4" rx="2" fill="currentColor" fill-opacity=".25"/><rect x="5" y="40" width="7" height="4" rx="2" fill="#ef6c00"/><circle cx="28" cy="12" r="5" fill="#ffb300"/><rect x="22" y="26" width="12" height="5" rx="2" fill="currentColor"/><rect x="22" y="40" width="12" height="4" rx="2" fill="currentColor" fill-opacity=".25"/><rect x="26" y="40" width="7" height="4" rx="2" fill="#ef6c00"/><circle cx="46" cy="12" r="5" fill="#ffb300"/><rect x="40" y="26" width="12" height="5" rx="2" fill="currentColor"/><rect x="40" y="40" width="12" height="4" rx="2" fill="currentColor" fill-opacity=".25"/><rect x="42" y="40" width="7" height="4" rx="2" fill="#ef6c00"/></svg>',
    values: { temp_bar: true, item_gap: 12, parts: { range: { color: '#ef6c00' } } },
  },
  {
    id: 'bold',
    label: t('design-studio.forecast.preset-bold'),
    description: t('design-studio.forecast.preset-bold-help'),
    preview: '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><circle cx="16" cy="18" r="10" fill="#ffb300"/><rect x="6" y="34" width="20" height="10" rx="2" fill="currentColor"/><circle cx="41" cy="18" r="10" fill="#ffb300"/><rect x="31" y="34" width="20" height="10" rx="2" fill="currentColor"/></svg>',
    values: { num_forecasts: 4, parts: { icon: { font_size: 34 }, temperature: { font_size: 20, font_weight: 700 }, low: { opacity: 0.75 } } },
  },
];
