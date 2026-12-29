# Design studio

The Design studio makes a look of your own for a slider, button, gauge, bar, graph, clock, weather, forecast or separator, and saves it under a name in **My designs**. You can then pick it on any module of that kind. It is part of the [Magic Card Utils](../magic-card-utils/README.md) integration.

It replaces the slider builder. The sliders you saved are in My designs, with the same names, and cards that use them do not change.

## Open the studio

1.  Open Magic Card Utils in the sidebar and go to the Library tab.
2.  Choose **My designs**, pick a type, then the New button of that type, such as **New bar** or **New clock**. Or choose Edit on a saved design.

Only administrators can make, change and delete designs. The library holds up to 100 sliders, and up to 100 designs of all other types together.

## What works the same for every design

Start from a preset or start empty, then change the settings. The preview shows the result in light or dark. You can use it: nothing in your home changes.

Undo and Redo go through your changes. The buttons in the top bar show and hide the two sidebars. Give the design a name and choose **Save**. When the design was changed or deleted somewhere else in the meantime, Save as a copy keeps both.

A saved design holds no templates and no entity of one card. The studio tells you which settings it left out.

## Move, size and turn parts

The settings of a module still say what a control is made of. On top of that, the studio lets you change each part by itself: where it is, how large it is, how far it is turned and how it looks. It works the same for every type.

| Module | Parts |
| --- | --- |
| Slider | Track, fill, handle, upper handle, value, upper value, icon, ticks |
| Button | Icon, text, state, background |
| Gauge | Arc, colour ranges, ticks, needle, value, unit, name, limits |
| Bar | Track, fill, value |
| Graph | Line, area, points, name, the current value and time span |
| Clock | Time, date, dial, marks and numbers, hour hand, minute hand, second hand, background |
| Weather | Icon, temperature, condition, forecast row, background |
| Forecast | Day, day name, icon, temperature, low temperature, rain, wind, temperature bar, background |
| Separator | Line |

In a forecast, a part stands for that piece in every day at once: **Day** is the box of one day. In weather, **Forecast** is the whole row under the current weather.

Click a part in the preview, or choose it in the list of parts and layers. It gets a frame and the panel shows only its settings. **All settings**, or a click beside the parts, brings the other settings back. A click where parts overlap picks the one on top. A drag that starts inside the frame moves the selected part, also when another part lies over it.

| To | With the pointer | With the keyboard |
| --- | --- | --- |
| Move | Drag inside the frame | Arrow keys on the frame: 1% of the control, 10% with Shift |
| Size | Drag a corner | Arrow keys on a corner: 1%, 10% with Shift |
| Width or height alone | Drag the handle in the middle of the right or bottom side | Arrow keys on the handle: 1%, 10% with Shift |
| Turn | Drag the round handle. Hold Shift for steps of 15 degrees | Arrow keys on the handle: 1 degree, 15 with Shift |
| Round the corners | Drag the rounded handle below the frame sideways | Arrow keys on the handle: 1 px, 10 with Shift |
| Change the thickness | Drag the flat handle below the frame | Arrow keys on the handle: 1 px, 10 with Shift |

The two handles below the frame show up on parts where they have an effect. The thickness is that of the track of a slider. On other parts it is the thickness of the border.

While you move a part, it snaps to the middle and the edges of the control and of other parts, and guide lines show where. Hold Alt to turn snapping off. Escape gives up a drag. Every value also has a number field in the panel.

**Edit** and **Try** say what the pointer does in the preview: with Edit it selects and drags, with Try you use the control.

Each part has its own colour, opacity and shadow. The parts of a button and of a slider, the boxes and texts of the other modules, and the name of a gauge, can also have a background, border, corner radius and padding. Parts with text can have a font, and the arc of a gauge a background colour. A part that the settings of the module leave out, such as the needle when it is switched off, is marked in the list, and **Show this part** switches it on.

