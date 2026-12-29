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

/** A small still ring: the track and the part of it that is filled, both in percent of the whole circle. */
function ring(track: number, fill: number, color: string, turn: number, dash = ''): string {
  const arc = (share: number, stroke: string): string =>
    `<circle cx="28" cy="28" r="20" fill="none" stroke="${stroke}" stroke-width="7" pathLength="100" stroke-dasharray="${dash && share === track ? dash : `${share} 100`}" transform="rotate(${turn} 28 28)"/>`;
  return `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false">${arc(track, GREY)}${arc(fill, color)}</svg>`;
}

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
    id: 'blocks',
    label: t('design-studio.bar.preset-blocks'),
    description: t('design-studio.bar.preset-blocks-help'),
    preview: still(14, GREY, '#03a9f4', '<path d="M14 21v14M24 21v14M34 21v14M44 21v14" stroke="#fff" stroke-width="2"/>', 2),
    values: { bar_height: '14px', bar_options: { segments: 10, segment_gap: 3 }, parts: { track: { radius: 2 }, fill: { radius: 0 } } },
  },
  {
    id: 'scale',
    label: t('design-studio.bar.preset-scale'),
    description: t('design-studio.bar.preset-scale-help'),
    preview: still(8, GREY, '#26a69a', '<path d="M4 35v5M16 35v5M28 35v5M40 35v5M52 35v5" stroke="#888" stroke-width="1"/>'),
    values: { bar_color: '#26a69a', bar_options: { ticks: 4, show_min_max: true, value_position: 'above' } },
  },
  {
    id: 'column',
    label: t('design-studio.bar.preset-column'),
    description: t('design-studio.bar.preset-column-help'),
    preview: `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><rect x="21" y="4" width="14" height="48" rx="7" fill="${GREY}"/><rect x="21" y="22" width="14" height="30" rx="7" fill="#03a9f4"/></svg>`,
    values: { direction: 'vertical', bar_height: '14px', parts: { track: { radius: 7 }, fill: { radius: 7 } } },
  },
  {
    id: 'ring',
    label: t('design-studio.bar.preset-ring'),
    description: t('design-studio.bar.preset-ring-help'),
    preview: ring(100, 62, '#03a9f4', -90),
    values: { bar_options: { shape: 'circle', thickness: 10, size: 140 }, parts: { value: { font_size: 24 } } },
  },
  {
    id: 'half-ring',
    label: t('design-studio.bar.preset-half-ring'),
    description: t('design-studio.bar.preset-half-ring-help'),
    preview: ring(50, 31, '#26a69a', 180),
    values: { bar_color: '#26a69a', bar_options: { shape: 'half', thickness: 12, size: 180, show_min_max: true }, parts: { value: { font_size: 24 } } },
  },
  {
    id: 'three-quarter',
    label: t('design-studio.bar.preset-three-quarter'),
    description: t('design-studio.bar.preset-three-quarter-help'),
    preview: ring(75, 47, '#ff9800', 135),
    values: { severity: TRAFFIC, bar_options: { shape: 'three_quarter', thickness: 9, range_style: 'gradient' }, parts: { value: { font_size: 24 } } },
  },
  {
    id: 'segmented-ring',
    label: t('design-studio.bar.preset-segmented-ring'),
    description: t('design-studio.bar.preset-segmented-ring-help'),
    preview: ring(100, 62, '#7e57c2', -90, '7 3'),
    values: { bar_color: '#7e57c2', bar_options: { shape: 'circle', segments: 20, segment_gap: 3, thickness: 12, cap: 'flat' }, parts: { value: { font_size: 24 } } },
  },
];
