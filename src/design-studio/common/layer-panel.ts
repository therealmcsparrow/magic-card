import { html, nothing, type TemplateResult } from 'lit';
import {
  LAYER_ANIMATIONS, LAYER_BOX, LAYER_LIMITS, LAYER_SHOWS, LAYER_STATES_MAX, LAYER_STATE_MAX_CHARS, LAYER_SVG_MAX_BYTES, LAYER_TEXT_MAX_CHARS,
  LAYERS_SVG_MAX_BYTES, MAX_LAYERS, type OwnLayer,
} from '../../contracts/parts';
import { layerValues, type PartLeftOut } from '../../parts/values';
import { cleanDrawing } from '../../svg-image/clean-drawing';
import { loadSvgCss } from '../../svg-safety/css-loader';
import { field, switchRow } from '../../ui-kit/templates/field';
import { shownValue } from '../../ui-kit/templates/shown-value';
import { t } from '../i18n';
import { drawingError } from './drawing-error';
import { playFields, playOf } from './effects-fields';
import { colourField, iconField, numberField } from './fields';
import { layerKey } from './selection';

// Own layers: what can be done with the list of them, and the settings of one.

export type LayerKind = OwnLayer['kind'];
export type LayerPatch = { [K in keyof OwnLayer]?: OwnLayer[K] | undefined };
/** The colour of the made-up entity, for the choice to follow it. */
export const ENTITY_COLOUR = 'rgb(255, 170, 60)';

const svgBytes = (l: OwnLayer): number => (l.svg ? new TextEncoder().encode(l.svg).length : 0);

function newId(layers: readonly OwnLayer[]): string {
  const used = new Set(layers.map((l) => l.id));
  let n = 1;
  while (used.has(`layer-${n}`)) n++;
  return `layer-${n}`;
}

/** Every layer with an id of its own, so it can be found again after another one is removed or moved. */
export function withIds(layers: readonly OwnLayer[]): OwnLayer[] {
  const out: OwnLayer[] = [];
  const seen = new Set<string>();
  for (const l of layers) {
    const keep = l.id !== undefined && !seen.has(l.id);
    const next = keep ? l : { ...l, id: newId([...layers, ...out]) };
    seen.add(next.id!);
    out.push(next);
  }
  return out;
}

export const canAdd = (layers: readonly OwnLayer[]): boolean => layers.length < MAX_LAYERS;
/** Whether there is room for the drawing of this layer beside the others. */
export const drawingFits = (layers: readonly OwnLayer[], l: OwnLayer): boolean => layers.reduce((n, x) => n + svgBytes(x), 0) + svgBytes(l) <= LAYERS_SVG_MAX_BYTES;
export const canCopy = (layers: readonly OwnLayer[], l: OwnLayer): boolean => canAdd(layers) && drawingFits(layers, l);

/** A new layer on top, over the middle of the control. */
export function newLayer(layers: readonly OwnLayer[], kind: LayerKind): OwnLayer {
  const step = (layers.length % 5) * 3;
  const layer: OwnLayer = { id: newId(layers), kind, x: LAYER_BOX.x + step, y: LAYER_BOX.y + step, w: LAYER_BOX.w, h: LAYER_BOX.h };
  if (kind === 'text') layer.text = t('design-studio.parts.sample-text');
  else if (kind === 'icon') layer.icon = 'mdi:star';
  return layer;
}

/** A copy just above the layer, a little aside and not locked. */
export function copyLayer(layers: readonly OwnLayer[], id: string): { layers: OwnLayer[]; id: string } | undefined {
  const i = layers.findIndex((l, n) => layerKey(l, n) === id);
  if (i < 0 || !canCopy(layers, layers[i])) return undefined;
  const rest = { ...layers[i] };
  delete rest.locked;
  const aside = (v: number): number => Math.min(LAYER_LIMITS.x[1], v + 5);
  const copy: OwnLayer = { ...rest, id: newId(layers), x: aside(rest.x ?? LAYER_BOX.x), y: aside(rest.y ?? LAYER_BOX.y) };
  return { layers: [...layers.slice(0, i + 1), copy, ...layers.slice(i + 1)], id: copy.id! };
}

