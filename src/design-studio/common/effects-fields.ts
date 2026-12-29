import { html, nothing, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import {
  EFFECTS_MAX, FILL_EFFECTS, PART_BACKGROUNDS, PART_MOVES, PLAY_MODES, type PartEffect, type PartName, type PlayWhen,
} from '../../contracts/parts';
import { SLIDER_ANIMATIONS_MAX, type SliderAnimation } from '../../contracts/slider-look';
import { ready as namesReady, t as label } from '../../i18n/labels';
import { effectTypes } from '../../parts/values';
import { field } from '../../ui-kit/templates/field';
import { getAnimationPreset } from '../../utils/animation-presets';
import { t } from '../i18n';
import type { Bag } from '../plugin';
import { colourField, numberField } from './fields';
import { ENTITY_COLOUR } from './layer-panel';
import type { PartPanel } from './part-panel';

/** The part panel, or the look of one of its rules. */
export type EffectsHost = Pick<PartPanel, 'type' | 'host' | 'still' | 'look' | 'config' | 'partsWith' | 'write' | 'own' | 'focus'> & { ruled?: boolean };

// The effects of a part. The background animations of a slider's track and fill are kept in `slider_animations`; they are
// listed with the effects of those parts and written there.

type Mode = PlayWhen['mode'] | 'kept';

const MODE_LABELS: Record<Mode, () => string> = {
  always: () => t('design-studio.effects.when-always'),
  on: () => t('design-studio.effects.when-on'),
  above: () => t('design-studio.effects.when-above'),
  below: () => t('design-studio.effects.when-below'),
  change: () => t('design-studio.effects.when-change'),
  kept: () => t('design-studio.effects.when-kept'),
};
const MOVE_LABELS: Record<string, () => string> = {
  pulse: () => t('design-studio.parts.animate-pulse'),
  spin: () => t('design-studio.parts.animate-spin'),
  blink: () => t('design-studio.parts.animate-blink'),
  float: () => t('design-studio.parts.animate-float'),
  stripes: () => t('design-studio.effects.stripes'),
  shine: () => t('design-studio.effects.shine'),
  wave: () => t('design-studio.effects.wave'),
  glow: () => t('design-studio.effects.glow'),
};
/** What a value starts with for "above" and "below". */
const START_VALUE = 50;

const isMove = (type: string): boolean => (PART_MOVES as readonly string[]).includes(type);
const isBackground = (type: string): boolean => (PART_BACKGROUNDS as readonly string[]).includes(type);
const typeName = (type: string): string => MOVE_LABELS[type]?.() ?? label(getAnimationPreset(type)!.name);
export const playOf = (mode: Mode, value?: number): PlayWhen | undefined =>
  mode === 'always' || mode === 'kept' ? undefined : mode === 'above' || mode === 'below' ? { mode, value: value ?? START_VALUE } : { mode };

const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

/** "When it plays", with the value that "above" and "below" need. */
export function playFields(o: { id: string; mode: Mode; value?: number; still?: boolean; write: (mode: Mode, value?: number) => void }): TemplateResult {
  // without a value to read, only "always" can be chosen; what a design holds already stays in the list
  const offered: Mode[] = o.still ? [...new Set<Mode>([o.mode, 'always'])] : [...PLAY_MODES];
  const modes: Mode[] = o.mode === 'kept' && !o.still ? ['kept', ...offered] : offered;
  return html`${field({
    id: `${o.id}-when`,
    label: t('design-studio.effects.when'),
    control: html`<select id=${`${o.id}-when`} class="input" .value=${o.mode} @change=${(e: Event) => o.write((e.target as HTMLSelectElement).value as Mode, o.value)}>
      ${modes.map((m) => html`<option value=${m} ?selected=${m === o.mode}>${MODE_LABELS[m]()}</option>`)}
    </select>`,
  })}
  ${o.mode === 'above' || o.mode === 'below'
    ? numberField({ id: `${o.id}-value`, label: t('design-studio.effects.value'), min: -1e9, max: 1e9, step: 0.1, value: o.value, required: true, write: (v) => o.write(o.mode, v) })
    : nothing}`;
}

/** One row: an effect of the part, or a background animation of the slider. */
interface Row {
  /** The place in the part's `effects`, or in `slider_animations`. */
  at: number;
  slider: boolean;
  type: string;
  color?: string;
  seconds?: number;
  mode: Mode;
  value?: number;
}

const secondsOf = (duration: string | undefined): number | undefined => {
  const n = parseFloat(duration ?? '');
  return Number.isFinite(n) ? (duration!.endsWith('ms') ? n / 1000 : n) : undefined;
};

const sliderMode = (e: SliderAnimation): Mode =>
  e.play ? e.play.mode : e.trigger === undefined || e.trigger === 'always' ? 'always' : e.trigger === 'entity_on' ? 'on' : 'kept';

function timed(e: SliderAnimation, mode: Mode, value?: number): SliderAnimation {
  const next: SliderAnimation = { ...e };
  delete next.play;
  delete next.trigger;
  delete next.state;
  if (mode === 'on') next.trigger = 'entity_on';
  else if (mode !== 'always') {
    delete next.trigger_entity;
    next.play = playOf(mode, value);
  }
  return next;
}

/** The effects of one part, and where they are kept. */
class Effects {
  readonly own: PartEffect[];
  readonly backgrounds: SliderAnimation[];
  /** The part's backgrounds are those of the slider. */
  private readonly _target?: 'track' | 'fill';

  constructor(private readonly _panel: EffectsHost, readonly name: PartName) {
    this._target = !_panel.ruled && _panel.type === 'slider' && (name === 'track' || name === 'fill') ? name : undefined;
    const own = _panel.look(name)?.effects;
    this.own = Array.isArray(own) ? own : [];
    const list = (_panel.config() as Bag).slider_animations;
    this.backgrounds = Array.isArray(list) ? (list as SliderAnimation[]) : [];
  }

  rows(): Row[] {
    const own = this.own.map((e, at): Row => ({ at, slider: false, type: e.type, color: e.color, seconds: e.duration, mode: e.play?.mode ?? 'always', value: e.play?.value }));
    const slider = this.backgrounds.flatMap((e, at): Row[] =>
      this._target && isBackground(e?.preset) && (e.target === 'fill' ? 'fill' : 'track') === this._target
        ? [{ at, slider: true, type: e.preset, color: e.color, seconds: secondsOf(e.duration), mode: sliderMode(e), value: e.play?.value }]
        : []);
    return [...own, ...slider];
  }

  private _toSlider(type: string): boolean {
    return !!this._target && isBackground(type);
  }

  /** The types the part takes. */
  types(): string[] {
    return [...effectTypes(this._panel.type, this.name), ...(this._target ? PART_BACKGROUNDS : [])];
  }

  /** Whether there is room for `type`, in place of `row` when one is given. */
  takes(type: string, row?: Row): boolean {
    if (isMove(type) && this.own.some((e, at) => isMove(e.type) && !(row && !row.slider && row.at === at))) return false;
    if (this._toSlider(type)) return row?.slider === true || this.backgrounds.length < SLIDER_ANIMATIONS_MAX;
    return (row !== undefined && !row.slider) || this.own.length < EFFECTS_MAX;
  }

  /** What "add" adds: a fill effect, else a background, else a movement. */
  first(): string | undefined {
    const types = this.types();
    const order = [...FILL_EFFECTS, ...PART_BACKGROUNDS, ...PART_MOVES] as string[];
    return order.find((type) => types.includes(type) && this.takes(type));
  }

  private _background(type: string): SliderAnimation {
    const ids = new Set(this.backgrounds.map((e) => e.id));
    let n = 1;
    while (ids.has(`background-${n}`)) n++;
    return { id: `background-${n}`, preset: type, target: this._target };
  }

  /** Writes both lists as one step; only what changed. */
  private _write(own: PartEffect[], backgrounds: SliderAnimation[]): boolean {
    const change: Bag = {};
    if (own !== this.own) {
      const parts = this._panel.partsWith(this.name, { effects: own.length ? own : undefined });
      if (!parts) return false;
      Object.assign(change, parts);
    }
    if (backgrounds !== this.backgrounds) change.slider_animations = backgrounds.length ? backgrounds : undefined;
    this._panel.write(change);
    return true;
  }

  add(): number | undefined {
    const type = this.first();
    if (!type) return undefined;
    const slider = this._toSlider(type);
    const own = slider ? this.own : [...this.own, { type }];
    const backgrounds = slider ? [...this.backgrounds, this._background(type)] : this.backgrounds;
    if (!this._write(own, backgrounds)) return undefined;
    const rows = new Effects(this._panel, this.name).rows();
    return rows.findIndex((r) => r.slider === slider && r.at === (slider ? backgrounds : own).length - 1);
  }

  remove(row: Row): void {
    const without = <T>(list: T[]): T[] => list.filter((_, i) => i !== row.at);
    this._write(row.slider ? this.own : without(this.own), row.slider ? without(this.backgrounds) : this.backgrounds);
  }

  colour(row: Row, color: string | undefined): void {
    this._change(row, (e) => clean({ ...e, color }));
  }

  speed(row: Row, seconds: number | undefined): void {
    this._change(row, (e) => clean({ ...e, duration: seconds }), (e) => clean({ ...e, duration: seconds === undefined ? undefined : `${seconds}s` }));
  }

  when(row: Row, mode: Mode, value?: number): void {
    if (mode === 'kept') return;
    this._change(row, (e) => clean({ ...e, play: playOf(mode, value) }), (e) => timed(e, mode, value));
  }

  private _change(row: Row, own: (e: PartEffect) => PartEffect, slider: (e: SliderAnimation) => SliderAnimation = own as never): void {
    const put = <T>(list: T[], change: (e: T) => T): T[] => list.map((e, i) => (i === row.at ? change(e) : e));
    this._write(row.slider ? this.own : put(this.own, own), row.slider ? put(this.backgrounds, slider) : this.backgrounds);
  }

  /** Changes the type, moving the entry to the other list when that is where the new one is kept; the row it is in then. */
  retype(row: Row, type: string): number {
    const slider = this._toSlider(type);
    let own = this.own;
    let backgrounds = this.backgrounds;
    let at = row.at;
    if (slider && row.slider) {
      backgrounds = backgrounds.map((e, i) => {
        if (i !== row.at) return e;
        const next = { ...e, preset: type };
        delete next.intensity;
        return next;
      });
    } else if (!slider && !row.slider) {
      own = own.map((e, i) => (i === row.at ? clean({ ...e, type, color: isMove(type) ? undefined : e.color }) : e));
    } else if (slider) {
      own = own.filter((_, i) => i !== row.at);
      at = backgrounds.length;
      backgrounds = [...backgrounds, timed(clean({ ...this._background(type), color: row.color, duration: row.seconds === undefined ? undefined : `${row.seconds}s` }), row.mode === 'kept' ? 'always' : row.mode, row.value)];
    } else {
      backgrounds = backgrounds.filter((_, i) => i !== row.at);
      at = own.length;
      own = [...own, clean({ type, color: isMove(type) ? undefined : row.color, duration: row.seconds, play: playOf(row.mode, row.value) })];
    }
    this._write(own, backgrounds);
    return new Effects(this._panel, this.name).rows().findIndex((r) => r.slider === slider && r.at === at);
  }
}

function typeSelect(effects: Effects, row: Row, i: number, id: string, write: (type: string) => void): TemplateResult {
  const types = effects.types();
  const group = (heading: string, list: readonly string[]): TemplateResult | typeof nothing => {
    const options = list.filter((type) => types.includes(type));
    return options.length
      ? html`<optgroup label=${heading}>
          ${options.map((type) => html`<option value=${type} ?selected=${type === row.type} ?disabled=${type !== row.type && !effects.takes(type, row)}>${typeName(type)}</option>`)}
        </optgroup>`
      : nothing;
  };
  return field({
    id: `${id}-${i}-type`,
    label: t('design-studio.effects.type'),
    control: html`<select id=${`${id}-${i}-type`} class="input" .value=${row.type} @change=${(e: Event) => write((e.target as HTMLSelectElement).value)}>
      ${group(t('design-studio.effects.movement'), PART_MOVES)} ${group(t('design-studio.effects.fill-effects'), FILL_EFFECTS)}
      ${group(t('design-studio.effects.backgrounds'), PART_BACKGROUNDS)}
    </select>`,
  });
}

/** The "Animations" group of one part. */
// the background names come from a lazy catalogue
let named = false;

/** The effects a part has, those of the slider's backgrounds included. */
export const effectCount = (panel: EffectsHost, name: PartName): number => new Effects(panel, name).rows().length;

export function effectFields(panel: EffectsHost, name: PartName): unknown {
  const id = panel.ruled ? 'pp-r-fx' : 'pp-fx';
  const scope = panel.ruled ? '[data-role="rule"] ' : '';
  if (!named) void namesReady().then((ok) => ok && ((named = true), panel.host.update()));
  const effects = new Effects(panel, name);
  const rows = effects.rows();
  const full = !effects.first();
  const add = (): void => {
    if (full) return;
    let at: number | undefined;
    panel.own(() => (at = effects.add()));
    if (at === undefined) return;
    panel.host.say(t('design-studio.effects.added'));
    void panel.focus(`#${id}-${at}-type`);
  };
  const remove = (row: Row, i: number): void => {
    panel.own(() => effects.remove(row));
    panel.host.say(t('design-studio.effects.removed'));
    const next = Math.min(i, rows.length - 2);
    void panel.focus(next < 0 ? `${scope}[data-role="add-effect"]` : `${scope}[data-fx-row="${next}"] [data-act="remove-effect"]`);
  };
  const retype = (row: Row, type: string): void => {
    let at = 0;
    panel.own(() => (at = effects.retype(row, type)));
    void panel.focus(`#${id}-${at}-type`);
  };
  // keyed: another part gets its own selects, never the choices left in the last one's
  return keyed(name, html`<fieldset class="pp-when" data-role="effects">
    <legend>${t('design-studio.effects.title')}</legend>
    ${rows.map(
      (row, i) => html`<fieldset class="pp-when" data-fx-row=${i}>
        <legend>${t('design-studio.effects.effect', { n: i + 1 })}</legend>
        ${typeSelect(effects, row, i, id, (type) => retype(row, type))}
        ${isMove(row.type)
          ? nothing
          : colourField({ id: `${id}-${i}-color`, label: t('design-studio.parts.colour'), value: row.color, entityColour: ENTITY_COLOUR, write: (v) => effects.colour(row, v) })}
        ${numberField({ id: `${id}-${i}-speed`, label: t('design-studio.effects.speed'), min: 0.2, max: 20, step: 0.1, value: row.seconds, write: (v) => effects.speed(row, v) })}
        ${panel.ruled ? nothing : playFields({ id: `${id}-${i}`, mode: row.mode, value: row.value, still: panel.still, write: (mode, value) => effects.when(row, mode, value) })}
        <button type="button" class="btn btn-text btn-sm pp-remove" data-act="remove-effect" @click=${() => remove(row, i)}>${t('design-studio.effects.remove', { n: i + 1 })}</button>
      </fieldset>`,
    )}
    <button type="button" class="btn btn-secondary btn-sm" data-role="add-effect" aria-disabled=${full ? 'true' : nothing} @click=${add}>${t('design-studio.effects.add')}</button>
    ${full ? html`<p class="help" data-role="effects-full">${t('design-studio.effects.full', { max: EFFECTS_MAX })}</p>` : nothing}
  </fieldset>`);
}
