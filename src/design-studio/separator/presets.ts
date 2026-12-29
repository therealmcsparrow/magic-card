import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

/** A small still line. */
const still = (colour: string, width: number, extra = ''): string =>
  `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><path d="M4 28H52" stroke="${colour}" stroke-width="${width}" ${extra}/></svg>`;

export const separatorPresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.separator.preset-classic'),
    description: t('design-studio.separator.preset-classic-help'),
    preview: still('rgba(128,128,128,.6)', 1),
    values: {},
  },
  {
    id: 'bold',
    label: t('design-studio.separator.preset-bold'),
    description: t('design-studio.separator.preset-bold-help'),
    preview: still('#607d8b', 6),
    values: { separator_width: '4px', separator_color: '#607d8b' },
  },
  {
    id: 'dashed',
    label: t('design-studio.separator.preset-dashed'),
    description: t('design-studio.separator.preset-dashed-help'),
    preview: still('#7e57c2', 3, 'stroke-dasharray="9 5"'),
    values: { separator_style: 'dashed', separator_width: '2px', separator_color: '#7e57c2' },
  },
  {
    id: 'dotted',
    label: t('design-studio.separator.preset-dotted'),
    description: t('design-studio.separator.preset-dotted-help'),
    preview: still('#26a69a', 4, 'stroke-dasharray="4 5"'),
    values: { separator_style: 'dotted', separator_width: '4px', separator_color: '#26a69a' },
  },
  {
    id: 'pills',
    label: t('design-studio.separator.preset-pills'),
    description: t('design-studio.separator.preset-pills-help'),
    preview: still('#5c6bc0', 5, 'stroke-dasharray="6 9" stroke-linecap="round"'),
    values: { separator_width: '4px', separator_color: '#5c6bc0', line_shape: { length: 60, dash: 14, gap: 8, round: true } },
  },
  {
    id: 'double',
    label: t('design-studio.separator.preset-double'),
    description: t('design-studio.separator.preset-double-help'),
    preview: `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><path d="M4 24H52M4 32H52" stroke="#8d6e63" stroke-width="2"/></svg>`,
    values: { separator_width: '2px', separator_color: '#8d6e63', line_shape: { double: true } },
  },
  {
    id: 'accent',
    label: t('design-studio.separator.preset-accent'),
    description: t('design-studio.separator.preset-accent-help'),
    preview: `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><path d="M7 28H22" stroke="#ef6c00" stroke-width="6" stroke-linecap="round"/></svg>`,
    values: { separator_width: '6px', separator_color: '#ef6c00', line_shape: { length: 20, align: 'start', round: true } },
  },
  {
    id: 'glow',
    label: t('design-studio.separator.preset-glow'),
    description: t('design-studio.separator.preset-glow-help'),
    preview: still('#00e5ff', 3, 'style="filter:drop-shadow(0 0 3px #00e5ff)"'),
    values: { separator_width: '2px', separator_color: '#00e5ff', parts: { line: { shadow: 'glow' } } },
  },
  {
    id: 'shine',
    label: t('design-studio.separator.preset-shine'),
    description: t('design-studio.separator.preset-shine-help'),
    preview: still('#ffb300', 3),
    values: { separator_width: '3px', separator_color: '#ffb300', parts: { line: { effects: [{ type: 'shine', duration: 3 }] } } },
  },
  {
    id: 'heading',
    label: t('design-studio.separator.preset-heading'),
    description: t('design-studio.separator.preset-heading-help'),
    preview: `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false"><path d="M4 28H16M40 28H52" stroke="rgba(128,128,128,.6)" stroke-width="2"/><path d="M20 28H36" stroke="currentColor" stroke-width="6"/></svg>`,
    values: { layers: [{ id: 'title', kind: 'text', text: t('design-studio.separator.preset-heading-text'), x: 25, y: 10, w: 50, h: 80, font_size: 13, font_weight: 600 }] },
  },
];
