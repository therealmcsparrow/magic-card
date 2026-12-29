import { LIGHT_SWATCHES_MAX, LIGHT_SWATCH_KELVIN } from '../contracts/light-look';

/** `"#ff0000, 3000"` as colour buttons of a light; what is no colour or temperature is dropped. */
export function parseSwatches(text: string): (string | number)[] | undefined {
  const [min, max] = LIGHT_SWATCH_KELVIN;
  const out = text
    .split(/[\s,;]+/)
    .map((s) => (/^#[0-9a-f]{6}$/i.test(s) ? s : /^\d+$/.test(s) && +s >= min && +s <= max ? +s : undefined))
    .filter((s): s is string | number => s !== undefined)
    .slice(0, LIGHT_SWATCHES_MAX);
  return out.length ? out : undefined;
}
