import type { HomeAssistant, SliderModuleConfig } from '../types';
import { formatControlValue, numericControl, snapValue, type NumericControl, type ServiceCall } from '../utils/entity-control';

// The two values of a slider with two handles: how they move, where they come from and how they are sent.

export type Pair = [number, number];
export type End = 0 | 1;
export interface PairLimits {
  min: number;
  max: number;
  step: number;
  /** The least distance between the two. */
  gap: number;
}

/** `pair` with one end moved to `value`, kept within the slider and `gap` away from the other end. */
export function keepApart(pair: Pair, end: End, value: number, l: PairLimits): Pair {
  const next: Pair = [...pair];
  next[end] = end === 0 ? Math.max(l.min, Math.min(value, pair[1] - l.gap)) : Math.min(l.max, Math.max(value, pair[0] + l.gap));
  return next;
}

/** `pair` moved as a whole by `delta` in steps, stopping at the ends of the slider. */
export function moveBoth(pair: Pair, delta: number, l: PairLimits): Pair {
  const stepped = l.step > 0 ? Math.round(delta / l.step) * l.step : delta;
  const by = Math.max(l.min - pair[0], Math.min(l.max - pair[1], stepped));
  return [+(pair[0] + by).toFixed(6), +(pair[1] + by).toFixed(6)];
}

export interface PairControl extends Omit<PairLimits, 'gap'> {
  /** The values of the entities; undefined when the slider cannot show both. */
  value: Pair | undefined;
  readOnly: boolean;
  /** Entity and attribute behind each end. */
  ids: [string, string];
  attributes: [string, string];
  format: (v: number, end: End) => string;
  /** The service call that sets one end; a thermostat takes both ends in one call. */
  call: (end: End, v: number) => ServiceCall;
  /** A thermostat: one call with both values. */
  both?: (pair: Pair) => ServiceCall;
}

const NUMBERS = /^(number|input_number)\./;

/** The two ends from `entity` and `entity_high`, or from the low and high temperature of a thermostat. */
export function pairControl(hass: HomeAssistant | undefined, c: SliderModuleConfig): PairControl {
  const limits = { min: c.min, max: c.max, step: c.step };
  const climate = !c.entity_high && !!c.entity?.startsWith('climate.');
  const ids: [string, string] = [c.entity ?? '', climate ? c.entity! : c.entity_high ?? ''];
  const attributes: [string, string] = climate ? ['target_temp_low', 'target_temp_high'] : ['', ''];
  const ends = ids.map((id, i): NumericControl | undefined => {
    const stateObj = hass?.states[id];
    return stateObj && (climate || NUMBERS.test(id)) ? numericControl(hass, stateObj, attributes[i] || undefined, limits) : undefined;
  }) as [NumericControl | undefined, NumericControl | undefined];
  const [lo, hi] = ends;
  const min = Math.max(lo?.min ?? c.min ?? 0, hi?.min ?? c.min ?? 0);
  const max = Math.min(lo?.max ?? c.max ?? 100, hi?.max ?? c.max ?? 100);
  const step = Math.max(lo?.step ?? 0, hi?.step ?? 0) || (c.step ?? 1);
  const value: Pair | undefined = lo?.value !== undefined && hi?.value !== undefined ? [lo.value, hi.value] : undefined;
  return {
    value,
    min,
    max,
    step,
    ids,
    attributes,
    readOnly: !value || !lo!.call || !hi!.call,
    format: (v, end) => (ends[end] ? formatControlValue(hass, ends[end]!, v, c) : String(v)),
    call: (end, v) => ends[end]!.call!(v),
    both: climate
      ? ([low, high]) => ({ domain: 'climate', service: 'set_temperature', data: { entity_id: c.entity, target_temp_low: low, target_temp_high: high } })
      : undefined,
  };
}

/** `v` on the steps of the slider, within its ends. */
export const onStep = (v: number, l: Omit<PairLimits, 'gap'>): number => snapValue(v, l.min, l.max, l.step);
