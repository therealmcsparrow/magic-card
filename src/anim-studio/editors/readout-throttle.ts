/** Read-outs that follow a playhead refresh at most this often; the playhead itself moves by a style write. */
export const READOUT_MS = 250;

/** One trailing timer: poke() schedules a refresh unless one is already pending. */
export class ReadoutThrottle {
  private _timer: number | undefined;

  constructor(private readonly _fire: () => void, private readonly _ms = READOUT_MS) {}

  poke(): void {
    if (this._timer !== undefined) return;
    this._timer = window.setTimeout(() => {
      this._timer = undefined;
      this._fire();
    }, this._ms);
  }

  cancel(): void {
    if (this._timer !== undefined) window.clearTimeout(this._timer);
    this._timer = undefined;
  }
}