/** A copied layer on top, under an id of its own, a little aside when one already sits in its place. */
export function addCopy(layers: readonly OwnLayer[], copy: OwnLayer): { layers: OwnLayer[]; id: string } {
  const rest = { ...copy };
  delete rest.locked;
  const id = newId(layers);
  const taken = (l: OwnLayer): boolean => (l.x ?? LAYER_BOX.x) === (rest.x ?? LAYER_BOX.x) && (l.y ?? LAYER_BOX.y) === (rest.y ?? LAYER_BOX.y);
  const aside = (v: number): number => Math.min(LAYER_LIMITS.x[1], v + 5);
  const place = layers.some(taken) ? { x: aside(rest.x ?? LAYER_BOX.x), y: aside(rest.y ?? LAYER_BOX.y) } : {};
  return { layers: [...layers, { ...rest, ...place, id }], id };
}

/** One place up (towards the front) or down, past the control when the layer is the last on its side. */
export function moveLayer(layers: readonly OwnLayer[], id: string, up: boolean): OwnLayer[] | undefined {
  const layer = layers.find((l, n) => layerKey(l, n) === id);
  if (!layer) return undefined;
  const front = layers.filter((l) => !l.behind);
  const back = layers.filter((l) => l.behind);
  const side = layer.behind ? back : front;
  const i = side.indexOf(layer);
  const j = i + (up ? 1 : -1);
  if (j >= 0 && j < side.length) [side[i], side[j]] = [side[j], side[i]];
  else if (up && layer.behind) {
    back.splice(i, 1);
    const rest = { ...layer };
    delete rest.behind;
    front.unshift(rest);
  } else if (!up && !layer.behind) {
    front.splice(i, 1);
    back.push({ ...layer, behind: true });
  } else return undefined;
  return [...back, ...front];
}

/** A layer with a patch over it; an empty value, a switch that is off and no turn remove the setting. */
export function patched(layer: OwnLayer, patch: LayerPatch): OwnLayer {
  const next = { ...layer, ...patch } as Record<string, unknown>;
  for (const [k, v] of Object.entries(patch)) if (v === undefined || v === '' || v === false || (k === 'rotate' && v === 0)) delete next[k];
  return next as unknown as OwnLayer;
}

/** Whether the card and the library take this layer. */
export function usable(layer: OwnLayer): boolean {
  const left: PartLeftOut[] = [];
  return !!layerValues([layer], left) && !left.length;
}

const SHOW_LABELS = { text: () => t('design-studio.parts.show-text'), value: () => t('design-studio.parts.show-value'), name: () => t('design-studio.parts.show-name'), state: () => t('design-studio.parts.show-state') };
const ANIMATION_LABELS = { pulse: () => t('design-studio.parts.animate-pulse'), spin: () => t('design-studio.parts.animate-spin'), blink: () => t('design-studio.parts.animate-blink'), float: () => t('design-studio.parts.animate-float') };

export function selectField(o: { id: string; label: string; value: string; options: readonly (readonly [string, string])[]; write: (v: string) => void }): TemplateResult {
  return field({
    id: o.id,
    label: o.label,
    control: html`<select id=${o.id} class="input" .value=${o.value} @change=${(e: Event) => o.write((e.target as HTMLSelectElement).value)}>
      ${o.options.map(([value, label]) => html`<option value=${value} ?selected=${value === o.value}>${label}</option>`)}
    </select>`,
  });
}

/** A line of text, written when it is left or Enter is pressed. `write` says whether it was taken. */
function textField(o: { id: string; label: string; value: string; max: number; help?: string; write: (v: string) => boolean }): TemplateResult {
  return field({
    id: o.id,
    label: o.label,
    help: o.help,
    control: html`<input
      id=${o.id}
      class="input"
      type="text"
      autocomplete="off"
      maxlength=${o.max}
      aria-describedby=${o.help ? `${o.id}-help` : nothing}
      .value=${shownValue(o.value)}
      @change=${(e: Event) => {
        const input = e.target as HTMLInputElement;
        if (!o.write(input.value)) input.value = o.value;
      }}
    />`,
  });
}

/** A font from the list of the card editor. */
export function fontField(o: { id: string; label: string; hass: unknown; value: string | undefined; write: (v: string | undefined) => void }): TemplateResult {
  return field({
    id: o.id,
    label: o.label,
    onReset: o.value === undefined ? undefined : () => o.write(undefined),
    resetLabel: t('design-studio.parts.reset-setting', { name: o.label }),
    control: html`<mc-font-picker id=${o.id} .hass=${o.hass} .value=${o.value ?? ''} .label=${o.label} @value-changed=${(e: CustomEvent<{ value: string }>) => o.write(e.detail.value || undefined)}></mc-font-picker>`,
  });
}

