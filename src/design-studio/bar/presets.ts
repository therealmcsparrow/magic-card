import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

/** A small still bar: the track, the part that is filled, and what else it shows. */
function still(height: number, track: string, fill: string, extra = '', radius = height / 2): string {
  const y = 28 - height / 2;
  return `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="4" y="${y}" width="48" height="${height}" rx="${radius}" fill="${track}"/><rect x="4" y="${y}" width="30" height="${height}" rx="${radius}" fill="${fill}"/>${extra}</svg>`;
}
const GREY = 'rgba(128,128,128,.3)';
const TRAFFIC = [
  { from: 0, to: 60, color: '#4caf50' },
  { from: 60, to: 85, color: '#ff9800' },
  { from: 85, to: 100, color: '#f44336' },
];

export const barPresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.bar.preset-classic'),
    description: t('design-studio.bar.preset-classic-help'),
    preview: still(8, GREY, '#03a9f4'),
    values: {},
  },
  {
    id: 'thick',
    label: t('design-studio.bar.preset-thick'),
    description: t('design-studio.bar.preset-thick-help'),
    preview: still(18, GREY, '#7e57c2', '', 4),
    values: { bar_height: '18px', bar_color: '#7e57c2', parts: { track: { radius: 4 }, fill: { radius: 4 } } },
  },
  {
    id: 'traffic-light',
    label: t('design-studio.bar.preset-traffic-light'),
    description: t('design-studio.bar.preset-traffic-light-help'),
    preview: still(12, GREY, '#ff9800'),
    values: { bar_height: '12px', severity: TRAFFIC },
  },
  {
    id: 'stripes',
    label: t('design-studio.bar.preset-stripes'),
    description: t('design-studio.bar.preset-stripes-help'),
    preview: still(14, GREY, '#ff9800', '<path d="M8 35L18 21M18 35L28 21" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>'),
    values: { bar_height: '14px', bar_color: '#ff9800', parts: { fill: { effects: [{ type: 'stripes' }] } } },
  },
  {
    id: 'neon',
    label: t('design-studio.bar.preset-neon'),
    description: t('design-studio.bar.preset-neon-help'),
    preview: still(6, '#10151c', '#00e5ff'),
    values: { bar_height: '6px', bar_color: '#00e5ff', bar_background: '#10151c', parts: { fill: { effects: [{ type: 'glow', color: '#00e5ff' }] } } },
  },
  {
    id: 'outline',
    label: t('design-studio.bar.preset-outline'),
    description: t('design-studio.bar.preset-outline-help'),
    preview: still(16, 'transparent', '#26a69a', '<rect x="4" y="20" width="48" height="16" rx="8" fill="none" stroke="#26a69a" stroke-width="2"/>'),
    values: { bar_height: '16px', bar_color: '#26a69a', bar_background: 'transparent', parts: { track: { border_width: 2, border_color: '#26a69a', radius: 8 }, fill: { radius: 8 } } },
  },
  {
    id: 'column',
    label: t('design-studio.bar.preset-column'),
    description: t('design-studio.bar.preset-column-help'),
    preview: `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="21" y="4" width="14" height="48" rx="7" fill="${GREY}"/><rect x="21" y="22" width="14" height="30" rx="7" fill="#03a9f4"/></svg>`,
    values: { direction: 'vertical', bar_height: '14px', parts: { track: { radius: 7 }, fill: { radius: 7 } } },
  },
];
