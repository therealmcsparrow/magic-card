import type { CardModule, MagicCardConfig, RowConfig } from '../types';
import { controlReserve } from '../modules/controls/controls.needs';
import { childSlots } from '../utils/module-path';

/**
 * Height in px of a module with its default settings on a card of 400 px wide, plus the 8 px gap to the next one: 48,
 * or its own number for the types that differ a lot (few, because magic-card.js carries them; the numbers repeat where
 * that is close enough). A layout module is as high as its tallest visible column; the children of `horizontal` and
 * `slider-layout` are next to each other. Hidden modules and those behind the others or on top (`background` and
 * `overlay`) take no height, and neither does a video or poster that is not alone (`shared`) in its container: it lies
 * behind the other modules. Modules that a display condition hides count: the config does not tell.
 */
const moduleHeight = (m: CardModule, shared?: unknown): number => {
  const slots = childSlots(m)?.map((modules) => modules.filter((child) => !child?.hidden));
  return /^[bo]/.test(m?.placement as string)
    ? 0
    : slots
      ? Math.max(
          0,
          ...slots.map((modules, i) =>
            (m as Partial<RowConfig>).columns?.[i]?.hidden
              ? 0
              : /^[hs]/.test(m.type)
                ? Math.max(0, ...modules.map((child) => moduleHeight(child, /^h/.test(m.type) && modules[1])))
                : modules.reduce((sum, child) => sum + moduleHeight(child, modules[1]), 0),
          ),
        )
      : ((m &&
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
        48);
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
