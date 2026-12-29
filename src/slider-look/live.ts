// Live updates (`live: true`): during a drag the value goes to the entity at most once per LIVE_MS (leading call, then the
// newest value). onCommit always sends the final value; end() drops what is queued. The only timer is the throttle.

/** Gap between two live calls (ms): at most 4 a second. */
export const LIVE_MS = 250;

export interface Live<T = number> {
  /** A drag move with the snapped value. */
  input(value: T): void;
  /** The drag ended: clear the timer and the queued value. */
  end(): void;
  /** The slider is gone: same as end(). */
  stop(): void;
}

export function createLive<T = number>(send: (value: T) => void, ms = LIVE_MS): Live<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queued: T | undefined;
  let last: T | undefined;

  const go = (v: T) => {
    last = v;
    send(v);
    timer = setTimeout(() => {
      timer = undefined;
      const q = queued;
      queued = undefined;
      if (q !== undefined && q !== last) go(q);
    }, ms);
  };
  const end = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    queued = undefined;
    last = undefined;
  };
  return {
    input(v) {
      if (timer) queued = v;
      else if (v !== last) go(v);
    },
    end,
    stop: end,
  };
}
