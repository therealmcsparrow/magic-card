# Conditions tab

The Conditions tab decides when the card, a row, a column or a module is shown. Rules that change how the card looks while conditions match are on the card's [Design tab](card-design.md#conditional-rules). Back to the [inspector overview](README.md).

## Contents

-   [Display conditions](#display-conditions)
-   [Condition fields](#condition-fields)

## Display conditions

Without conditions the tab shows "Always visible" and an Add condition button. With conditions it shows "Show this card / row / column / module when…", a match choice and the list.

| UI label | YAML key | Values | Default | What it does |
| --- | --- | --- | --- | --- |
| All match (AND) / Any matches (OR) | `display.mode` | `every`, `any` | `every` | Every condition must match, or one is enough. |
| Add condition | `display.conditions` | List | empty | Adds a State condition. |
| Bin button | | | | Removes that condition. |

Hidden items are left out of the card on the dashboard. In the editor canvas they stay visible and are marked as hidden.

## Condition fields

Every condition has a Type (`type`): State, Attribute, Time or Template. The fields depend on the type.

| Type | UI label | YAML key | Values | What it does |
| --- | --- | --- | --- | --- |
| State | Entity | `entity` | Entity id | The entity whose state is checked. |
| State | Operator | `state` or `state_not` | equals, not equals | Equals stores the value as `state`; not equals stores it as `state_not`. |
| State | State | `state` / `state_not` | Text | The state to compare with, for example `on` or `home`. The comparison is exact and case-sensitive. |
| Attribute | Entity | `entity` | Entity id | The entity whose attribute is checked. |
| Attribute | Attribute | `attribute` | Attribute name | For example `brightness` or `current_temperature`. |
| Attribute | Operator | `state` or `state_not` | equals, not equals | As for State. |
| Attribute | Value | `state` / `state_not` | Text | The attribute value to compare with, as text. |
| Time | After | `after` | `HH:MM` | Met from this time on. |
| Time | Before | `before` | `HH:MM` | Met until this time. |
| Template | Template | `template` | Jinja template | Met while the template renders true. |

The number comparisons `above` and `below` have no field and are YAML only. How each type is evaluated (time zone, empty fields, template results) is in [Display conditions](../card/display-conditions.md).
