# Slider builder

The slider builder makes a slider look of your own and saves it under a name. You can then pick it on any slider module. It is part of the [Magic Card Utils](../magic-card-utils/README.md) integration and needs a version with saved sliders.

## Open the builder

1.  Open Magic Card Utils in the sidebar and go to the Library tab.
2.  Choose **Sliders**, then **New slider**, or choose Edit on a saved slider.

Only administrators can make, change and delete sliders. The library holds up to 100.

## Make a slider

Start from a preset or start empty, then change the settings. Most of them are the ones in the [Look](../modules/controls/slider.md#look) of a slider module, and Slider colour and Track colour are there too. Stops, Update while dragging and Tick every are not in the builder: they depend on what the slider controls, so you set them on the card.

**Background animations** adds up to four animations to the track and the fill, and the preview plays them. A play condition always looks at the entity of the slider on the card, so there is no entity to choose here. Saving a slider with animations needs Magic Card Utils 2026.12.5-beta.2 or newer. With an older version, the builder asks you to update and your work stays open. See [Background animations](../modules/controls/slider.md#background-animations).

The preview shows a test slider in light or dark, horizontal or vertical. You can move it: nothing in your home changes.

Undo and Redo go through your changes. Give the slider a name and choose **Save**. When the slider was changed or deleted somewhere else in the meantime, Save as a copy keeps both.

A saved slider holds no templates and no entity of one card. The builder tells you which settings it left out.

## Use your own drawings

The track, the fill and the handle can each be an SVG drawing.

-   **Upload SVG** takes a file. **From Images** takes a picture from your image library.
-   **Use slider colour** fills the shape of the drawing with the slider's fill colour. Without it, the drawing keeps its own colours.
-   **Fit** stretches the drawing over the track, or repeats it.
-   **Width** and **Height** set the size of the handle.

Text in an SVG has to be converted to paths first. All drawings of one slider together can be 32 KiB. See [Drawings](../modules/controls/slider.md#drawings) for how a card shows them.

A saved slider can have a drawing that is no longer allowed. The builder then opens the slider without that drawing and shows a warning that names it. Saving removes the drawing from the slider. To keep it, close without saving. The warning goes away when you add another drawing in its place or save.

## Pick a saved slider on a card

1.  Open a slider module in the card editor and go to **Look** in the General tab.
2.  Choose the slider under **My sliders**, below the presets.

The card gets a copy of the look and the drawings. Changing or deleting the saved slider later does not change the card. Pick it again to get the new version. The card keeps the colours it already has and takes the saved ones only where it has none.

My sliders is not there when nothing is saved or Magic Card Utils is not installed.

## Rename, copy, share and delete

The Sliders list in the Library also has Rename, Duplicate, Export and Delete, and imports slider files. A slider with a drawing that is no longer allowed can be exported and deleted, but not renamed or duplicated until you replace the drawing.
