# Forecast

A list of forecast entries from a weather entity: daily, hourly or twice daily.

| | |
| --- | --- |
| `type` | `forecast` |
| Category | Advanced |
| Editor tabs | General, Actions, Conditions, Design |
| Suits | `weather` entities that provide a forecast (the entity picker only lists weather entities) |
| New module | `forecast_type: daily`, `num_forecasts: 5`, `show_temperature: true`, `show_precipitation: true`, `show_wind: false`, `animated_icons: true` |

## Options

| Label | Key | Type / values | Default | Effect |
| --- | --- | --- | --- | --- |
| Weather entity | `entity` | `weather.*` | none | The weather entity. |
| Forecast type | `forecast_type` | `daily`, `hourly`, `twice_daily` | `daily` | Which forecast. Types the entity does not provide are marked "(not provided by this entity)". |
| Number of forecasts | `num_forecasts` | 1 to 48 | `5` | Number of entries. |
| Animated icons | `animated_icons` | boolean | `true` | Animated weather icons instead of the static ones. |
| Icon effects | `icon_fx`, `svg` | | none | Only with Animated icons off. See [Icon effects](../../icon-effects/README.md). |
| Show temperature | `show_temperature` | boolean | `true` | The high temperature, and the low one when the forecast has it. |
| Show precipitation | `show_precipitation` | boolean | `true` | The precipitation amount, or the chance of precipitation in % when there is no amount. |
| Show wind | `show_wind` | boolean | `false` | Wind speed and direction. |
| Layout | `forecast_layout` | `row`, `list` | `row` | The days side by side, or one under each other. |
| Space between days (px) | `item_gap` | 0 to 40 | theme spacing | Space between the days. |
| Day names | `day_names` | `narrow`, `short`, `long` | `short` | One letter, short or full weekday name. Not for hourly. |
| Temperature bar | `temp_bar` | boolean | `false` | A bar from the low to the high temperature, on one scale for all days shown, so they can be compared. A day without a low has an empty bar. Not for hourly. |

Animated icons are on unless `animated_icons` is `false`. That includes older cards that do not have the key.

## Behaviour

-   Each entry is labelled with the weekday (daily), the hour (hourly), or the weekday and Day or Night (twice daily), in your language and time format.
-   Night entries of a twice-daily forecast use night icons.
-   When the entity does not provide the chosen type, its first available type is shown, and the editor says so.
-   Units come from the entity, else from your Home Assistant unit system.
-   Until the forecast arrives, or without an entity, the module shows placeholders ("Day 1", "--°").
-   Other messages: the entity's state when it is unavailable, "This entity has no forecast", "No forecast data", or "Forecast not available: ..." with the error.

## Example

```yaml
- type: forecast
  entity: weather.home
  forecast_type: hourly
  num_forecasts: 8
  show_temperature: true
  show_precipitation: true
  show_wind: true
```

## Saved looks

**Saved looks** lists the forecast designs in [My designs](../../design-studio/README.md). Pick one to give this module its look, or save the look of this module under a name. This needs Magic Card Utils. A design can also move parts and add layers of your own: see [Design studio](../../design-studio/README.md#move-size-and-turn-parts).
