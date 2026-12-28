import type { ButtonFeedback, ButtonModuleConfig, ButtonState, HomeAssistant } from '../types';
import { displayString } from '../utils/display-text';
import { t } from './i18n';
import { buttonInState, entityButtonState, spins } from './look';

export type ButtonStatesHost = HTMLElement & {
  hass?: HomeAssistant;
  readonly renderRoot: HTMLElement | DocumentFragment;
  requestUpdate(): void;
  /** A preview shows every button in this state instead of its own. */
  buttonState?: ButtonState;
};

const TICK = 100;
/** How long a call that need not change its entity waits for a change after Home Assistant accepted it. */
const GRACE = 2000;
const seconds = (v: unknown, fallback: number, min: number, max: number): number =>
  1000 * (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);

interface Tap {
  phase: 'busy' | 'done' | 'failed';
  /** When busy fails, or when done / failed is over. */
  until: number;
  show: number;
  name: string;
  /** The entity watched, and what it was at the tap. */
  entity?: string;
  was?: HomeAssistant['states'][string];
  /** The call gives the entity another state, so an accepted call alone is not the end. */
  changes: boolean;
  accepted?: boolean;
  /** None of the entities called exists. Home Assistant accepts such a call and does nothing. */
  missing: boolean;
}

/** One entry per button of the card, kept by its place and id so two buttons on one entity stay apart. */
interface Button {
  mark: string;
  config: ButtonModuleConfig;
  tap?: Tap;
}

const OFF = ['off', 'closed', 'locked'];
/** Does this call change the state the entity has now? Only for the calls that switch something. */
function willChange(service: string, state: string | undefined): boolean {
  if (state === undefined) return false;
  if (service === 'toggle') return true;
  if (['turn_on', 'open_cover', 'open_valve', 'unlock'].includes(service)) return OFF.includes(state);
  if (['turn_off', 'close_cover', 'close_valve', 'lock'].includes(service)) return !OFF.includes(state);
  return false;
}

/** The states and tap signs of the buttons of one card. */
export class ButtonStates {
  private readonly _buttons = new Map<string, Button>();
  private _pressed = '';
  private _timer?: number;
  private _live?: HTMLElement;

  constructor(private readonly _host: ButtonStatesHost) {
    this._region();
    const root = _host.renderRoot;
    root.addEventListener('pointerdown', (e) => (e as PointerEvent).button || this._press(e));
    root.addEventListener('keydown', (e) => ['Enter', ' '].includes((e as KeyboardEvent).key) && this._press(e));
  }

  /**
   * The button as it looks now, its mark for the wrapper, and the `hass` its actions call. `shadow` keeps the element that
   * draws the shadow of a shape when only some states have one: without it a change of state would replace the button.
   */
  view(c: ButtonModuleConfig, path: string): { mod: ButtonModuleConfig; mark: string; shadow?: string; hass?: HomeAssistant } {
    const key = `${path}|${c.id}`;
    let b = this._buttons.get(key);
    if (!b) this._buttons.set(key, (b = { mark: `b${this._buttons.size}`, config: c }));
    b.config = c;
    const hass = this._host.hass;
    const state: ButtonState = this._host.buttonState ?? b.tap?.phase ?? (this._pressed === b.mark && c.states?.pressed ? 'pressed' : entityButtonState(hass, c.entity));
    return {
      mod: buttonInState(c, state, hass),
      mark: `${b.mark} ${state}${spins(c, state) ? ' spin' : ''}`,
      shadow: Object.values(c.states ?? {}).some((s) => s?.design?.box_shadow) ? 'none' : undefined,
      hass: c.feedback?.enabled ? this._watched(b, c.feedback) : undefined,
    };
  }

