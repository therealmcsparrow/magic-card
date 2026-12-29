# Button

A button with an icon, a label and optionally the entity's state. What it does is set in its [actions](../../inspector/README.md).

| | |
| --- | --- |
| `type` | `button` |
| Category | Controls |
| Editor tabs | General, Actions, Conditions, Design |
| Suits | Any entity, or none |
| New module | `label: Button`, `icon: mdi:power`, `show_state: false`, `button_style: default` |

## Options

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Entity | `entity` | entity id | none | The entity for state, icon, colour and actions. |
| Label | `label` | string | `Button` | The button text. A Jinja template works here. |
| Use entity icon | `use_entity_icon` | boolean | `false` | Uses the entity's icon as Home Assistant picks it. Only shown with an entity. |
| Icon | `icon` | icon name | none | The icon. Hidden while Use entity icon is on. `svg` draws your own SVG. |
| Icon effects | `icon_fx`, `icon_on`, `icon_off`, `svg` | | none | See [Icon effects](../../icon-effects/README.md). |
| Icon colour | `icon_color` | colour, or an entity colour | the Design tab's Icon colour, else the text colour | The colour of the icon. `entity` colours it like Home Assistant does for the entity's state, see [Entity colours](../../design/entity-colours.md). Older cards can have `use_entity_color: true`, which does the same and wins over this field. |
| Button style | `button_style` | `default`, `outline`, `flat`, `icon-only` | `default` | The look. Icon only hides the label and shows it as a tooltip. |
| Show state | `show_state` | boolean | `false` | Shows the state next to the label. |
| Attribute | `attribute` | attribute name | none | With Show state: shows this attribute instead of the state. |
| Decimals | `decimals` | 0 to 6 | the entity's display precision | With Show state: rounds the shown number. See [Number format](../../yaml/value-syntax.md#number-format). |
| Minimum digits | `min_digits` | 1 to 10 | off | With Show state: pads the whole-number part with zeros, so 5 shows as 005. |
| Show unit | `show_unit` | boolean | `true` | With Show state: shows the unit after the state. `false` leaves it out. |

Without `icon` the button shows no icon, unless `icon_on` or `icon_off` gives one for the current state.

The state and attribute are formatted by Home Assistant, with the unit. Decimals and Minimum digits change this for a number.

