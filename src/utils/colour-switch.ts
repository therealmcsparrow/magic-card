/** The colour key the old `use_entity_color` switch beats, per module type. */
export const SWITCH_KEY: Readonly<Record<string, string>> = { icon: 'icon_color', button: 'icon_color', slider: 'slider_color' };

/** Takes the switch out of the module `c`. On a card linked to a template a removed key could come back from it, so there it is written as false. */
export function dropSwitch(c: { use_entity_color?: unknown }, linked: boolean): void {
  if (linked && 'use_entity_color' in c) c.use_entity_color = false;
  else delete c.use_entity_color;
}
