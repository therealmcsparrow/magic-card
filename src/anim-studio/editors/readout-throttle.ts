/** Read-outs that follow a playhead refresh at most this often; the playhead itself moves by a style write. */
export const READOUT_MS = 250;

const waiting = new Set<ReadoutThrottle>();
let held = false;

/** While a sidebar slides no read-out refresh runs (it would lay the studio out mid-slide); the held ones run once on release. */
export function holdReadouts(on: boolean): void {
  if (on === held) return;
  held = on;
  if (on) return;
  const due = [...waiting];
  waiting.clear();
  for (const t of due) t.flush();
}

/** One trailing timer: poke() schedules a refresh unless one is already pending. */
export class ReadoutThrottle {
  private _timer: number | undefined;

  constructor(private readonly _fire: () => void, private readonly _ms = READOUT_MS) {}

  poke(): void {
    if (this._timer !== undefined) return;
    this._timer = window.setTimeout(() => {
      this._timer = undefined;
      if (held) waiting.add(this);
      else this._fire();
    }, this._ms);
  }

  /** Run a refresh that a hold delayed. */
  flush(): void {
    this._fire();
  }

  cancel(): void {
    if (this._timer !== undefined) window.clearTimeout(this._timer);
    this._timer = undefined;
    waiting.delete(this);
  }
}
