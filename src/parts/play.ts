import type { PlayWhen } from '../contracts/parts';
import type { HassEntity } from '../types';
import { isEntityActive } from '../utils/entity-color';

/** What `change` remembers of one effect between renders. */
export interface Memo {
  v: unknown;
  until: number;
}

/**
 * Whether an animation plays now. `num` is the value `above` and `below` read, and `change` watches (else the state). A
 * change while it plays leaves it out of one render, so that the next one starts it again.
 */
export function playing<K>(
  play: PlayWhen | undefined,
  stateObj: HassEntity | undefined,
  num: () => number | undefined,
  memos: { get(k: K): Memo | undefined; set(k: K, m: Memo): unknown },
  key: K,
  seconds: number,
  redraw?: () => void,
): boolean {
  const mode = play?.mode;
  if (!mode || mode === 'always') return true;
  if (mode === 'on') return isEntityActive(stateObj);
  if (mode !== 'change') {
    const n = num();
    return n !== undefined && (mode === 'above' ? n > play!.value! : n < play!.value!);
  }
  if (!stateObj) return false;
  const v = num() ?? stateObj.state;
  const now = Date.now();
  const memo = memos.get(key);
  if (!memo) return void memos.set(key, { v, until: 0 }) as unknown as boolean;
  if (memo.v !== v) {
    const again = now < memo.until;
    // whole rounds, at least a second
    const ms = seconds * Math.ceil(1 / seconds) * 1000;
    memos.set(key, { v, until: now + ms });
    if (redraw) setTimeout(redraw, ms + 20);
    if (again) {
      if (redraw) setTimeout(redraw, 50);
      return false;
    }
    return true;
  }
  return now < memo.until;
}
