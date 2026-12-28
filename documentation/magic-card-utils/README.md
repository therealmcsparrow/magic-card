# Magic Card Utils

Magic Card Utils is a Home Assistant integration. It adds a sidebar panel with the animation studio, the theme editor, a library and the editors for icons, shapes and sliders. Magic Card works without it, but the library, the editors and the studio need it.

Install it from the [Magic Card Utils repository](https://github.com/therealmcsparrow/magic-card-utils). It is separate from this card.

## The panel's tabs

The panel has six tabs:

-   **Templates**: saved card templates. See [Templates](../editor/templates.md).
-   **Library**: your saved icons, shapes, animations and theme presets, and your slider, button and gauge designs under My designs. New icon, New shape, New slider, New button and New gauge open the editors. For designs, see the [Design studio](../design-studio/README.md). Edit opens a saved item.
-   **Animations**: your own animations, in the [animation studio](../animation-studio/README.md).
-   **Themes**: the [theme editor](../themes/README.md) and your theme presets.
-   **Icons**: your saved icons, with New icon, Edit, Rename, Delete and Export. New icon opens the [SVG editor](../svg-editor/README.md) without a card.
-   **Shapes**: your saved shapes, for the `ref` key in a card. New shape opens the [shape editor](../shape-editor/README.md) without a card.

The panel also has a Forum shot tab. It turns one of your Magic Cards into a picture to post in a forum, in light, dark or both. Check the picture before you post it. A card can show names, places, camera images and the state of your devices, and everyone who sees your post can see them too. The picture is made in your browser, and Magic Card does not keep a copy. Your cards and settings stay in Home Assistant. For a card with web fonts, your browser asks the sites named on the tab for the fonts so it can draw them. Each request shows those sites your IP address, the time, the fonts you ask for and the address of your Home Assistant (a DuckDNS name, a Nabu Casa address or a local network address), plus your browser's type and language. Your cards and settings are not sent. Cards are listed in a table you can sort by clicking a header. See [Forum shot](https://github.com/therealmcsparrow/magic-card-utils/blob/main/documentation/panel/forum-shot.md) in the Magic Card Utils repository.

The icon, shape and image editors need Magic Card 2026.10.11-beta.1 or newer. When the card is older, the panel says which version you need, and it does not open the editor. The theme editor and the forum shot come with Magic Card Utils and need no particular Magic Card version.

## Library

The Library tab holds the icons, shapes and sliders you saved. Choose an item to open it in its editor. Search, rename, delete and export work here too. For a file format and import rules, see [Presets and the library](../presets/README.md) and [Export and import](../presets/export-and-import.md).

### Cards or rows

The library view lists items as rows by default. A host can ask for cards instead (`layout = 'cards'`): a grid that fits its width, with a larger preview, the name, the id, an **Edit** button and a **⋯** menu on each card. The menu holds the other actions: Rename, Duplicate, Map entities, Export and Delete, with the same rules as the rows. The tick box on a card adds it to the selection for Export.

-   Click or tap a card to select it. Double-click or Enter opens it; Space selects it. Where an item has nothing to open (animations, theme presets), Enter selects it.
-   On the **⋯** button, Enter, Space or the Down arrow open the menu. The arrow keys move, Escape closes it and focus returns to the button.
-   The selected card has a dark border, an accent ring and a check mark, so it stands out in any theme and in forced-colours mode.
-   If the cards cannot load, the rows are shown.

A host with its own toolbar sets `toolbar = false`. The view then shows no search, kind tabs, source switch or button row, and no count. The host sets `filter` and calls `setKind`, `setSource`, `create`, `importFile`, `exportAll`, `exportSelected`, `selectAll` and `clearSelection`. The view reports what the toolbar may offer in the event `mc-library-state`. Messages, such as a failed rename, still show in the view.

Saving or deleting an animation needs an admin user. Any signed-in user can read the animations, so cards play them on every dashboard.

## Use a saved icon in a card

A card uses a saved icon as `icon: mcu:<id>`:

```yaml
type: custom:magic-card
rows:
  - columns:
      - modules:
          - type: icon
            icon: mcu:fan-2
            size: 48px
```

The icon effects work on it, such as colours, fill and draw-on. See [Icon effects](../icon-effects/README.md).

## Saved icons in Home Assistant cards

Home Assistant's own cards can show a saved icon too, but they draw one colour only:

-   A saved icon appears as a one-colour silhouette in Home Assistant's own cards, such as the entities card.
-   A dual-tone icon shows its Accent shapes at half opacity in those cards. See [Layers](../svg-editor/layers.md#dual-tone-accent).
-   A new icon appears in Home Assistant's icon picker after you reload the page.

Magic Card's own cards show the full colours.

## Install and update

Magic Card and Magic Card Utils are two separate downloads. Update both together: the theme editor and the forum shot are files of Magic Card Utils, in `custom_components/magic_card_utils/www/`. A manual install gets them by unpacking the whole Magic Card Utils zip. HACS shows the Magic Card logo, from the top of this repository's README, on the card's page.

After an update, hard refresh the browser so the new files load. See [Updating](../../README.md#updating).

If a page still runs the old files, Magic Card shows "Magic Card was updated, reload the page" once, instead of failing. Reload the page. If that does not help, hard refresh the browser.

## Related

-   [Animation studio](../animation-studio/README.md)
-   [Themes](../themes/README.md)
-   [Presets and the library](../presets/README.md)