Moving a part changes only where it is drawn. The reading order, the keyboard order and the area you can tap stay as they are.

## Settings of a part or layer

The panel of a selected part or layer shows only the settings it can use, in groups. A group is closed until one of its settings is used. **Modified only** hides what you have not set, and each setting has its own reset.

| Group | Settings |
| --- | --- |
| Size and place | Position, size, width and height, rotation and slant |
| Text | Font, size, weight, letter spacing and an outline |
| Colour | Colour, background, opacity and a gradient: linear, radial or conic with 2 to 6 colours |
| Border and corners | Border width, colour and style, also for each side, and the corner radius, also for each corner |
| Shadow and effects | A preset shadow or up to 3 shadows of your own, blur, brightness, saturation, hue and animations |
| Looks per state | Up to 8 rules that change the look while the entity is in a certain state |

The corners are linked until you choose to set each one. Width and height stretch what the part draws, so text and icons stretch with it. Borders and corners that you set here keep their size.

**Add rule** under **Looks per state** makes a rule: on, off, above, below or between two values, or one of the states you list. The groups under a rule change only what that rule changes, and the preview shows the control in that state while the rule is open. Rules are applied from top to bottom, so where two rules set the same thing, the lower one wins. Move a rule up or down to change that. Dragging in the preview also changes the open rule.

## Own layers

**Add text**, **Add icon** and **Add image** put a layer of your own over the control. The list shows the layers over the control, then the parts, then the layers behind it. A layer can be moved up or down in that order (also behind the control), hidden, locked, copied, renamed and deleted. A locked layer cannot be dragged, but its number fields still work. Parts can be hidden and reset.

-   **Text** shows your own text, or the value, name or state of the entity. The value of a slider, or of a gauge that you can set, is the value the control sets.
-   **Icon** is any icon. For a status dot, use `mdi:circle`.
-   **Image** is one of the images saved in Magic Card Utils. Add image opens them, and the layer is added once you choose one. To use your own SVG file, first add it on the Images tab of the Library. The layer keeps its own copy, so changing the image in the Library later does not change the design. Scripts, links and animations are removed, and text has to be converted to paths first. With a colour chosen, the whole image takes that colour.

A layer's colour can follow the entity. **Show only when** hides a layer unless the state is one of the ones you list, or the value is above or below a number. A layer can pulse, spin, blink or float. These animations stay still when the device asks for reduced motion.

A layer never takes a tap: you tap the control under it. Screen readers skip layers, so do not put anything in one that a viewer must hear.

One design can have 20 layers. A text is at most 80 characters, and all images of the layers together 32 KiB.

