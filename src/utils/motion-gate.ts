import { setMotionHold, unwatchOffscreen, watchOffscreen } from '../icons/offscreen';
import type { MotionCallback, MotionState, MotionStopReason, MotionWatchOptions } from '../contracts/motion-gate';

/** The one gate of this bundle: hidden tab, reduced motion and the shared offscreen observer decide whether anything may move. */
const QUERY = '(prefers-reduced-motion: reduce)';
let mql: MediaQueryList | undefined;
let live = false;
let last = { hidden: false, reduced: false };
const subscribers = new Set<(state: MotionState) => void>();
const watchers = new Set<() => void>();

const read = (): MotionState => ({
  hidden: typeof document !== 'undefined' && !!document.hidden,
  reduced: !!mql?.matches,
});

function onChange(): void {
  const now = read();
  if (now.hidden === last.hidden && now.reduced === last.reduced) return;
  last = now;
  setMotionHold(now.hidden);
  for (const w of [...watchers]) w();
  for (const cb of [...subscribers]) cb({ ...now });
}

function ensureLive(): void {
  if (live) return;
  live = true;
  bindMedia();
  last = read();
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onChange);
  if (last.hidden) setMotionHold(true);
}

function bindMedia(): void {
  if (mql?.removeEventListener) mql.removeEventListener('change', onChange);
  else mql?.removeListener?.(onChange);
  mql = typeof matchMedia === 'function' ? matchMedia(QUERY) : undefined;
  if (mql?.addEventListener) mql.addEventListener('change', onChange);
  else mql?.addListener?.(onChange);
}

/** The first subscriber after a quiet spell listens on a fresh query, then catches up with what changed meanwhile. */
function wake(): void {
  const idle = !subscribers.size && !watchers.size;
  const fresh = !live;
  ensureLive();
  if (!idle || fresh) return;
  bindMedia();
  onChange();
}

export function motionState(): MotionState {
  ensureLive();
  return read();
}

export function onMotionChange(cb: (state: MotionState) => void): () => void {
  wake();
  subscribers.add(cb);
  return () => void subscribers.delete(cb);
}

export function watchMotion(el: Element, cb: MotionCallback, opts?: MotionWatchOptions): () => void {
  wake();
  const watchScreen = opts?.offscreen !== false;
  const ignoreReduced = opts?.reduced === 'ignore';
  let onScreen: boolean | undefined = watchScreen ? undefined : true;
  let sent: MotionStopReason | null | undefined;
  let ended = false;

  const decide = (): void => {
    if (ended) return;
    const s = read();
    let why: MotionStopReason | null = null;
    if (s.hidden) why = 'hidden';
    else if (s.reduced && !ignoreReduced) why = 'reduced';
    else if (onScreen === false) why = 'offscreen';
    else if (onScreen === undefined) return; // the observer has not reported yet
    if (why === sent) return;
    sent = why;
    cb(why === null, why);
  };

  watchers.add(decide);
  if (watchScreen) {
    const observed = watchOffscreen(
      el,
      (on) => {
        onScreen = on;
        decide();
      },
      { pausable: opts?.pausable, counted: opts?.counted },
    );
    if (!observed) onScreen = true; // no IntersectionObserver: counts as on screen
  }
  decide();
  return () => {
    ended = true;
    watchers.delete(decide);
    if (watchScreen) unwatchOffscreen(el);
  };
}
