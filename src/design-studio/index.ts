import './public-path';
import { DESIGN_STUDIO_TAG } from '../contracts/design-studio';
import { UI_CHIP_GROUP_TAG, UI_DISCLOSURE_TAG, UI_MENU_TAG, UI_STUDIO_FRAME_TAG, UI_TILE_GROUP_TAG, UI_TOAST_TAG, UI_WINDOW_TAG } from '../contracts/ui-kit';
import { defineKitElements } from '../ui-kit/define-parts';
import { UiChipGroup } from '../ui-kit/elements/chip-group';
import { UiDisclosure } from '../ui-kit/elements/disclosure';
import { UiMenu } from '../ui-kit/elements/menu';
import { UiTileGroup } from '../ui-kit/elements/tile-group';
import { UiToast } from '../ui-kit/elements/toast';
import { UiWindow } from '../ui-kit/elements/window';
import { StudioFrame } from '../ui-kit/frame/studio-frame';
import { MagicCardDesignStudio } from './studio';

// Entry of magic-card-design-studio.js, loaded by the Magic Card Utils panel, never by a dashboard.

// the elements first: the kit's guard keeps whichever copy defined a tag first, so an open card keeps its own
defineKitElements([
  [UI_WINDOW_TAG, UiWindow],
  [UI_TOAST_TAG, UiToast],
  [UI_STUDIO_FRAME_TAG, StudioFrame],
  [UI_CHIP_GROUP_TAG, UiChipGroup],
  [UI_TILE_GROUP_TAG, UiTileGroup],
  [UI_DISCLOSURE_TAG, UiDisclosure],
  [UI_MENU_TAG, UiMenu],
]);
if (!customElements.get(DESIGN_STUDIO_TAG)) customElements.define(DESIGN_STUDIO_TAG, MagicCardDesignStudio);

export { MagicCardDesignStudio };

declare global {
  interface HTMLElementTagNameMap {
    'magic-card-design-studio': MagicCardDesignStudio;
  }
}
