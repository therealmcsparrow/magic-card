# Slider

A slider for an entity's numeric value. What it sets depends on the entity's domain. The service call goes out when you let go, or while you drag if [Update while dragging](#look) is on.

| | |
| --- | --- |
| `type` | `slider` |
| Category | Controls |
| Editor tabs | General, Actions, Conditions, Design |
| Suits | See [Domains](#domains). Other entities (sensors) are shown read-only. |
| New module | `show_value: true`, `direction: horizontal` |

## Options

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Entity | `entity` | entity id | none | The entity. |
| Attribute | `attribute` | attribute name | domain default | Which value to set, see [Domains](#domains). |
| Min | `min` | number | the entity's minimum | Narrows the range. |
| Max | `max` | number | the entity's maximum | Narrows the range. |
| Step | `step` | number above 0 | the entity's step | The step. |
| Show value | `show_value` | boolean | `true` | Shows the value next to the slider. `false` hides it. |
| Decimals | `decimals` | 0 to 6 | from the step | Rounds the shown value. Also used for the value and the min and max labels of a slider look. See [Number format](../../yaml/value-syntax.md#number-format). |
| Minimum digits | `min_digits` | 1 to 10 | off | Pads the whole-number part with zeros, so 5 shows as 005. |
| Show unit | `show_unit` | boolean | `true` | Shows the unit after the value, and after the min and max labels of a slider look. `false` leaves it out. |
| Direction | `direction` | `horizontal`, `vertical` | `horizontal` | Orientation. |
| Slider color | `slider_color` | colour, or an entity colour | design text colour, else theme primary | Colour of the slider. See [Entity colours](#entity-colours). |
| Track color | `track_color` | colour, or an entity colour | design `background`, else the default track | Colour of the track. See [Entity colours](#entity-colours). |

Empty Min, Max and Step use the entity's own range and step. The editor shows them as placeholders.

Slider color and Track color are checked the same way as the slider look colours. A value that is not a colour falls back to the next choice in the table. A gradient in design `background` does not fill the track: set Track color to a colour instead.

The look options (track, fill, handle, value display, shape, stops and live updates) are in [Look](#look) below. See also [Two handles](#two-handles) and [Colour ranges](#colour-ranges).

-   Min and max only narrow the entity's range. Values outside what the entity accepts fall back to the entity's own limits, so the slider never sends a value the entity refuses.
-   A step is used when it is a multiple of the entity's step. Otherwise the entity's step applies.
-   Min greater than or equal to max shows "Min must be less than max". A step of 0 or less shows "Step must be greater than 0".

When the entity or attribute cannot be set, the slider is disabled and the editor says so.

## Entity colours

Slider color, Track color, End colour and Border colour take an entity colour, as other colour fields do. The field needs an entity. Turn on **Entity colour** for the field, then pick a source in **Colour from**:

- **State colour** (`entity`): the entity's state colour. A light shows its own colour while it is on. Other entities use the theme colour for their state.
- **An attribute** (`entity.<attr>`), for example `rgb_color` or `hs_color`. The list offers only the attributes of the entity that hold a colour.

Add an opacity with a percentage: `entity 50%`, or `entity.rgb_color 50%`. Choosing 100% removes it.

| Value | Meaning |
| --- | --- |
| `entity` | The state colour, at full opacity |
| `entity 50%` | The state colour at 50% opacity |
| `entity.rgb_color` | The colour in the entity's `rgb_color` attribute |
| `entity.hs_color 50%` | The colour in the entity's `hs_color` attribute, at 50% opacity |

- An entity with no colour for the chosen source counts as not set. For example, a sensor has no state colour, and a missing or non-colour attribute gives none. The slider then uses its design colour, else its default.
- Plain colours, such as `#ff9800` or a theme variable, work as before.
- Picking the state colour at 100% as the Slider color of a light also stores `use_entity_color: true`. That key uses the light's own colour and keeps a dark one readable on the track. A slider with only `slider_color: entity` shows the plain state colour. An opacity or another colour takes the key out.
- For a light, `use_entity_color: true` wins over `slider_color`, and the editor shows it as the entity colour in Slider color. Other entities ignore the key.
- On browsers without `color-mix()`, a theme colour at less than 100% shows at full opacity.

## Look

A slider has a look when one of the look keys below is set. A slider without one looks and works as before, and the look code is not loaded. The Look block is in the General tab, under Track colour. Set the keys in YAML, or use the editor. The editor reads them back the same way, so opening and saving a slider without changes leaves its YAML as it was.

The block is a plain list. At the top are the name of the current look, or of the preset that a look of your own is closest to, **Undo** and **Reset look**. Then come the presets, **My sliders** when you have saved sliders, and the sections Track and fill, Handle, Value display, Shape, Stops and Background animations. Track and fill starts with a picture of each track style. The slider in the card preview shows your changes.

Presets are editor only. Picking one clears the look keys, then writes its own. Slider colour and Track colour stay as they are, also when Slider colour is the entity colour. Only Neon has colours of its own, and it uses them when the slider has none. Each setting stays editable afterwards.

| Preset | Sets | Looks like |
| --- | --- | --- |
| Minimal | Thin track, round handle, value beside it | Thin line, round handle, value beside it |
| Material | Standard bar, round handle with a border | Standard bar with a round handle |
| Neon | Thin track, round glowing handle, pink if the slider has no colour yet | Glowing line, round glowing handle |
| Glass | Glass track, pill handle, value in the track | See-through track, pill handle |
| Big fill | Big fill track, no handle, value in the track, auto fill, updates while you drag | Large fill with icon and value. Updates while you drag. |

Reset look removes the look keys, moved parts and own layers. Slider colour and Track colour stay, and so does `use_entity_color`. With only its colours set, a slider still says Default look here. After a preset, a saved slider or Reset look, a notice with **Undo** stays for 20 seconds. An **Undo** button also stays at the top of the list until you change a setting of the slider. Each preset, saved slider, reset and removed drawing is a step of its own, and Undo goes back one step at a time, up to 20 steps.

On a card linked to a template, a setting that differs from the template has a **Reset to template** button under it. See [Overrides](../../editor/templates.md#overrides).

### Two handles

A slider with two handles sets a low and a high value, such as the two temperatures of a thermostat.

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Two handles | `range` | `true`, `false` | `false` | Shows a second handle. |
| Upper value entity | `entity_high` | a `number` or `input_number` entity | none | The entity behind the upper handle. `entity` is the lower one, and must be a number entity too. |
| Least distance | `range_gap` | 0 or more | 0 | How close the two handles may come, in the unit of the slider. |

For a thermostat, set `entity` to the climate entity and leave `entity_high` out. The slider then sets `target_temp_low` and `target_temp_high` in one call. The thermostat must report both, which it only does in a mode with a temperature range.

The low handle never passes the high one. Drag the fill between the handles to move both and keep the distance. Each handle is reachable with the keyboard and has its own label and value. With Update while dragging on, at most 4 updates a second are sent. A slider whose second entity is missing or unavailable shows as unavailable.

```yaml
type: slider
range: true
entity: input_number.night_temperature
entity_high: input_number.day_temperature
range_gap: 2
min: 10
max: 30
```

The upper handle and value are parts of their own, `handle_high` and `value_high`. They look like `handle` and `value` unless you change them.

### Colour ranges

`severity` gives the slider colours that depend on the value, as on the [gauge](gauge.md). Each range has a `from` and a `color`, and may have a `to`. The numbers are values of the slider, not percentages.

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Colour ranges | `severity` | list of `from`, `color` and optionally `to` | none | A range without `to` runs up to the next one. Up to 12 are drawn. |
| Show ranges as | `range_style` | `solid`, `segments`, `gradient` | `solid` | `solid` colours the fill after the value. `segments` and `gradient` lay the ranges along the track, as blocks or blended. |

A range colour takes the place of the slider colour. With two handles and `solid`, the fill takes the colour of the upper value.

```yaml
type: slider
entity: input_number.load
range_style: segments
severity:
  - from: 0
    color: '#4caf50'
  - from: 50
    color: '#ff9800'
  - from: 80
    color: '#f44336'
```

### My sliders

My sliders lists the sliders you saved in the [Design studio](../../design-studio/README.md) of Magic Card Utils. The list follows the library: a slider that you save there appears here, and one that you delete there disappears. It is not there when nothing is saved, or without a Magic Card Utils version with saved sliders.

Picking one replaces the look keys with a copy of the saved ones, including its drawings, so the card does not need Magic Card Utils to show them. Slider colour, Track colour and the entity colour of the card stay. Where the card has none, it takes the saved colour. The notice says when the card kept colours that differ from the saved ones. A saved slider with its own minimum, maximum or step sets them on the card, and Undo takes them back. Entities, including `entity_high`, are never saved. A saved drawing that cannot be used is left out, and a warning names it.

### Track and fill

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Track style | `track_style` | `standard`, `thin`, `pill`, `segmented`, `glass`, `big-fill` | `standard` | The shape of the track. Standard removes the key. |
| Thickness (px) | `track_thickness` | 2 to 96 | `40` standard, `6` thin, `16` pill and segmented, `28` glass, `64` big fill | Track width (height when vertical). Under 6 px, the touch area stays 40 px. |
| Track corners (px) | `track_radius` | 0 to 48 | The style's own corners | Standard follows the corners set in the Design tab. Pill is fully round. Big fill is 20 px. |
| Segments | `segments` | 2 to 20 | From the step, at most 20 | Segmented only. |
| Gap (px) | `segment_gap` | 1 to 8 | `2` | Segmented only. |
| Blur behind | `glass_blur` | `true`, `false` | `false` | Glass only. Blurs what is behind the track. Off gives a flat, see-through fill. Blur can slow down older wall tablets. |
| Fill | `fill_mode` | `solid`, `gradient`, `auto` | `solid` | The shape of the fill. See below. |
| End colour | `slider_color_to` | Any colour, or an entity colour | None | Gradient only. The fill runs from the start colour to this one. |
| - | `use_entity_color` | `true`, `false` | `false` | Starts the fill with the light's own colour. Lights only. Not in the Look list: the editor sets it when you pick the entity colour in Slider color. |
| Update while dragging | `live` | `true`, `false` | `false` | Sends changes while you drag, at most 4 a second. The final value always goes out when you let go. Works on every track style. The Big fill preset turns it on. |

The start colour is the light's own colour when `use_entity_color` is `true` and the light has one. Otherwise it is Slider colour. Fill then sets the shape:

- Solid: the start colour everywhere.
- Gradient: the start colour to End colour.
- Auto, brightness: the start colour with a dark overlay. The overlay is black at 75 % at the low end and fades to nothing at the high end.
- Auto, colour temperature: from warm to cool, whatever the start colour is.
- Auto, any other entity: solid.

On a light card, the fill is darkened where it is too pale to show against the card (a contrast of 3:1), as the handle is. Dark cards are not changed.

`use_entity_color` combines with every fill. Auto works with brightness and colour temperature sliders. The editor disables Auto for other entities and says why.

### Handle

Handle is the grip of the slider. The key is `thumb`.

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Handle | `thumb` | `line`, `circle`, `pill`, `square`, `none` | `line` | Line removes the key. None draws a track with no handle. |
| Size (px) | `thumb_size` | 4 to 64 | `20` circle, `28` pill, `18` square | The long side. Line uses half the thickness. A pill's short side is 0.57 times its size. |
| Border (px) | `thumb_border` | 0 to 6 | `0` | Circle, pill and square. |
| Border colour | `thumb_border_color` | Any colour, or an entity colour | White | |
| Glow (px) | `thumb_glow` | 0 to 30 | `0` | Glows in the fill colour. |
| Icon | `thumb_icon` | `mdi:name` | None | Circle, pill and square only. |

Handle options apply to circle, pill and square. The Border and Icon keys are ignored for other handles. With a [handle drawing](#drawings), no setting in this table has an effect.

### Value display

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Where | `value_position` | `beside`, `bubble`, `track`, `hidden` | `beside` (`track` for Big fill) | Beside the slider, in a bubble while you drag, in the track, or hidden. |
| Show value | `show_value` | `true`, `false` | `true` | `false` hides the value whatever Where says. |
| Ticks | `ticks` | `true`, `false` | `false` | Tick marks. Labelled stops get longer ticks. |
| Tick every | `tick_every` | A number | Auto: 5 to 10 ticks | Distance between ticks. |
| Min and max labels | `show_limits` | `true`, `false` | `false` | Shows the lowest and highest value at the ends. |

- Show value and Where stay in step. Hidden writes `show_value: false`. Picking another position removes `show_value`.
- Bubble: it shows while you drag, while the slider has keyboard focus, and for 2 seconds after you let go or tap. Touch screens have no hover, so this is how a value shows on them.
- Hidden needs a handle, and a [handle drawing](#drawings) that can be shown counts as one. The editor refuses Hidden while Handle is None and there is no such drawing. If the YAML does it anyway, the card still draws it as written and the editor shows a warning.
- Handle None while the value is hidden moves Where to Beside the slider, and the editor says so. With a handle drawing, the value stays hidden.
- In the track: the value sits in a small chip, so it stays readable on any fill.
- Min and max labels, tick labels and stop labels use rem, so they grow with the text size.

### Shape

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Slider shape | `track_shape` | `custom`, `squircle`, `hexagon`, `octagon`, `blob`, `wave`, `notch`, `ticket`, `pill`, `circle`, `none` | None | The track and fill follow this shape. See [Shapes](../../design/shapes.md). |
| Shape options | `track_shape_options` | Shape options | None | Set in the shape editor. |

The track and fill are clipped to the shape. The handle stays on the track and is not clipped. The focus ring is never clipped.

### Stops

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Stops | `stops` | List of `value` and `label`, at most 12 | None | Named points on the slider, shown as ticks with a label. |
| Snap to stops | `snap` | `true`, `false` | `false` | Dragging and the arrow keys go from stop to stop. |

```yaml
- type: slider
  entity: light.desk
  stops:
    - value: 0
      label: "Off"
    - value: 30
      label: Dim
    - value: 100
      label: Bright
  snap: true
```

- Stops outside Min and Max are ignored.
- A label shows up to 8 characters on the card. The full text is in the editor and for screen readers.
- A stop label can be a [Jinja template](../../yaml/value-syntax.md#jinja-templates). The card renders it first, then cuts the result to 8 characters.
- Home and End go to the first and last stop.

### Background animations

`slider_animations` is a list of animations that play inside the slider, such as an aurora or falling stars. In the editor, open Background animations in the Look and choose Add animation.

```yaml
- type: slider
  entity: light.desk
  track_style: pill
  track_thickness: 40
  slider_animations:
    - preset: aurora
      target: track
      duration: 12s
    - preset: meteor-shower
      target: fill
      trigger: entity_on
      color: "#ffffff"
      strength: 60
```

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Preset | `preset` | `aurora`, `lava-lamp`, `plasma-gradient`, `gradient-flow`, `color-cycle-bg`, `starfield`, `meteor-shower`, `bokeh`, `matrix-rain`, `smoke`, `clouds-drift`, `water-ripple`, `fireworks` | None | Which animation plays. Every entry needs one. See [Backgrounds](../../design/animations.md#backgrounds) for the names and the values each one starts with. |
| Target | `target` | `track`, `fill` | `track` | Track plays along the whole bar, behind the fill. Fill plays only in the filled part and moves along with the value. |
| Play | `trigger` | `always`, `entity_on`, `state` | `always` | When it plays: always, while the entity is on, or while it has the state in `state`. |
| State value | `state` | A state | None | For `trigger: state`. |
| Entity for play condition | `trigger_entity` | An entity id | The slider's entity | Looks at another entity for Play. |
| Animation colour | `color` | Any colour, or an entity colour | See below | The colour of the animation. |

`strength`, `duration`, `delay`, `easing`, `iterations`, `direction`, `intensity` and `id` work as in [Entry fields](../../design/animations.md#entry-fields).

- A slider plays at most 4 animations. The first 4 that can play count, and the editor stops you from adding more.
- Without a colour of its own, an animation in the track takes the colour of the fill. One in the fill is white, or black on a very light fill. `color-cycle-bg` starts from red there.
- An animation can depend on a state, but not on a value: there is no "above 50". The fill already follows the value, and so does an animation in it.
- On tap does not work here, because a tap sets the slider. Your own animations (`custom:`) and the other animation presets do not work either. The slider leaves out an entry with one of those.
- The gaps of a segmented track stay empty.
- The animations stop while the slider is off screen or while the card is paused, and they are not shown when the device asks for [reduced motion](#errors-and-reduced-motion).
- A slider you save in the [Design studio](../../design-studio/README.md) keeps its animations, but not the Entity for play condition.

### Drawings

`drawings` holds your own SVG drawings for the slider, saved as text in the card. It has up to three parts: `track`, `fill` and `handle`. Draw them for a horizontal slider. You get them by picking a slider under [My sliders](#my-sliders), or by writing them in YAML.

When a card has drawings, Track and fill and Handle show each one with a small picture and a **Remove** button. Remove takes out that drawing only, and Undo brings it back.

| Key | Values | Default | Effect |
| --- | --- | --- | --- |
| `svg` | SVG text | None | The drawing. Every part needs one. |
| `colour` | `slider` | The drawing's own colours | Fills the drawing with the slider's fill colour. |
| `fit` | `repeat` | Stretched | `track` only, and the fill follows it. Repeats the drawing along the track. |
| `width`, `height` | 8 to 96 | `32` | `handle` only. Its size in pixels. |

```yaml
- type: slider
  entity: light.desk
  drawings:
    handle:
      svg: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l10 10-10 10L2 12z"/></svg>
      colour: slider
      width: 28
      height: 28
```

How the drawings are shown:

- The track drawing takes the place of the track style's background, fill, segments, outline and rounded corners. Track colour, Track corners, Segments, Gap and Blur behind have no effect then. It is as long as the slider and as thick as Thickness. Without a fill drawing, the track drawing is faded for the empty part and shows at full strength up to the value.
- The fill drawing lies over the track and shows up to the value. Without a track drawing it lies on the normal track. It takes the place of the segments, so Segments and Gap have no effect.
- The handle drawing takes the place of the handle, also when Handle is None. Size, Border, Border colour, Glow and Icon have no effect then. Its centre is on the value. Its size does not change the area you can touch, which is the length of the slider and at least 40 px across.
- `colour: slider` uses the shape of the drawing and fills it with the fill colour, gradient or entity colour of the slider.
- On a vertical slider, the track and fill drawings are turned a quarter, so their left side is at the bottom. In a right-to-left language they are mirrored on a horizontal slider. The handle drawing always stays upright.
- The value, ticks, stops, slider shape, focus ring and error mark work as on any slider.
- When the browser or operating system forces its own colours (a contrast theme), each drawing shows as a plain silhouette in the system colours: the fill in the highlight colour, the handle in the text colour and the track in a faded text colour. Leave the background of a drawing transparent, or the silhouette is a rectangle.
- The slider shows its normal parts until the drawings have loaded, and for a drawing that cannot be used.

Limits:

- All drawings of one slider together can be at most 32 KiB. Above that, the slider uses none of them.
- The root needs `xmlns` and a `viewBox` of four numbers, with a width and height above 0. Its `width`, `height`, `x` and `y` are ignored.
- Only shapes, groups, gradients, clip paths and masks are allowed. Text, titles, comments, styles, animation, scripts and links are not, and a reference has the form `url(#id)`. A mask or clip path cannot use another mask or clip path. Dashed lines (`stroke-dasharray`) are not allowed, because a small drawing with many dashes can freeze the browser. For the same reason a clip path can hold only one shape, a drawing can use masks and clip paths 8 times (fewer when they hold many shapes), and at most 64 elements can sit inside one another. A drawing with anything drawn far outside its `viewBox` is refused too: after its transforms, no line width, and no coordinate or size of a path, circle, ellipse or rounded rectangle, can be more than 300 times the smaller side of the `viewBox`. Many shapes that large together are also too much. Lines, polylines, polygons and rectangles without rounded corners may be any size. An arc whose ends are too far apart for its radius counts with the larger radius that the browser draws. An `<svg>` inside the drawing and the unit `objectBoundingBox` on a mask's content or a clip path are not allowed. A drawing with anything else is left out, and the slider shows its normal part. A slider in your library that has such a drawing stays there: you can still list, export, apply and delete it, but you cannot rename or duplicate it until you replace that drawing. The slider builder opens it without that drawing and shows a warning, because saving it there removes the drawing.

### Big fill

Big fill is a large track with the entity's icon and its value. It is for wall tablets and phones.

| Label | Key | Values | Default | Effect |
| --- | --- | --- | --- | --- |
| Entity icon | `show_icon` | `true`, `false` | `true` | Shows the entity's icon. |
| Icon | `icon` | `mdi:name` | The entity's icon | Overrides the entity's icon. |
| Icon position | `icon_position` | `start`, `center` | `start` | Centre needs a vertical slider. |

- A horizontal Big fill is as thick as its thickness setting. A vertical one is 12 rem high, with 1.5 rem of space above and below, so a swipe can always start off the track.
- Where the fill meets the empty track, the text and icon have a thin outline in the opposite colour, so they stay readable.
- With Update while dragging on, the entity follows your finger as you drag. If a drag is cancelled, the entity keeps the last value that was sent, and nothing is sent to restore the old one.

### Errors and reduced motion

- Failed call: the fill goes back to the entity's value. For 5 seconds the track shows an outline in the error colour and an alert icon at the value end, and screen readers hear "Couldn't set {name}". The colour is never the only cue.
- Reduced motion: the handle does not grow while you drag, and the bubble appears and disappears without a fade. [Background animations](#background-animations) are not shown. Without them, nothing moves while the slider is idle.
- Keyboard: arrows move by one step. Page Up and Page Down move by a tenth of the range. Home and End go to the ends, or to the first and last stop.
- Touch: on a horizontal slider, a sideways drag on the track moves the value, and the page still scrolls up and down. A vertical slider works the other way round. Start a swipe on the card background, not on the track, to change view.

### Right to left

When the card is shown right to left, a horizontal slider mirrors.

- The fill starts at the right edge, and a drag measures from the right.
- Gradients run with the reading direction, so a brightness or colour temperature fill gets brighter or warmer towards the left.
- The handle, ticks, tick labels, bubble, value in the track and error mark sit from the right.
- The Left and Right arrow keys swap, so Right still moves towards the end you read.
- A shaped track stays as drawn. The fill is clipped to the same shape, and only the fill direction changes.
- A vertical slider is unchanged.
- Home, End, Page Up, Page Down and the values read by screen readers are unchanged.

The slider follows the direction of the page and of its own container, and updates when either changes. Your card layout is never mirrored. See [Accessibility](../../accessibility/README.md#right-to-left).

## Parts and own layers

`parts` moves, sizes, turns, hides or restyles a part of the slider. `layers` adds your own text, icons and drawings over or behind it. You make them in the [Design studio](../../design-studio/README.md#move-size-and-turn-parts), or write them in YAML. Without these keys the slider draws as usual. The card editor shows **Moved parts and own layers**, where you can remove both.

Parts of a slider: Track (`track`), fill (`fill`), handle (`handle`), value (`value`), icon (`icon`) and ticks (`ticks`), and with two handles the upper handle (`handle_high`) and upper value (`value_high`).

```yaml
type: slider
entity: light.desk
parts:
  handle:
    scale: 1.5
    shadow: glow
  value:
    y: -30
layers:
  - kind: text
    show: value
    x: 0
    y: 0
    w: 30
    h: 40
    color: entity
    font_size: 12
```

Places and sizes are percentages of the slider, so a design keeps its proportions on a smaller or larger card.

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

## Domains

| Domain | Attribute | Value | Service |
| --- | --- | --- | --- |
| `input_number`, `number` | none | The state, with the entity's min, max and step | `set_value` |
| `light` | none, `brightness` or `brightness_pct` | Brightness 0 to 100 % | `light.turn_on` with `brightness_pct`. 0 turns the light off. |
| `light` | `color_temp_kelvin` (or `color_temp`) | Colour temperature in kelvin across the light's range, step 50 | `light.turn_on` with `color_temp_kelvin` |
| `fan` | none or `percentage` | Speed 0 to 100 % (0 while off) | `fan.set_percentage`, if the fan supports speeds |
| `cover` | none or `current_position` | Position 0 to 100 % | `cover.set_cover_position`, if supported |
| `cover` | `current_tilt_position` | Tilt 0 to 100 % | `cover.set_cover_tilt_position`, if supported |
| `valve` | none or `current_position` | Position 0 to 100 % | `valve.set_valve_position`, if supported |
| `media_player` | none or `volume_level` | Volume 0 to 100 % | `media_player.volume_set`. Not while the player is off. |
| `climate` | none or `temperature` | Target temperature, with the entity's min, max and step | `climate.set_temperature` |
| `climate` | `target_temp_low`, `target_temp_high` | One end of a target range | `climate.set_temperature` with both ends |
| `climate` | `humidity` | Target humidity | `climate.set_humidity` |
| `water_heater` | none or `temperature` | Target temperature | `water_heater.set_temperature` |
| `humidifier` | none or `humidity` | Target humidity | `humidifier.set_humidity` |

Any other domain or attribute is read-only: the slider shows the numeric value but cannot be moved.

## Example

```yaml
- type: slider
  entity: cover.living_room_blinds
  show_value: true
  slider_color: "#ff9800"
```

```yaml
- type: slider
  entity: light.desk
  attribute: color_temp_kelvin
  direction: vertical
```

```yaml
- type: slider
  entity: input_number.volume
  decimals: 1
  min_digits: 2
```
