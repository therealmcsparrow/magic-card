import './public-path';
import { SLIDER_BUILDER_TAG } from '../contracts/slider-builder';
import { UI_CHIP_GROUP_TAG, UI_DISCLOSURE_TAG, UI_STUDIO_FRAME_TAG, UI_TILE_GROUP_TAG, UI_TOAST_TAG, UI_WINDOW_TAG } from '../contracts/ui-kit';
import { defineKitElements } from '../ui-kit/define-parts';
import { UiChipGroup } from '../ui-kit/elements/chip-group';
import { UiDisclosure } from '../ui-kit/elements/disclosure';
import { UiTileGroup } from '../ui-kit/elements/tile-group';
import { UiToast } from '../ui-kit/elements/toast';
import { UiWindow } from '../ui-kit/elements/window';
import { StudioFrame } from '../ui-kit/frame/studio-frame';
import { resolveAnimations } from '../anim-studio/resolve';
import { provideAnimChunk } from '../slider-look/animations';
import { buildCustom } from '../utils/shape-custom';
import { useCustomBuilder } from '../utils/shape-custom-loader';
import { SLIDER_BUILDER_PREVIEW_TAG, SliderBuilderPreview } from './preview';
import { MagicCardSliderBuilder } from './slider-builder';

// Entry of magic-card-slider-builder.js, loaded by the Magic Card Utils panel, never by a dashboard.

// the elements first: the kit's guard keeps whichever copy defined a tag first, so an open card keeps its own
defineKitElements([
  [UI_WINDOW_TAG, UiWindow],
  [UI_TOAST_TAG, UiToast],
  [UI_STUDIO_FRAME_TAG, StudioFrame],
  [UI_CHIP_GROUP_TAG, UiChipGroup],
  [UI_TILE_GROUP_TAG, UiTileGroup],
  [UI_DISCLOSURE_TAG, UiDisclosure],
]);
// the preview draws a custom track shape at once: the builder of those outlines is part of this file
useCustomBuilder(buildCustom);
// and so are the animations in the track and the fill, whose keyframes are in the styles of the preview
provideAnimChunk({ module: () => ({ resolveAnimations }), load: async () => true, whenReady: (cb) => cb() });

for (const [tag, ctor] of [
  [SLIDER_BUILDER_PREVIEW_TAG, SliderBuilderPreview],
  [SLIDER_BUILDER_TAG, MagicCardSliderBuilder],
] as Array<[string, CustomElementConstructor]>)
  if (!customElements.get(tag)) customElements.define(tag, ctor);

export { MagicCardSliderBuilder };

declare global {
  interface HTMLElementTagNameMap {
    'magic-card-slider-builder': MagicCardSliderBuilder;
    'mc-slider-builder-preview': SliderBuilderPreview;
  }
}
