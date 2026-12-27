# Pane editor

The pane editor is the Magic Card editor inside Home Assistant's card dialog. It shows the card's structure, an inspector for the selected item, and the template bar. For a larger, visual workspace, open the [Studio](../studio/README.md). Both edit the same config.

A new card from the card picker starts with one row and one column, with the card entity set to one of your own entities: a light first, then a switch, fan, climate, cover, media player or sensor. The column holds an Icon module with the entity's icon and colour, and an Info module with its name and state. Without any entities it holds a Text module ("Welcome to Magic Card") instead.

You can also start from a device. In the card picker, choose **By entity** and pick an entity. Magic Card lists one or more finished cards for it among the community cards, each with a short name and the entity already set:

| Entity | Cards |
| --- | --- |
| Light | Dimmer, Button, Tile |
| Fan | Speed, Button, Tile |
| Switch, input boolean, lock | Button, Tile |
| Scene, script | Button |
| Climate | Thermostat, Tile |
| Cover | Tile (with a position slider when the cover has one), Button |
| Media player | Now playing, Mini player |
| Number, input number | Slider |
| Sensor with a number | Value, Graph, and Battery for battery sensors |
| Sensor with text | Tile |
| Binary sensor | Status, Tile |
| Person, device tracker | Person |
| Camera | Camera |

Pick one and Home Assistant adds it to the dashboard straight away, without opening the editor. To change it, edit the card on the dashboard like any other card. The cards load in the background, in edit mode or at the latest when the card picker opens, and not on a dashboard you only view. On a very slow connection you can be faster than that: if Magic Card is missing from the list, pick another entity and then the first one again.

### Card picker templates

Every look in that list is a YAML file in a folder named after the entity's domain. The built-in looks live in the Magic Card source, in `src/card-suggestions/templates/<domain>/`, and are compiled into the card when it is built. With [Magic Card Utils](https://github.com/therealmcsparrow/magic-card-utils) installed, you can add your own in your Home Assistant config folder, with no rebuild:

```
/config/magic-card/card-suggestions/
  light/
    15-my-glow.yaml
  sensor/
    40-big-number.yaml
```

One file is one look. The picker lists the looks of a domain in file-name order, so a number at the start of the name sets the position. A file of your own with the same name as a built-in one (`light/20-button.yaml`) replaces it, and a file with only `hide: true` in it hides it. Your files are read again each time the card picker opens.

The simplest file is a card copied from the card editor's YAML view, with a `label` on top:

```yaml
label: Big number
when:
  state: numeric
type: custom:magic-card
padding: 16px
rows:
  - columns:
      - modules:
          - type: text
            use_entity: true
            design:
              font_size: 42px
              color: ${accent}
```

The built-in files put the card under a `card:` key instead; both forms work. Rows, columns and modules get fresh ids, so you can leave the `id` lines out. The card's own `entity` is always the entity picked in the card picker. Modules without an `entity` of their own use it, so leave `entity` out of the modules and give a Call service action `use_module_entity: true` instead of `data: { entity_id: ${entity} }`. Changing the card entity later then moves the whole card to the new entity.

