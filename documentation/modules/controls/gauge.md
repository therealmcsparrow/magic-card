# Gauge

An arc gauge for a numeric value: a half circle, a full circle or three quarters of a circle. It displays the value, and can also set it, like a dial you turn.

| | |
| --- | --- |
| `type` | `gauge` |
| Category | Controls |
| Editor tabs | General, Actions, Conditions, Design |
| Suits | Numeric states or attributes: `sensor`, `input_number`, `number`, a numeric attribute of any entity |
| New module | `min: 0`, `max: 100`, `needle: true`, `gauge_style: half`, `show_name: true` |

## Options

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Entity | `entity` | entity id | none | The value source. |
| Attribute | `attribute` | attribute name | none | Reads this attribute instead of the state. |
| Min | `min` | number | `0` | Start of the arc. |
| Max | `max` | number | `100` | End of the arc. |
| Set the value with the gauge | `interactive` | boolean | `false` | Makes the gauge a dial. See [The gauge as a dial](#the-gauge-as-a-dial). |
| Update while dragging | `live` | boolean | `false` | Sends the value during the drag, at most four times a second, instead of only on release. Shown when the gauge sets the value. |
| Step | `step` | number above 0 | the entity's own step | The size of one step of the value. Shown when the gauge sets the value. |
| Gauge style | `gauge_style` | `half`, `full`, `three-quarter` | `half` | Half (semicircle), Full (circle) or Three-quarter (270 degrees, open at the bottom). Any other value, like `quarter` from earlier versions, draws as Half. |
| Show needle | `needle` | boolean | `true` | Draws a needle at the value. `false` leaves it out. |
| Show name | `show_name` | boolean | `true` | Shows the entity's name under the gauge. |
| Show unit | `show_unit` | boolean | `true` | Shows the unit after the value. |
| Decimals | `decimals` | 0 to 6 | the entity's display precision | Rounds the value. |
| Minimum digits | `min_digits` | 1 to 10 | off | Pads the whole-number part with zeros, so 5 shows as 005. See [Number format](../../yaml/value-syntax.md#number-format). |
| Color ranges | `severity` | list of `{ from, color }` | none | Arc colour by value. A range colour can be an entity colour. |

The Look group under these fields is folded until one of its options is set.

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Size | `size` | 40 to 600 | `140` for the half gauge, `120` for the others | Width of the gauge in pixels. The height follows. |
| Arc thickness | `thickness` | 2 to 20 | `8` | Thickness of the arc, measured on a gauge that is 100 wide. |
| Track colour | `track_color` | colour, or an [entity colour](../../design/entity-colours.md) | the theme's divider colour | Colour of the empty part of the arc. |
| Colour ranges show as | `range_style` | `solid`, `segments`, `gradient` | `solid` | One colour, Segments or Gradient. See [Colour ranges on the arc](#colour-ranges-on-the-arc). |
| Needle style | `needle_style` | `line`, `pointer`, `dot` | `line` | Line, a tapered Pointer, or a Dot on the arc at the value. Shown when Show needle is on. |
| Needle colour | `needle_color` | colour, or an entity colour | the colour of the value's range | Colour of the needle. Shown when Show needle is on. |
| Show min and max | `show_min_max` | boolean | `true` for the half gauge, `false` for the others | Shows min and max at the ends of the arc. Not on the full gauge. |
| Tick marks | `ticks` | 0 to 40 | `0` (none) | The number of equal steps marked along the inside of the arc. |
| Value size | `value_size` | 6 to 40 | `14` half, `16` full and three-quarter | Font size of the value, measured on a gauge that is 100 wide. |
| Value in range colour | `value_range_color` | boolean | `false` | The value takes the colour of its range. |

## Behaviour

-   The arc colour comes from the colour ranges, as for the [bar](../content/bar.md#colour-ranges). Without a matching range it is the theme's primary colour.
-   The value is clamped to min and max.
-   The half style shows min and max at the ends of the arc. The three-quarter style shows them when Show min and max is on. A full circle starts and ends at the same point, so it has no min and max labels.
-   A line or pointer needle takes the middle of the gauge, so the value moves below it. Without a needle, or with a dot needle on the arc, the value sits on the bottom line of the half gauge and in the centre of the full and three-quarter gauges.
-   Without a colour range, the needle and the value arc use the theme's primary colour.
-   A gauge in a narrow column scales down from its size.
-   An entity without a number shows an empty arc with the state as text.
-   Without an entity yet, the gauge shows a preview at the middle of the range.
-   Min greater than or equal to max shows "Min must be less than max".

## The gauge as a dial

With `interactive: true`, dragging along the arc sets the value of the entity. The value is sent when you let go. Press Escape during the drag to keep the old value.

With the keyboard, the arrow keys change the value by one step, Page Up and Page Down by ten steps, and Home and End go to the ends.

This works for the same entities as the [slider](slider.md), such as a light, a volume or the target of a thermostat. For an entity that cannot be set, such as a `sensor`, or one that is unavailable, the gauge only shows the value. Min and max can narrow the entity's own range, not widen it.

Only the arc itself reacts to a drag, so you can still scroll the page by touching the rest of the gauge. The tap action keeps working there too.

## Colour ranges on the arc

Colour ranges show as One colour by default: the filled part of the arc takes the colour of the range the value is in.

With Segments, every range is drawn along the arc at its own place. The part up to the value shows in full colour, the rest shows faintly, so the whole scale stays readable. With Gradient the colours blend from one range into the next. Each colour sits at the `from` of its range.

In both, the filled part ends flat, exactly at the value. A part of the scale without a range uses the track colour, and the theme's primary colour once the value reaches it. Without any colour range the gauge draws as with One colour. Gradient needs a browser that supports `color-mix`. An older browser shows the range colours without the blend.

## Parts and own layers

`parts` moves, sizes, turns, hides or restyles a part of the gauge. `layers` adds your own text, icons and drawings over or behind it. You make them in the [Design studio](../../design-studio/README.md#move-size-and-turn-parts), or write them in YAML. Without these keys the gauge draws as usual. The card editor shows **Moved parts and own layers**, where you can remove both.

Parts of a gauge: Arc (`arc`), colour ranges (`ranges`), tick marks (`ticks`), needle (`needle`), value (`value`), unit (`unit`), name (`name`) and limits (`limits`).

```yaml
type: gauge
entity: sensor.outside_temperature
parts:
  needle:
    color: "#ff8800"
  name:
    y: 10
    font_size: 14
layers:
  - kind: icon
    icon: mdi:fire
    x: 42
    y: 20
    w: 16
    h: 20
    when:
      above: 25
```

Places and sizes are percentages of the dial, so a design keeps its proportions on a smaller or larger card.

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

**Saved looks** lists the gauge designs in [My designs](../../design-studio/README.md). Pick one to give this gauge its look. The colour ranges are fitted to the Min and Max of this gauge, and its entity and dial settings stay. This needs Magic Card Utils.

## Angles, ends and marks

| Key | Values | Meaning |
| --- | --- | --- |
| `start_angle`, `end_angle` | -360 to 360 | The ends of the arc in degrees. 0 is the top and the angles run clockwise. One that you leave out follows the gauge style. The arc covers 30 to 360 degrees, and equal ends make a full circle. |
| `cap` | `round`, `flat` | The ends of the arc. |
| `range_gap` | 0 to 20 (degrees) | The gap between colour ranges drawn as segments. |
| `minor_ticks` | 0 to 10 | Small marks between two tick marks. |
| `value_position` | `center`, `below`, `above`, `hidden` | Where the value stands. Without it, the gauge style decides. |

The drawing fits itself to the arc. Dragging the gauge as a dial follows the same angles.

```yaml
type: gauge
entity: sensor.wind_speed
start_angle: -120
end_angle: 120
cap: flat
ticks: 6
minor_ticks: 4
```

## Example

```yaml
- type: gauge
  entity: sensor.cpu_load
  gauge_style: full
  needle: false
  decimals: 1
  min_digits: 2
  show_name: true
  severity:
    - from: 0
      color: "#4caf50"
    - from: 60
      color: "#ff9800"
    - from: 85
      color: "#f44336"
```

A three-quarter gauge with a gradient scale, a dot on the arc and the value in the colour of its range:

```yaml
- type: gauge
  entity: sensor.living_room_temperature
  min: 10
  max: 30
  gauge_style: three-quarter
  size: 180
  thickness: 12
  range_style: gradient
  needle_style: dot
  show_min_max: true
  ticks: 10
  value_range_color: true
  severity:
    - from: 10
      color: "#2196f3"
    - from: 20
      color: "#4caf50"
    - from: 26
      color: "#f44336"
```