On a card, the module editor shows **Moved parts and own layers** with a **Remove** button. The keys are described for [buttons](../modules/controls/button.md#parts-and-own-layers), [gauges](../modules/controls/gauge.md#parts-and-own-layers), and likewise for the other modules, and [sliders](../modules/controls/slider.md#parts-and-own-layers).

## Animations

Every part has an **Animations** list in its settings. Select a part and press **Add effect**. A part can have up to three, and only one of them can be a movement. What is offered depends on the part:

| Kind | Choices | Parts |
| --- | --- | --- |
| Movement | Pulse, spin, blink, float | Every part |
| Fill effects | Stripes, shine, wave, glow | The fill of a slider and of a bar, the arc of a gauge, the line and area of a graph, the line of a separator |
| Backgrounds | The 13 background scenes, such as aurora or bokeh | The arc of a gauge, the track and fill of a bar, the area of a graph, and the background of a button, clock, weather or forecast |

Each one has a speed in seconds. Fill effects and backgrounds also have a colour: your own, or the colour of the entity. **When it plays** is always, when the entity is on, when the value is above or below a number, or briefly when the value changes. A layer of your own with an animation has the same choice. The value is that of the entity for a bar or graph, and the temperature for weather and forecast. A clock and a separator have no value: without an entity on the module, their animations always play. In the preview, move the test value to see it; to try a change on a button, switch to **Try** and tap it. All of these stay still when the device asks for reduced motion.

The background animations of a slider (see [Sliders](#sliders)) are in the same list when you select the track or the fill. **As set in the card editor** keeps a condition that was set on the card.

## The right-click menu

Right-click a part or a layer, in the preview or in the list, to get its actions. On a touch screen, press and hold for half a second. With the keyboard, use the Menu key or Shift+F10. A right-click selects what is under it first. With **Try** the preview keeps the browser's own menu.

| On | What the menu offers |
| --- | --- |
| A part | Hide or show, copy style, paste style, reset |
| A layer | Hide or show, lock or unlock, copy style, paste style, reset, copy, duplicate, order, rename, delete |
| Empty ground | Add text, icon or image, paste layer, all settings |

Every menu also has undo and redo, and each action is one step. An entry that cannot be used says why.

**Copy style** takes the colour, gradient, background, border, corners, padding, font, letter spacing, text outline, shadows, effects, width, height, slant, opacity, animations and looks per state that you set yourself. **Paste style** puts on what the target can use and leaves its other settings alone. A copied layer or style can be used in any other design and module, as long as the browser tab stays open. A background cannot be hidden, moved, sized or turned. It covers the whole module, so its menu also offers to add text, an icon or a drawing, and to paste a layer.

With the list or the preview in focus:

| Keys | Action |
| --- | --- |
| Ctrl+C | Copy the layer, or the style of a part |
| Ctrl+V | Paste the layer, or the style when a part is selected |
| Ctrl+D | Duplicate the layer |
| Delete | Delete the layer |
| Ctrl+Z, Ctrl+Shift+Z | Undo, redo |

On a Mac, use Command instead of Ctrl.

## Sliders

Most settings are the ones in the [Look](../modules/controls/slider.md#look) of a slider module, and Slider colour and Track colour are there too. Stops, Update while dragging and Tick every are not in the studio: they depend on what the slider controls, so you set them on the card.

**Background animations** adds up to four animations to the track and the fill, and the preview plays them. A play condition always looks at the entity of the slider on the card, so there is no entity to choose here. Saving a slider with animations needs Magic Card Utils 2026.12.5-beta.2 or newer. With an older version, the studio asks you to update and your work stays open. See [Background animations](../modules/controls/slider.md#background-animations).

**Values and ranges** sets two handles with their least distance, the minimum, maximum and step, and [colour ranges](../modules/controls/slider.md#colour-ranges). Minimum, maximum and step are saved only when you fill them in, and applying such a design sets them on the card. The entities are never saved. **Starting designs** gives you a temperature range, a traffic light or a slider with two handles to start from.

The preview shows the slider horizontal or vertical. With two handles, or a minimum, maximum or step, you test it on made-up numbers.

### Use your own drawings

The track, the fill and the handle can each be an image from the Library.

-   **Choose image** opens the images saved in Magic Card Utils. Add your own SVG files there first, on the Images tab.
-   **Use slider colour** fills the shape of the drawing with the slider's fill colour. Without it, the drawing keeps its own colours.
-   **Fit** stretches the drawing over the track, or repeats it.
-   **Width** and **Height** set the size of the handle.

Text in an image has to be converted to paths first. All drawings of one slider together can be 32 KiB. See [Drawings](../modules/controls/slider.md#drawings) for how a card shows them.

A saved slider can have a drawing that is no longer allowed. The studio then opens the slider without that drawing and shows a warning that names it. Saving removes the drawing from the slider. To keep it, close without saving. The warning goes away when you add another drawing in its place or save.

## Buttons

The preview shows the button in all its states side by side: Off, On, Unavailable, Mouse over, Pressed, Busy, Done and Failed.

-   With **All states** chosen, a setting changes the whole button.
-   Click a state in the preview to change only that one. What you leave alone stays as it is for all states. **Reset this state** removes its own look.
-   Under **Layout** you place the icon before, after, above or below the text, align both and set the icon size and the space between them. These are the [icon and text](../modules/controls/button.md#icon-and-text) settings of the design. The starting design **Icon beside text** uses them.
-   Under **After a tap** you choose whether the button shows the result of a tap. See [After a tap](../modules/controls/button.md#after-a-tap).
-   The button at the top can be tapped after you choose **Try**. Choose whether the test works, fails or gets no answer.

## Gauges

The preview shows a large gauge with handles on the arc. Drag them to move the boundaries of the colour ranges or to change the thickness of the arc. With the keyboard, move to a handle and use the arrow keys. **Real size** shows the gauge as it will look on a card, and **Test value** moves the needle.

Colour ranges run from 0 to 100% of the gauge, so one design fits a temperature as well as a battery. On the card they are fitted to the Min and Max of that gauge.

Min, Max and the [dial](../modules/controls/gauge.md#the-gauge-as-a-dial) settings are not in the studio, because they depend on the entity. You set them on the card.

## Bars

The preview shows the bar, horizontal or vertical. Move **Test value** to see the fill and the colour ranges. Colour ranges run from 0 to 100% of the bar and are fitted to the Min and Max of the bar on a card.

## Graphs

The history in the preview is made up, and nothing is asked from your home. Move **Test value** to change the current value, or look at the graph without history. The entity, the hours shown and the points per hour are set on the card.

A graph line can be straight, smooth or stepped, and solid, dashed or dotted. A smooth line never goes past the values it joins. You can add up to 10 grid lines, mark the lowest and highest value, put a dot at the last value, fix the lowest and highest value of the scale, and colour the line by ranges. The card editor has the same settings (`curve`, `line_style`, `grid_lines`, `show_extremes`, `show_last`, `lower_bound`, `upper_bound` and `severity`).

## Clocks

The preview shows the time of your own device and keeps ticking. Choose a digital or an analogue face, the marks and numbers of the dial, how the second hand moves and where the date goes. **Time format** saves 12 or 24 hours with the design; with **As the card says**, the card keeps its own. See [Clock](../modules/advanced/clock.md#options). Layers stay where you put them while the seconds change.

## Weather and forecasts

A forecast design can list the days side by side or under each other, set the space between them and the length of the day names, and add a temperature bar from low to high.

A weather design can put the temperature and condition under the icon, and set the space and day names of its forecast.

The weather in the preview is made up. Choose the condition and day or night, and for a forecast also daily or hourly, to see how your design holds up. The weather entity, and daily or hourly on a forecast card, are set on the card.

## Separators

A separator is one line high. A text layer can sit in the middle of it as a heading. It can be horizontal or vertical. You can shorten the line and align it, draw your own dashes and gaps, round its ends and draw it double. Layers are placed on the line, so they move and shrink with a shortened one. The card editor has the same settings (`line_shape`, see [Separator](../modules/layout/separator.md)).

## Pick a saved design on a card

1.  Open a module of one of these types in the card editor.
2.  For a slider, choose the design under **My sliders**, in **Look** in the General tab. For every other type, choose it under **Saved looks** in the General tab. Only designs of that type are offered.

The card gets a copy. Changing or deleting the saved design later does not change the card. Pick it again to get the new version.

A slider keeps the colours it already has and takes the saved ones only where it has none. Every other module takes the whole look and keeps what belongs to the card: its entity, text, icon and actions, the Min and Max of a gauge or bar, the hours of a graph, 12 or 24 hours on a clock when the design does not set them, and daily or hourly on a forecast. Undo takes it back.

Under Saved looks you can also save the look of the module you are editing, without opening the studio.

The list is not there when Magic Card Utils is not installed.

## Rename, copy, share and delete

My designs also has Rename, Duplicate, Export and Delete, and imports design files. A slider with a drawing that is no longer allowed can be exported and deleted, but not renamed or duplicated until you replace the drawing.
