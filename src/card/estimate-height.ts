import type { CardModule, MagicCardConfig } from '../types';
import { childSlots } from '../utils/module-path';

/**
 * Height in px of a module with its default settings on a card of 400 px wide, plus the 8 px gap to the next one: 48,
 * or its own number for the types that differ a lot (a short list, because magic-card.js carries it). A layout module
 * is as high as its tallest column; the children of `horizontal` and `slider-layout` are next to each other. Modules
 * that a display condition hides are counted, because the config alone does not tell.
 */
const moduleHeight = (m: CardModule): number => {
  const slots = childSlots(m);
  return m?.hidden
    ? 0
    : slots
      ? Math.max(
          0,
          ...(/^[hs]/.test(m.type) ? slots[0].map((child) => [child]) : slots).map((modules) =>
            modules.reduce((sum, child) => sum + moduleHeight(child), 0),
          ),
        )
      : ({ text: 30, graphs: 96, gauge: 138, forecast: 138, camera: 214, image: 214 } as Record<string, number>)[m?.type] || 48;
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