export interface LayerIo {
  hass(): unknown;
  /** The layer as it is now, or undefined when it is gone. */
  layer(id: string): OwnLayer | undefined;
  /** Writes one setting or more; false when the value cannot be used. */
  write(id: string, patch: LayerPatch): boolean;
  refuse(text: string): void;
  /** Nothing gives the module a value: what it plays, it plays always. */
  still?(): boolean;
  /** The bytes of the drawings of the other layers. */
  otherSvgBytes(id: string): number;
}

/** The settings of one layer. */
export class LayerFields {
  /** The latest drawing that was chosen: an older one that is read later is dropped. */
  private _turn?: object;

  constructor(private readonly _io: LayerIo) {}

  reset(): void {
    this._turn = undefined;
  }

  private async _drawing(id: string, read: () => Promise<string>): Promise<void> {
    const turn = (this._turn = {});
    const max = LAYER_SVG_MAX_BYTES / 1024;
    try {
      const markup = await read();
      if (!markup.trim()) {
        if (this._turn === turn) this._io.write(id, { svg: undefined });
        return;
      }
      const result = cleanDrawing(markup, await loadSvgCss());
      if (this._turn !== turn || !this._io.layer(id)) return;
      const tooLarge = t('design-studio.parts.drawing-too-large', { max });
      if ('error' in result) return this._io.refuse(result.error === 'too_large' ? tooLarge : drawingError(result.error, max));
      const bytes = new TextEncoder().encode(result.svg).length;
      if (bytes > LAYER_SVG_MAX_BYTES) return this._io.refuse(tooLarge);
      if (bytes + this._io.otherSvgBytes(id) > LAYERS_SVG_MAX_BYTES) return this._io.refuse(t('design-studio.parts.drawings-too-large', { max: LAYERS_SVG_MAX_BYTES / 1024 }));
      this._io.write(id, { svg: result.svg });
    } catch {
      if (this._turn === turn) this._io.refuse(t('design-studio.drawing-field.could-not-read'));
    }
  }

  private _number(l: OwnLayer, key: keyof typeof LAYER_LIMITS, label: string, standard?: number, step?: number): TemplateResult {
    const [min, max] = LAYER_LIMITS[key];
    return numberField({ id: `pp-${key}`, label, min, max, step, standard, value: l[key], write: (v) => void this._io.write(l.id!, { [key]: v }) });
  }

  private _colour(l: OwnLayer, key: 'color', label: string): TemplateResult {
    return colourField({ id: `pp-${key}`, label, value: l[key], entityColour: ENTITY_COLOUR, write: (v) => void this._io.write(l.id!, { [key]: v }) });
  }

  private _kind(l: OwnLayer): TemplateResult {
    const write = (patch: LayerPatch): boolean => this._io.write(l.id!, patch);
    switch (l.kind) {
      case 'text': {
        const show = l.show ?? 'text';
        return html`${selectField({
            id: 'pp-show',
            label: t('design-studio.parts.show'),
            value: show,
            options: LAYER_SHOWS.map((s) => [s, SHOW_LABELS[s]()] as const),
            write: (v) => void write({ show: v === 'text' ? undefined : (v as OwnLayer['show']) }),
          })}
          ${show === 'text' ? textField({ id: 'pp-text', label: t('design-studio.parts.text'), value: l.text ?? '', max: LAYER_TEXT_MAX_CHARS, write: (text) => write({ text }) }) : nothing}
          ${fontField({ id: 'pp-font_family', label: t('design-studio.parts.font'), hass: this._io.hass(), value: l.font_family, write: (font_family) => void write({ font_family }) })}
          <div class="two">${this._number(l, 'font_size', t('design-studio.parts.font-size'))} ${this._number(l, 'font_weight', t('design-studio.parts.font-weight'), undefined, 100)}</div>`;
      }
      case 'icon':
        return iconField({ id: 'pp-icon', label: t('design-studio.parts.icon'), hass: this._io.hass(), value: l.icon, write: (icon) => void write({ icon }) });
      default:
        return html`${field({
          id: 'pp-svg',
          label: t('design-studio.parts.drawing-code'),
          help: t('design-studio.parts.drawing-code-help', { max: LAYER_SVG_MAX_BYTES / 1024 }),
          control: html`<textarea
              id="pp-svg"
              class="input pp-code"
              rows="4"
              spellcheck="false"
              dir="ltr"
              aria-describedby="pp-svg-help"
              .value=${shownValue(l.svg ?? '')}
              @change=${(e: Event) => {
                const { value } = e.target as HTMLTextAreaElement;
                void this._drawing(l.id!, async () => value);
              }}
            ></textarea>
            <label class="btn btn-secondary btn-sm pp-file">
              ${t('design-studio.parts.drawing-file')}
              <input
                class="sr-only"
                type="file"
                accept=".svg,image/svg+xml"
                @change=${(e: Event) => {
                  const input = e.target as HTMLInputElement;
                  const file = input.files?.[0];
                  input.value = '';
                  if (file) void this._drawing(l.id!, () => file.text());
                }}
              />
            </label>`,
        })}`;
    }
  }

