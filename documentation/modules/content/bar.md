# Bar

A progress bar that fills between a minimum and a maximum, with optional colour ranges and the value as text.

| | |
| --- | --- |
| `type` | `bar` |
| Category | Content |
| Editor tabs | General, Actions, Conditions, Design |
| Suits | Numeric states or attributes: `sensor` (battery, humidity, power), `input_number`, `number`, a numeric attribute of any entity |
| New module | `min: 0`, `max: 100`, `bar_height: 8px`, `bar_color: var(--primary-color, #03a9f4)`, `bar_background: var(--divider-color, #e0e0e0)`, `show_value: true`, `direction: horizontal` |

## Options

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Entity | `entity` | entity id | none | The value source. |
| Attribute | `attribute` | attribute name | none | Reads this attribute instead of the state. |
| Min | `min` | number | `0` | Value of an empty bar. |
| Max | `max` | number | `100` | Value of a full bar. |
| Bar height | `bar_height` | CSS size | `8px` | Thickness of the track. For a vertical bar this is its width. |
| Bar color | `bar_color` | colour, or an entity colour | theme primary colour | Fill colour, below the first colour range. |
| Bar background | `bar_background` | colour, or an entity colour | theme divider colour | Track colour. |
| Color ranges | `severity` | list of `{ from, color }` | none | Fill colour by value, see below. |
| Show value | `show_value` | boolean | `true` | Shows the value as text. `false` hides it. |
| Decimals | `decimals` | 0 to 6 | the entity's display precision | Rounds the shown value. Only in the editor while Show value is on. |
| Minimum digits | `min_digits` | 1 to 10 | off | Pads the whole-number part of the shown value with zeros, so 5 shows as 005. See [Number format](../../yaml/value-syntax.md#number-format). |
| Show unit | `show_unit` | boolean | `true` | Shows the unit after the value. `false` leaves it out. Only in the editor while Show value is on. |
| Direction | `direction` | `horizontal`, `vertical` | `horizontal` | A vertical bar fills from the bottom, with the value above it. |

## Behaviour

-   The value is clamped to min and max.
-   An entity without a number (unavailable, unknown, `on`, a missing attribute) shows an empty, muted bar with the entity's state as the text.
-   The text is formatted by Home Assistant, with the unit.
-   A vertical bar is at least 40 pixels high.
-   Min greater than or equal to max shows the error "Min must be less than max".

## Colour ranges

`severity` is a list of ranges. The range with the highest `from` at or below the value gives the fill colour. Ranges see the clamped value, so a value past max keeps the colour of the top range. Older configs may have a `to` on a range: the range then stops applying above that value. The editor keeps such a `to` and notes it.

In the editor, Color ranges is a list with From and Color per range, a delete button and Add range.

With an entity, Bar color, Bar background and the range colours also take its state colour (`entity`, `entity 50%`). See [Entity colours](../../design/entity-colours.md).

## More settings

`bar_options` holds the settings below. They are also under the bar's settings in the card editor and in the Design studio, and a saved design keeps them.

| Key | Values | Meaning |
| --- | --- | --- |
| `segments` | 2 to 40 | Cuts the bar into blocks. |
| `segment_gap` | 0 to 20 (px), default 2 | The gap between the blocks. |
| `value_position` | `inside`, `end`, `above`, `hidden` | Where the value is. Without it: at the end, or above a vertical bar. `show_value: false` still hides it. |
| `ticks` | 0 to 40 | Marks next to the bar. 4 gives five marks. |
| `show_min_max` | boolean | Writes the minimum and maximum at the ends. |
| `zero` | number | The fill starts at this value and grows to either side, for values such as power that is imported or exported. |
| `range_style` | `solid`, `segments`, `gradient` | How the colour ranges lie on the fill: one colour for the whole fill, each range on its own stretch, or blended. |

```yaml
type: bar
entity: sensor.grid_power
min: -3000
max: 3000
bar_options:
  zero: 0
  value_position: above
  show_min_max: true
```

## Round shapes

`bar_options.shape` bends the bar into a circle, a half circle or a three-quarter circle. It keeps the role of a meter and everything under [More settings](#more-settings).

| Key | Values | Meaning |
| --- | --- | --- |
| `shape` | `line`, `circle`, `half`, `three_quarter`; default `line` | The form of the bar. The keys below only work on a round one. |
| `size` | 40 to 600 (px), default 160 | The width of the ring. It gets smaller when the card is narrower. |
| `thickness` | 2 to 30, default 8 | The thickness of the ring, in hundredths of its width. |
| `cap` | `round`, `flat`; default `round` | The ends of the arc and of the blocks. |
| `start_angle` | -180 to 180 | Where the arc begins, in degrees clockwise from the top. Default 0 on a circle and -135 on a three-quarter circle. A half circle always runs from left to right over the top. |

On a round bar:

-   `bar_height` and `direction` do nothing.
-   `value_position` is `inside` (in the centre) without it; `end` puts the value below the ring.
-   `show_min_max` does nothing on a full circle.
-   A border is drawn inside the arc, the same on all sides. Corner radius does not apply.

```yaml
type: bar
entity: sensor.phone_battery
bar_options:
  shape: three_quarter
  size: 180
  thickness: 10
```

## Example

```yaml
- type: bar
  entity: sensor.phone_battery
  show_value: true
  decimals: 0
  min_digits: 3
  bar_height: 10px
  severity:
    - from: 0
      color: "#f44336"
    - from: 20
      color: "#ff9800"
    - from: 50
      color: "#4caf50"
```

## Saved looks

**Saved looks** lists the bar designs in [My designs](../../design-studio/README.md). Pick one to give this module its look, or save the look of this module under a name. This needs Magic Card Utils. A design can also move parts and add layers of your own: see [Design studio](../../design-studio/README.md#move-size-and-turn-parts).
