import { nothing, svg, type ElementPart, type TemplateResult } from 'lit';
import { AsyncDirective } from 'lit/async-directive.js';
import { directive } from 'lit/directive.js';
import type { ClockModuleConfig, HomeAssistant } from '../../types';
import { formatNumber } from '../../utils/locale-format';
import { clockNumbers, formatClockTime } from './clock-format';

/* Chunk-only (magic-card-modules-extra.js): no effects at evaluation. */

const reducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * Turns the hands of the dial and names it with the time, on a timer of its own: the card does not render again for the
 * clock. A smooth second hand runs as a CSS animation whose start is set once, so a render does not make it jump.
 */
class Hands extends AsyncDirective {
  private _el?: Element;
  private _hass?: HomeAssistant;
  private _c?: ClockModuleConfig;
  private _timer?: ReturnType<typeof setTimeout>;
  private _every = 0;
  /** Wall time less the time animations run on, when the sweep started. A pause or a sleeping device changes it. */
  private _sync?: number;

  render(_hass: HomeAssistant | undefined, _c: ClockModuleConfig): typeof nothing {
    return nothing;
  }

  update(part: ElementPart, [hass, c]: [HomeAssistant | undefined, ClockModuleConfig]): typeof nothing {
    this._el = part.element;
    this._hass = hass;
    this._c = c;
    // the hands are drawn after this directive runs
    queueMicrotask(() => this._paint());
    const every = c.show_seconds ? 1000 : 60_000;
    if (every !== this._every || this._timer === undefined) {
      this._every = every;
      this._schedule();
    }
    return nothing;
  }

  private _paint(): void {
    const el = this._el;
    const c = this._c;
    if (!el || !c) return;
    const now = new Date();
    const { h, m, s } = clockNumbers(now, this._hass);
    const turn = (name: string, deg: number): void => el.querySelector(`g[data-hand="${name}"]`)?.setAttribute('transform', `rotate(${deg} 50 50)`);
    turn('hour', (h % 12) * 30 + m / 2);
    turn('minute', m * 6);
    turn('second', s * 6);
    el.setAttribute('aria-label', formatClockTime(now, c, this._hass));
    this._sweep(el.querySelector<SVGGElement>('g[data-hand="second"]'), s + now.getMilliseconds() / 1000);
  }

  private _sweep(g: SVGGElement | null, seconds: number): void {
    if (!g) return;
    const sync = Date.now() - performance.now();
    const paused = g.closest('[data-mc-paused]') !== null;
    const stale = this._sync !== undefined && (paused || Math.abs(sync - this._sync) > 1000);
    if (this._c!.second_hand !== 'smooth' || reducedMotion() || stale) {
      g.classList.remove('mc-clock-sweep');
      g.style.animationDelay = '';
      this._sync = undefined;
      // while paused the hand stands where the tick put it
      if (paused || this._c!.second_hand !== 'smooth' || reducedMotion()) return;
      g.getBoundingClientRect();
    }
    if (paused || g.classList.contains('mc-clock-sweep')) return;
    g.style.animationDelay = `-${seconds.toFixed(3)}s`;
    g.classList.add('mc-clock-sweep');
    this._sync = sync;
  }

  private _clear(): void {
    if (this._timer !== undefined) clearTimeout(this._timer);
    this._timer = undefined;
  }

  private _schedule(): void {
    this._clear();
    if (!this.isConnected) return;
    this._timer = setTimeout(() => {
      this._paint();
      this._schedule();
    }, this._every - (Date.now() % this._every) + 20);
  }

  protected disconnected(): void {
    this._clear();
    // an animation starts again when its element is put back
    const g = this._el?.querySelector<SVGGElement>('g[data-hand="second"]');
    g?.classList.remove('mc-clock-sweep');
    this._sync = undefined;
  }

  protected reconnected(): void {
    this._paint();
    this._schedule();
  }
}
const hands = directive(Hands);

/** Ticks from the edge of the dial inwards, a longer one at every hour. */
function ticks(marks: ClockModuleConfig['marks']): string {
  const step = marks === 'quarters' ? 90 : marks === 'minutes' ? 6 : 30;
  let d = '';
  for (let a = 0; marks !== 'none' && a < 360; a += step) {
    const sin = Math.sin((a * Math.PI) / 180);
    const cos = Math.cos((a * Math.PI) / 180);
    const at = (r: number): string => `${(50 + r * sin).toFixed(2)},${(50 - r * cos).toFixed(2)}`;
    d += `M${at(46)}L${at(a % 30 ? 44 : 41)}`;
  }
  return d;
}

function numerals(c: ClockModuleConfig, hass: HomeAssistant | undefined): TemplateResult[] {
  if (c.numerals !== 'all' && c.numerals !== 'quarters') return [];
  const step = c.numerals === 'all' ? 1 : 3;
  const r = c.marks === 'none' ? 41 : 34;
  return Array.from({ length: 12 / step }, (_, i) => {
    const n = (i + 1) * step;
    const a = (n * Math.PI) / 6;
    return svg`<text x=${(50 + r * Math.sin(a)).toFixed(2)} y=${(50 - r * Math.cos(a)).toFixed(2)}>${formatNumber(hass, n)}</text>`;
  });
}

const hand = (name: string, length: number, tail = 0): TemplateResult =>
  svg`<g data-hand=${name}><line class=${`mc-clock-${name}`} x1="50" y1=${50 + tail} x2="50" y2=${50 - length} /></g>`;

export function clockDial(c: ClockModuleConfig, hass: HomeAssistant | undefined): TemplateResult {
  const marks = ticks(c.marks);
  return svg`<svg class="mc-clock-dial" viewBox="0 0 100 100" role="img" ${hands(hass, c)}>
    <circle class="mc-clock-face" cx="50" cy="50" r="48" />
    <g class="mc-clock-scale">${marks ? svg`<path class="mc-clock-marks" d=${marks} />` : nothing}<g class="mc-clock-numerals">${numerals(c, hass)}</g></g>
    ${hand('hour', 24)}${hand('minute', 34)}${c.show_seconds ? hand('second', 38, 9) : nothing}
  </svg>`;
}