  private _when(l: OwnLayer): TemplateResult {
    const when = l.when ?? {};
    const write = (patch: NonNullable<OwnLayer['when']>): boolean => {
      const next = Object.fromEntries(Object.entries({ ...when, ...patch }).filter(([, v]) => v !== undefined));
      return this._io.write(l.id!, { when: Object.keys(next).length ? next : undefined });
    };
    const bound = (key: 'above' | 'below', label: string): TemplateResult =>
      numberField({ id: `pp-when-${key}`, label, min: -1e9, max: 1e9, step: 0.1, value: when[key], write: (v) => void write({ [key]: v }) });
    return html`<fieldset class="pp-when">
      <legend>${t('design-studio.parts.when')}</legend>
      ${textField({
        id: 'pp-when-states',
        label: t('design-studio.parts.when-states'),
        help: t('design-studio.parts.when-states-help', { max: LAYER_STATES_MAX }),
        value: when.states?.join(', ') ?? '',
        max: LAYER_STATES_MAX * (LAYER_STATE_MAX_CHARS + 2),
        write: (v) => {
          const states = v.split(',').map((s) => s.trim()).filter(Boolean);
          return write({ states: states.length ? states : undefined });
        },
      })}
      <div class="two">${bound('above', t('design-studio.parts.when-above'))} ${bound('below', t('design-studio.parts.when-below'))}</div>
    </fieldset>`;
  }

  render(l: OwnLayer): TemplateResult {
    const write = (patch: LayerPatch): boolean => this._io.write(l.id!, patch);
    return html`${textField({ id: 'pp-name', label: t('design-studio.parts.layer-name'), value: l.name ?? '', max: LAYER_TEXT_MAX_CHARS, write: (name) => write({ name }) })}
      ${this._kind(l)}
      <div class="two">
        ${this._number(l, 'x', t('design-studio.parts.place-x'), LAYER_BOX.x)} ${this._number(l, 'y', t('design-studio.parts.place-y'), LAYER_BOX.y)}
        ${this._number(l, 'w', t('design-studio.parts.width'), LAYER_BOX.w)} ${this._number(l, 'h', t('design-studio.parts.height'), LAYER_BOX.h)}
        ${this._number(l, 'rotate', t('design-studio.parts.turn'), 0)} ${this._number(l, 'opacity', t('design-studio.parts.opacity'), 1, 0.05)}
      </div>
      ${this._colour(l, 'color', t('design-studio.parts.colour'))}
      ${switchRow({ id: 'pp-behind', label: t('design-studio.parts.behind-control'), checked: l.behind === true, onChange: (v) => void write({ behind: v }) })}
      ${selectField({
        id: 'pp-animate',
        label: t('design-studio.parts.animation'),
        value: l.animate ?? '',
        options: [['', t('design-studio.parts.animate-none')] as const, ...LAYER_ANIMATIONS.map((a) => [a, ANIMATION_LABELS[a]()] as const)],
        write: (v) => void write({ animate: (v || undefined) as OwnLayer['animate'] }),
      })}
      ${l.animate
        ? html`${this._number(l, 'duration', t('design-studio.parts.duration'), 2, 0.1)}
            ${playFields({
              id: 'pp-play',
              mode: l.play?.mode ?? 'always',
              value: l.play?.value,
              still: this._io.still?.(),
              write: (mode, value) => void write({ play: mode === 'always' || mode === 'kept' ? undefined : playOf(mode, value) }),
            })}`
        : nothing}
      ${this._when(l)}`;
  }
}
