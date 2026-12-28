# Entity colours

A colour value of `entity` uses the colour Home Assistant gives the module's entity in its current state. `entity 20%` is the same colour at 20% opacity.

```yaml
type: button
entity: light.living_room
design:
  color: entity
  background_color: entity 15%
  border_width: 1px
  border_color: entity 40%
```

## Where it works

| Place | Keys |
| --- | --- |
| Design colour fields | `color`, `background_color`, `border_color`, `outline_color` |
| [Animations](animations.md) | `color` of each animation entry |
| [Ring](ring.md) | `color`, `track_color`, and the `color` of a threshold |
| [Conditional rules](conditional-design.md) | The same keys inside a rule's `design` |
| [Icon](../modules/content/icon.md) and [button](../modules/controls/button.md) modules | `icon_color` |
| [Bar](../modules/content/bar.md) module | `bar_color`, `bar_background`, and the `color` of a colour range |
| [Graphs](../modules/content/graphs.md) module | `line_color`, `fill_color` |
| [Gauge](../modules/controls/gauge.md) module | `track_color`, `needle_color`, and the `color` of a colour range |
| [Separator](../modules/layout/separator.md) module | `separator_color` |
| [Tabs](../modules/layout/tabs.md) module | `tab_bar_background`, `tab_bar_border_color` and `border_color`, and `tab_color`, `tab_icon_color`, `tab_background` and `tab_border_color`, also inside `hover`, `tab_active` and `tab_disabled`. Here `entity` is the module's own entity, or the card's when the module has none. The attribute form of the slider doesn't work here. |
| [Slider](../modules/controls/slider.md#entity-colours) module | `slider_color`, `track_color`, `slider_color_to`, `thumb_border_color`. These also take a colour from an attribute, such as `entity.rgb_color`. |
| Image module with a drawing from the library | Main colour and Accent colour (`colors.main`, `colors.accent`). |
| [Card backdrop](backgrounds.md#gradients-patterns-and-colours) | `color` of a colour or pattern layer. Here `entity` is the layer's own entity, or the card's when the layer has none. |
| [Value backgrounds](value-backgrounds.md) | `color`. Here `entity` is the state colour of the value background's own entity. |

The same value also works in [icon effects](../icon-effects/colours.md) and on [flow lines](../flows/options.md), which resolve it in their own way (see those pages).

`background` is a free text property and doesn't accept `entity`. Use `background_color`.

## Which colour

The colour follows Home Assistant's own state colours:

- A light that is on uses its own colour (`rgb_color`, else `hs_color`). Without a colour attribute, and for other active entities, the theme's state colour applies: `--state-<domain>-<state>-color`, then `--state-<domain>-active-color`, `--state-active-color`, then `--primary-color`.
- An inactive entity uses `--state-<domain>-inactive-color`, then `--state-inactive-color`, then `--disabled-text-color`.
- Only domains that Home Assistant colours by state have a colour: alarm_control_panel, alert, automation, binary_sensor, calendar, camera, climate, cover, device_tracker, fan, group, humidifier, input_boolean, lawn_mower, light, lock, media_player, person, plant, remote, schedule, script, siren, sun, switch, timer, update, vacuum, valve and water_heater.
- Sensors and other domains have no state colour. There, and on an element without an entity, `entity` in a design field falls back to the current text colour. A module's own colour field, such as `bar_color`, uses its normal default instead, as if it were empty, and so do the colours of tabs. Drawings are the exception: their main and accent colours use the text colour.

"Active" uses Home Assistant's rules per domain. For example a cover that is not closed, a lock that is not locked and a person who is not `not_home` count as active. `off`, `unavailable`, `unknown`, `idle` and `standby` never do.

## In the editor

On a module with an entity, colour fields have a palette button, "Use the entity's state colour". Pressing it sets the value to `entity`. The field then shows a live swatch of the colour, the text "Entity colour" and an Opacity field in `%` (empty is 100%). An opacity below 100 is stored as `entity N%`; 100 or empty is stored as `entity`. Pressing the button again clears the value. The stops of a gradient don't have the button.

The button is on the colour fields in the Design tab and on the module's own colour fields in the General tab. An entity that the module takes from the card or from the layout around it counts too.

When the entity is removed later, the field shows "Entity colour (no entity)" and the value stays in the card. The colour comes back as soon as the element has an entity with a state colour again, so not with a sensor. To drop the value instead, press the palette button.

Rows, columns and the card have no entity of their own, so their colour fields don't show the button. Typed in YAML, `entity` there falls back to the text colour, and the field shows the word as text you can change. A colour or pattern layer of the card backdrop is the exception: it shows the button when the layer or the card has an entity.

On a flow the button is on Colour, Line end colour, Idle colour, Shape colour and the colours by value. It takes the entity of the flow, or else the entity of the module the flow starts from.

## The older `use_entity_color` key

Icon, button and slider modules used to have a separate switch for this, stored as `use_entity_color: true`. Cards with that key look the same as before. The editor shows it as the entity colour in the Icon colour or Slider colour field, and takes the key out when you pick another colour there. There is one exception: when the entity's type has no state colour, such as a sensor, and the module has a stored colour, the field shows that colour, as the card does. In a card linked to a template, picking another colour writes `use_entity_color: false`, because the template would otherwise turn it on again. Applying a look that has an icon or slider colour takes the key out in the same way, so the module shows the colour of the look.
