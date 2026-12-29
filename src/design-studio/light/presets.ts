import type { LightOptions } from '../../contracts/light-look';
import type { PartPreset } from '../common/fields';
import { t } from '../i18n';

const dot = (x: number, y: number, r: number, fill = '#ffb300') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const bar = (x: number, y: number, w: number, h: number, fill = 'currentColor', o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" fill-opacity="${o}"/>`;
const svg = (...shapes: string[]) => `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false">${shapes.join('')}</svg>`;

const SWATCHES = ['#ff5252', '#ffb300', '#4caf50', '#29b6f6', '#ab47bc', 2700, 4000, 6000];

export const lightPresets = (): PartPreset[] => [
  {
    id: 'classic',
    label: t('design-studio.light.preset-classic'),
    description: t('design-studio.light.preset-classic-help'),
    preview: svg(dot(11, 16, 7), bar(23, 13, 28, 6), bar(5, 34, 46, 10, '#ffb300', 0.6)),
    values: {},
  },
  {
    id: 'tile',
    label: t('design-studio.light.preset-tile'),
    description: t('design-studio.light.preset-tile-help'),
    preview: svg(dot(13, 16, 9, '#ffb30044'), dot(13, 16, 4), bar(27, 10, 24, 5), bar(27, 19, 16, 4, 'currentColor', 0.5), bar(5, 32, 46, 16, '#ffb300', 0.8)),
    values: { light_options: { icon_shape: 'circle', light_color: true, slider_style: 'thick', slider_height: 40, secondary: 'brightness', show_values: false, show_icons: false } satisfies LightOptions },
  },
  {
    id: 'tall',
    label: t('design-studio.light.preset-tall'),
    description: t('design-studio.light.preset-tall-help'),
    preview: svg(dot(11, 11, 6), bar(22, 8, 26, 6), bar(5, 22, 46, 28, '#ffb300', 0.25), bar(5, 22, 30, 28, '#ffb300')),
    values: { light_options: { light_color: true, slider_style: 'thick', slider_height: 60, show_values: false, show_icons: false, power: true } satisfies LightOptions },
  },
  {
    id: 'vertical',
    label: t('design-studio.light.preset-vertical'),
    description: t('design-studio.light.preset-vertical-help'),
    preview: svg(dot(28, 13, 9), bar(16, 27, 24, 5), bar(20, 35, 16, 4, 'currentColor', 0.5), bar(8, 45, 40, 6, '#ffb300', 0.7)),
    values: { light_options: { layout: 'vertical', icon_shape: 'circle', light_color: true, show_icons: false } satisfies LightOptions },
  },
  {
    id: 'swatches',
    label: t('design-studio.light.preset-swatches'),
    description: t('design-studio.light.preset-swatches-help'),
    preview: svg(dot(11, 13, 6), bar(22, 10, 26, 6), bar(5, 25, 46, 8, '#ffb300', 0.7), dot(10, 45, 5, '#ff5252'), dot(22, 45, 5), dot(34, 45, 5, '#4caf50'), dot(46, 45, 5, '#29b6f6')),
    values: { show_color: true, light_options: { color_control: 'hue', icon_shape: 'circle', light_color: true, swatches: SWATCHES } satisfies LightOptions },
  },
  {
    id: 'tabs',
    label: t('design-studio.light.preset-tabs'),
    description: t('design-studio.light.preset-tabs-help'),
    preview: svg(dot(11, 11, 6), bar(22, 8, 26, 6), bar(5, 22, 10, 9), bar(18, 22, 10, 9, 'currentColor', 0.4), bar(31, 22, 10, 9, 'currentColor', 0.4), bar(5, 38, 46, 10, '#ffb300', 0.7)),
    values: { show_color_temp: true, show_color: true, show_effect: true, light_options: { controls: 'tabs', temperature_track: true, color_control: 'hue_saturation', icon_shape: 'rounded', power: true } satisfies LightOptions },
  },
  {
    id: 'glow',
    label: t('design-studio.light.preset-glow'),
    description: t('design-studio.light.preset-glow-help'),
    preview: svg(dot(13, 16, 11, '#ffb30055'), dot(13, 16, 6), bar(28, 13, 23, 6), bar(5, 33, 46, 14, '#ffb300')),
    values: {
      light_options: { icon_shape: 'circle', light_color: true, slider_style: 'thick', slider_height: 24, show_icons: false } satisfies LightOptions,
      parts: { icon: { shadow: 'glow' }, brightness_fill: { effects: [{ type: 'glow' }] } },
    },
  },
  {
    id: 'minimal',
    label: t('design-studio.light.preset-minimal'),
    description: t('design-studio.light.preset-minimal-help'),
    preview: svg(dot(10, 28, 5), bar(20, 26, 30, 4, '#ffb300', 0.7)),
    values: { compact: true, light_options: { controls: 'inline', slider_style: 'thick', slider_height: 8, light_color: true, show_values: false, show_icons: false } satisfies LightOptions },
  },
];
