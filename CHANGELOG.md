# Changelog

All notable changes to Magic Card. Dates are release dates (UTC). Detailed documentation is in [documentation/](documentation/README.md).

Magic Card uses calendar versions: year, month and a release number within the month.

## Unreleased

### Changed
-   **Markdown modules use marked 18.4.4.** It fixes many small errors in how lists, tables, links and emphasis are read, and some long texts are read faster. The markdown file that loads with these modules is about 10 KB bigger.

## 2026.12.06-beta.3 (2026-12-29)

A pre-release. The Design studio needs Magic Card Utils 2026.12.5-beta.3. Everything else works without it.

### Added
-   **Parts and own layers.** In the Design studio you can move, size, turn, hide and restyle the parts of a slider, button, gauge, bar, graph, clock, weather, forecast, separator or light, and put your own text, icons and images from the Library over or behind it. See [Own layers](documentation/design-studio/README.md#own-layers).
-   **Design studio.** The slider builder is now the Design studio, for sliders, buttons, gauges, bars, graphs, clocks, weather, forecasts, separators and lights. It opens from Magic Card Utils and saves everything in My designs. Your saved sliders are there too, and cards that use them do not change. See [Design studio](documentation/design-studio/README.md).
-   **Animations on parts.** In the Design studio, each part of a module can move, and some can show a fill effect or a background scene. You choose when it plays: always, when the entity is on, above or below a number, or briefly when the value changes. Your own layers have the same choice. See [Animations](documentation/design-studio/README.md#animations).
-   **Right-click menu in the Design studio.** Right-click a part, a layer or the empty stage for its actions, or press and hold on a touch screen. You can copy a layer, or only the style of a part, and paste it in another design. See [The right-click menu](documentation/design-studio/README.md#the-right-click-menu).
-   **Reload page in the Design studio.** If the settings of a design still do not load after Try again, for example because Magic Card Utils was updated while the page was open, the studio now offers to reload the page.
-   **A look per state for buttons.** A button can have its own text, icon, colours and design when it is off, on, unavailable or pressed. See [Look per state](documentation/modules/controls/button.md#look-per-state).
-   **Analogue clocks and more clock settings.** A clock can show a dial with hands, with tick marks, numbers and a second hand that ticks or sweeps. The hour can have a leading zero, and the date can stand above, below, before or after the time. See [Clock](documentation/modules/advanced/clock.md).
-   **More settings for buttons.** A press effect (shrink, sink or glow) and a smaller second line under the label, which can follow another entity. The press effect also shows for Enter and Space, and the Design studio has a Layout group for the place and size of the icon and the alignment. See [Button](documentation/modules/controls/button.md#press-effect-and-second-line).
-   **More settings for parts and layers.** In the Design studio you can set the width, height and slant of a part, a gradient, a text outline, borders per side, each corner, up to three shadows, blur and colour effects, and looks that apply in certain states of the entity. See [Settings of a part or layer](documentation/design-studio/README.md#settings-of-a-part-or-layer).
-   **Two handles on a slider.** A slider can set a low and a high value, on two number entities or on a thermostat with a temperature range. See [Two handles](documentation/modules/controls/slider.md#two-handles).
-   **Colour ranges on a slider.** Colour the fill after the value, or lay the ranges along the track as blocks or blended. See [Colour ranges](documentation/modules/controls/slider.md#colour-ranges).
-   **Limits in saved sliders.** The Design studio can set the minimum, maximum and step of a slider and save them with the design. Applying it sets them on the card. It also has starting designs for a temperature range, a traffic light and two handles.
-   **More settings for gauges.** Choose the start and end angle of the arc, round or flat ends, a gap between colour ranges, small marks between the tick marks and where the value stands. The dial follows the angles. See [Gauge](documentation/modules/controls/gauge.md#angles-ends-and-marks).
-   **More settings for bars.** A bar can be cut into segments, carry scale marks with its minimum and maximum, fill from a zero line, show its value inside, at the end or above, and lay colour ranges as stretches or as a gradient. See [Bar](documentation/modules/content/bar.md#more-settings).
-   **Round bars.** A bar can be a circle, a half circle or a three-quarter circle, with its own size, ring thickness, ends and start angle. It keeps segments, scale marks, colour ranges, parts and effects, and there are four new starting designs. See [Round shapes](documentation/modules/content/bar.md#round-shapes).
-   **More ways to show a light.** A light can stand in a row or in a column, with its controls as rows, tabs or in line. It has thin or thick sliders, a hue and saturation control, colour swatches, a list of your own effects and a power button. A light you do not change looks as before. See [Light](documentation/modules/controls/light.md).
-   **More settings for separators.** A separator can be shorter than the space and aligned in it, have dashes and gaps of your own length, round ends and a double line. See [Separator](documentation/modules/layout/separator.md).
-   **More settings for weather.** The temperature and condition can stand under the icon, and the forecast takes your own space between days and one-letter or full day names. See [Weather](documentation/modules/advanced/weather.md).
-   **More settings for forecasts.** The days can be listed under each other, with your own space between them, one-letter or full day names, and a bar from the low to the high temperature. See [Forecast](documentation/modules/advanced/forecast.md).
-   **More settings for graphs.** A graph line can be smooth or stepped, dashed or dotted and coloured by ranges. Grid lines, marks for the lowest and highest value, a dot at the last value and a fixed scale are new too. See [Graphs](documentation/design-studio/README.md#graphs).
-   **Buttons that show the result of a tap.** Switch on Show the result of a tap, and the button shows that it is busy and then whether it worked. It is off for existing buttons. See [After a tap](documentation/modules/controls/button.md#after-a-tap).
-   **The gauge as a dial.** With Set the value with the gauge on, you drag along the arc to set a thermostat, a light or a volume. The keyboard works too. See [The gauge as a dial](documentation/modules/controls/gauge.md#the-gauge-as-a-dial).
-   **Saved looks for modules.** For buttons, gauges, bars, graphs, clocks, weather, forecasts, separators and lights, pick a design from My designs in the card editor, or save the look of the module you are editing.

### Changed
-   On a card linked to a template, more settings of a button or gauge can differ from the template, such as the button style and the arc thickness. Before, these changes were lost when the card loaded again. A change like this that you made earlier, and that seemed lost, can now show up.

## 2026.12.06-beta.2 (2026-12-28)

A pre-release. Saving a slider with background animations needs Magic Card Utils 2026.12.5-beta.2. Everything else works with Magic Card Utils 2026.12.5-beta.1 too.

Some existing cards can look different after this update: linked cards with colours of their own, cards in masonry views, tabs with `entity` in a colour, and sliders with a very large drawing. The entries under Changed say how.

### Added
-   **Background animations in a slider.** The track and the fill of a slider can each show animations, such as an aurora, falling stars or smoke. A slider plays up to four of them, always, while the entity is on or while it has a state you choose. Find them under Background animations in the slider's Look, or write `slider_animations` in YAML. A slider you save in the slider builder keeps them. See [Background animations](documentation/modules/controls/slider.md#background-animations).
-   **The entity colour on tabs.** The text, icon, background and border colours of a Tabs module, its tab bar and its states now have the palette button. The colour follows the entity of the module, or the card's when the module has none. In YAML, write `entity` or `entity 50%`. See [Entity colours](documentation/design/entity-colours.md).
-   The Idle colour of a flow, and the colours by value of a flow look, have the palette button for the entity colour too.
-   **Reset to template for one slider setting.** On a card linked to a template, each setting in a slider's Look that differs from the template has a button that puts only that setting back. It is there for a slider that stands directly in a column that takes its modules from the template.
-   **An Undo for each change to a slider's look.** Every preset, saved slider, reset and removed drawing can be undone on its own, up to 20 steps back. Before, only the last one could.
-   **A warning for images that may be slow to draw.** The image editor, the image animator and the Images import now warn when an SVG image has so many long lines or outlines that a browser may need seconds to draw it. The warning never blocks: you can still save, import and use the image. See [Images that may be slow to draw](documentation/images/README.md#images-that-may-be-slow-to-draw).
-   Saved looks keep the icon colour of a button and the content position of the card.

### Changed
-   **Your own colours on linked cards now show.** On a card linked to a template, colours you set for a bar, graph, gauge, separator or image were stored, but the template's colours were shown. The card now shows yours, so a linked card where you once set such a colour can look different. To go back to the template's colour, use the sync indicator of the field. See [Overrides](documentation/editor/templates.md#overrides).
-   **`entity` in the colours of a Tabs module is now drawn.** If you typed `entity` in a tab colour or in the Border colour of a Tabs module in YAML, it was ignored before. It now shows the colour of the entity.
-   **Applying a look also clears the icon colour and the content position.** A button look without an icon colour removes the icon colour of the button, and a look with card settings but without a content position removes that one. All other settings of a look already worked this way.
-   **Masonry views get a better estimate of the height.** Cards with a weather forecast, a light, a vertical slider or a video background now report a height closer to their real one, so the columns come out more even. Cards can move to another column or change order after this update.
-   **Slider drawings that would freeze the page are no longer used.** This is a drawing with lines or curved shapes more than 300 times larger than its `viewBox`, with an `<svg>` inside it, or with the unit `objectBoundingBox` on a mask's content or a clip path. A browser can need up to a minute to draw one. The slider shows its normal part instead. A saved slider with such a drawing stays in your library and can be exported, but not renamed or duplicated until you replace the drawing. See [Drawings](documentation/modules/controls/slider.md#drawings).
-   **Images that could freeze your dashboard are refused.** You can no longer save, open or import an SVG image with far too many dashes, with masks and clip paths that take too long to draw, or with shapes drawn far larger than the image. The message says which of the three it is. Ordinary dashed lines are fine. An image that is already in your library stays there and your cards keep showing it, and you can export it, but you cannot save, rename or duplicate it until you make it lighter. See [Images that are too heavy to draw](documentation/images/README.md#images-that-are-too-heavy-to-draw).
-   When you remove the entity of a card, a colour that followed it now shows "Entity colour (no entity)" instead of the word `entity`. The colour comes back when the card has an entity with a state colour again. Rows, columns and the card itself never take an entity colour, so their fields show the value as text you can change.

### Fixed
-   On a card linked to a template, clearing a colour really clears it. Before, the template's colour came back. The colour also stays cleared after you unlink the card.
-   The card picker shows Magic Card's suggestions for the first entity you pick. Before, they were missing until you picked another one.
-   When a saved slider has a drawing that can no longer be used, the slider builder and My sliders name it in a warning. The warning in the Look goes away when you undo the pick.
-   A slider preset is kept when you change another setting right after it.
-   Applying a look with an icon colour or slider colour shows that colour, also on older modules that still have `use_entity_color`.
-   The hover Border colour of a Tabs module with `entity` keeps the normal border when there is no entity colour.
-   Flow lines and hovered tab borders with a see-through entity colour now also show in older browsers.
-   The swatch of a flow's colour by value shows the colour that is drawn.
-   Animations written in YAML with the same `id`, or without one, can be edited and deleted one by one in the editor.
-   An animation with an unquoted number as `state` in YAML, such as `state: 20`, now works. Before, the card showed an error.
-   A module you copy from a card without a template keeps the fields you left empty on purpose.
-   Importing or duplicating a slider that needs a newer Magic Card Utils now says so.
-   When the image editor or the icon editor cannot open a file, the reason now shows right below the start tiles, in sight. Before, you had to scroll down to find it.
-   The title in the top bar of the image editor and the icon editor no longer shows one letter per line in windows around 1,400 pixels wide. It is on one line, or hidden when the bar has no room for it.
-   The image editor and the icon editor can be used on a phone: Save is always in view, the drawing fills the space there is, and texts no longer overlap.
-   When you delete an animation with the keyboard, the focus goes to the next animation, or to the one before it, or to Add animation.
-   Warnings show a warning sign instead of a question mark.
-   An animation or a pop-up that waits for a number as state, such as `30`, also works when the entity reports it as `30.0`.
-   The dialog of a card no longer has a large empty area below the settings.

## 2026.12.06-beta.1 (2026-12-26)

A pre-release. The slider builder comes with Magic Card Utils 2026.12.5-beta.1. Everything else works with Magic Card Utils 2026.12.04 too.

### Added
-   **The entity colour in every module colour field.** On a module with an entity, the palette button is now also on the module's own colours: Icon colour of an icon or button, the bar, graph, gauge and separator colours, colour ranges, ring thresholds, and the main and accent colours of a drawing. Colour and pattern layers of the card backdrop have it too, for the layer's entity or the card's. In YAML, write `entity` or `entity 50%`. An entity without a state colour, such as a sensor, leaves a module colour at its normal default. Drawings are the exception: they use the text colour.
-   Button modules have an Icon colour field in the General tab. A button that already has `icon_color` in its YAML did not use it before and now shows that colour.
-   **Content position.** When a card is taller than its content, for example with a fixed number of rows in the sections view, the content can now sit in the centre or spread out over the height. Choose it under Layout in the Design tab of the card. It has no effect on a pop-up. Cards without the setting stay as they are.
-   **New cards start at a size that fits.** In the sections view, a new card or ready-made look with three or more columns next to each other, or with a graph, camera, video, weather or forecast module, starts at the full width of the section. Other new cards start at half. A pop-up card gets no starting size, because it takes the full width by itself. Loading a template can change the size of a card whose size equals the starting size for its present content. Every other size stays as it is.
-   **Your own drawings for a slider.** A slider can use your own SVG drawings for its track, fill and handle, in their own colours or in the slider colour. Pick a saved slider with drawings, or set them in YAML with `drawings`. The slider's Look shows each drawing with a Remove button. A drawing cannot have dashed lines or a clip path with more than one shape, and there is a limit on nested groups and on masks, because such drawings can freeze the browser. Magic Card does not check whether a drawing in its own colours stands out enough from the card, so look at it in light and dark mode. See [Drawings](documentation/modules/controls/slider.md#drawings).
-   **Sliders in the Library.** Magic Card Utils has a Sliders part in its Library. You can make a slider there, change, copy, delete, import and export it. This needs a Magic Card Utils version with saved sliders. See [Slider builder](documentation/slider-builder/README.md).
-   **My sliders.** The slider's Look has your saved sliders below the presets. Pick one and the card gets its own copy of the look and the drawings. The card keeps the colours it already has. Undo works as for a preset. See [My sliders](documentation/modules/controls/slider.md#my-sliders).

### Changed
-   **Use entity colour is no longer a separate switch.** Icon and button modules have the palette button in Icon colour instead, and a light slider has it in Slider colour. Cards with `use_entity_color` look the same and are not rewritten. The editor shows the key as the entity colour and takes it out when you pick another colour.
-   **Slider presets and Reset look leave your colours alone.** Slider colour, Track colour and the entity colour stay as they are. The Neon preset only makes the slider pink when it has no colour of its own.
-   **The slider's Look is a plain list again.** The preview stage and the settings drawer are gone, so every setting is directly in the General tab: Undo and Reset look, the presets, then Track and fill, Handle, Value display, Shape and Stops. The track styles, with their pictures, come first in Track and fill. The Use the light's colour switch is no longer in the list. A slider with `use_entity_color` in its YAML looks the same as before, and saved looks do not change.
-   **Masonry views get the height of the card.** Home Assistant divides cards over the columns by their height, and Magic Card used to report only its number of rows: a card with one image counted as much as a card with one line of text. It now reports a height that fits its content, so the columns end up closer to the same height. Existing cards in masonry views can move to another column after this update. The cards themselves look the same, and sections views don't change.

### Fixed
-   A slider in a card linked to a template now shows its own colour when that card switches `use_entity_color` off and sets a Slider colour. Before, it showed the template's colour.
-   On a card linked to a template, a slider keeps the look, colours and drawings you set or remove on that card. Before, the template's came back. Settings you did not change still follow the template. A linked card that already listed such a change as an override, but did not show it, shows it now. So a slider whose look you changed on a linked card in an earlier version can now show a mix of the card's look and the template's, or an older value of the template. Pick the look again to fix it, or use Re-sync to follow the template.
-   **Undo of a slider look** stays available after a preset or Reset look, also in a card linked to a template, where it makes the slider follow the template again. For a slider inside a layout module, that layout module stays marked as changed. Before, Undo could disappear at once in Home Assistant.
-   Drawings from the library follow the strength in a colour such as `entity 50%`. Before, they were solid. Now they are see-through, so a drawing that uses such a colour looks lighter.
-   The line above the slider presets says which preset your own look is close to. Before, it said the look had started from that preset, also when it came from somewhere else.
-   The Dutch editor and theme editor use one word, baan, for the track of a slider, gauge and ring.

## 2026.12.05 (2026-12-26)

### Added
-   **Show unit in every module that shows a value.** The text (with Use entity), button (with Show state), bar, graphs, slider and spinbox modules, the slider look and flow value labels get the Show unit switch that info and gauge already had. Switch it off and 21.5 °C shows as 21.5. The info module also gets Show unit of secondary info. The switches are on by default, so existing cards look the same. See [Number format](documentation/yaml/value-syntax.md#number-format). (#127)

### Fixed
-   In the card's Design tab, settings no longer show above the pinned Editing design for block while you scroll.

## 2026.12.04 (2026-12-25)

Magic Card Utils 2026.12.04 comes out with it; Magic Card Utils 2026.12.03 keeps working. This release also contains everything in 2026.12.04-beta.1 below.

### Added
-   **Look options for the gauge.** A folded Look group in the gauge's General tab sets the size, the arc thickness and the track colour. Colour ranges can show along the arc as segments or as a gradient, with the part past the value drawn faintly. The needle can be a line, a tapered pointer or a dot on the arc, in its own colour. Min and max labels can be switched on or off, tick marks added, and the value can get its own size and the colour of its range. A new Three-quarter gauge style draws a 270 degree arc that is open at the bottom. While the card loads, a gauge keeps the room its size and arc thickness need, so the page does not jump. See [Gauge](documentation/modules/controls/gauge.md).

### Changed
-   **Decimals and Minimum digits sit next to each other.** In every module that has them, and in the flow editor, the two fields share one line.
-   **Fields that read Jinja say so.** Info prefix and suffix, button label, tab label, dropdown option labels, the pop-up title, slider look stop labels and the flow label template show a line under the field that says Jinja templates work there, with an example.
-   **The gauge value sits where you expect it.** Without a needle, or with a dot needle, the value of the half gauge is on the bottom line of the arc, and the value of the full and three-quarter gauges is in the exact centre at every value size. A line or pointer needle still has the value under it.
-   **Conditional rules for the card are in one place.** The card's Conditions tab showed the same rules as the Design tab, so that copy is gone and the tab now holds only the display conditions. Edit the rules on the Design tab, under **Editing design for**. Override dashboard theme and Card theme moved there with them. Existing rules keep working and nothing changes in the YAML. See [Conditional rules](documentation/inspector/card-design.md#conditional-rules).

### Removed
-   **The Quarter gauge style.** A gauge that still has `gauge_style: quarter` draws as Half.

### Fixed
-   **The Studio shows the card settings again when you select the card.** The settings panel kept saying "Pick a layer in the list to edit it" when you picked the card. A closed panel now also opens when you go from another item to the card.

## 2026.12.04-beta.1 (2026-12-21)

A pre-release. Magic Card Utils 2026.12.03 works with it.

### Added
-   **Decimals and Minimum digits for numbers.** The info, text (with Use entity), button (with Show state), bar, gauge, slider, spinbox and graphs modules, the slider look and flow value labels take `decimals` (0 to 6 in the editor) and `min_digits` (1 to 10). Decimals rounds a state or attribute. Minimum digits pads the whole-number part with zeros, so 5 shows as 005 and -5 as -005. Minimum digits alone keeps Home Assistant's own precision, and it turns thousands separators off. A state that is not a number is shown unchanged. Bar and gauge already had Decimals and gain Minimum digits. See [Number format](documentation/yaml/value-syntax.md#number-format). (#119)
-   **Jinja templates in the text the card shows.** Info prefix and suffix, button label, tab labels, dropdown option labels, the pop-up title and slider look stop labels now render Jinja, as the text module already did. The flow label template now gets `entity`, the flow's entity. A templated field is empty while Home Assistant renders it, shows its raw text without a connection (for example in the studio canvas), and shows a short "Template error" notice where the card can show markup. Style, colour, size, entity and action fields do not read Jinja. See [Jinja templates](documentation/yaml/value-syntax.md#jinja-templates). (#119)

### Changed
-   **The text module passes `entity` and `card_entity` to its template.** Earlier versions needed the entity id written out in the template.

## 2026.12.03 (2026-12-15)

Install Magic Card Utils 2026.12.03 with it. This release also contains everything in 2026.12.03-beta.1 below.

### Changed
-   **Markdown modules use marked 18.4.0.** It fixes two cases where very long lines of text took far too long to parse, and a few smaller parsing errors. The markdown file that loads with these modules is about 8 KB bigger.
-   **Dependency updates.** The build tools (webpack, eslint, prettier, vitest, terser and others) and the release workflow are on their latest versions.
-   **The README's Marketplace steps search for Magic Card first.** Adding it by its link is still described for when the search doesn't find it.

## 2026.12.03-beta.1 (2026-12-09)

A pre-release. Magic Card Utils 2026.12.02 works with it.

### Changed
-   **The card resizes in the sections view.** Home Assistant's Layout tab no longer warns that the card doesn't fully support resizing. A card without `grid_options` now starts half the section wide (6 of 12 columns) instead of full width, and stays as tall as its content. If you want a card full width again, set its width in the Layout tab or add `grid_options: { columns: full }`. With a fixed number of rows, the card fills its cell, its content stays at the top and anything that doesn't fit is cut off. The smallest size is 3 columns by 1 row. The studio's preview width for the sections view follows the same default. See [Home Assistant layout keys](documentation/card/card-options.md#home-assistant-layout-keys).

## 2026.12.02 (2026-12-08)

Magic Card Utils 2026.12.02 uses the new card layout of the library view. Older Magic Card Utils versions keep working with this release.

### Added
-   **The library view can show cards, and can leave its toolbar to the host.** `<mc-library-view>` takes `layout = 'cards'` for a grid with a larger preview, the name, the id, an **Edit** button and a **⋯** menu per card (Rename, Duplicate, Map entities, Export, Delete), and `toolbar = false` to hide its search, tabs and buttons while the host drives it through `filter`, `setKind`, `setSource`, `create`, `importFile`, `exportAll`, `exportSelected`, `selectAll`, `clearSelection` and the event `mc-library-state`. The default stays the rows. The cards load as their own small file, and the rows show if it cannot load. Preset transfer contract 2.1.0; hosts that know 2.0.0 keep working. See [Cards or rows](documentation/magic-card-utils/README.md#cards-or-rows).

## 2026.12.01 (2026-12-04)

Install Magic Card Utils 2026.12.01 first, then update Magic Card. This release also contains everything in 2026.11.11-beta.1 and 2026.11.11-beta.2 below.

### Added
-   **Animated icons can follow the entity.** A glowing animated icon or catalogue preset has a **Follows entity** control. The glow then takes the entity's colour and brightness while it is active, and rests in the icon's own colours while it is off. On a light card the glow is deeper and has no halo. The entry stores `icon_follows: entity` and a `glow_theme` colour pair. See [Follows entity](documentation/design/quick-icon-animator.md#follows-entity).

### Changed
-   **All studios share one top bar and one keyboard order.** The two panel buttons now show their names beside their icons when the studio is 1280 px wide or more, and icons only below that. A studio opened with nothing selected shows a plain line that tells you what to pick, and the Layers or tool panel shows a short "start here" line. At 1024 px and wider the panels fade in and out while the preview holds still, and a screen reader hears "Preview paused" and "Preview live". With reduced motion the panels swap at once. Tab goes through the top bar, the Layers or tool panel, the stage and the settings panel in every studio. The panel buttons expose expanded or collapsed, focus is visible, and focus moves to the panel's button when the panel closes. The studios are built for desktop and laptop browsers. On older or low-powered devices, such as wall tablets, they can feel slow. The card on your dashboard is not affected. See [The studio look](documentation/studio/studio-look.md).
-   **Preset pickers show still pictures and play on request.** The animation studio's presets, the animated icons and the looks gallery no longer play on hover. Each tile has a play button, a **Quiet** switch turns every preview off, and with reduced motion on they stay still. The arrow keys, Home and End move between tiles. See [Customise a preset](documentation/animation-studio/library.md#customise-a-preset).
-   **Card animations pause when nobody can see them.** They stop when the browser tab is hidden, when the card is scrolled off screen and when your device asks for reduced motion, and start again when that clears. See [Accessibility](documentation/accessibility/README.md).
-   **The card version shows under Copy my setup.** The card editor now has a plain "Magic Card version" line under the button, so you can read which release you run without copying the setup. See [Copy my setup](documentation/support/copy-my-setup.md).
-   **Saving a new image never overwrites another one.** New images, copies and duplicates are saved create-only. If the id is taken, the card picks a free one and tries again, up to 3 times. This needs the matching Magic Card Utils. See [Saving a new image](documentation/sharing-safety/svg-allowlist.md#saving-a-new-image).

### Fixed
-   **A new card from a template can get rows.** Add row works on a card that has no rows yet, and the card stays without a `rows:` line until you add one.
-   **Narrow studio panels act as dialogs.** Below 1024 px the Layers or tool panel holds the keyboard while it is open: Tab stays inside, Escape or Close returns to its button, and opening the settings panel closes it first. Both panel buttons announce that they open a dialog.
-   **Image sequences settle under reduced motion.** A sequence shows its resting picture instead of stopping halfway, and plays again when reduced motion is turned off.
-   **Disabled top-bar buttons in the image and shape editors look disabled,** and their icons show again.
-   **A hostile style sheet in an image is refused sooner.** The card sums the size of the declarations before it changes the image, so a style sheet that is too complex is refused without touching it, and similar elements share one result. See [Style sheets](documentation/sharing-safety/svg-allowlist.md#style-sheets).
-   **The build refuses a second copy of a loader's state.** A top-level promise cache that would be bundled into two files is now caught, and the image animator takes the animation loader from the image file instead of holding its own.

## 2026.11.11-beta.2 (2026-11-30)

Install Magic Card Utils 2026.11.10-beta.2 with it.

### Changed
-   **Call service can target the module entity.** In an action's **Call service** settings, **Use module entity** now picks the module's own entity as the target. Turn it off, or use a module without an entity, and **Target entity** offers a searchable entity list instead of a text field. A new Call service action on a module with an entity starts with Use module entity on; existing actions keep their target. See [Actions](documentation/card/actions.md#perform-action).
-   **The card picker's looks follow the card entity.** Their modules no longer name the entity themselves, and their buttons call their service on the module entity. On a media player card, change the card entity and every control moves to the new player.

## 2026.11.11-beta.1 (2026-11-30)

### Added
-   **Ready-made cards for your entities in the card picker.** In the **By entity** tab, Magic Card now offers finished looks for the entity you picked, listed under the community cards. Lights get Dimmer, Button and Tile; fans get Speed; climate gets Thermostat; media players get Now playing and Mini player; sensors get Value and Graph, and Battery for batteries. Switches, locks, covers, scenes, scripts, number helpers, binary sensors, people and cameras have their own looks too. The looks load only when the card picker opens.
-   **Card picker looks are YAML files you can change and extend.** Each look is one file in a folder named after the entity's domain (`src/card-suggestions/templates/light/10-dimmer.yaml`), holding an ordinary Magic Card config with `${entity}`, `${accent}` and attribute placeholders. With Magic Card Utils installed, you can add your own looks in `/config/magic-card/card-suggestions/<domain>/`, or replace or hide a built-in look, without a rebuild; they show up the next time the card picker opens. See [Card picker templates](documentation/editor/README.md#card-picker-templates).

### Changed
-   **A new card from the card picker shows your own device.** It picks one of your entities, a light first, and shows its icon, name and state, so the picker's live preview looks like a real Magic Card. Without any entities it still starts with the welcome text.
-   **The card picker describes Magic Card in your language.** The description under the name is new and translated into English (UK and US) and Dutch.

## 2026.11.10 (2026-11-27)

Install Magic Card Utils 2026.11.09 first, then update Magic Card.

### Changed
-   **A theme file edited by hand is no longer replaced or deleted.** Magic Card Utils now remembers the file it last wrote. If the file in `/config/themes` differs from that, or was written by an earlier version, **Save to themes folder** and **Delete** refuse and leave it as it is. The theme editor explains why and offers **Save under a new name**. A refused delete shows the same reason in your language. See [Theme files](documentation/themes/files.md).

### Fixed
-   **Save an existing theme under a new name.** The name dialog now turns an existing theme into a new one, so the save creates a new theme instead of trying to overwrite the old one.
-   **Gallery dashboards 37, 38 and 40 import cleanly.** Their SVG backgrounds now load from shared files instead of inline images. If you paste one of these dashboards, also copy the `_assets/steam/svg` folder to `/config/www/steam/svg`.

## 2026.11.09 (2026-11-26)

Install Magic Card Utils 2026.11.08 first, then update Magic Card.

### Fixed
-   **A theme without light and dark modes follows Home Assistant.** The preview, labels, hints and status line use Home Assistant's current dark mode setting, also when it changes while the editor is open. This replaces the 2026.11.08 behaviour that always showed such a theme in light.

## 2026.11.08 (2026-11-26)

Install Magic Card Utils 2026.11.07 first, then update Magic Card.

### Changed
-   **Save to themes folder is in the theme editor's top bar.** The button replaces the Wall tablet preview there. While the themes folder option is off, or another file uses the theme's name, it stays visible, greyed out, and says why. The "..." menu and the status line no longer carry it. The import preview keeps its Wall tablet view. See [Theme files](documentation/themes/files.md).
-   **Light and Dark preview covers the sample cards.** The switch now changes the whole preview, and the cards see the same mode. A theme without light and dark modes is shown in light, with a note.

### Fixed
-   **Theme editor canvas.** The outline that shows under the pointer no longer moves the canvas. The top bar wraps on narrow windows, so the variables and more buttons stay on screen.
-   **Preview labels.** The labels, hints and status line name the mode that is drawn. A theme without light and dark modes reports light.
-   **No Wall tablet preview in the theme editor.** Only the import preview has it.

## 2026.11.07 (2026-11-26)

Install Magic Card Utils 2026.11.06 first, then update Magic Card.

### Changed
-   **Theme editor and forum shot come with Magic Card Utils.** Both tools are now delivered by Magic Card Utils, so they no longer depend on the Magic Card version. If the theme editor fails to load, its message tells you to update Magic Card and Magic Card Utils together, and names no version. See [Magic Card Utils](documentation/magic-card-utils/README.md).
-   **Fewer release files.** Releases no longer carry `magic-card.zip`. Nothing installed it, and the Marketplace downloads every file of a release one by one, so one file fewer is one fewer that can fail to download.

## 2026.11.06 (2026-11-24)

### Fixed
-   **Installing and updating.** The first upload of this release told the Marketplace to install from `magic-card.zip`, and the Marketplace then refused it with "The installed content has no magic-card.zip". The release was published again with the same install settings as 2026.11.05. If an update logs "was not downloaded" for one of the files, start the update again.

### Changed
-   **Size check.** A size raise compared with an older release now passes when each step since then was approved, one release at a time. A raise that was never approved still fails.

## 2026.11.05 (2026-11-23)

Install Magic Card Utils 2026.11.05 first, then update Magic Card.

### New
-   **Copy my setup.** The card editor has a **Copy my setup** button next to the look entry. It copies a short English text block with the card version, the Magic Card Utils version, the look and font names, and what loads at first paint and on use, ready to paste into a bug report. Look and font names are copied as written. Entity ids, web addresses and dashboard names are not copied, and nothing is sent anywhere. When the browser blocks copying, a read-only text box shows the same text. **Copied** is announced to screen readers, and on a touch screen it returns to the button label after 10 seconds. Magic Card Utils reports its version for this line. See [Copy my setup](documentation/support/copy-my-setup.md).

### Changed
-   **Theme editor.** Works with the matching Magic Card Utils. Themes are now saved in Magic Card Utils, and **Save to themes folder** also writes one to `/config/themes` so Home Assistant loads it. Saving to the folder stays off until an administrator turns on **Allow themes to be saved in the themes folder** in Magic Card Utils, which shows a disclaimer first. The editor never changes, replaces or deletes a theme file it did not write: such a theme is read only, and **Copy to edit** saves it under a new name. The theme list and the open theme show whether a theme is in the themes folder and whether that copy is older. Deleting a theme asks each time whether to remove its file from the themes folder too. Needs Magic Card Utils 2026.11.05 or newer. Contract theme-editor 1.6.0.

### Fixed
-   **Theme editor on narrow screens.** When a theme can't be saved, the error now shows and takes focus, and **Dismiss** returns focus to **Save**.

## 2026.11.05-beta.3 (2026-11-16)

### Changed
-   **Releases.** Pre-releases are now created as drafts and published once all files are attached, so releases keep working when GitHub's immutable releases are turned on.

## 2026.11.05-beta.2 (2026-11-16)

### Fixed
-   **Looks gallery.** The link on the last not-available look now stays clear of the preview bar when you tab to it.
-   **Looks gallery.** A look you reach with the arrow keys no longer ends up under the preview bar.

## 2026.11.05-beta.1 (2026-11-15)

### New
-   **Look gallery.** The card editor has a **Browse looks** button that opens a gallery of looks other people shared. Preview a look on your own card, then **Keep this look**, **Cancel**, or **Undo** after keeping. The preview does not show hover or tap styles. Looks that fail Magic Card's checks are listed as not available, with a link to tell the gallery owner. The gallery is off by default: turn on **Look gallery** in Magic Card Utils → Configure, then reload the dashboard. Turning the gallery on does not change **Load Google Fonts**; Magic Card Utils suggests turning it on, because many looks use Google fonts. Turning the gallery off stops requests to the gallery host only; Google Fonts requests stop only with **Load Google Fonts** off. When Magic Card Utils is installed but the gallery is off, the editor shows a one-line hint. See [Look gallery](documentation/look-gallery/README.md) and the Privacy section of the README.

## 2026.11.04 (2026-11-12)

This stable release holds everything from the 2026.11.04-beta.1 pre-release, listed below, plus the fixes in this section. Install Magic Card Utils 2026.11.03 first, then update Magic Card.

### Fixed
-   **Google tab fills when the switch turns on.** A font picker that was open when the Google Fonts switch came on now lists the catalogue straight away, instead of "No fonts found" until it is reopened.
-   **Fewer undo steps for typed theme fonts.** Typing in a theme editor font field waits for a short pause before it is stored, so partial names no longer flash an error or fill the history.
-   **Google font choice per text layer.** Choosing "Google font" for one text layer no longer shows that option on the next layer you select.
-   **Local fonts in image text.** Picking a local font such as Arial for image text now stores its generic family (`sans-serif`) instead of doing nothing, and Times New Roman is no longer called a Google font. Half-typed names are not stored, and a typed font is one undo step.
-   **Forum shot names Google for image text.** A card whose library image uses a Google font now lists the Google font sites on the Forum shot tab.
-   **Google fonts retry after a failed load.** A font whose loader or stylesheet failed to download, for example after an update, is asked for again on the next render instead of only after a page reload.
-   **Text measured during a drag.** Image text measured again while you drag a layer is applied when the drag ends.
-   **A typed font is one undo step in the card editor.** Typing a font name in a design font field, and the tidied name stored when you leave the field, is now one undo step instead of one per key.
-   **Cards retry a failed font stylesheet.** A Google font stylesheet that fails to download inside a card is asked for again the next time the card draws, up to three times per page load.
-   **Forum shot Download names the same font sites as the list.** A Download of a card whose library image uses a Google font now checks the same font sites the Forum shot tab listed. It reuses the library images the list already read, so Home Assistant is not asked for them again.

## 2026.11.04-beta.1 (2026-11-12)

A pre-release. Install Magic Card Utils 2026.11.3-beta.1 (or newer) first, then update Magic Card. To install it, choose **Include pre-releases** in the Marketplace, or turn on **Show beta versions** in HACS.

### Breaking
-   **Google fonts need Magic Card Utils and a switch.** A card that names a Google font now shows a fallback font until **Load Google Fonts** is on in Settings → Devices & services → Magic Card Utils → Configure, and the page is reloaded. The card editor shows a short note under such a font field. An `@import` of a Google Fonts address in a card's custom css is not affected.
-   **Source Sans Pro shows a fallback.** Google renamed it Source Sans 3, so a card that names Source Sans Pro from the old font list shows the fallback font. Pick Source Sans 3 in the Google tab.

### New
-   **Every Google font in every font picker.** With the switch on, each font picker has a Google tab with the full Google Fonts catalogue, search and category filters. It covers the card editor and Studio, the theme editor font fields and image editor text. Typing a catalogue name such as `lato` is stored as `"Lato", sans-serif`.
-   **Theme fonts.** Fonts named by your Home Assistant theme load on every Home Assistant page when the switch is on.
-   **Google fonts in images.** Image text can use a Google font, stored as `"Name", sans-serif`, `serif`, `monospace` or `system-ui`. A handwriting font falls back to sans-serif in images.
-   **Right-click menu in the animation studio.** Right-click a layer row, or press and hold it on a touch screen, to open its actions menu where you clicked. In the timeline, right-click a keyframe for Copy, Paste, Delete and Select all keyframes, or an empty spot on a lane for Add keyframe here. Right-click the canvas, press and hold it, or press Shift+F10 there for Add property, keyframe actions, Play or Pause, What moves, and Undo and Redo; a particle animation adds Add emitter and Duplicate emitter.

### Changed
-   **Privacy.** With the switch off, or without Magic Card Utils, nothing is requested from Google. The privacy text in the README, the SVG allowlist and SECURITY.md describes the switch. See [Fonts and Google Fonts](documentation/design/fonts.md).

### Fixed
-   **Theme editor fits its space.** The theme list no longer draws a second canvas inside the Magic Card Utils panel, and nothing runs off its right edge. On narrower screens the theme editor's top bar drops the title and the "Previewing" note, and **Save as my preset** moves into the ⋯ menu, so the buttons no longer overlap.
-   **Back in right-click submenus.** A submenu in the right-click menu of the icon, image and shape editors and the animation studio now starts with a Back row, so you can return to the main menu by touch or mouse. While a submenu is open, a click on the main menu runs the item you clicked.
-   **Size box on the preview in the animation studio.** In the keyframes, particles, path and icon animation editors, ruler 0, the width callout and the selection box now line up with the preview card instead of the edge of the stage. The selection size is given in card pixels at any zoom.
-   **One edge beside the inspector.** The icon and image editors no longer draw a second vertical line inside the inspector, next to the edge of the side panel.

## 2026.11.03 (2026-11-12)

This stable release holds everything from the 2026.11.03 pre-releases, which are listed below, plus the changes in this section. Install Magic Card Utils 2026.11.02 first, then update Magic Card. With an older Utils, the Animate buttons are greyed out and images stay at 256 KiB. If you stayed on 2026.11.02, these are the main changes:

-   **Image animator.** Make a library image move with effects, morphs and clips that start always, on hover, on a tap or on an entity state.
-   **Bigger images.** An image can be up to 1 MiB, with no limit on the number of images.
-   **One studio look.** All studios share one look, one top bar order and one way to show and hide their panels, and follow Home Assistant's light or dark mode.
-   **Theme editor.** Click a part of the preview to open its setting.
-   **Animation studio.** Opened from Magic Card Utils, it fills the whole window.

### New
-   **Theme editor: click the preview to find a setting.** Click a part of the preview, such as a button, the sidebar, the heading or an alert, and the Variables pane opens on that setting with the cursor in its field. A card sample opens its whole group.

### Changed
-   **One top bar for every studio.** The Studio, the icon, image and shape editors, the image animator, the animation studio and the theme editor put their top bar in the same order: Close, the studio's name, the name field, the actions, Save, the panel buttons and Help. Back to dialog and Back to card editor are now called Close.
-   **Icon editor look.** The icon editor uses the same frame as the image editor: rulers, the tool rail on the left and one panel on the right with Inspector, Layers and Library tabs.
-   **Animation studio full screen.** Opened from Magic Card Utils, the animation studio fills the whole window instead of sitting inside the panel. Close returns to the panel.
-   **Export all.** The Images tab's button is called Export all, like the other library tabs.
-   **Theme editor layout.** The Light and Dark preview switch, **Previewing light/dark** and **Wall tablet** are in the top bar. The save status and the note about Try on dashboard are in a footer under the preview.

### Fixed
-   **Start window.** The An icon, Paste SVG and Blank canvas tiles no longer show an arrow after their name.
-   **Studio buttons.** The icon buttons in the studio panels use the studio font.
-   **Animation studio save errors.** A save that fails shows a message instead of failing silently.
-   **Theme editor scrolling.** The setup lines in the include notice wrap instead of scrolling sideways.

## 2026.11.03-beta.3 (2026-11-12)

A pre-release with fixes to the new studio look from 2026.11.03-beta.2. Magic Card Utils 2026.11.2-beta.2 stays the right version to use with it.

### Fixed
-   **Animation studio keyboard.** At every screen width the studio puts focus inside when it opens, so Ctrl+\ (Cmd+\ on a Mac) works straight away without a click first.
-   **Studio grid.** The animation studio, image editor and shape editor stages show the same square measured grid as the other studios, and the shape editor always shows it.
-   **Studio action bar.** The bar over a selected module in the Studio always shows, floats over the stage, never moves the card, and covers as little of the modules next to it as it can.
-   **Studio stage.** The card sits on the stage grid without a second canvas around it, the size box and width callout match the selected item, and the stage no longer scrolls sideways at 1024 px.
-   **Rulers and sizes.** In the image editor and shape editor the rulers, width callout and size box follow the real zoom and start at the drawing's edge. The image size shows in px under the image, and fitting the image leaves room for the floating toolbar.
-   **Image editor tabs.** The Inspector and Layers tabs stay at the top while the panel scrolls.
-   **Narrow screens.** The footer shortcuts and the line under the card in the Studio wrap instead of being cut off, and the theme editor's top bar wraps under 480 px.

## 2026.11.03-beta.1 (2026-11-09)

A pre-release. Install Magic Card Utils 2026.11.2-beta.1 (or newer) first, then update Magic Card. Without it, the Animate buttons are greyed out and images stay at 256 KiB.

### New
-   **Image animator.** Choose Animate in the image editor, or next to a library image field, to make an image move. Pick a part of the drawing and add an effect: move and turn, fade, colour, glow, draw the outline, follow a path, or a preset. Morph one shape into another.
-   **Clips.** Give each animation a name, a duration, repeats and a direction. A clip starts always, on hover, on a tap, or while an entity is in a state. Up to 16 clips per image, one plays at a time.
-   **Used on N cards.** Before you save, the animator tells you how many cards use the image.
-   **Heavy animation warnings.** The animator warns about animations that may run slowly on older devices, and about a library over 50 MiB. Neither stops a save.

### Improved
-   **Bigger images.** An image can be up to 1 MiB, and the library no longer limits the number of images.
-   **Pause.** A card with an animated library image shows the pause button automatically when `pause_button` is not set. Choosing Hidden in the editor now writes `pause_button: hidden`.
-   Animated images stand still when the device asks for reduced motion, when the card is paused, and when they are off screen.

### Notes
-   Older Magic Card versions show an animated image as a still picture.
-   Share codes do not carry animations yet.
-   The animation studio now needs a space between the two parts of a transform origin. A saved origin written without one, such as `50%50%` or `lefttop`, is no longer read; set it again as `50% 50%` or `left top`.

See [Animate a library image](documentation/images/animating-images.md).

## 2026.11.03-beta.2 (2026-11-11)

A pre-release. Install Magic Card Utils 2026.11.2-beta.2 (or newer) first, then update Magic Card.

### Improved
-   **One look for all seven studios.** The Studio, animation studio, image animator, image editor, look editor, shape editor and theme editor now share a thin top bar, rulers, a measured grid and a zoom pill. Settings sit in a drawer on the right that pushes the stage aside instead of covering it. Nothing was removed: every field, button, menu item and shortcut is still there.
-   **Both panels open.** At 1024 px wide and more, every studio opens with its side panels showing, with no pin and no edge buttons. Top bar buttons show or hide each panel.
-   **Modified only.** Show only the fields that differ from their default.
-   **Narrow screens.** Below 1024 px wide the drawer becomes a full-height sheet with a close button.
-   **Keyboard.** Ctrl+\ (Cmd+\ on a Mac) shows or hides the side panels in every studio. Escape closes a sheet and returns focus to where you were.
-   **Light and dark.** The studios follow Home Assistant's light or dark mode.
-   **Bundled fonts.** Space Grotesk and Space Mono load from your Home Assistant when a studio opens. No outside site is asked. Licences are in THIRD-PARTY-NOTICES.md.

See [The studio look](documentation/studio/studio-look.md).

### Documentation
-   **Fifteen more complete dashboards.** Gallery dashboards 26 to 40: ten futuristic and five steampunk machine walls, each a sections view made only of Magic Cards. One large machine fills the screen, with the controls built into it, and an alarm changes the whole wall. Each page has desktop, alarm and phone pictures, install steps and a list of the entities it uses. The picture files are in `_assets`, with their sources. See [Complete dashboards](documentation/gallery/dashboards/README.md).
-   **SVG files for gallery dashboards.** Every gallery dashboard that draws backgrounds, pictures or icons in SVG now has an `svg` folder with a copy of each drawing, to open in a vector editor or use elsewhere. The dashboards don't need these files, because `dashboard.yaml` already contains the same SVG.

## 2026.11.02 (2026-11-07)

A small maintenance release. Cards and editors look and work the same as in 2026.11.01.

### Changed
-   **Cleaner page markup.** Pickers, the module selector, flow looks and shapes, and a few other parts now leave out empty optional markup and attributes instead of writing empty values into the page.

Magic Card Utils 2026.11.01 stays the right version to use with this release.

## 2026.11.01 (2026-11-06)

This stable release holds everything from the 2026.10.12 pre-releases, which are listed below. The code is the same as 2026.10.12-beta.18. If you stayed on 2026.10.11, these are the main changes:

-   **Image editor.** Draw full images, open or paste an SVG file, and use library images in image modules and background layers.
-   **Tabs module.** Every tab setting per tab state, including icons and animations, with borders and corners per side and the font on the tab buttons.
-   **Card and button design.** Card border, opacity, backdrop filter and margin, and icon and text controls and resizing for buttons.
-   **Editor.** Drag modules into and out of containers in the tree, Replace with…, grouped item menus, side panels that hide, Studio Preview, and a pipette and more formats in the colour picker.
-   **Magic Card Utils panel.** Forum shot makes one picture of a card to post in a forum. The animation and theme editors open full screen, and their lists look like the Images list.
-   **Cards after an update.** A card shows when its data may be old, and offers one tap to reload when its parts come from different releases.
-   **Pause motion.** Pause also holds animated icons still, shows a clearer paused state and has a bigger button on touch screens.
-   **Home Assistant Marketplace.** The install, update and troubleshooting steps cover the Marketplace in Home Assistant 2026.11.

Use Magic Card Utils 2026.11.01 with this release.

## 2026.10.12-beta.18 (2026-11-06)

### Changed
-   **Full-screen editors in the Utils panel.** In the Magic Card Utils panel, the animation editor and the theme editor now cover the whole screen, like the icon, shape and image editors. Their lists stay inside the tab. While you use Try on dashboard, the theme editor returns to the tab so the sidebar stays reachable.
-   **Animation and theme lists.** Both lists now look like the Images list: a search field, then Export, New and Import above the rows, a count, and a tick box on each row. Export takes the ticked rows, or everything when none are ticked. Icon animation moved from the empty page into the New menu.
-   **Forum shot layout.** The search field, the Download button and the card count now sit above the card table, and the privacy notes sit above them. Download uses the primary button style, and the tab uses the same text and control sizes as the other tabs.

### Fixed
-   **Markdown module.** The bundled `marked` library is updated to 18.1.2, which has bug fixes in markdown parsing.

## 2026.10.12-beta.17 (2026-11-05)

### Changed
-   **Home Assistant Marketplace.** The install, update, pre-release and troubleshooting steps now cover the Marketplace in Home Assistant 2026.11 next to HACS, and the bug report form lists it as an install method. See [Installation](README.md#installation).
-   **Install messages.** Messages in the editor that named HACS now mention the Marketplace too, or say to install Magic Card Utils the same way as Magic Card. The card picker group is now called Custom cards.

## 2026.10.12-beta.16 (2026-11-04)

### Changed
-   **Forum shot table.** The card table now stays a table on narrow screens. When it is wider than the screen, it scrolls sideways instead of stacking into blocks.
-   **Status column.** Each card row shows its status, Available or Locked, with an icon. Select it to open a note that says why, and which font sites the card asks for. Press Escape, select Close, select outside the note, or press Tab to move on, and the note closes.
-   **Card table width.** The forum shot page now uses the full width of the panel, so the card table is no longer squeezed into a narrow box.
-   **Card column first.** The card table now starts with the Card column, followed by Dashboard, View and Status.
-   **Search cards.** A search field above the card table keeps only the rows whose card, dashboard or view name holds the text you type. When nothing matches, the table says so.
-   **Card table look.** The card table now looks like the Templates table in Magic Card Utils: a rounded frame, a shaded header row and roomier cells. The search field has its label above it and a rounded frame.

## 2026.10.12-beta.15 (2026-11-03)

### Added
-   **Forum shot works with web fonts.** A card with fonts from Google Fonts or another font site can now be turned into a picture. To draw the fonts, your browser asks the font sites for them, and the tab names those sites. Your cards and settings are not sent.
-   **Forum shot card table.** The Forum shot tab lists your cards in a table you can sort by clicking a column header.

### Changed
-   **Locked cards.** A card stays locked when it holds a custom-card module or an outside address that is not a font address the tab can check.
-   **Font failures.** If a font cannot be loaded, no picture is made. The tab says: "A font could not be loaded, so no picture was made. Check your connection and try again."
-   **Changed font sites.** If a card's font sites changed since the tab opened, Download stops before anything is fetched. The tab says: "The fonts this card asks for changed since the list was made, and nothing was fetched. The list is up to date now. Check the sites it names, then press Download again."

## 2026.10.12-beta.14 (2026-11-02)

### Fixed
-   **Pause now stops animated icons.** The Pause motion button, and a card shown in a preview, now also hold animated icons still. Before, an animated icon could keep moving on a paused card.

### Added
-   **Forum shot.** The Magic Card Utils panel can turn one of your cards into a single picture to post in a forum, in light, dark or both, with an option for the Quiet, Living and Glow looks of animated icons. Check the picture before you post it. A card can show names, places, camera images and the state of your devices, and everyone who sees your post can see them too. The picture is made in your browser and nothing leaves Home Assistant. The Forum shot area itself makes only two read calls, both to your own Home Assistant, and refuses a card that names a picture, a web address or a Google font on another server. The card inside the picture still asks Home Assistant for its own data, as it does on a dashboard. See [Forum shot](https://github.com/therealmcsparrow/magic-card-utils/blob/main/documentation/panel/forum-shot.md).
-   **Four wall tablet cards in the gallery.** Front door, kitchen door, hallway lights and alarm, each with open, closed, paused and dimmed pictures. See [Wall tablet cards](documentation/gallery/tablet.md).
-   **A troubleshooting page.** [Troubleshooting](documentation/troubleshooting/README.md) starts with what to do when a card is blank on an old tablet. The README header shows the eight card families of the gallery.
-   **Last changed on the Info module.** Choose Last changed in the Secondary info list, or write `secondary_info: last-changed`, to show how long ago the entity last changed. Home Assistant words the time and keeps it current. See [Info](documentation/modules/content/info.md#last-changed).
-   **Style swatches in the Animated icons tab.** Quiet, Living and Glow are now three swatches, each with a small preview of your icon in that Style. See [Styles](documentation/design/quick-icon-animator.md#styles-quiet-living-and-glow).
-   **A mark for new library icons.** The icon library can now mark entries added in the current release with a small diamond. No icons are added in this release, so you will not see it yet. It first shows in a release that adds icons. See [Icon library](documentation/animation-studio/icon-library.md#new-entries).
-   **The card says when its data may be old.** A small icon in the top-left corner of the card shows the full sentence when you tap it, or press Enter or Space while it has keyboard focus (Escape or a second tap closes it). The sentence reads "Connection lost at {time}" when the connection to Home Assistant has been down for 15 seconds, "Reconnected" for 3 seconds once it is back, and "Not updated since {time}" when the card's `entity` has not changed for longer than the new `quiet_time` key (seconds, as a number or a quoted whole number, or `H:MM:SS`). A value that cannot be read, anywhere in the card, makes the card show a configuration error. The icon floats over the card, moves nothing and sits to the right of a top-left pause button while the card plays. While the card is paused with its button in the top-left corner, the icon moves to the top-right corner so it never covers the "Paused" label. Because Home Assistant does not pass on the time of a repeated report, a sensor that repeats an unchanged value looks quiet from its last real change, and `quiet_time` set only through a template merge does not start the lines. On the first outage after a page load the connection line can be missing, because the file that draws it cannot be fetched while Home Assistant is unreachable. See [Connection and quiet sensors](documentation/loading-and-size/README.md#connection-and-quiet-sensors) and the [schema](documentation/yaml/schema.md#card).
-   **One tap to update.** After an update, a card whose parts come from another release shows one tile, "Magic Card updated. Tap to reload.", with the loaded version in its corner. A tap fetches a fresh copy of the card file and reloads the page. If the old version still runs, the tile says so and links to [Clear the browser cache](documentation/loading-and-size/README.md#clear-the-browser-cache). The support reply for the update message follows the new wording.
-   **A clearer paused state on the Pause motion button.** While a card is paused, a visible "Paused" label sits beside the button. On a card too narrow for it, the label is hidden whole instead of being cut off, and the pressed button and its icon still show the paused state. The button and label cannot be hidden by a look, and the button has a 46 px tap area and a visible border in forced-colours mode. Screen readers still hear one button, "Pause motion", with its pressed state. See [Pause motion button](documentation/design/layers.md#pause-motion-button).
-   **Roll back if an update breaks a card.** [MAINTAINING.md](MAINTAINING.md) now explains how to go back to the version that worked, check which version runs and stay on one version, using only the HACS and Home Assistant screens. It also holds the release steps. The [support page](documentation/support/README.md) has ready replies for a paused card and for the update message.
-   **Report a paused card in Discussions.** The [Pause and focus reports](https://github.com/therealmcsparrow/magic-card/discussions/categories/pause-and-focus-reports) category has a form for a card that stands still or a focus problem. It asks for your Magic Card version, what you saw and what you did.
-   **Size claims show how they were measured.** The [Loading and size](documentation/loading-and-size/README.md#how-we-measured) page now has a box that says which two releases were compared and how. A check that runs before every release makes sure a size claim in the README, this changelog or those pages names a release and gives both gzip and Brotli bytes, and that a speed claim links the tablet baseline. Until a timed run on a real device exists, Magic Card makes no claim about speed.
-   **Older Android tablets page.** The new [Older Android tablets](documentation/old-tablets/README.md) page gives the browser floor (Android System WebView 85) and the result of an [old engine check](documentation/old-tablets/old-engine-check.md) on a desktop copy of Chromium 85: the bell swing, the glow and the ripple rings do not show there. On that engine the worst frame after an extra file arrives was 100 to 183 ms, over the 50 ms target, so a card can stutter at that moment. Particle layers now fade in over 200 ms. With reduced motion, particle simulations appear at once and other particle layers stay hidden. The bug report form asks for your browser version as an optional range.

### Changed
-   **Stricter imports.** Theme and card values are checked against the kind of value their key takes. A value that fits none is left out and listed, with the host where there is one. Only a real break-out refuses the whole file, and a picture or font on another website is left out instead of being offered with **Import anyway**. A shared card drops card-mod keys. A theme keeps its card-mod values and warns that the browser may contact another website. Shared markdown loses its templates and remote pictures. Every kind has a preview, and previews make no requests. See [Sharing safety](documentation/sharing-safety/README.md).
-   **Entity placeholders on export.** Every export replaces entity IDs with placeholders, and after an import a **Map entities** step links them to your own entities. Names without an ID and `device_id` or `area_id` targets stay as written.
-   **Share a card.** **Share this card** and **Import a shared card** in the card editor. Before Confirm, the import lists the card's actions and templates. A shared card keeps its `text` and condition templates.
-   **Theme checks.** An imported theme is checked for text contrast in light and dark mode, and a Wall tablet preview, in the import preview and in the theme editor, shows how its text reads from 3 metres.
-   **Gallery rules.** The [gallery](documentation/gallery/README.md) page states the CC0 rule and the author-name note, and a gallery form in Discussions asks for no tokens, credentials or real entity IDs.

### Right to left and translations
-   **Pseudo RTL switch in the animation studio.** A switch in the top bar shows the studio and its preview card right to left, with Arabic-Indic digits and direction marks around each message. It is a test aid with made-up text. No right-to-left language ships, and no profile language can select it. See [Right to left](documentation/animation-studio/README.md#right-to-left).
-   **Mirroring.** The studio, the card sliders and the card rings mirror in a right-to-left layout. Drawing surfaces, the card canvas, timelines and curve plots keep their direction, and your card layout is never mirrored. The ltr layout is unchanged.
-   **Card sliders and rings in right to left.** A horizontal slider fills from the right, and its gradients (including brightness and colour temperature) run with the reading direction. The handle, ticks, labels and value are placed from the right, a drag measures from the right edge, and the Left and Right arrow keys swap so Right still means towards the end you read. A shaped track stays as drawn. A vertical slider is unchanged. A ring starts at the mirrored point (Left and Right swap, Top and Bottom stay) and runs the other way round, so clockwise reads as counter-clockwise on screen. Ring gradients and the timer ring are unchanged. See [Slider](documentation/modules/controls/slider.md#right-to-left) and [Ring](documentation/design/ring.md#right-to-left).
-   **Mirror flag for icons.** An animation can carry `mirror: mirror` or `mirror: keep`, and the icon library shows Mirrors, Keeps or Not set per entry. Existing animations stay unset and are not flipped. See [Icon library](documentation/animation-studio/icon-library.md).
-   **Maximum length.** A translation longer than the `max` of its key is refused on import and fails the check, in every language. See [Translating](documentation/translating/README.md).
-   **Legal text.** A key can be tagged `legal`. Translations of it show that the English prevails, with a Show English action. When the English changes, the check fails until a translation is checked again. A waiver does not clear it. Translations of legal text are published only after a qualified lawyer has checked them. See [Legal text](documentation/translating/README.md#legal-text).
-   **Accessibility page.** It now says what the right-to-left work covers and what is not done: no screen reader run, no device or tablet run and no real right-to-left translation. See [Accessibility](documentation/accessibility/README.md#right-to-left).

## 2026.10.12-beta.13 (2026-10-30)

### Fixed
-   **A pop-up opens after Try again.** When a tap on a pop-up opener could not load the pop-up and you press **Try again**, the pop-up now opens as soon as it has loaded. It also opens when the page loads it by itself within a minute of the tap. A pop-up that loads later than that does not open, so nothing jumps onto the dashboard long after you tapped.
-   **Spin turns an icon in place.** On an icon module, Spin, Sway, Flip and the other rotating animations without a target now turn the icon itself. Before, they turned the whole module, which is as wide as its column, so a left-aligned icon swung round in a wide circle. Choose **Module** under Target to turn the whole module. New animations on an icon module leave Target on this default.
-   **Bigger Pause button on touch screens.** On a touch screen the Pause motion button is 34 px instead of 28 px. It still fits in the strip the card keeps for it, and the area you can tap stays 44 px.

### Security
-   **Removed unused path helpers.** Two unused helpers that wrote values by path, which a code scan flagged for prototype pollution, are removed. No card used them.

## 2026.10.12-beta.12 (2026-10-29)

### Improved
-   **Plain cards download less.** The main file is smaller: 73,017 B gzip and 62,433 B Brotli, against 84,683 B gzip and 72,222 B Brotli in 2026.10.12-beta.11 (see [how we measured](documentation/loading-and-size/README.md#how-we-measured)), because code that only some cards use now sits in two shared files, `magic-card-history.js` and `magic-card-shape-path.js`. A plain card still loads nothing else. A card that needs one of them fetches it with its own feature file. See [Loading and updates](documentation/loading-and-size/README.md).
-   **Card effects arrive after the card text.** Card effects now appear just after the card text, with a short fade, so the text is readable first.
-   **Dutch wording.** Several Dutch texts are corrected, and counts such as "1 shape" and "2 shapes" now use the right singular or plural form in the editors, the animation studio and the theme editor.
-   **Translators.** The text files can be exchanged with Weblate or Crowdin. See [Translating](documentation/translating/README.md).

### Fixed
-   **The animation list shows preset names.** An animation that uses a preset showed a number in the card editor, such as "Animation 1 · 446". It now shows the preset's name.
-   **The paused backdrop no longer fades in.** When a card is paused, scrolled out of view or set to reduced motion, a new backdrop picture appears at once instead of fading in.
-   **Icons and clock no longer jump while loading.** Icons keep their size before their code arrives, and the clock keeps room for its time and date on one line each, so the cards below stay where they are. A very long date in a narrow column now runs past its column instead of wrapping.
-   **Pop-up ID message.** The hint for an invalid pop-up ID is translated.

## 2026.10.12-beta.11 (2026-10-28)

### Added
-   **Draw Line, Rectangle, Ellipse and Freehand with the keyboard.** Tab to the drawing area, move a cursor with the arrow keys (Shift 5 units, Alt a tenth), and press Enter to set the start and then the end. Freehand places a point on each Enter and ends when you press Enter again on the last one. Escape drops the drawing and every step is announced.
-   **Paste SVG in the image editor.** The first window of a new image now has **Paste SVG**, next to Blank canvas and Open file. Paste the markup, then choose **Use this SVG**. The text is cleaned and read the same way as an opened file, and the same summary says what was removed. Text over 8 MB is refused before it is read. A refusal changes nothing and keeps your text in the box. Paste works over http:// too, because it uses a text box and not the clipboard.
-   **Start from… and Shortcuts in the image editor.** The image editor top bar now has **Start from…**, which opens the same window as a new image, and **Shortcuts**, which lists the editor's keys. A drawing started from there replaces the old one as one step that Undo brings back, and the image keeps its name.

### Changed
-   **Motion paths and Draw points, details.** A motion path can no longer add a point before the first one. C, not Enter or Space, now switches a point between smooth and corner. The limit of 100 anchors on a Draw path is gone.
-   **Pen, shape points and motion path share one canvas.** In the animation studio, the Pen tool, the points of a selected shape and the Motion path tool now run on the same canvas that the shape editor uses. A path closes when you click its first point, and only once it has three points (the Pen closed at two before). **Finish path**, which shows from two points, or a second Escape finishes an open line; the first Escape clears the selected point.
-   **Keys on points in the animation studio.** Enter now places a point at the crosshair, which you move with the arrow keys, so the Pen and the Motion path work without a pointer. Enter no longer finishes a Pen line. With a point selected, Delete removes it and the arrow keys move it by 1 unit (Shift 5, Alt 0.1). With no point selected, Delete removes the shape and the arrow keys nudge it by 0.1 units (Shift 1). A locked shape ignores them. The Pen hint now says "or choose Finish path".
-   **Drawing tools that do not load.** If the drawing canvas cannot load, the stage says "Couldn't load the drawing tools." with **Try again**. If the page holds an older Magic Card version, it says to reload the page and offers **Reload page**. The rest of the studio keeps working.
-   **One top bar and one start window for icons and images.** The icon editor and the image editor now draw the same bar and the same start window, so Undo, Redo, Save, the name box and the buttons behave and read alike. In narrow windows the image bar buttons keep their symbol and drop the word. A button that cannot act yet, such as Save with nothing drawn, stays on the Tab path and says why. Both name boxes have a visible label, and Save is read out once as Ctrl+S instead of twice.
-   **The start window of a new image.** Blank canvas, Paste SVG and Open file are tiles in one row. Blank canvas starts open, with Shape, Width, Height, Keep ratio and **Create**. The window has no Cancel button: Close or Esc closes it, and closing it before the first drawing closes the editor.
-   **Start from… in the icon editor is one undo step.** Choosing a blank drawing, an icon, pasted SVG or a file from Start from… now replaces the drawing as one step that Undo brings back, and the icon keeps its name. Before, it reset the history. The "Start over?" question says so: "Undo brings the old drawing back."
-   **Start window messages.** A refused file or text shows its reason in one line under the tiles, and the focus goes back to the button that started it. A file that takes a moment to read says "Reading name…".
-   **Files are checked by type before size.** The icon editor start window, the animation studio Draw import and icon effects now refuse a file that is not an .svg file before they read it, and the file size is checked after the type. Icon effects used to take any file name.
-   **A file that cannot be read says so.** The image editor Import window and icon effects show a message when the browser cannot read a chosen file, instead of failing without a word.
-   **A refused file changes nothing.** In icon effects, a refused upload no longer puts the file's text into the SVG markup box. In the icon editor start window, a refused file leaves your drawing as it was.
-   **The image editor Import window.** A refused file now opens a window headed "Could not import the file" instead of "Imported 'name'".
-   **Library import help.** The help line under Choose a file in the Library import now says an .svg file can be up to 32 KB.

### Fixed
-   **Try again in the drawing tools.** After the drawing canvas failed to load, Try again now asks the browser for a fresh copy instead of reusing the failed answer. Focus goes back to the drawing area and the studio says the tools are ready. Reload page asks before it discards changes that are not saved.
-   **Dragging a point shows at once.** A point of a selected Draw shape now follows the pointer while you drag it.
-   **Drawing messages.** "Too many shapes" when importing an SVG is translated. Finish path and Try again have more contrast, Finish path and a second Escape in the Pen say "Path 1 added, 3 points.", and the Icon animation window returns focus to New animation when it closes.
-   **Tab stays inside a window.** In an editor window, pressing Tab on the last control used to leave the window for a moment (the focus went to the page behind it) before it came back to the first control. Tab now goes straight from the last control to the first, and Shift+Tab from the first to the last, in every window of the kit, including windows whose content sits in a shadow root, such as the Library, Export / Import and the icon picker.
-   **Start window fixes.** A file or text that is refused no longer says "Reading name…" a moment later. After a refusal you can choose the same file again once you have fixed it. Use this icon, when its answer comes after you closed the window or chose something else, no longer replaces the drawing. A read that fails unexpectedly now shows a message and the window stops saying "Reading…".

## 2026.10.12-beta.10 (2026-10-27)

### Added
-   **Open an SVG file as an image.** The Images tab of the Magic Card Utils panel now takes a plain .svg file as well as a .json preset file, and the first window of the image editor has an **Open file** button. Both clean the file the same way as Import in the image editor. An .svg file can be up to 8 MB, and the cleaned image must still be 256 KiB or less. See [Library images](documentation/images/README.md).

### Changed
-   **Backdrop layer sliders follow your finger.** The sliders in the card backdrop layers (Zoom, Duration, Blur, Size, Thickness, Opacity) and in the layer groups now use Home Assistant's own slider when your Home Assistant has one, and a plain browser slider otherwise. The card preview changes while you drag. While you drag any slider in the card editor, the new value also reaches Home Assistant several times a second, so Home Assistant's own preview follows too. The final value is sent when you let go. Every other edit still waits 200 ms after the last change.
-   **An open backdrop layer is no longer blue.** The blue border and the thick blue bar on the left of an open layer are gone; the border is the normal divider colour and the turned arrow shows which layer is open. Keyboard focus rings stay.
-   **The side panel button slides with its panel.** The edge button that hides or shows a side panel used to jump to its new place while the panel slid, and so did the first-open hint beside it. Both now slide with the panel in the card studio, the animation studio, the SVG editor, the shape studio and the theme editor. With reduced motion turned on, nothing slides.
-   **A file must hold what its name says.** Every preset import, in the Magic Card Utils panel and in the card editor, now refuses an .svg file that holds JSON and a .json file that holds SVG, with the message "The name says JSON, but the file holds SVG." (or the other way round). This includes icon imports: a .json file that holds SVG used to import as an icon and is now refused. Save the SVG as an .svg file, or paste the code into the box, which has no name to check. File uploads in the image editor, Draw and icon effects take only .svg files and have no name check.

## 2026.10.12-beta.9 (2026-10-26)

### Changed
-   **One size for the side panel buttons.** The edge button that hides or shows a side panel is now the same size in both states, 28 by 72 pixels with an 18 pixel arrow, in the card studio, the animation studio, the SVG editor, the shape studio and the theme editor. It used to shrink to 24 by 56 pixels while its panel was shown. The module toolbar in the card studio now keeps clear of these buttons.

## 2026.10.12-beta.8 (2026-10-26)

### Added
-   **Library images.** Draw a picture in the image editor, save it to the Magic Card Utils library, and show it in an image module (Choose an image, Draw a new image, Edit image) or as a background layer, including per-state backgrounds. A YAML reference such as `image: mcu-image:<id>` holds the picture's address, not the drawing. See [Library images](documentation/images/README.md).
-   **Image editor.** Canvas sizes (1:1, 4:3, 16:9, 9:16 and custom up to 4096 pixels), the icon editor's tools, Main, Accent, theme and custom colours, linear and radial gradients, opacity, dashed outlines, text layers, a reference picture that is never saved, and an SVG import with a summary of what was removed. Import asks before it replaces a drawing with content. Parts the editor cannot change are kept as locked layers, and the lock says why it cannot be turned off. New text is white with a dark outline, and new closed shapes have a thin Accent outline. An "As on a card" toggle shows the colours a card uses, and shapes drawn over a reference picture start at 60 % opacity.
-   **Image size and limits.** A size meter shows how close a drawing is to 256 KiB. The library holds up to 200 images. Save as a copy, Duplicate and Export file work from the editor. A save that fails says why in the Save window: too big, a full library, a word the library refuses, or view-only.
-   **Missing picture.** An image module that points to a deleted library image shows "Picture not available" and keeps its layout.

### Security
-   **SVG from the library is sanitised.** Scripts, event handlers, embedded pictures, external links and cross-origin `url()` values are removed on import, on save and when a card draws the image.

## 2026.10.12-beta.7 (2026-10-26)

### Added
-   **Side panels hide.** The card studio, the animation studio, the SVG editor (pre-release), the shape studio (pre-release) and the theme editor (from 1024 px wide) get an edge button on each side panel that sits beside the canvas or preview. Press it to hide the panel: the canvas or preview takes the width. Press it again to show the panel with its selection and scroll position. Only the button stays at the window edge. Hiding a panel does not change the card or the undo history. See [Studio layout](documentation/studio/layout-and-toolbar.md#hiding-the-side-panels).
-   **Ctrl+\ (Cmd+\ on a Mac)** hides the side panels of the editor you are working in if any is shown, and otherwise shows again the panels it hid last. It also works from a text field.
-   **Hidden panels are remembered per editor, per device.** An editor opens with the panels hidden that you left hidden there. Storage that the browser blocks keeps every panel shown, without an error.
-   **A one-time hint** explains the button and the shortcut the first time an editor opens with a panel hidden.

### Changed
-   **Animation studio: Collapse layers is replaced.** The Collapse layers button and its icon rail are gone. Layers has the same edge button as the other panels. A Layers panel you collapsed before opens hidden once, with a hint, and the new setting is remembered from then on. See [Editor and preview stage](documentation/animation-studio/preview-stage.md#hiding-the-panels).
-   **Position offsets are one box.** The Positioning & layout section of the Design tab shows Top, Right, Bottom and Left as one four-side Offsets box with a Same on all sides link. Each side is still saved as its own key (`top`, `right`, `bottom`, `left`), so existing cards do not change. Searching the Design tab for Right or Left no longer finds a field; search for Offsets. See [Positioning and layout](documentation/design/positioning.md).
-   **An explicit Edit brings a hidden Inspector back.** Edit on a layer in the card studio shows the Inspector first. A plain click on the canvas does not.

### Fixed
-   **Sliders and number fields stay in step.** Dragging a slider in the editor moves its number field as you drag. Typing a number moves the slider. A value outside the range is pulled back to the nearest limit when you leave the field, in both.
-   **Colour picker hue and opacity can be retyped.** Clearing the Hue or Opacity field leaves it empty, so you can type a new value. A number above the limit (360 for hue, 100 for opacity) is shown at the limit at once. See [Picker windows](documentation/editor/picker-windows.md#colour-window).

## 2026.10.12-beta.6 (2026-10-24)

### Changed
-   **An active tab has no look of its own.** Without `tab_active` settings the active tab looks like the other tabs: no line under it, no accent text colour, no heavier weight in Underline and no Pills fill. Dashboards that relied on the old default marking will see the active tab blend in. Set the `tab_active` keys to mark it. The bar's own line stays. See [The active line](documentation/modules/layout/tabs.md#the-active-line).
-   **Border width, style and colour on a tabs module draw on the tab buttons.** In the Design tab and in the Hover view, the Border width, Border style and Border colour fields now style each tab button instead of the box around the tabs. A `tab_border_` key still wins over them. The `border` shorthand and the `border_top`, `border_right`, `border_bottom` and `border_left` keys stay on the tabs box. See [Tabs](documentation/modules/layout/tabs.md).
-   **Border width, style and colour take one to four values.** The Design tab shows them as a four-side field, like padding, and the colour of each side can follow an entity. See [Borders and outlines](documentation/design/borders.md).

### Added
-   **Bar border style.** `tab_bar_border_style` sets the style of the tab bar's line per side. A width of 0 or the style `none` removes the line in every tab style. See [The bar line](documentation/modules/layout/tabs.md#the-bar-line).
-   **Colour picker pipette and formats.** The colour popup picks a colour from the screen where the browser offers it, and switches the field between HEXA, RGBA, HSLA and OKLCH. Save writes the chosen format. The colour text field selects its text on focus. See [Design](documentation/design/README.md).

### Fixed
-   **Long colour and border lists are read up to a cap, in linear time.** A very long list of border values or entity colours no longer slows the editor or the card.

## 2026.10.12-beta.5 (2026-10-24)

### Fixed
-   **Typography on a tabs module styles the tab buttons.** The Typography section of a tabs module's Design tab (font size, weight, family, case, letter spacing, colour and the other typography keys) now applies to the tab buttons and no longer reaches the content of the tabs. Before, the font size, weight, case and letter spacing missed the buttons and landed on the content. The Tab bar section's `tab_` keys and the per-state fields still override it, and a font weight set in Typography replaces the underline style's own weights unless `tab_font_weight` is set. The Typography keys in the Hover view style the tab buttons too, and a gradient colour paints the tab labels (on the active pill, or a tab while its own background shows, the label uses the gradient's first colour). See [Tabs](documentation/modules/layout/tabs.md#tab-bar-design).

## 2026.10.12-beta.4 (2026-10-23)

### Added
-   **Every tab setting in each tab state.** The Active tab, Disabled tab and Hover states, and conditional design rules, take the same tab settings as the base look: text colour, background, border colour, border width, border style, corner radius, padding, font family, size, weight and case, letter spacing, icon colour, icon size, shadow and opacity. See [Tab states](documentation/modules/layout/tabs.md#tab-states).
-   **Tab borders and corners per side.** The tab border width, border style and border colour take one to four values, and so do the bar border width and colour. The tab corner radius takes one to four values, one per corner. The values follow the CSS shorthand order. The editor offers one value for all sides or four separate values, and the tab border style offers all ten border styles.
-   **Tab settings in groups.** The Tab bar section of a tabs module's Design tab has five collapsible groups (Bar, Text, Border, Icon and Effects). Each shows how many of its settings are set, and has a Reset button. Active tab and Disabled tab have their own reset, and a state field that is not set shows the Default value as a hint.
-   **Icon when active.** A tab can show a different icon while it is the active tab. Set Icon when active in the tab's settings, or `active_icon` in YAML. Without it the tab keeps its icon. See [Tab icons](documentation/modules/layout/tabs.md#tab-icons).
-   **Icon animation per state.** `tab_icon_fx` sets the device animation and line draw of the tab icons in the base design and in the Active and Disabled states. Hover does not use it.
-   **Tab animations per state.** Tab animations are set in the Tab bar section of the Design tab, with the same motion presets as a module. Each state has its own list (base, Active, Disabled and Hover), and each entry can play on the tab button, its icon or its label. The editor offers motion presets only, not particle, ring, seasonal or On tap ones. Reduced motion and the card's pause button stop them. See [Tab animations](documentation/modules/layout/tabs.md#tab-animations).

## 2026.10.12-beta.3 (2026-10-23)

### Added
-   **Studio Preview.** A Preview button in the Studio's top bar runs the card on the canvas as it runs on the dashboard. Taps, holds and double taps, sliders, switches and tabs act on the real entities, and animations play. The notice "Preview: actions are live" shows beside the button. Navigate and URL actions do not leave the editor: the card shows "Navigation is off in Preview" instead. The layers panel and the inspector are hidden, the canvas width buttons still work, and Undo, Redo and the mode switch are off. Press Preview again or Escape to return to editing with the same selection. Escape closes a dialog opened from the card first and never closes the Studio while Preview is on. Preview works in Form and YAML mode. See [Studio preview](documentation/studio/preview.md).
-   **Tab states.** A tabs module can style its active tab, the tab under the pointer and disabled tabs, in the base design and in conditional rules. Choose Active tab or Disabled tab in the Editing design for list. Each state takes text colour, background, border colour, font weight and opacity. The line under the active tab is now the active tab's border, so there is no separate indicator setting.
-   **Disabled tabs.** Tick the tabs that cannot be opened under Disabled tabs (`tab_disabled_tabs`). A disabled tab stays visible and dimmed, cannot be clicked, and arrow keys skip it. Rules add up: two rules can each disable their own tab, and a rule cannot enable a tab that the base design disables. Moving or deleting a tab moves the disabled list with it. See [Tabs](documentation/modules/layout/tabs.md#tab-states).

### Changed
-   **Active tab line and older keys.** The line under the active tab is the active tab's border. `tab_active_color`, `tab_active_background` and `tab_indicator_color` still work. The editor moves them into `tab_active` the first time you change the Active tab design. Two effects on existing cards: a card that combines an indicator colour with a tab border now gets a coloured border on all four sides of the active tab, and a card with a tab border loses the separate underline under the active tab.

### Fixed
-   **Tab fonts.** A Google Font chosen for the tabs now loads. A set tab font weight applies to the active tab in the underline style, where it used to stay bold.
-   **Float bar in the Studio.** The float bar no longer covers the selected module. It slides beside the module when there is room, and sits in a strip above the canvas when there is none.

## 2026.10.12-beta.2 (2026-10-23)

### Added
-   **Tab bar design keys.** The Design tab of a tabs module has a Tab bar section with 23 `tab_` keys. They style the bar, the tabs, the active tab, the icons and the switch between tabs: colours, lengths, font, bar position (top or bottom), alignment, icon position and the animation (none, fade or slide). A tabs module that uses none of them looks exactly as before. The keys apply to the base design only. Hover and conditional design rules do not change the tab bar. Copy design and Paste design carry them. See [Tabs](documentation/modules/layout/tabs.md#tab-bar-design).
-   **Tree drag and drop into and out of containers.** Drag any module in the structure tree onto a column of the card, a column of a row module, a horizontal, vertical or slider layout, a tab, or an empty container, at any depth. An indicator shows whether the module lands before, after or inside. Drag a module out by dropping it just above or below its parent, or on a column of the card. A container cannot be dropped into itself or one of its own children. One undo step reverts the move.
-   **Replace a module.** The module menu's Replace with… changes a module to another type of the same kind: a non-layout module to any other non-layout type, or a layout to another layout type. The layer name, actions, conditions and design carry over, and so does the icon when the new type supports one. Settings the new type does not support are removed, as are design keys of a part the new type does not show, and the status line says how many. Undo restores the original module.
-   **Move to… into and out of containers.** Move to… lists every container in the card under Into, labelled with its path. A layout child can also move Out to its parent. Use it when dragging is hard, for example on a touch screen.

### Changed
-   **Item menus are grouped into submenus.** A module's menu starts with Edit, Rename, Duplicate, Replace with…, Move up, Move down and Delete. Add (when it has an entry), Arrange, Design and Copy and paste open as submenus. Rows and columns group their copy and paste design actions, Hide on dashboard and Copy YAML under Design. A tab's Design submenu holds Hide tab on dashboard and Copy YAML. Card menus are unchanged. A submenu replaces the list, with Back at the top. See [Item menus](documentation/editor/item-menus.md#submenus).
-   **Escape goes back one level.** Inside a submenu, Escape, Left Arrow or Backspace returns to the list above, and focus returns to the row that opened it. Escape in the main list still closes the menu.

### Fixed
-   **Right-click on an unselected item.** In the Studio, right-clicking an item that was not selected yet opened its menu and closed it straight away. Selecting by right-click or long-press no longer scrolls the inspector into view, so the menu stays open and the item stays where it was.
-   **Column and tab names in Dutch.** Generated names such as Column 1 and Tab 1 in the structure tree, Move to… and the selection path are now translated.

## 2026.10.12-beta.1 (2026-10-23)

### Added
-   **Button icon and text controls.** A button's Design tab has an Icon & text section with 17 settings: icon position (left, right, above, below), content alignment, icon size and gap, icon colour, an icon background (circle or rounded), label overflow (wrap or truncate with a tooltip), label colour, font family, size, weight and letter case, and the state's position, colour and size. They are `design` keys (`icon_position`, `content_align`, `content_vertical_align`, `icon_size`, `icon_gap`, `icon_color`, `icon_background`, `icon_background_shape`, `label_overflow`, `label_color`, `label_font_family`, `label_font_size`, `label_font_weight`, `label_text_transform`, `state_position`, `state_color`, `state_font_size`), so the hover design and conditional design rules can change them too. Colours accept `entity` and `entity 30%`, not gradients. An icon colour set by Use entity colour still wins. A button that uses none of them draws exactly as before. An animation can now target `label` to play on the label alone.
-   **Card border, opacity, backdrop filter and margin.** The card's Design tab has Border width, Border style and Border colour, Opacity and Backdrop filter in Style, and Margin in Layout. The keys are `border_width`, `border_style`, `border_color`, `opacity`, `backdrop_filter` and `margin`. Design rules can change them and templates sync them. A shaped card draws its border along the shape. Anything you leave unset keeps the theme's value. Values are checked before use, so a value that isn't a plain length, colour, number or filter is ignored. Backdrop filter only shows through a see-through card background.

### Changed
-   **Colour length.** A colour value in a design or animation can now be up to 256 characters (it was 128), enough for nested `light-dark()` and `color-mix()` values.
-   **Card border width units.** The card's Border width field no longer offers `%`, which is not a valid border width.

### Fixed
-   **Button size.** Design > Size now resizes the button itself. Before, the box around it changed and the button stayed the size of its label. A button with no size set still fits its label. The label and icon are now centred inside the button.

## 2026.10.11 (2026-10-22)

Magic Card's card file, `magic-card.js`, is about 48% smaller: 156,490 B to 81,825 B with gzip, and 129,897 B to 69,894 B with Brotli. A plain card downloads nothing else.

### Loads only when used
-   **Animations** (`magic-card-anim.js`, `magic-card-anim-runtime.js`). The code that plays a card's animations loads only when a card has one, in any row, column, module, hover or conditional design. A card without animations makes no extra request. A card with one is drawn still first and starts moving a moment later. The animation library ships with this file too.
-   **Animation styles.** The keyframes and rules of the animation presets come with the animation code, so a card without animations downloads about 9.6 KB less with gzip (7.5 KB with Brotli). A card with animations gets them in the same frame its animation starts.
-   **Icons and icon effects** (`magic-card-svg-icon.js`). Icons from the library, your own SVG and icon effects load only when a card uses them. A card with plain Material Design icons keeps using Home Assistant's own icon and makes no extra request. The helpers that icon effects and value backgrounds share moved out of the card file too, about 2.1 KB less with gzip.
-   **Flow lines** (`magic-card-flows.js`). Cards without flows download about 8.8 KB less with gzip.
-   **Pause button** (`magic-card-pause.js`). Only cards that turn it on load it, about 0.7 KB less with gzip for the others.
-   **Pop-up cards** (`magic-card-popup.js`). About 3.5 KB less with gzip for cards that are not pop-ups.
-   **Sliders, spinboxes, dropdowns, lights, gauges and tabs** (`magic-card-controls.js`, and tabs in `magic-card-modules-extra.js`). About 5.7 KB less with gzip for cards without them.
-   **Rings, outline shapes and value backgrounds** (`magic-card-decor.js`). About 7.8 KB less with gzip for cards without them.
-   **Templates** (`magic-card-templates.js`). Only linked cards load the template source and merge, about 2.7 KB less with gzip for the others.
-   **Path parser** (`magic-card-path-core.js`). The animation, icon, decoration and slider-look features load it with their own file. Plain cards never fetch it, and the card file is about 3.2 KB smaller.
-   **Weather icon animation, clock and image modules** (`magic-card-modules-extra.js`). They load with the extra modules file, about 0.7 KB and 1.3 KB less with gzip in the card file.
-   **Moving backdrops** (`magic-card-layers.js`). Colour, gradient, pattern and picture backdrops draw without it. Only pan and zoom and camera snapshots load it.
-   **Editor texts** (`magic-card-editor.js`, `magic-card-i18n-labels.js`). Module names, icons, CSS property labels and options load with the editor. The Google Fonts family names load with the font picker.

### Behaviour changes
-   **Failed parts say so.** When a part of a card, such as the slider, a background or an animation, cannot be fetched, the card tries once more after two seconds. If that fails too, a short notice takes the place of the part, reading "{part} did not load. The rest of this card works.", with a **Try again** button. The card keeps trying in the background (after 30 seconds, 90 seconds and 5 minutes). If the card file and its parts come from different releases, the notice reads "Magic Card was updated. Reload the page to see this part." with a **Reload page** button.
-   **Shape cards wait for the decor file.** A card with an outline shape waits for `magic-card-decor.js` before it shows, so its content does not jump.
-   **Tabs cards can change height.** A tabs card grows with its content. To fix its height, set `grid_options.rows` on the card or `design.height` on the tabs module. A spinbox in an `auto` column may change width when it arrives.
-   **Empty boxes keep the space.** A slider, spinbox, dropdown, light, gauge or tabs module shows an empty box of its usual height until its file arrives, so the cards below do not move. Clock and image boxes keep their size while their file loads.
-   **Flow lines draw a moment later.** A card with flows shows its modules first and draws the lines a moment later, without moving anything.
-   **Template cards show their own settings first.** A card linked to a template shows its own settings until the template arrives. If the template cannot load, the card shows its own settings and the line "Template "name" couldn't be loaded. Showing this card's own settings."
-   **Pop-up cards wait for their file.** A pop-up card stays out of the layout until its file arrives, then opens if the page address already ends in its `#id`.
-   **A paused card stays paused.** A card you paused stays paused from the moment it appears, before the Pause button has loaded, and its flow lines stay paused when they load. If the button's code cannot load, the card stays paused and shows the usual notice. To play the card again, delete the stored `mc-paused:` entry in your browser. The card keeps room for the button from the first paint, so nothing moves when the button appears.
-   **Seasonal cards keep their room all year.** A card with `seasonal: auto` now keeps at least 20 px of padding at the top, right and left and 30 px at the bottom in every month, the most that a Christmas or Halloween decoration needs. Before, the card added that room only while a decoration showed, so the layout moved on 1 December and on 24 October. A card with the default padding of 16 px grows by 4 px at the top, right and left and by 14 px at the bottom; a card whose padding is already larger does not change. To keep less room, set `decorations: false`, name one scene, or switch Christmas and Halloween off in `calendar`. A seasonal animation preset on a module, row or column keeps its room the same way, whether or not its trigger is active. See [Seasonal scenes](documentation/yaml/schema.md#seasonal-scenes).

### Install and update
-   **Hashed files and compressed copies.** Most chunk files now carry a short hash in their name, and the release includes a `magic-card-manifest.js`. Each `.js` file has a `.js.br` (Brotli) and a `.js.gz` (gzip) copy next to it. Home Assistant sends the copy a browser accepts, so `magic-card.js` goes over the network as 69,894 B (Brotli) or 81,825 B (gzip). See [Manual](README.md#manual).
-   **Manual installs copy every file.** Copy every file of the release, including the `.br` and `.gz` copies. Replace or delete the three files of a name together.
-   **Old files after an update.** HACS does not delete the files of an earlier release. After a HACS update, the older hashed chunk files that the new release no longer uses can be deleted. Keep every file of the new release.

### Internal
-   **Build checks.** The build fails when a file, its compressed copies or the card file grows past its cap in `tools/size-caps.json`, and when a shared file holds modules other than the ones it lists.
-   **Smaller code.** Small colour, time and trigger helpers have their own files, Lit properties are declared statically, and the card defines its element once even if its resource loads twice.

### Fixed
-   **Entity picker window is wider.** The entity picker opened in the narrowest window size, so long entity names ran into the next row and long entity ids wrapped. It now opens in a wider window, ids stay on one line with an ellipsis and show in full on hover, and list rows grow with their content so wrapped names no longer overlap the next entry on narrow screens.

## 2026.10.11-beta.5 (2026-10-20, pre-release)

### Changed
-   **Pause button keeps a strip.** While `pause_button` is `auto` or `always`, the card keeps a 24 px strip at the button's edge (the top for a top corner, the bottom for a bottom corner). Under `auto` the strip stays even when no button shows, so the layout does not move when motion starts or stops. Cards with `auto` or `always` are therefore taller by that strip. `hidden` reserves nothing. See [Pause motion button](documentation/design/layers.md#pause-motion-button).
-   **Slider colours are checked.** Slider colour and Track colour, and the background of a basic slider, go through the same colour check as the slider looks. A gradient in design `background` no longer fills the track, so use a colour there.
-   **Swarm lines need travelling shapes.** A swarm key (random spacing, size variation or a known alternate shape) makes a wide look, which ends the line at the box by default, only when the shapes travel along the line. A swarm with `motion: pulse`, or with `dots: 0` and no spacing, ends at the icon again, as a thin line does. An unknown `shape_alternate` value does not count. Set [Attach to](documentation/flows/options.md#attach-to) to keep the box.

### Improved
-   **Arrow keys in the Pause button setting.** The editor's Automatic, Always and Hidden choices work as a radio group: Tab reaches the chosen one, and the arrow keys move between them.

### Fixed
-   **Pause button no longer covers modules** when the card has room for it. A card with very small padding and gap (for example `padding: 0`) can still be touched by the button.
-   **Flows editor header.** When both ends of a flow have the same name, the header shows where each end is, so the two can be told apart.
-   **Opacity values** are no longer written in exponent form. `#rgba` colours read their alpha correctly.

## 2026.10.11-beta.4 (2026-10-20, pre-release)

### New
-   **Flow lines attach to icons.** A thin line (solid, dashed, dotted, double rail or wave, or a flow with no look) ends at the module's icon, picture or dial, so two icons side by side in one row get a line between them. Icon, Button, Info, Light, Weather, Image, Camera and Gauge modules have one; other modules use their box. A wide look (tube, cable, neon, zigzag or swarm, meaning random spacing, size variation or an alternate shape) ends at the box by default. Choose Attach to, or set `from_anchor` or `to_anchor`, to pick either. See [Attach to](documentation/flows/options.md#attach-to).
-   **Motion group.** The pause button settings are in a Motion group in the card's Design tab, under Layout and open by default. Corner shows only when the button is shown.
-   **Preview pause.** The studio canvas has a Pause preview motion button that freezes the card while you edit. It is not saved and does not change what viewers see.
-   **Slider colours from an entity.** Slider colour, Track colour, End colour and Border colour accept `entity`, `entity N%`, `entity.<attr>` and `entity.<attr> N%`, for example `entity.rgb_color`. Pick the source in the new Colour from list. See [Slider](documentation/modules/controls/slider.md#entity-colours).

### Changed
-   **Existing flows change look.** A thin line without an attach key now ends at the icon, picture or dial of each module that has one. Wide looks keep the box, so they do not change. To keep the old look of a thin line, set Module box on that end, or add `from_anchor: box` or `to_anchor: box`.
-   **Pause motion button is off by default.** `pause_button` now defaults to `hidden`; set `auto` or `always` to show it. The editor lists Hidden as the default.
-   **Pause motion button.** One fixed name, "Pause motion", with a pressed state for screen readers, and a 44 by 44 pixel touch area on every pointer.
-   **Slider.** The failed-call message wraps instead of being cut off, and the slider is no longer marked invalid once the next change goes through.
-   **Light cards.** Flow lines and the slider fill are darkened where they would be under 3:1 contrast against a light card.
-   **Flows.** The moving highlight on solid and double lines fades out over corner arcs, so it no longer sticks out at sharp elbows.
-   **Background layers.** After Stop preview, focus moves to Play.

### Documentation
-   **Showcase cards.** Twenty new gallery cards (115 to 134) that combine flow looks, slider looks and background layers: ten for everyday rooms and energy, ten in sci-fi, fantasy, seasonal and retro styles. See [Showcase](documentation/gallery/showcase.md).

## 2026.10.11-beta.3 (2026-10-20, pre-release)

### New
-   **Flow looks.** Flows can draw dashed, dotted, double-rail, wave, zigzag, tube, neon and cable lines, with gradient and value colours, end markers, travelling shapes (including MDI icons), bubbles and an arrival effect. Five presets fill the options in one click: Energy, Water, Data, Heat and Neon. Each option is in the Flows tab, with an Undo for presets and Reset look. A flow without look keys looks exactly as before. See [Flow options](documentation/flows/options.md#look).
-   **Slider looks.** Sliders can have thin, pill, segmented and glass tracks, gradient and automatic fills, a handle of your choice, a value bubble, ticks, named stops and a track shape. The Big fill style shows the entity's icon and value, with live updates while you drag. Five presets: Minimal, Material, Neon, Glass and Big fill. A slider without look keys looks exactly as before. See [Slider](documentation/modules/controls/slider.md#look).
-   **Looks load when used.** A card without flow or slider look keys does not load the extra code.

### Documentation
-   **Complete dashboards.** Twenty-five complete dashboards in the gallery, five each for sci-fi, fantasy, western, steampunk and dystopian homes. Each is a sections view made only of Magic Cards, with a matching theme, install steps and a list of the entities it uses. See [Complete dashboards](documentation/gallery/dashboards/README.md).
-   **Gallery cards 81 and 82.** An operations console in a retro starship style, wide and phone-width.
-   **Layers.** A module can go behind the other modules (Behind others, `placement: background`) or sit at a fixed spot above them (On top, `placement: overlay`). Choose a position and offsets, plus opacity, blur, a blend mode and Darken behind text. Set it in the editor, or in YAML with `placement` and `layer`. See [Layers](documentation/design/layers.md).
-   **Card backdrop.** Up to four layers behind the card's content: pictures, gradients, patterns and colours. A picture can come from an entity, or change with the state of an entity. Camera pictures refresh on a timer, can pan and zoom, and show "Not updated" when they fail. See [Backgrounds](documentation/design/backgrounds.md#card-backdrop).
-   **Pause motion button.** A card with motion shows a button that pauses everything on it that moves. Set `pause_button` to `auto` (the default), `always` or `hidden`, and pick the corner with `pause_button_corner`. See [Pause motion button](documentation/design/layers.md#pause-motion-button).
-   **Low-power mode** for a card (`layers_low_power`). It drops blur, blend and pan and zoom on that card's layers.

### Improved
-   **Video background** can use the same placement options. Without a placement key it works as before. See [Video background](documentation/modules/advanced/video-bg.md).

### Existing cards
-   **Existing cards look the same**, with one change: a card that has motion now shows a Pause motion button, by default in its bottom-left corner. Set `pause_button: hidden` to remove it.
-   The pause button remembers a paused card in this browser's local storage, under a key that starts `mc-paused:`.

## 2026.10.11-beta.2 (2026-10-19, pre-release)

### New
-   **Card entity.** A card can name the device it is for with `entity`, and modules, rows and columns without an entity of their own use it. Set it in Card settings, General, in the new Card entity field. Change that one field to point the same card at another device. See [Card entity](documentation/card-entity/README.md).
-   **Entity field with three buttons** in the General tab of every module that takes an entity: Same as card (or Same as row, Same as column), Pick one and No entity. `entity: none` gives a module no entity even when the card has one. The field says where the entity comes from, and the attribute list shows the attributes of that entity.
-   **Share with tiles inside** on layouts (horizontal, vertical, row, tabs and slider layout, `share_entity: true`). The modules in a layout follow the layout's own entity before the card entity. `entity: none` on a layout gives every module inside no entity unless it picks its own.
-   **`entity` and `card_entity` in templates.** Text templates, Markdown content and `template` conditions can read the entity of their module and the card's entity. A template gets them only when it mentions them.
-   **Which device is this card for?** When you load a Magic Card Utils template into a card that has no entity, and the template has modules that would follow one, the confirmation asks for it. Magic Card Utils templates never hold the card entity, so one template fits any device.
-   The structure outline marks modules that follow the card or a layout, and flags a module whose inherited entity is the wrong kind of device.

### Security
-   **Lazy chunk location.** The animation studio and the theme editor now take the folder they load their extra files from out of their own module URL. They no longer read `document.currentScript` or an error stack, which a web page could influence. The folder is used only when it has the same scheme and host as the page. Otherwise the chunk fails to load and the usual retry message shows. Both files are ES modules, so load them with `import()` or `<script type="module">`.
-   **Stricter style filter for Markdown.** The `style` attribute in Markdown HTML is now read the way a browser reads it and rebuilt from allowed parts only, instead of being checked for forbidden text. A declaration that is not allowed is dropped on its own, and the rest of the attribute stays. Margins are stricter too: negative values, constants such as `pi` and `var()` are dropped, so `margin: var(--x)` is no longer kept, because a custom property can be negative. See [Styles in HTML](documentation/modules/content/markdown.md#styles-in-html).

### Fixed
-   **Template cards work for users who are not administrators.** A card linked to a template now shows it for every user, and follows later changes to the template without a reload. Before, only administrators saw the template, and the card sent requests that Magic Card Utils never answered. Those requests are gone. This needs Magic Card Utils 2026.10.11-beta.2 or newer: with an older one, administrators see no change, and other users see a notice instead of the template.
-   **A readable notice** appears on a template card when the template does not exist or could not be loaded: Template "name" wasn't found, or couldn't be loaded. The card shows its own settings below it. The notice is also available in Dutch.

### Improved
-   **Rows and columns can have an entity.** Card rows, card columns and the columns of a row module get the same Entity field as a module (Same as card, Pick one, No entity) and, with an entity of their own, the Share with tiles inside switch. Rows and columns the editor creates start with the switch on. The structure outline shows their entity. Existing cards are unchanged: a row or column without the keys uses the card entity as before.
-   **Pick a light** (or camera, weather source) in the editor hint opens the entity window filtered to that kind of device. In the editor preview, a tile that cannot use the card entity shows "Needs another device", and the Card entity field counts such tiles.
-   The Card entity field suggests entity ids while you type and saves only a real entity id, when you press Enter or leave the field. The Browse window lists the kinds of device your modules need first, and no longer changes size when you pick a row.
-   A Text module with a template has the Entity field, and its hint shows `entity` and `card_entity`.
-   The chosen segment of every segmented control in the editor is bold with an underline, not only a paler fill. A disabled Same as card looks disabled. The tab stop of the entity buttons follows the arrow keys, and the device question of a template load takes the focus.
-   The structure outline shows "No entity" under a module set to none, and no "Same as card" under a static text.
-   A **toggle** action on an entity that comes from the card or a layout only toggles lights, switches, fans, input booleans, automations and humidifiers. For a lock, a cover or anything else it opens the more-info dialog instead. A slider that follows a cover still moves the cover.
-   Camera, Weather, Forecast, Light and Dropdown modules follow the card entity only when it is the right kind of device. Otherwise they show nothing, and the editor says why in plain words. The Custom card module never follows the card entity.
-   **Notices no longer resize the canvas.** In the SVG editor, warnings, banners and the result of an action (with Undo) now float over the canvas instead of pushing it smaller. Dismiss buttons and screen reader announcements work as before.
-   **Shape editor, Draw and Messages tabs.** The left sidebar has a Draw tab and a Messages tab. Warnings and errors are one coloured line each in Messages, with a button that opens the full message in a window. The tab shows a count, and a screen reader announces a new message.
-   **SVG editor, Start from > An icon** uses the same icon picker as the card editor, with search, Material Design Icons, icon packs and your own icons. Pick an icon, then choose Use this icon.
-   **SVG editor, Polygon tool** asks for the number of corners (and the star settings) in a window. The canvas keeps its size. Enter confirms. Cancel and Escape go back to the tool you had.
-   **SVG editor layers:** the layer buttons are smaller and always fit on one line.

### Existing cards
-   **Existing cards are unchanged.** A card without an `entity` key renders as before. A layout that already has an `entity` keeps it to itself until you switch on Share with tiles inside; layouts you add in the editor from now on start with it on, and pasting or duplicating a layout keeps its YAML as it was.
-   `entity: none` had no meaning before, because entity ids always contain a dot.

## 2026.10.11-beta.1 (2026-10-18, pre-release)

A pre-release: an SVG editor, a shape editor, a preset library with file export and import, and a smaller main file. HACS shows it only when you turn on Show beta versions. Each release has 23 files.

Magic Card Utils is needed for the editors and the library. The editors need Magic Card 2026.10.11-beta.1 or newer.

### New
-   **SVG editor** in the Magic Card Utils panel (Library, New icon). Draw and edit icons on a 24 x 24 grid, with a pixel grid and a safe area, numeric fields, snapping, alignment, boolean operations, and handles of at least 24 px on touch screens.
-   **Layers with groups.** Groups nest up to four levels. Drag a layer to reorder it or drop it on a group, or move it from the row menu and the keyboard. A drag is one undo step.
-   **Dual-tone icons.** Turn on Dual-tone to paint some shapes in the card's accent colour. The saved icon keeps both outlines.
-   **Path tools:** outline stroke, offset path, simplify, join, split and knife, each with a preview before you apply it.
-   **Import and export of SVG,** including files from Lucide, Tabler, Feather and Heroicons. Icons are cleaned on import: scripts, links to other files and unsupported parts are removed, and a warning lists them.
-   **Copy as HA path** and Copy SVG. Save an icon to the library, and use it in a card as `icon: mcu:<id>`.
-   **Shape editor** in the Magic Card Utils panel: corners with their own type and size (round, squircle, bevel, scoop, notch and square), a free outline with the pen, start from a preset, combine shapes, grid and snapping, previews at the size of a tile, a row and a wide module.
-   **Custom shapes on cards** with `shape: custom`: corner options in YAML, free outlines with `points`, and saved shapes with `ref`. The border, ring, shadow and value background follow the outline.
-   **Presets library.** My animations and My theme presets are in the Magic Card Utils library. Export an animation, theme, shape or icon to a YAML or JSON file, and import it on another Home Assistant. Imports are checked item by item, and a theme that points to another website warns you before you confirm.
-   **Animation studio layers.** Hide, solo and lock a part in the preview (the file is not changed). Keyframe parts and shapes are one stack. Particle layers show Particles and Card content, with Particles above or below the card. A particles animation can have several emitters, each in front of or behind the card.
-   **Magic Card Utils tabs:** Library, Shapes and Editors.
-   **Languages:** English (UK), English (US) and Dutch. Magic Card follows the language in your Home Assistant profile. The Dutch text is machine-assisted.
-   **Accessibility:** built to WCAG 2.2 AA, with keyboard routes for every drag and labelled fields.
-   **Shapes tool and Combine with** offer 19 shapes: rounded rectangle, triangle, arrow, chevron, plus, heart, speech bubble, drop, leaf, shield, cloud, ticket, tab, tag, circle, ellipse, semicircle, star and hexagon.

### Improved
-   `magic-card.js` is 472 KB, down from about 680 KB. The rarely used parts (the slider, seasonal scenes, markdown, camera, video, weather, forecast, graphs and custom-card modules) are separate files that a dashboard loads only when a card uses them. The cards look and behave as before.
-   Editor messages name the version you need when your Magic Card is too old. After an update, a page that still runs the old files shows "Magic Card was updated, reload the page" once, instead of failing.
-   **Accent color** also paints the Accent shapes of a saved icon (`mcu:`), not only a custom SVG.
-   The icon field opens the icon picker on a tap. The browse button is 44 px on a touch screen. Picking a saved icon shows one collapsed **Advanced** line for the copy setting, so the window does not jump.
-   The **Library** in a card compares an import with that card. Repeated animation names get a number on import, such as "Pendulum 2". The Preset select has a **This card** group for the card's own animations, and a repeated name shows its id.
-   Importing a theme file says **Added N to My presets**, and says that a preset is not a theme yet. A single item has an **Open as new theme** button. When the include lines are missing, the result says that saving needs one setup step in Home Assistant, and that Try on dashboard works without it.
-   A theme value that loads a file from another website is marked **Contacts another website**, on the preset card and above the variables in the editor.
-   **Copy as HA theme** copies a single theme to the clipboard as Home Assistant theme YAML.
-   The shape list in the shape editor refreshes after a save, so a new shape appears without a reload.
-   The Markdown module adds the JavaScript features that tables and reference links need on older browsers, such as Chromium 85 to 91 in an older Android WebView.
-   The Christmas border lights no longer keep a slow tablet busy. They fade five stacked layers instead of recolouring every bulb, so a card with the Christmas scene idles at about 0.4 % CPU on a 4x throttled Chrome, down from 99 %.
-   Markdown, weather and forecast modules reserve their height before they load, so the page no longer jumps when the card finishes loading. Seasonal cards no longer shift when the seasonal files arrive.
-   The five-day forecast fits a 331 px column. The days shrink from 60 to 44 px before the row scrolls.

### Changed
-   Each release has 23 files, up from 10. HACS installs them with the card. With a manual install, copy all 23 to the same folder, then hard refresh.
-   SECURITY.md: the scope covers importing preset, theme, animation, icon and shape files, and it describes the project's status.
-   The documentation has new folders for the SVG editor, the shape editor, presets, Magic Card Utils, languages and accessibility, and a Layers page for the animation studio.

### Known limitations
-   A saved icon appears as a one-colour silhouette in Home Assistant's own cards.
-   A new icon appears in Home Assistant's icon picker after you reload the page.
-   The Home Assistant companion apps are not verified with the editors and the new features yet.

## 2026.10.10 (2026-10-18)

The Sci-fi & fantasy presets no longer look alike. A release still has ten files.

### Changed
-   Eight Sci-fi & fantasy presets got their own colours so they no longer look alike: Orbital Smelter, Ashen Keep and Crimson Pines were nearly the same, and Dust Duel, Ochre Basin, Candlelit Cloister, Silverleaf Glade and Frontier Freighter were close to their neighbours. Within the group, no two presets share a similar header colour in light or in dark. The preset ids and names are unchanged. Themes you already created from these presets stay as they were.

## 2026.10.09 (2026-10-17)

Twelve sci-fi and fantasy presets for the theme editor, twenty sci-fi and fantasy cards in the gallery, and a fix for imported themes that lost their light and dark values. A release still has ten files.

### New
-   The theme editor's create dialog offers 57 presets, up from 45. The 12 new ones form a third group, Sci-fi & fantasy: Amber Console, Ashen Keep, Candlelit Cloister, Cobalt Prism, Crimson Pines, Deep Survey, Dust Duel, Frontier Freighter, Neon Rain, Ochre Basin, Orbital Smelter and Silverleaf Glade.
-   Show has a Sci-fi & fantasy option. The group shows the same notice as on the theme examples page.
-   When a search finds no preset, the dialog suggests five words to try: sci-fi, fantasy, neon, desert and forest. Each one finds presets under All and under Sci-fi & fantasy.
-   The theme editor's preview shows the theme's accent colour as a small chip labelled Accent, in the Controls card.
-   The documentation gallery has 20 new sci-fi and fantasy cards (61 to 80), so it has 80 cards in all. Five of the new cards use the new presets, and 15 are animated.

### Fixed
-   Imported themes keep their light and dark values in the theme editor. The Light and Dark switch works again, and the picker labels such a theme "Light + dark" instead of "Same in light and dark".
-   Files that Home Assistant can read but the editor cannot, such as files with YAML anchors and aliases (`&anchor` and `*alias`) or files with several themes, now open from Home Assistant's copy of the theme. The file itself does not change and stays read only.
-   Try on dashboard follows light and dark, also while you look at a dashboard with the editor closed. When Home Assistant switches mode, including Auto when the system switches, the dashboard switches too and uses the theme's own values for that mode.
-   Try on dashboard shows Home Assistant's default for the current mode (light or dark) for every value your profile theme sets and the trial theme does not, so values from your own profile theme no longer show through. Values without a Home Assistant default are unset.
-   Try on dashboard tells the browser which mode it is in, so form controls and scrollbars match the theme.
-   Try on dashboard keeps imported values as the file has them. An imported gradient background shows instead of being dropped, and card-mod values still reach the dashboard.
-   Copying an installed theme uses its file whenever the file holds values, also for a file in a subfolder. If neither the file nor Home Assistant has the values, the editor shows an error instead of an empty copy.

## 2026.10.08 (2026-10-17)

Maintenance. The card itself does not change.

### Changed
-   The PayPal link in the README goes to <https://www.paypal.biz/therealmcsparrow>.
-   `THIRD-PARTY-NOTICES.md` is generated from the licence files of the bundled packages (`npm run notices`) and no longer lists versions, so it stays correct when packages are updated. Each release's `sbom.cdx.json` has the versions.

### Project
-   Size budgets: `magic-card.js` may be up to 688,067 bytes (B1 + 8,192), about 4 KB more than today. Each lazy file may grow 5 % over its 2026.10.07 size.
-   The release workflow fails when the committed `dist/` files differ from a fresh build. Validate shows a warning for it on every push.
-   The SBOM tool is a pinned development dependency, so the lockfile covers it.
-   `.gitattributes` keeps LF line endings on every OS, so a build on Windows no longer shows `dist/` as changed.

## 2026.10.07 (2026-10-17)

The theme editor starts from 45 presets now, in two groups, and the documentation has a screenshot of each one.

Each release now has ten files. One is new: `magic-card-theme-presets.js`, which the create dialog loads when it opens. HACS installs it with the card. With a manual install, copy all ten to the same folder, then hard refresh.

### New
-   The create dialog of the Themes tab lists 45 presets, up from 5. Original has 25: the five from 2026.10.06 and 20 new ones, such as Glass Aqua, OLED Green and Summer. Inspired by has 20 palettes, such as Nord, Dracula, Solarized and Tokyo Night, each with its own colour values.
-   Search presets by name, palette or style, and use Show to switch between All, Original and Inspired by.
-   Every light and dark mode passes 4.5 to 1 for text, secondary text, text on the primary colour and the state colours.
-   [Theme examples](documentation/themes/examples/README.md): a screenshot of each preset, light and dark side by side.

### Improved
-   The presets load the first time you open the create dialog. While they load, the dialog says so. If they cannot load, it says so and offers Try again. Blank and An installed theme work in every state.
-   The OLED presets note that dark mode is pure black, and the glass presets note that blur and transparency can be slow on old tablets.

### Changed
-   Maintenance, no change to the card: `magic-card.js` keeps its size. js-yaml 5.5.0 and webpack 5.112.0, plus patch updates to the development tools. The editor and studio files grow by 795 bytes each.
-   Releases include `sbom.cdx.json`, a list of the packages in the card in CycloneDX format, and `THIRD-PARTY-NOTICES.md` with the licences of the code bundled into the card (lit, marked, js-yaml, swiper and Material Design Icons).
-   The README shows the Magic Card logo, which HACS shows on the card's page.
-   Removed sortablejs, which nothing used.

### Project
-   The Validate workflow passes again. It no longer runs Hassfest, which only applies to integrations. It now checks lint, the build, the size of every dist file and the production dependencies for known vulnerabilities.
-   Workflows run on Node 24 and pin every action to a commit.
-   SECURITY.md explains how to report a vulnerability privately. Dependabot checks npm packages and workflow actions once a month.

## 2026.10.06 (2026-10-17)

A theme editor for Home Assistant themes, in the Themes tab of the Magic Card Utils panel. Edit a theme with a live preview beside the fields, and try it on your dashboard before you save it.

Each release now has nine files. One is new: `magic-card-theme-editor.js`, which the Themes tab loads. HACS installs it with the card. With a manual install, copy all nine to the same folder, then hard refresh. The Themes tab needs Magic Card Utils 2026.10.08 or newer.

### New
-   Themes tab in Magic Card Utils: create a theme from blank, from one of five presets (Paper, Midnight OLED, Ember, Contrast and Frost) or as a copy of an installed theme. Save writes `/config/themes/<name>.yaml` and reloads Home Assistant's themes, so the theme shows in its list without a restart.
-   Variables in groups: the Home Assistant groups, a Magic Card group, and groups for Tile card, Mushroom, Bubble Card, Ultra Card and button-card. A group whose card is not installed stays editable and says that its preview is not available.
-   Light and dark modes with a shared base. Preview each mode, and get a warning when a value has no effect in a mode.
-   Colour, size and gradient fields, and a raw row for any variable name.
-   Try on dashboard shows the draft in this browser tab, with a Revert bar. Nothing is saved until you save.
-   Use this theme selects the saved theme for your user.
-   When the include lines are missing from `configuration.yaml`, the Themes tab shows them. Saving waits until they are in place. The editor never edits `configuration.yaml`.
-   Read-only theme files open for viewing, with Copy to edit.

### Known limits
-   Comments are removed when a file is saved. The editor asks once before the first rewrite.
-   A file that uses YAML aliases (`&anchor` and `*alias`) is read only.
-   Magic Card's own `--mc-*` variables cannot be themed yet. The card sets them itself.

## 2026.10.05 (2026-10-17)

Card design rules, gradient colours, new ring starts and dropdowns for the long lists.

### New
-   Card Design tab: "Editing design for" picks Default, Hover or a rule, as it does on modules. A rule can change the card's ring, shape, shape options, value background and seasonal scene while its conditions match. The rules are the same as the conditional appearance rules on the Conditions tab, and that tab still lists them.
-   Gradients: a colour field offers Solid or Gradient. Choose a linear or radial gradient, an angle for a linear one, and two to five colours. Gradients work on card and module backgrounds, the value background fill, the ring stroke, the icon colour and the text colour of text, info and markdown modules.
-   Gradient limits: ring and icon gradients are linear only. Ring thresholds, the track and the glow, the sparkline and the wave stay solid. A background gradient is not offered with a background image or with a background that is not a gradient. Where a browser cannot draw a gradient on text, the text shows its first colour. See the [gradients page](documentation/design/gradients.md).
-   Ring start has eight positions: Top, Top right, Right, Bottom right, Bottom, Bottom left, Left and Top left. Top right, Bottom right and Bottom left are new, and "Top center" is now "Top". Saved cards keep working.
-   The animation studio's Part presets are one Preset dropdown instead of a grid of buttons.

### Improved
-   The card Design tab is grouped under headings, like the module design panel. Shape and Seasonal are dropdowns. Value background type and Ring mode stay as buttons.
-   Hover on the card moved into the "Editing design for" picker.
-   Existing solid colours and existing YAML load and render unchanged.

## 2026.10.04 (2026-10-17)

Each release now has eight files. Three are new: `magic-card-editor.js`, `magic-card-particles.js` and `magic-card-preset-catalogue.js`. HACS installs them with the card. With a manual install, copy all eight to the same folder. After the update, hard refresh once.

### New
-   Particles in the animation studio can do much more. Pick Baked loop (the default) or Live simulation. A baked loop works out every particle's path once and plays it as CSS, so a dashboard runs no script for it. Live simulation runs the physics on every dashboard that shows the card, only while the card is on screen. The studio warns that it uses more CPU, especially on wall tablets.
-   Seven new particle flows: Fountain, Explode and fall, Wave, Swirl, Zigzag, Rain (with a Wind angle) and Fireflies, next to Fall, Rise, Drift, Burst, Orbit and Spiral.
-   Eight built-in particle shapes (Circle, Square, Triangle, Star, Heart, Ring, Streak and Spark) next to an icon, an emoji or your own SVG. Mix up to four shapes and give each a weight. The editor shows the share each one gets.
-   Ranges for particle speed, opacity, spin, start delay and lifetime: each particle picks its own value between From and To. A seed makes the loop the same every time, and Shuffle picks new random paths.
-   Physics for particles: gravity in any direction, drag and turbulence. Particles can collide with the floor, the ceiling, the left and right edges and the card's icon or text box, with a bounce setting. Child particles spawn on a collision or at the end of a particle's life.
-   Particle speeds are in % of the card's shorter side per second, so a motion looks the same on wide and narrow cards.
-   A particles animation exports as an animated SVG of its baked loop. Icon and emoji particles export as dots.
-   46 catalogue presets in seven themes: Fire & heat, Cleaning, Christmas, Halloween, Valentine, Home automation, and Light & colour. Among them are snow that settles on the floor, a leak that drips and splashes, soap bubbles that pop and New Year fireworks. They are in the animation studio and in the card editor's Preset list. A pick in the card editor stores the animation in the card as `cat-<id>`, so it plays without Magic Card Utils.
-   Customise a preset in the animation studio shows every preset as a tile with a live mini card. Search also matches the group names. Tiles off screen stay still, and tap presets and heavy scenes play on hover or focus.
-   The icon library grows from 107 to 192 animations: more lights, fire, cleaning, home automation, seasonal icons, and new Animal, Household, Maker and Seasonal categories.
-   A Style switch in the icon picker's Animated icons tab plays library icons Quiet (one part moves, a little and slowly), Living (the full animation) or Glow (a soft outline round the lit part that follows light and dark themes).
-   Item menus on the card, rows, columns, modules, layout children, tabs and row-module columns. Open them with a right-click, a long-press, Shift+F10 or the Menu key, in the tree and on the Studio canvas. New items: Copy YAML, Rename, Hide on dashboard, Copy module, Paste module after, Wrap in layout and Reset to template.
-   Hide on dashboard sets `hidden: true`: the dashboard leaves the item out and the editor shows it dimmed. Rename gives a row, column or module a layer name (`editor_name`) that only the editor shows.
-   A copied module pastes into another card too. Its YAML also goes to the system clipboard.
-   The Studio canvas width follows the dashboard view: Narrow (400 px) for masonry, the card's share of a section for sections, Wide (800 px) for a sidebar view's main column, Panel for a panel view. Narrow, Wide and Panel replace Phone, Tablet and Desktop, and Match view returns to the detected width.
-   The Light module has an optional Icon field with the full icon picker, Animated icons included. Empty keeps the light's own icon.
-   The documentation has a [card gallery](documentation/gallery/README.md) of sixty cards with screenshots and YAML, twenty of them animated.

### Improved
-   Dashboards load about 46% less code. The card editor is now a separate file, `magic-card-editor.js`, that loads when you edit a card or open the animation studio. `magic-card.js` shrinks from 1.25 MB to 0.68 MB.
-   If `magic-card-editor.js` cannot be loaded, Home Assistant opens its YAML editor for the card. If the editor file and `magic-card.js` come from different versions, Home Assistant opens the YAML editor and the browser console asks you to reload the page.
-   The particle physics live in `magic-card-particles.js`, which only cards with such a particle animation load. While it loads, or when it is missing, the card plays a simpler version of the layer.
-   The catalogue presets live in `magic-card-preset-catalogue.js`, which only the card editor and the animation studio load.
-   In the Studio, the inspector's header and tabs stay at the top while its settings scroll. A tab switch starts the settings at the top.
-   The Animate icon button and panel are gone from the Design tab and the Studio. Pick animated icons in the icon picker's Animated icons tab, and split an icon into parts or export an animated SVG in the animation studio. Cards that use an animation made with Animate icon keep playing it.
-   Particle animations made with 2026.10.03 open and play unchanged.

### Fixed
-   Save to template left the card's overrides in place. After a successful save the card now shows In sync. Template animations hidden on the card stay hidden, and a failed save changes nothing.
-   Security camera in the icon library: only the camera head pans now. The wall mount stays still.

## 2026.10.03 (2026-10-16)

### Fixes
-   Animate icon: a This icon animation made on a module that held an edited copy of a My animations animation was stored under the copy's id, so the panel showed no parts and the next icon change removed the animation. It now gets its own id and follows the icon. A library animation picked over such a copy also gets its own id, and Make a copy of such a copy stays a My animations copy.

## 2026.10.02 (2026-10-16)

### Editor
-   Animated icons tab in the icon picker of the Icon, Info and Button modules: a grid of moving tiles with search and a domain filter, with My animations (your saved icon animations from Magic Card Utils) above the 107 built-in ones. A click sets the icon and its animation in one undo step. A built-in animation is stored in the card and plays without the integration. An animation from My animations is linked by id, so later edits in the studio reach the card. One animated icon per module: a new pick replaces the old one, and entries you added in the Animations list are left alone. The Light module keeps Animate icon.
-   On a card linked to a template, a picked animated icon is kept as the card's own change.
-   Animate icon shows the same tile grid in place of the Library chips. Applying an animation from My animations links it like the picker does. It shows as Applied with "From My animations." and a Remove button, and as Changed, not applied once you edit it. A link to an animation the library no longer has says so.
-   A library animation is removed when the module's icon changes in the editor, including Clear, the entity's icon or an own SVG. This happens once the icon has stayed the same for about a second and Home Assistant knows the new icon, so a half-typed id never removes it. One undo brings it back. An embedded copy of a linked animation stays in the card.
-   Removed the Edit in animation studio link from the Animations list and the Open in animation studio link from Animate icon. They left the card editor and lost unsaved changes. To edit an animation further, import the card's YAML in Magic Card Utils.

## 2026.10.01 (2026-10-16)

The first public release. It covers everything built since the initial build.

### Editor
-   Pane editor with a structure outline, an inspector (General, Conditions, Design and Actions tabs), Form and YAML modes, undo and redo, and a template bar.
-   Studio: a full-screen editor with Layers, a clickable live canvas that colours the selection by level, device widths, a floating bar and keyboard shortcuts.
-   Add rows, columns and modules from the outline and from Layers, with an options menu per item. Picker windows (entity, icon, service, media, card, template, colour, font, attribute, module selector) open in the top layer and fit on phones.
-   Column layouts as presets or per-column widths (`fr`, `%`, `px`, `auto`) in `column_widths`, with drag handles on the studio canvas that snap, work with the arrow keys and count as one undo step.
-   Layout modules (horizontal, vertical, slider, tabs, row) are managed in the tree. A tabs module shows one item per tab, a row module one item per column, each with its own Add module row and menu. The row module has the layout presets, column widths and per-column General, Conditions and Design of a card row.
-   Copy and paste a design, and reset buttons for design fields and sections.

### Modules
-   25 module types for content, controls, layout and advanced use: info, icon, text, markdown, image, button, light, bar, gauge, graphs with real history, clock, weather and forecast, camera with a live stream option, slider, spinbox, dropdown, separator, layout modules, an embedded custom card and more.
-   Tap, hold and double-tap actions on modules and rows, including opening and closing pop-ups. Toggle calls `turn_on`, `turn_off`, `open` or `lock` the way Home Assistant does.
-   Display conditions on cards, rows, columns and modules: state, attribute, time and Jinja templates. Templates also work in Text and Markdown.
-   Pop-up mode: a card as a bottom sheet or dialog, opened by a `#hash`, an action or an entity state.

### Design
-   A Design panel for every row, column and module, grouped under Layout, Style, Effects and Advanced: spacing, borders and border length, typography with Google Fonts, backgrounds and video backgrounds, flexbox, grid, hover, custom CSS, entity colours and conditional design rules.
-   Shapes: squircle, pill, circle, hexagon, octagon, notch, ticket, wave and blob, with the border, ring and flow-line anchors following the shape.
-   Value backgrounds: a tank that fills to an entity's value, or a history sparkline behind the content.
-   Rings: a value ring or an animated ring that follows the exact border radius. A ring on a `timer` entity counts down live, and `min` and `max` can come from an entity.
-   Flow lines between any two modules, with moving dots or dashes whose speed follows an entity value, for energy flows such as solar to house to grid.
-   Seasonal scenes for the four seasons and for Christmas, New Year, Valentine, Easter and Halloween, picked by date or by hand, or driven by a `weather` entity and `sun.sun`, with border decorations that follow the shape.
-   Icon effects on every module icon: liquid fill, device animations, line draw, morphing state icons, solid, duotone, gradient and value colours, animated weather icons, your own sanitised SVG, and third-party icon packs.

### Animations
-   More than 100 animation presets on the card, rows, columns and modules, several per element, with play conditions on any entity or on tap.
-   Animate icon in the Design tab of icon, button, info and light modules: pick an animation from a library of 107 animated icons, or split the module's icon into parts and give them one-click presets. The card stores the result in its own `custom_animations`, so it plays without any integration. A split of the module's own icon follows the icon when you change it in the editor.
-   Animation studio, in the Magic Card Utils sidebar panel: keyframes on a timeline with zoom, snapping and per-key easing, particles, path motion and sequences, with a live preview on a real Magic Card and a shared library.
-   Icon animations in the studio: split any icon into parts, group and merge them, set pivots, and animate each part with its own track, draw-on and motion path. A Part presets panel offers nineteen one-click presets, and the pivot handle shows and moves the pivot a preset uses.
-   Drawing tools for extra shapes, card parts (name, state, icon and background as separate targets), state clips and value bindings driven by an entity.
-   Save as icon exports an edited icon as SVG, and Animated SVG exports a looping file with CSS keyframes and a SMIL fallback.
-   Cards use library animations as `preset: custom:<id>` and update live when an animation is saved. YAML mode can copy a card with its animations embedded.

### Templates
-   Save a card as a template and link other cards to it. Linked cards keep local overrides per key, with sync indicators and a reset to the template's value.
-   A template's `custom_animations` reach linked cards, merged by id. A card can replace one with its own version, hide single ones with `hidden_animations`, or use only its own by listing `custom_animations` in `not_synced`.

### Files and requirements
-   `magic-card.js` must be loaded as a JavaScript module (`type: module`). HACS and the Home Assistant resource editor add it that way.
-   The release also attaches `magic-card-anim-runtime.js`, `magic-card-animation-studio.js`, `magic-card-icon-library.js` and `magic-card-icon-animator.js`. HACS installs them next to `magic-card.js`; with a manual install, copy them there too. Dashboards load the runtime only for animations that need it and never load the studio, library or animator files.
-   The animation studio needs the [Magic Card Utils](https://github.com/therealmcsparrow/magic-card-utils) integration, version 2026.10.04 or newer.
-   The icon shapes of the icon library come from Material Design Icons by Pictogrammers (Apache License 2.0).

## Initial build (2026-05-25)

The first version of the card.
