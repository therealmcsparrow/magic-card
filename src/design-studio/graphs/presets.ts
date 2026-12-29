import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

const LINE = 'M4 40L14 30L24 34L34 18L44 24L52 12';

/** A small still graph. */
function still(colour: string, width: number, extra: { fill?: boolean; points?: boolean; dark?: boolean } = {}): string {
  const back = extra.dark ? '<rect x="1" y="6" width="54" height="44" rx="4" fill="#10151c"/>' : '';
  const area = extra.fill ? `<path d="${LINE}L52 48L4 48Z" fill="${colour}" fill-opacity=".25"/>` : '';
  const points = extra.points
    ? [[4, 40], [14, 30], [24, 34], [34, 18], [44, 24], [52, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${colour}"/>`).join('')
    : '';
  return `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false">${back}${area}<path d="${LINE}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>${points}</svg>`;
}

export const graphPresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.graphs.preset-classic'),
    description: t('design-studio.graphs.preset-classic-help'),
    preview: still('#03a9f4', 2, { fill: true }),
    values: {},
  },
  {
    id: 'line-only',
    label: t('design-studio.graphs.preset-line-only'),
    description: t('design-studio.graphs.preset-line-only-help'),
    preview: still('#607d8b', 1.5),
    values: { fill: false, line_width: 1.5, show_labels: false },
  },
  {
    id: 'bold',
    label: t('design-studio.graphs.preset-bold'),
    description: t('design-studio.graphs.preset-bold-help'),
    preview: still('#e91e63', 5),
    values: { line_color: '#e91e63', fill_color: '#e91e63', line_width: 5, fill: false, parts: { line: { shadow: 'soft' } } },
  },
  {
    id: 'dots',
    label: t('design-studio.graphs.preset-dots'),
    description: t('design-studio.graphs.preset-dots-help'),
    preview: still('#26a69a', 1.5, { points: true }),
    values: { line_color: '#26a69a', fill: false, line_width: 1.5, show_points: true },
  },
  {
    id: 'soft-area',
    label: t('design-studio.graphs.preset-soft-area'),
    description: t('design-studio.graphs.preset-soft-area-help'),
    preview: still('#ff9800', 2, { fill: true }),
    values: { line_color: '#ff9800', fill_color: '#ff9800', parts: { area: { opacity: 0.35 }, meta: { font_size: 16, font_weight: 600 } } },
  },
  {
    id: 'smooth',
    label: t('design-studio.graphs.preset-smooth'),
    description: t('design-studio.graphs.preset-smooth-help'),
    preview: still('#7e57c2', 2.5, { fill: true }),
    values: { line_color: '#7e57c2', fill_color: '#7e57c2', curve: 'smooth', line_width: 2.5, show_last: true },
  },
  {
    id: 'steps',
    label: t('design-studio.graphs.preset-steps'),
    description: t('design-studio.graphs.preset-steps-help'),
    preview: still('#546e7a', 2),
    values: { line_color: '#546e7a', curve: 'step', grid_lines: 3, fill: false, show_extremes: true },
  },
  {
    id: 'neon',
    label: t('design-studio.graphs.preset-neon'),
    description: t('design-studio.graphs.preset-neon-help'),
    preview: still('#00e676', 2, { dark: true }),
    values: { line_color: '#00e676', fill: false, parts: { line: { effects: [{ type: 'glow', color: '#00e676' }] } } },
  },
];
