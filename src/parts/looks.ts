import type { LookCondition, LookRule, OwnLayer, PartLook, PartName } from '../contracts/parts';
import type { HassEntity } from '../types';
import { isEntityActive } from '../utils/entity-color';
import { numberOf, type Layer, type Reading } from './layers';

// The rules of `looks` that hold now, laid over the look of their part or layer.

function holds({ mode, value, to, states }: LookCondition, stateObj: HassEntity | undefined, num: () => number | undefined): boolean {
  if (!stateObj) return false;
  if (mode === 'on') return isEntityActive(stateObj);
  if (mode === 'off') return !isEntityActive(stateObj);
  if (mode === 'state') return states!.includes(stateObj.state);
  const n = num();
  if (n === undefined) return false;
  if (mode === 'above') return n > value!;
  return mode === 'below' ? n < value! : n >= value! && n <= to!;
}

function over<L extends { looks?: LookRule<object>[] }>(look: L, r: Reading): L {
  if (!look.looks) return look;
  return look.looks.reduce<L>((out, rule) => (holds(rule.if, r.stateObj, () => numberOf(r)) ? { ...out, ...rule.look } : out), look);
}

export const ruledParts = (parts: Partial<Record<PartName, PartLook>>, r: Reading): Partial<Record<PartName, PartLook>> =>
  Object.fromEntries(Object.entries(parts).map(([name, look]) => [name, over(look, r)]));

export const ruledLayers = (layers: Layer[], r: Reading): Layer[] =>
  layers.map((item) => (item.layer.looks ? { ...item, layer: over<OwnLayer>(item.layer, r) } : item));