  private _press(e: Event): void {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-mc-button][tabindex]');
    if (!el) return;
    this._pressed = el.dataset.mcButton!.split(' ')[0];
    const ends = ['pointerup', 'pointercancel', 'keyup', 'blur'];
    const end = (ev: Event): void => {
      // another element that loses the focus says nothing about this press
      if (ev.type === 'blur' && (ev.target as Partial<Node>).nodeType && ev.composedPath()[0] !== el) return;
      for (const n of ends) window.removeEventListener(n, end, true);
      this._pressed = '';
      this._host.requestUpdate();
    };
    for (const n of ends) window.addEventListener(n, end, true);
    this._host.requestUpdate();
  }

  /** `hass` with a callService that shows how the call goes. A tap while busy calls nothing. */
  private _watched(b: Button, f: ButtonFeedback): HomeAssistant {
    const call = (domain: string, service: string, data?: Record<string, unknown>, ...rest: unknown[]): Promise<unknown> => {
      const hass = this._host.hass;
      if (!hass || b.tap?.phase === 'busy') return Promise.resolve();
      const target = data?.entity_id ?? (rest[0] as { entity_id?: unknown } | undefined)?.entity_id;
      const ids: unknown[] = [target].flat();
      const id = ids[0];
      const was = typeof id === 'string' ? hass.states?.[id] : undefined;
      const tap: Tap = {
        phase: 'busy',
        until: Date.now() + seconds(f.wait, 10, 1, 60),
        show: seconds(f.show, 2, 0.5, 10),
        name: displayString(b.config.label || t('button-states.run.button'), b.config.entity),
        entity: was && (id as string),
        was,
        changes: willChange(service, was?.state),
        missing: ids.every((i) => typeof i === 'string' && /^\w+\.\w+$/.test(i) && !hass.states?.[i]),
      };
      b.tap = tap;
      this._say(t('button-states.run.working', { name: tap.name }));
      this._timer ??= window.setInterval(() => this._tick(), TICK);
      let sent: Promise<unknown>;
      try {
        sent = Promise.resolve((hass.callService as (...a: unknown[]) => unknown)(domain, service, data, ...rest));
      } catch (err) {
        sent = Promise.reject(err);
      }
      sent.then(
        () => {
          if (b.tap !== tap || tap.phase !== 'busy') return;
          tap.accepted = true;
          if (tap.missing) this._end(tap, 'failed');
          else if (!tap.entity) this._end(tap, 'done');
          else if (!tap.changes) tap.until = Math.min(tap.until, Date.now() + GRACE);
        },
        () => b.tap === tap && tap.phase === 'busy' && this._end(tap, 'failed'),
      );
      return sent;
    };
    return Object.create(this._host.hass!, { callService: { value: call } }) as HomeAssistant;
  }

  private _end(tap: Tap, phase: 'done' | 'failed'): void {
    tap.phase = phase;
    tap.until = Date.now() + tap.show;
    this._say(phase === 'done' ? t('button-states.run.done', { name: tap.name }) : t('button-states.run.failed', { name: tap.name }));
  }

  private _tick(): void {
    const here = this._host.isConnected;
    let busy = false;
    for (const b of this._buttons.values()) {
      const tap = b.tap;
      if (!tap) continue;
      const over = Date.now() >= tap.until;
      if (!here || (over && tap.phase !== 'busy')) {
        b.tap = undefined;
        this._host.requestUpdate();
        continue;
      }
      busy = true;
      if (tap.phase !== 'busy') continue;
      const now = tap.entity ? this._host.hass?.states?.[tap.entity] : undefined;
      if (tap.was && now && (tap.changes ? now.state !== tap.was.state || now.last_changed !== tap.was.last_changed : now !== tap.was)) this._end(tap, 'done');
      else if (over) this._end(tap, tap.accepted && !tap.changes ? 'done' : 'failed');
    }
    if (!busy) {
      window.clearInterval(this._timer);
      this._timer = undefined;
    }
  }

  /** The place for screen reader messages. It is there before the first message, or that one may not be read. */
  private _region(): HTMLElement {
    if (!this._live?.isConnected) {
      this._live = Object.assign(document.createElement('div'), { className: 'mc-button-live' });
      this._live.setAttribute('role', 'status');
      this._live.setAttribute('data-mc-button-live', '');
      this._host.renderRoot.append(this._live);
    }
    return this._live;
  }

  /** Tell a screen reader and draw again. */
  private _say(text: string): void {
    this._region().textContent = text;
    this._host.requestUpdate();
  }
}
