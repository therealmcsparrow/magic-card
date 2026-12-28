# Design studio

The Design studio makes a look of your own for a slider, a button or a gauge, and saves it under a name in **My designs**. You can then pick it on any module of that kind. It is part of the [Magic Card Utils](../magic-card-utils/README.md) integration.

It replaces the slider builder. The sliders you saved are in My designs, with the same names, and cards that use them do not change.

## Open the studio

1.  Open Magic Card Utils in the sidebar and go to the Library tab.
2.  Choose **My designs**, pick Sliders, Buttons or Gauges, then **New slider**, **New button** or **New gauge**. Or choose Edit on a saved design.

Only administrators can make, change and delete designs. The library holds up to 100 sliders, and up to 100 buttons and gauges together.

## What works the same for every design

Start from a preset or start empty, then change the settings. The preview shows the result in light or dark. You can use it: nothing in your home changes.

Undo and Redo go through your changes. The buttons in the top bar show and hide the two sidebars. Give the design a name and choose **Save**. When the design was changed or deleted somewhere else in the meantime, Save as a copy keeps both.

A saved design holds no templates and no entity of one card. The studio tells you which settings it left out.

## Sliders

Most settings are the ones in the [Look](../modules/controls/slider.md#look) of a slider module, and Slider colour and Track colour are there too. Stops, Update while dragging and Tick every are not in the studio: they depend on what the slider controls, so you set them on the card.

**Background animations** adds up to four animations to the track and the fill, and the preview plays them. A play condition always looks at the entity of the slider on the card, so there is no entity to choose here. Saving a slider with animations needs Magic Card Utils 2026.12.5-beta.2 or newer. With an older version, the studio asks you to update and your work stays open. See [Background animations](../modules/controls/slider.md#background-animations).

The preview shows the slider horizontal or vertical.

### Use your own drawings

The track, the fill and the handle can each be an SVG drawing.

-   **Upload SVG** takes a file. **From Images** takes a picture from your image library.
-   **Use slider colour** fills the shape of the drawing with the slider's fill colour. Without it, the drawing keeps its own colours.
-   **Fit** stretches the drawing over the track, or repeats it.
-   **Width** and **Height** set the size of the handle.

Text in an SVG has to be converted to paths first. All drawings of one slider together can be 32 KiB. See [Drawings](../modules/controls/slider.md#drawings) for how a card shows them.

A saved slider can have a drawing that is no longer allowed. The studio then opens the slider without that drawing and shows a warning that names it. Saving removes the drawing from the slider. To keep it, close without saving. The warning goes away when you add another drawing in its place or save.

## Buttons

The preview shows the button in all its states side by side: Off, On, Unavailable, Mouse over, Pressed, Busy, Done and Failed.

-   With **All states** chosen, a setting changes the whole button.
-   Click a state in the preview to change only that one. What you leave alone stays as it is for all states. **Reset this state** removes its own look.
-   Under **After a tap** you choose whether the button shows the result of a tap. See [After a tap](../modules/controls/button.md#after-a-tap).
-   **Try it** has a button that you can tap. Choose whether the test works, fails or gets no answer.

## Gauges

The preview shows a large gauge with handles on the arc. Drag them to move the boundaries of the colour ranges or to change the thickness of the arc. With the keyboard, move to a handle and use the arrow keys. **Real size** shows the gauge as it will look on a card, and **Test value** moves the needle.

Colour ranges run from 0 to 100% of the gauge, so one design fits a temperature as well as a battery. On the card they are fitted to the Min and Max of that gauge.

Min, Max and the [dial](../modules/controls/gauge.md#the-gauge-as-a-dial) settings are not in the studio, because they depend on the entity. You set them on the card.

## Pick a saved design on a card

1.  Open a slider, button or gauge module in the card editor.
2.  For a slider, choose the design under **My sliders**, in **Look** in the General tab. For a button or a gauge, choose it under **Saved looks** in the General tab.

The card gets a copy. Changing or deleting the saved design later does not change the card. Pick it again to get the new version.

A slider keeps the colours it already has and takes the saved ones only where it has none. A button or gauge takes the whole look and keeps its own entity, text, icon and actions. Undo takes it back.

Under Saved looks you can also save the look of the button or gauge you are editing, without opening the studio.

The list is not there when Magic Card Utils is not installed.

## Rename, copy, share and delete

My designs also has Rename, Duplicate, Export and Delete, and imports design files. A slider with a drawing that is no longer allowed can be exported and deleted, but not renamed or duplicated until you replace the drawing.