The label can be a [Jinja template](../../yaml/value-syntax.md#jinja-templates). `entity` is the button's entity and `card_entity` is the card's. The tooltip and the accessible name use the rendered text.

## Look per state

A button can look different in each state. Open **Look per state** in the General tab, choose a state and change its text, icon, icon colour or design. Everything you leave empty stays as the button has it.

| State | Key | When |
| --- | --- | --- |
| Off | `off` | The entity is off, or the button has no entity |
| On | `on` | The entity is on or active, such as an open cover or a locked lock |
| Unavailable | `unavailable` | The entity is unavailable or does not exist |
| Pressed | `pressed` | While you press the button |
| Busy | `busy` | After a tap, until the result is known |
| Done | `done` | The tap worked |
| Failed | `failed` | The tap did not work |

The looks are stored under `states`. Each state takes `label`, `icon`, `icon_color` and `design`, with the same `design` keys as the button itself. The look while the mouse is over the button is the [hover design](../../design/hover.md). A state look goes on top of the conditional design rules of the button.

## After a tap

With **Show the result of a tap** on, the button shows that it is busy and then whether it worked. Busy has a spinning icon, Done a tick and Failed an exclamation mark, unless the state has an icon of its own. A screen reader says the result.

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Show the result of a tap | `feedback.enabled` | boolean | `false` | Shows Busy, then Done or Failed. |
| Wait at most (s) | `feedback.wait` | 1 to 60 | `10` | Without a result by then, the tap counts as failed. |
| Show the result for (s) | `feedback.show` | 0.5 to 10 | `2` | How long Done or Failed stays visible. |

It works for actions that ask Home Assistant to do something, such as `toggle` and `perform-action`. Opening more info or another page has no result to show. When you switch something, the button waits until the entity really changes. When the entity does not exist, the button shows Failed. A second tap while the button is busy does nothing.

## Parts and own layers

`parts` moves, sizes, turns, hides or restyles a part of the button. `layers` adds your own text, icons and drawings over or behind it. You make them in the [Design studio](../../design-studio/README.md#move-size-and-turn-parts), or write them in YAML. Without these keys the button draws as usual. The card editor shows **Moved parts and own layers**, where you can remove both.

Parts of a button: Icon (`icon`), text (`label`) and state (`state`).

```yaml
type: button
entity: light.desk
parts:
  icon:
    x: -20
    scale: 1.4
  label:
    font_size: 18
layers:
  - kind: icon
    icon: mdi:circle
    x: 80
    y: 8
    w: 12
    h: 20
    color: entity
    animate: pulse
    when:
      states: ["on"]
```

Places and sizes are percentages of the button, so a design keeps its proportions on a smaller or larger card.

| Key in a part | Values |
| --- | --- |
| `x`, `y` | -100 to 100: how far it moves from its own place, in % of the width and height |
| `scale` | 0.2 to 4 |
| `rotate` | -180 to 180 degrees |
| `hidden` | `true` or `false` |
| `opacity` | 0 to 1 |
| `color`, `background`, `border_color` | A colour, or `entity` for the colour of the entity |
| `font_size`, `font_weight`, `letter_spacing` | 6 to 96, 100 to 900, -5 to 20 |
| `font_family` | Up to four font names, 200 characters |
| `border_width`, `radius`, `padding` | 0 to 12, 0 to 100, 0 to 40 |
| `shadow` | `none`, `soft`, `strong` or `glow` |

Which style keys have an effect depends on the part.

| Key in a layer | Values |
| --- | --- |
| `kind` | `text`, `icon` or `svg` (required) |
| `id`, `name` | An id of lower-case letters, digits, `-` and `_` (40 at most), and the name in the studio's list |
| `x`, `y` | Left and top edge, -100 to 200 (default 35) |
| `w`, `h` | Width and height, 1 to 300 (default 30) |
| `rotate`, `opacity`, `color` | As for a part |
| `hidden`, `behind` | `true` hides the layer, or draws it behind the control |
| `locked` | Only stops dragging in the studio |
| `when` | `states` (up to 10, each up to 64 characters), `above`, `below`. Every rule you set must hold |
| `animate`, `duration` | `pulse`, `spin`, `blink` or `float`, and 0.2 to 20 seconds for one round (default 2; blink takes at least 0.5) |
| `text`, `show` | `text` layers: your text (80 characters), and `text`, `value`, `name` or `state` |
| `font_size`, `font_weight`, `font_family` | `text` layers, as for a part |
| `icon` | `icon` layers |
| `svg` | `svg` layers: the image as SVG text, at most 32 KiB for all image layers together |

A module can have 20 layers. A value outside these limits, an unknown part and an unknown kind of layer are left out, and the rest is drawn.

## Saved looks

**Saved looks** lists the button designs in [My designs](../../design-studio/README.md). Pick one to give this button its look. The button keeps its own entity, text, icon and actions. This needs Magic Card Utils.

## Icon and text

The Design tab has an Icon & text section in the Style group, for buttons only. Its settings are `design` keys, so they also work in the hover design and in conditional design rules. A key you leave out keeps the button as it is today.

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Icon position | `icon_position` | `left`, `right`, `above`, `below` | `left` | Where the icon sits next to the label. |
| Content alignment | `content_align` | `start`, `center`, `end` | `center` | Horizontal position of the icon, label and state inside the button. |
| Vertical content alignment | `content_vertical_align` | `start`, `center`, `end` | `center` | Vertical position of the content (top, centre, bottom). |
| Icon size | `icon_size` | one length: `px`, `em`, `rem` | `20px` | Size of the icon. A bare number is px. |
| Icon gap | `icon_gap` | one length: `px`, `em`, `rem` | the theme gap | Space between the icon and the label. |
| Icon colour | `icon_color` | colour, `entity` or `entity 30%` | the text colour | Colour of the icon. |
| Icon background | `icon_background` | colour, `entity` or `entity 30%` | none | A filled shape behind the icon, with padding around it. |
| Icon background shape | `icon_background_shape` | `circle`, `rounded` | `circle` | Shape of the icon background. Only used with Icon background. |
| Label overflow | `label_overflow` | `wrap`, `truncate` | the button's own wrapping | `truncate` keeps the label on one line and ends it with an ellipsis. |
| Label colour | `label_color` | colour, `entity` or `entity 30%` | the text colour | Colour of the label. |
| Label font family | `label_font_family` | font names, quoted when they have spaces | the button's font | Font of the label. |
| Label font size | `label_font_size` | one length: `px`, `em`, `rem`, `%` | the button's size | Size of the label text. |
| Label font weight | `label_font_weight` | `100` to `900`, `normal`, `bold`, `lighter`, `bolder` | `500` | Weight of the label text. |
| Label text transform | `label_text_transform` | `none`, `uppercase`, `lowercase`, `capitalize` | `none` | Letter case of the label. |
| State position | `state_position` | `beside`, `below` | `beside` | Where the state text sits relative to the label. |
| State colour | `state_color` | colour, `entity` or `entity 30%` | the text colour | Colour of the state text. |
| State font size | `state_font_size` | one length: `px`, `em`, `rem`, `%` | `0.75rem` | Size of the state text. |

Things to know:

-   Setting any position or alignment key lays the icon, label and state out on a grid. Each key then works on its own, so a hover design or a rule can change only `icon_position` and the rest stays as the base design has it.
-   `left` and `right` follow the writing direction, so in a right-to-left language they swap. `start` and `end` do the same.
-   A truncated label shows its full text as a tooltip, whether `truncate` is set in the base design, the hover design or a rule.
-   Part colours take one colour. Gradients are not accepted. `entity 30%` needs a browser that supports `color-mix` (Chromium 111 and newer). In older ones the part keeps the colour it would inherit.
-   Icon colour in the General tab wins over Icon colour in the Design tab, which wins over the design text colour.
-   Icon-only buttons have no label, so the label settings are hidden and ignored. They still show the state when Show state is on, and the state settings apply.
-   `label_font_family` loads a Google Font the same way the Font family setting does. The same notes apply, see [Typography](../../design/typography.md). Google fonts load only when the Google Fonts switch in Magic Card Utils is on. See [Privacy](../../../README.md#privacy).
-   A value that is not a plain length (no negative numbers, no `calc()`), a colour or one of the listed words is ignored.
-   The animation `target: label` plays an animation on the label only. See [Animations](../../design/animations.md).

## Default actions

The first time you pick an entity for a new button (no entity and no `actions` yet), the editor writes actions for it:

| Entity domain | Tap | Hold |
| --- | --- | --- |
| `light`, `switch`, `fan`, `input_boolean`, `automation`, `humidifier` | `toggle` | `more-info` |
| `script`, `scene` | `perform-action` with `<domain>.turn_on` | `more-info` |
| Anything else (locks, covers, climate, media players and so on) | `more-info` | `more-info` |

After that the actions are yours to change. A button without actions does nothing on tap.

## Press effect and second line

| Key | Values | Meaning |
| --- | --- | --- |
| `button_options.press` | `shrink`, `sink`, `glow` | What the button does while you press it, with a pointer or with Enter or Space. With reduced motion switched on in your system, `shrink` and `sink` darken the button instead of moving it. |
| `button_options.second_line` | boolean | Adds a smaller line under the label. Not on the icon-only style. |
| `button_options.second_text` | text | The words of that line. In the card you can use a Jinja template. A saved design takes plain text only. |
| `button_options.second_attribute` | attribute name | Without a text: shows this attribute instead of the state. |
| `second_entity` | entity id | The entity of the second line. Default: the entity of the button. It belongs to the card and is not saved in a design. |

The layout of icon and label (position of the icon, gap, alignment, icon size) is set in the design settings of the module.

```yaml
type: button
entity: light.hallway
label: Hallway
second_entity: sensor.hallway_temperature
button_options:
  press: shrink
  second_line: true
```

## Example

```yaml
- type: button
  entity: light.desk
  label: Desk lamp
  use_entity_icon: true
  icon_color: entity
  show_state: true
  attribute: brightness
  decimals: 0
  button_style: outline
  actions:
    tap_action:
      action: toggle
    hold_action:
      action: more-info
```

A garage door button that shows the result of a tap, with a look of its own while the door is open:

```yaml
- type: button
  entity: cover.garage
  label: Garage
  icon: mdi:garage
  feedback:
    enabled: true
    wait: 30
  states:
    on:
      label: Garage is open
      icon: mdi:garage-open
      design:
        background: "#ff9800"
    failed:
      label: Did not move
  actions:
    tap_action:
      action: toggle
```

A tall button with the icon above a truncated label, a round icon background, and a different layout while the light is on:

```yaml
- type: button
  entity: light.desk
  label: A rather long label for a small tile
  icon: mdi:desk-lamp
  show_state: true
  design:
    icon_position: above
    icon_size: 28px
    icon_background: entity 25%
    label_overflow: truncate
    label_font_weight: 600
    state_position: below
    hover:
      icon_color: entity
    conditional:
      - id: on
        conditions:
          - id: c1
            type: state
            entity: light.desk
            state: 'on'
        design:
          icon_position: left
```
