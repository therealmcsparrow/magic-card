import type { CardModule, MagicCardConfig, RowConfig } from '../types';
import { controlReserve } from '../modules/controls/controls.needs';
import { childSlots } from '../utils/module-path';

/**
 * Height in px of a module with default settings on a card 400 px wide, plus the 8 px gap: 48, or its own number for the few
 * types that differ a lot (magic-card.js carries them). A layout module is as high as its tallest visible column. Hidden,
 * `background` and `overlay` modules take no height, nor does a video or poster that shares its container (`shared`): it
 * lies behind the others. Modules that a display condition hides count: the config does not tell.
 */
const moduleHeight = (m: CardModule, shared?: unknown): number => {
  const slots = childSlots(m)?.map((modules) => modules.filter((child) => !child?.hidden));
  if (/^[bo]/.test(m?.placement as string)) return 0;
  if (slots) {
    return Math.max(
      0,
      ...slots.map((modules, i) => {
        if ((m as Partial<RowConfig>).columns?.[i]?.hidden) return 0;
        if (/^[hs]/.test(m.type)) return Math.max(0, ...modules.map((child) => moduleHeight(child, /^h/.test(m.type) && modules[1])));
        return modules.reduce((sum, child) => sum + moduleHeight(child, modules[1]), 0);
      }),
    );
  }
  return (
    (m &&
      ({
        text: 30,
        graphs: 96,
        camera: 214,
        image: 214,
        gauge: 138,
        forecast: 138,
        slider: m.direction === 'vertical' ? 138 : 48,
        weather: m.show_forecast ? 214 : 48,
        'video-bg': m.url || m.poster ? (m.placement || !shared ? 214 : 0) : 138,
        light: controlReserve('light', m)! + 8 || 48, // no reserve when the design sets the height
      } as Record<string, number>)[m.type]) ??
    48
  );
};

/**
 * The height in px a card will roughly have, from its config alone: Home Assistant's masonry view asks for the size
 * before a card is drawn. Missing parts of the config count as empty. 24 is the padding at the top and bottom without
 * the gap below the last row; 99 stands for the rows of a linked card whose template is not loaded yet.
 */
export const estimateHeight = (config?: MagicCardConfig): number =>
  Math.max(
    parseInt(config?.card_height as string) || 0,
    24 + (moduleHeight({ modules: (config?.rows || []).map((row) => ({ ...row, type: 'row' })) } as unknown as CardModule) || 99),
  );
