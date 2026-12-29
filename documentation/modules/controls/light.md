# Light

A light control: an icon that toggles the light, its name and state, and the controls the light supports.

| | |
| --- | --- |
| `type` | `light` |
| Category | Controls |
| Editor tabs | General, Actions, Conditions, Design |
| Suits | `light` entities (the entity picker only lists these) |
| New module | `show_brightness: true`, `show_color_temp: false`, `show_color: false`, `compact: false` |

## Options

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Entity | `entity` | `light.*` | none | The light. |
| Icon | `icon` | `mdi:` icon | none | Replaces the light's own icon. Empty keeps the entity icon (a bulb without one). The picker has the Icons and Animated icons tabs, like the Icon module. |
| Show brightness | `show_brightness` | boolean | `true` | A brightness slider, 0 to 100 %. |
| Show color temp | `show_color_temp` | boolean | `false` | A colour temperature slider in kelvin. |
| Show color picker | `show_color` | boolean | `false` | A colour input. |
| Show effects | `show_effect` | boolean | `false` | A select with the light's effects. |
| Compact mode | `compact` | boolean | `false` | Only the icon and the name, without the state line. |
| Icon effects | `icon_fx`, `icon_on`, `icon_off` | | none | See [Icon effects](../../icon-effects/README.md). |
| More settings | `light_options` | map | none | See [More settings](#more-settings). |

## More settings

These keys sit under `light_options`. Without them the light looks as described above.

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Layout | `layout` | `horizontal`, `vertical` | `horizontal` | The icon beside or above the name. |
| Controls | `controls` | `rows`, `tabs`, `inline` | `rows` | The controls under each other, one at a time behind tab buttons, or beside the name. |
| Hide controls while off | `collapse_off` | boolean | `false` | The controls show only while the light is on. |
| Use the colour of the light | `light_color` | boolean | `false` | The colour of the light tints the module. |
| First text, Second text | `primary`, `secondary` | `name`, `state`, `brightness`, `last_changed`, `last_updated`, `none` | name, state or brightness | What the two text lines show. |
| Shape behind the icon | `icon_shape` | `none`, `circle`, `rounded`, `square` | as before | The shape behind the icon. |
| Slider style | `slider_style` | `thin`, `thick` | as before | `thin` is With handle, `thick` is Filled bar. |
| Slider height | `slider_height` | 4 to 60 (px) | 40 thin, 48 thick | The touch area is never under 24 px. |
| Colour control | `color_control` | `picker`, `hue`, `saturation`, `hue_saturation` | `picker` | The colour input, or sliders for hue and saturation. Needs Show color picker. |
| Colour buttons | `swatches` | 1 to 8 colours (`#rrggbb`) or kelvin values (1000 to 40000) | none | A button per colour. Buttons the light does not support are left out. |
| Warm to cool track | `temperature_track` | boolean | `false` | The temperature slider is drawn as a warm to cold band. |
| Show figures | `show_values` | boolean | `true` | The number beside each slider. |
| Show small icons | `show_icons` | boolean | `true` | An icon at each slider. |
| On/off button | `power` | boolean | `false` | A button that turns the light on or off. |
| Effects to show | `effects` | list of effect names | all | Which effects the card offers. This belongs to the card and is not saved in a design. |

The Design studio has eight starting designs for the light, and My designs keeps your own.

## Behaviour

-   Pick an animated icon in the Icon field and it plays on the light's icon. Library icons come in a Quiet, Living or Glow style. When you change the icon later, the animation follows it or is removed, as on the other modules. See [Icon animations in cards](../../design/quick-icon-animator.md).
-   Tap the icon to turn the light on or off. The icon uses the light's own colour while it is on. A design text colour overrides it.
-   The line under the name shows the brightness while a dimmable light is on, otherwise the light's state.
-   Each control only appears when the light supports it (from its colour modes and effect list). The editor notes a control that is switched on but hidden for this light.
-   Brightness 0 turns the light off.
-   The colour temperature slider covers the light's own kelvin range in steps of 50.
-   The colour input sends an RGB colour.
-   An unavailable light disables all controls.

Without an entity the module shows an inert preview.

## Example

```yaml
- type: light
  entity: light.living_room
  show_brightness: true
  show_color_temp: true
  show_effect: true
  light_options:
    controls: tabs
    color_control: hue_saturation
    swatches: ["#ff8800", "#3366ff", 2700]
```
