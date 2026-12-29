import { ARCS, gaugeLayout, type Arc } from '../../modules/controls/gauge-arc';
import type { GaugeModuleConfig } from '../../types';
import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

type Style = NonNullable<GaugeModuleConfig['gauge_style']>;

/** A small still gauge: the arc in pieces, from and to as fractions of it. */
function still(shape: Style | Arc, width: number, pieces: readonly [number, number, string][], extra = ''): string {
  const { cx, cy, r, a0, sweep } = typeof shape === 'string' ? ARCS[shape] : shape;
  const at = (f: number): string => {
    const rad = ((a0 + sweep * f) * Math.PI) / 180;
    return `${(cx + r * Math.cos(rad)).toFixed(1)} ${(cy + r * Math.sin(rad)).toFixed(1)}`;
  };
  const piece = ([from, to, colour]: readonly [number, number, string]): string =>
    `<path d="M${at(from)}A${r} ${r} 0 ${(to - from) * sweep > 180 ? 1 : 0} 1 ${at(to)}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
  return `<svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true" focusable="false"><g stroke-opacity="1">${piece([0, 0.999, 'rgba(128,128,128,.35)'])}${pieces.map(piece).join('')}</g>${extra}</svg>`;
}
const hand = (x: number, y: number, cy: number): string => `<path d="M50 ${cy}L${x} ${y}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="${cy}" r="4" fill="currentColor"/>`;

const arcOf = (start_angle: number, end_angle: number): Arc => gaugeLayout({ type: 'gauge', start_angle, end_angle } as GaugeModuleConfig).arc;

export const gaugePresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.gauge.preset-classic'),
    description: t('design-studio.gauge.preset-classic-help'),
    preview: still('half', 8, [[0, 0.6, '#03a9f4']], hand(60, 27, 55)),
    values: {},
  },
  {
    id: 'traffic-light',
    label: t('design-studio.gauge.preset-traffic-light'),
    description: t('design-studio.gauge.preset-traffic-light-help'),
    preview: still('half', 12, [[0, 0.5, '#4caf50'], [0.5, 0.8, '#ff9800'], [0.8, 1, '#f44336']], hand(60, 27, 55)),
    values: {
      range_style: 'segments',
      needle_style: 'pointer',
      thickness: 12,
      severity: [{ from: 0, to: 50, color: '#4caf50' }, { from: 50, to: 80, color: '#ff9800' }, { from: 80, to: 100, color: '#f44336' }],
    },
  },
  {
    id: 'ring',
    label: t('design-studio.gauge.preset-ring'),
    description: t('design-studio.gauge.preset-ring-help'),
    preview: still('full', 13, [[0, 0.62, '#03a9f4']]),
    values: { gauge_style: 'full', needle: false, thickness: 13, value_size: 20, show_name: false },
  },
  {
    id: 'dial',
    label: t('design-studio.gauge.preset-dial'),
    description: t('design-studio.gauge.preset-dial-help'),
    preview: still('three-quarter', 5, [[0, 0.6, '#03a9f4']], '<circle cx="67" cy="17" r="7" fill="#03a9f4"/>'),
    values: { gauge_style: 'three-quarter', needle_style: 'dot', thickness: 5, ticks: 10, value_size: 20 },
  },
  {
    id: 'cold-to-warm',
    label: t('design-studio.gauge.preset-cold-to-warm'),
    description: t('design-studio.gauge.preset-cold-to-warm-help'),
    preview: still('three-quarter', 10, [[0, 0.34, '#2196f3'], [0.34, 0.67, '#4caf50'], [0.67, 1, '#f44336']]),
    values: {
      gauge_style: 'three-quarter',
      range_style: 'gradient',
      needle_style: 'dot',
      thickness: 10,
      value_range_color: true,
      severity: [{ from: 0, to: 34, color: '#2196f3' }, { from: 34, to: 67, color: '#4caf50' }, { from: 67, to: 100, color: '#f44336' }],
    },
  },
  {
    id: 'speedometer',
    label: t('design-studio.gauge.preset-speedometer'),
    description: t('design-studio.gauge.preset-speedometer-help'),
    preview: still(arcOf(-120, 120), 6, [[0, 0.6, '#03a9f4']], hand(62, 22, arcOf(-120, 120).cy)),
    values: { start_angle: -120, end_angle: 120, cap: 'flat', thickness: 6, ticks: 6, minor_ticks: 4, needle_style: 'pointer', show_min_max: true },
  },
  {
    id: 'quarter-arc',
    label: t('design-studio.gauge.preset-quarter'),
    description: t('design-studio.gauge.preset-quarter-help'),
    preview: still(arcOf(-90, 0), 12, [[0, 0.34, '#4caf50'], [0.36, 0.67, '#ff9800'], [0.69, 1, '#f44336']]),
    values: {
      start_angle: -90,
      end_angle: 0,
      range_style: 'segments',
      range_gap: 3,
      cap: 'flat',
      needle: false,
      thickness: 12,
      value_position: 'below',
      severity: [{ from: 0, to: 34, color: '#4caf50' }, { from: 34, to: 67, color: '#ff9800' }, { from: 67, to: 100, color: '#f44336' }],
    },
  },
];