The card gets a [starting size](../card/card-options.md#home-assistant-layout-keys) that fits its content. Add your own `grid_options` to the file to start at another size. With only `rows` in it, the number of columns still follows the content. A look that is a pop-up gets no starting size.

| Key | What it does |
| --- | --- |
| `label` | The name in the picker. Either a plain name or one per language: `{ en: Big number, nl: Groot getal }`. |
| `when` | Optional. Limits the look to some entities of the domain; every test given must pass. |
| `when.device_class` | A device class, or a list of them: `battery`, `[power, energy]`. |
| `when.state` | `numeric` when the state is a number, `text` when it is not. |
| `when.attributes` | Per attribute: `true` when it is set, `false` when it is not, or a value or list the attribute (or one of its items) must match. `supported_color_modes: [brightness, hs]` finds dimmable lights. |
| `hide` | `true` hides the built-in look with the same file name. |

These placeholders are filled in anywhere in the card:

| Placeholder | Becomes |
| --- | --- |
| `${entity}` | The picked entity, such as `light.kitchen`. |
| `${name}` | Its friendly name. |
| `${domain}` | Its domain, such as `light`. |
| `${accent}` | A colour for the entity, by device class first and then by domain (`#ffb547` for lights). The colours are in `src/card-suggestions/templates/accents.yaml`. |
| `${attr.min_temp:7}` | An attribute of the entity, or the value after the colon when it has none. On its own as a value, a number stays a number. |

Anything else in `${...}`, and Home Assistant templates such as `{{ states('sensor.x') }}`, is left as written. If a file can't be read, the browser console says which one and why, and the other looks still show.

To change a built-in look for everyone, edit its file in `src/card-suggestions/templates/` and rebuild. Built-in labels are keys of the `card-suggestions` translations (`label: dimmer` shows "Dimmer"), so a new built-in look needs its key in `src/card-suggestions/i18n/en-GB.json` and `nl.json`; `npm run i18n` checks this and compiles the folder.

## Parts of the pane

From top to bottom:

| Part | What it does |
| --- | --- |
| Head | The Form / YAML switch and the Undo and Redo buttons. It stays at the top while you scroll. |
| Template bar | Shows whether the card is linked to a template and holds the template actions. |
| Studio panel | The card name (or "Untitled card"), a small layout thumbnail, the row and module count, and the Open studio button. Form mode only. |
| Structure | The outline of the card: card, rows, columns, modules and the children of layout modules, with the tabs of Tabs modules and the columns of Row modules as items of their own. Layout modules are filled from here. A Card settings button beside the heading selects the card. Form mode only. |
| Inspector | The settings of the selected item, in tabs. Form mode only. See [Inspector](../inspector/README.md). |

In YAML mode only the head, the template bar and the YAML editor are shown.

The thumbnail in the studio panel draws each row with its column widths and one bar per module. The selected top-level module is drawn in the accent colour.

## The editor file

The editor is its own file, `magic-card-editor.js`, next to `magic-card.js`. Dashboards never load it. It loads the first time you open a card editor, and the animation studio asks for it too, so both find the editor parts they need.

If the file is missing or cannot be loaded, Home Assistant falls back to its YAML editor for the card, and the browser console says why. After an update, hard refresh the page. When the editor file and `magic-card.js` come from different versions, the console asks you to reload.

## Pages

-   [Form and YAML](form-and-yaml.md): the two editing modes and how YAML edits are applied.
-   [Structure outline](structure-outline.md): items, layout modules with their tabs and columns, selection, item menus, keyboard and drag and drop.
-   [Item menus](item-menus.md): the menu of every item (right-click, long-press, Shift+F10, three-dot button): copy YAML, copy and paste modules, wrap in a layout, hide on the dashboard, rename, reset to template.
-   [Adding rows, columns and modules](adding-structure.md): the add buttons, children, tabs and columns of layout modules, and the Add module picker.
-   [Undo and redo](undo-redo.md): what is recorded and how long the history lasts.
-   [Templates](templates.md): create, load, overrides, template animations, re-sync, save and unlink.
-   [Copy and paste design](copy-paste-design.md): moving a design between rows, columns and modules.
-   [Picker windows](picker-windows.md): moving, resizing and closing the editor's picker windows.
-   [Copy my setup](../support/copy-my-setup.md): the button next to the look entry that copies your versions, looks, fonts and lazy loading for a bug report.

## Pane editor and Studio

The pane editor and the Studio share one editor state:

-   The same config, selection, editor mode (Form or YAML) and undo history.
-   Selecting an item in one selects it in the other.
-   Closing the Studio returns focus to the Open studio button in the pane.

Changes go to Home Assistant's card dialog shortly after each edit (after a 200 ms pause). They are saved to the dashboard only when you press Save in Home Assistant's dialog.

Related: [Inspector](../inspector/README.md), [Modules](../modules/README.md), [Design](../design/README.md), [Flows](../flows/README.md), [YAML](../yaml/README.md).
