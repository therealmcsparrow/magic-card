import { css, html, nothing, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import { BACKGROUND_KEYS, LAYER_KINDS, MAX_LAYERS, PART_LIMITS, PART_NAMES, PART_SHADOWS, type OwnLayer, type PartLook, type PartName, type PartsModule } from '../../contracts/parts';
import { partValues, type PartLeftOut } from '../../parts/values';
import { seg } from '../../ui-kit/templates/choice';
import { t } from '../i18n';
import { isContinuous, withKeys, type Bag, type DesignConfig, type StudioHost } from '../plugin';
import { effectFields } from './effects-fields';
import { colourField, numberField } from './fields';
import {
  canAdd, canCopy, copyLayer, ENTITY_COLOUR, fontField, LayerFields, moveLayer, newLayer, patched, selectField, usable, withIds, type LayerKind, type LayerPatch,
} from './layer-panel';
import { PartMenu } from './part-menu';
import { applyPartEdit, layerKey, targetName, type PartEdit, type PartSelect, type PartTarget } from './selection';

// The parts and own layers of one module in the drawer: the list, the settings of what is selected, and what the preview
// is told and tells back.

/** Why the settings do not draw a part now, and the change that does. */
export interface Undrawn {
  why: string;
  patch?: Bag;
}

export type PartGroups = Partial<Record<PartName, readonly Group[]>>;

type Config = DesignConfig & { parts?: Partial<Record<PartName, PartLook>>; layers?: OwnLayer[] };

const keyOf = (target: PartTarget): string => (target.kind === 'part' ? `part:${target.name}` : `layer:${target.id}`);

const SHADOW_LABELS = { none: () => t('design-studio.parts.shadow-none'), soft: () => t('design-studio.parts.shadow-soft'), strong: () => t('design-studio.parts.shadow-strong'), glow: () => t('design-studio.parts.shadow-glow') };
const KIND_LABELS = { text: () => t('design-studio.parts.add-text'), icon: () => t('design-studio.parts.add-icon'), svg: () => t('design-studio.parts.add-drawing') };
const BASE_LABELS = { text: 'layer-text', icon: 'layer-icon', svg: 'layer-svg' } as const;

/** Which groups of settings change how a part is drawn. */
export type Group = 'font' | 'background' | 'frame';
export const BOX: readonly Group[] = ['font', 'background', 'frame'];
export const SURFACE: readonly Group[] = ['background', 'frame'];
/** `name.setting` for every setting of the parts, or `id.setting` for every one of the layers. */
function flat(key: string, v: unknown): Map<string, unknown> {
  const entries: [string, unknown][] = key === 'parts' ? Object.entries((v ?? {}) as Bag) : ((v ?? []) as OwnLayer[]).map((l, i) => [layerKey(l, i), l]);
  return new Map(entries.flatMap(([target, look]) => Object.entries(look as Bag).flatMap(([k, x]) => settings(`${target}.${k}`, k, x))));
}

/** A part's effects count setting by setting, so that a colour that is dragged stays one step. */
function settings(path: string, key: string, v: unknown): [string, unknown][] {
  if (key !== 'effects' || !Array.isArray(v)) return [[path, v]];
  return v.flatMap((e: object, i) => Object.entries(e).map(([k, x]) => [`${path}.${i}.${k}`, x] as [string, unknown]));
}

export class PartPanel {
  /** The preview picks and drags; otherwise the control can be tried. */
  editing = true;
  private _selected?: PartTarget;
  /** What a drag on the preview changes until it ends. */
  private _draft?: Bag;
  private _dragged = false;
  private _refusal = '';
  private readonly _fields: LayerFields;
  readonly menu: PartMenu;

  constructor(
    readonly host: StudioHost,
    readonly type: PartsModule,
    private readonly _undrawn: (name: PartName, config: Bag) => Undrawn | undefined,
    private readonly _groups: PartGroups,
  ) {
    this.menu = new PartMenu(this);
    this._fields = new LayerFields({
      hass: () => host.hass,
      layer: (id) => this.layer(id),
      write: (id, patch) => this.writeLayer(id, patch),
      refuse: (text) => this.refuse(text),
      still: () => this.still,
      otherSvgBytes: (id) => this.layers.reduce((n, l, i) => n + (layerKey(l, i) !== id && l.svg ? new TextEncoder().encode(l.svg).length : 0), 0),
    });
  }

  /** A clock and a separator have no value of their own, so without an entity nothing can depend on one. */
  get still(): boolean {
    return (this.type === 'clock' || this.type === 'separator') && !this.host.config.entity;
  }

  get selected(): PartTarget | undefined {
    return this._selected;
  }

  /** The change being written is a drag that ended: a step of its own in the history. */
  get dragged(): boolean {
    return this._dragged;
  }

  /** The text under the preview: how to select while editing, then what the control's own text says. */
  about(text: string): string {
    return this.editing ? `${t('design-studio.selection.how-to')} ${text}` : text;
  }

  /** The settings as drawn, a drag that goes on included. */
  config(base: DesignConfig = this.host.config): DesignConfig {
    return this._draft ? withKeys(base, this._draft) : base;
  }

  private get _config(): Config {
    return this.config() as Config;
  }

  get layers(): OwnLayer[] {
    return this._config.layers ?? [];
  }

  look(name: PartName): PartLook | undefined {
    return this._config.parts?.[name];
  }

  /** Which groups of settings change how the part is drawn. */
  groups(name: PartName): readonly string[] {
    return this._groups[name] ?? [];
  }

  /** The button's own surface has no place, size, turn or text. */
  takes(name: PartName, key: string): boolean {
    return name !== 'background' || (BACKGROUND_KEYS as readonly string[]).includes(key);
  }

  layer(id: string): OwnLayer | undefined {
    return this.layers.find((l, i) => layerKey(l, i) === id);
  }

  /** Parts or own layers are set. */
  get used(): boolean {
    return this.host.config.parts !== undefined || this.host.config.layers !== undefined;
  }

  /** A design that is opened: nothing is selected, and every layer gets an id. */
  open(config: DesignConfig): DesignConfig {
    this._selected = undefined;
    this.reset();
    const { layers } = config as Config;
    return layers ? { ...config, layers: withIds(layers) } : config;
  }

  /** The settings were replaced: a layer that is no longer there is not selected. */
  reset(): void {
    this.menu.close();
    this._draft = undefined;
    this._refusal = '';
    this._fields.reset();
    if (this._selected?.kind === 'layer' && !this.layer(this._selected.id)) this._selected = undefined;
  }

  /** A change that is a step of its own in the history, however soon it follows another one. */
  own(write: () => void): void {
    this._dragged = true;
    write();
    this._dragged = false;
  }

  select(target: PartTarget | undefined): void {
    this._selected = target;
    this._refusal = '';
    this._fields.reset();
    this.host.update();
  }

  readonly onSelect = (e: CustomEvent<PartSelect>): void => this.select(e.detail.target);

  readonly onEdit = (e: CustomEvent<PartEdit>): void => {
    const { target, patch, done } = e.detail;
    const dragged = !!this._draft;
    this._draft = undefined;
    if (!patch) return this.host.update();
    const change = applyPartEdit(this.host.config as Config, target, patch) as Bag;
    if (!done) this._draft = change;
    else {
      // a drag is one step of its own; key presses on one setting count as one
      this._dragged = dragged;
      this.host.change(change);
      this._dragged = false;
    }
    this.host.update();
  };

  /** The name of a change of `parts` or `layers` in the history. */
  field(patch: Bag, config: DesignConfig): string {
    const [key] = Object.keys(patch);
    if (this._dragged) return '';
    const ids = (v: unknown): string => (key === 'layers' ? ((v ?? []) as OwnLayer[]).map(layerKey).join() : '');
    if (ids(config[key]) !== ids(patch[key])) return '';
    const before = flat(key, config[key]);
    const after = flat(key, patch[key]);
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((k) => JSON.stringify(before.get(k)) !== JSON.stringify(after.get(k))).sort();
    const one = changed.every((k) => k.split('.')[0] === changed[0].split('.')[0] && isContinuous(k.split('.').pop()!, after.get(k) ?? before.get(k)));
    return changed.length && one ? `${key}.${changed.join()}` : '';
  }

  /** The words for a path of `dropped`, or undefined when it is not one of these settings. */
  settingName(path: string): string | undefined {
    const [key, name] = path.split('.');
    if (key === 'layers') return t('design-studio.parts.own-layers');
    if (key !== 'parts') return undefined;
    return (PART_NAMES[this.type] as readonly string[]).includes(name) ? targetName({ kind: 'part', name: name as PartName }) : t('design-studio.parts.parts-and-layers');
  }

  // ── writing ──

  refuse(text: string): void {
    this._refusal = text;
    this.host.update();
  }

  writeLayers(layers: OwnLayer[]): void {
    this._refusal = '';
    this.host.change({ layers: layers.length ? layers : undefined });
    this.host.update();
  }

  writeLayer(id: string, patch: LayerPatch): boolean {
    const layer = this.layer(id);
    if (!layer) return false;
    const next = patched(layer, patch);
    if (!usable(next)) {
      this.refuse(t('design-studio.parts.value-refused'));
      return false;
    }
    this.writeLayers(this.layers.map((l) => (l === layer ? next : l)));
    return true;
  }

  /** A change that was checked before. */
  write(change: Bag): void {
    this._refusal = '';
    this.host.change(change);
    this.host.update();
  }

  writePart(name: PartName, patch: Bag): void {
    const change = this.partsWith(name, patch);
    if (change) this.write(change);
  }

  /** The change of `parts` for a patch over one part; undefined, with the refusal shown, when a value cannot be used. */
  partsWith(name: PartName, patch: Bag): Bag | undefined {
    const look = { ...this._config.parts?.[name], ...patch } as Bag;
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '' || v === false || ((k === 'x' || k === 'y' || k === 'rotate') && v === 0) || (k === 'scale' && v === 1)) delete look[k];
    }
    const left: PartLeftOut[] = [];
    partValues(this.type, { [name]: look }, left);
    if (left.length) return void this.refuse(t('design-studio.parts.value-refused'));
    const parts: Bag = { ...this._config.parts, [name]: look };
    if (!Object.keys(look).length) delete parts[name];
    return { parts: Object.keys(parts).length ? parts : undefined };
  }

  // ── what is done from the list ──

  async focus(selector: string): Promise<void> {
    this.host.update();
    await this.host.element.updateComplete;
    this.host.element.renderRoot.querySelector<HTMLElement>(selector)?.focus();
  }

  private _act(key: string, act: string): string {
    return `[data-row="${key}"] [data-act="${act}"]`;
  }

  add(kind: LayerKind): void {
    if (!canAdd(this.layers)) return;
    const layer = newLayer(this.layers, kind);
    this.editing = true;
    this.writeLayers([...this.layers, layer]);
    this.select({ kind: 'layer', id: layer.id! });
    this.host.say(t('design-studio.parts.added', { name: this.name(layer) }));
  }

  /** A second one of the layer; its id, or undefined when there is no room for it. */
  duplicate(layer: OwnLayer): string | undefined {
    const copy = copyLayer(this.layers, layer.id!);
    if (!copy) return undefined;
    this.writeLayers(copy.layers);
    this.select({ kind: 'layer', id: copy.id });
    this.host.say(t('design-studio.parts.copied', { name: this.name(layer) }));
    return copy.id;
  }

  /** Removes the layer and returns what takes the focus instead of it. */
  remove(layer: OwnLayer): string {
    const rows = this._order().map((l) => l.id!);
    const at = rows.indexOf(layer.id!);
    const next = rows[at + 1] ?? rows[at - 1];
    const name = this.name(layer);
    if (this._selected?.kind === 'layer' && this._selected.id === layer.id) this.select(undefined);
    this.writeLayers(this.layers.filter((l) => l !== layer));
    this.host.say(t('design-studio.parts.deleted', { name }));
    return next ? this._act(`layer:${next}`, 'select') : '[data-add]';
  }

  private async _copy(layer: OwnLayer): Promise<void> {
    const id = this.duplicate(layer);
    if (id) await this.focus(this._act(`layer:${id}`, 'select'));
  }

  private _move(layer: OwnLayer, up: boolean): void {
    const next = moveLayer(this.layers, layer.id!, up);
    if (!next) return;
    this.writeLayers(next);
    const behind = next.find((l) => l.id === layer.id)!.behind;
    const name = this.name(layer);
    this.host.say(behind ? t('design-studio.parts.moved-behind', { name }) : up ? t('design-studio.parts.moved-up', { name }) : t('design-studio.parts.moved-down', { name }));
    void this.focus(this._act(`layer:${layer.id}`, up ? 'up' : 'down'));
  }

  rename(layer: OwnLayer): void {
    this.select({ kind: 'layer', id: layer.id! });
    void this.focus('#pp-name');
  }

  private _back(): void {
    const key = keyOf(this._selected!);
    this.select(undefined);
    void this.focus(this._act(key, 'select'));
  }

  // ── render ──

  /** The layers as listed: the one on top first, those behind the control last. */
  private _order(): OwnLayer[] {
    const top = [...this.layers].reverse();
    return [...top.filter((l) => !l.behind), ...top.filter((l) => l.behind)];
  }

  /** The name of a layer; two without one of their own are told apart by a number. */
  name(layer: OwnLayer): string {
    if (layer.name) return layer.name;
    const alike = this.layers.filter((l) => l.kind === layer.kind && !l.name);
    const base = targetName({ kind: 'layer', id: layer.id ?? '' }, [{ ...layer, id: layer.id ?? '' }]);
    const n = alike.findIndex((l) => l.id === layer.id);
    return alike.length > 1 && n >= 0 && BASE_LABELS[layer.kind] ? t('design-studio.parts.numbered', { name: base, n: n + 1 }) : base;
  }

  private _button(o: { act: string; label: string; icon: string; pressed?: boolean; off?: boolean; click: () => void }): TemplateResult {
    return html`<button
      type="button"
      class="icon-btn sm"
      data-act=${o.act}
      aria-label=${o.label}
      title=${o.label}
      aria-pressed=${o.pressed === undefined ? nothing : String(o.pressed)}
      aria-disabled=${o.off ? 'true' : nothing}
      @click=${() => !o.off && o.click()}
    >
      <ha-icon icon=${o.icon}></ha-icon>
    </button>`;
  }

  private _choose(target: PartTarget, name: string, note?: string): TemplateResult {
    const on = !!this._selected && keyOf(this._selected) === keyOf(target);
    return html`<button type="button" class="pp-name" data-act="select" aria-pressed=${String(on)} @click=${() => this.select(target)}>
      <span>${name}</span>${note ? html`<span class="pp-why">${note}</span>` : nothing}
    </button>`;
  }

  private _partRow(name: PartName): TemplateResult {
    const look = this._config.parts?.[name];
    const label = targetName({ kind: 'part', name });
    const undrawn = this._undrawn(name, this._config);
    const hidden = look?.hidden === true;
    return html`<li class="pp-row ${undrawn || hidden ? 'pp-muted' : ''}" data-row="part:${name}">
      ${this._choose({ kind: 'part', name }, label, undrawn?.why)}
      ${this.takes(name, 'hidden')
        ? this._button({ act: 'hide', label: t('design-studio.parts.hide', { name: label }), icon: hidden ? 'mdi:eye-off-outline' : 'mdi:eye-outline', pressed: hidden, click: () => this.writePart(name, { hidden: !hidden }) })
        : nothing}
      ${this._button({ act: 'reset', label: t('design-studio.parts.reset-part', { name: label }), icon: 'mdi:restore', off: !look, click: () => this.resetPart(name) })}
    </li>`;
  }

  resetPart(name: PartName): void {
    this.writePart(name, Object.fromEntries(Object.keys(this._config.parts?.[name] ?? {}).map((k) => [k, undefined])));
  }

  private _layerRow(layer: OwnLayer): TemplateResult {
    const id = layer.id!;
    const name = this.name(layer);
    const on = this._selected?.kind === 'layer' && this._selected.id === id;
    const hidden = layer.hidden === true;
    const locked = layer.locked === true;
    return html`<li class="pp-row ${hidden ? 'pp-muted' : ''}" data-row="layer:${id}">
      ${this._choose({ kind: 'layer', id }, name)}
      ${this._button({ act: 'hide', label: t('design-studio.parts.hide', { name }), icon: hidden ? 'mdi:eye-off-outline' : 'mdi:eye-outline', pressed: hidden, click: () => void this.writeLayer(id, { hidden: !hidden }) })}
      ${this._button({ act: 'lock', label: t('design-studio.parts.lock', { name }), icon: locked ? 'mdi:lock-outline' : 'mdi:lock-open-variant-outline', pressed: locked, click: () => void this.writeLayer(id, { locked: !locked }) })}
      ${on
        ? html`<div class="pp-actions">
            ${this._button({ act: 'up', label: t('design-studio.parts.up', { name }), icon: 'mdi:arrow-up', off: !moveLayer(this.layers, id, true), click: () => this._move(layer, true) })}
            ${this._button({ act: 'down', label: t('design-studio.parts.down', { name }), icon: 'mdi:arrow-down', off: !moveLayer(this.layers, id, false), click: () => this._move(layer, false) })}
            ${this._button({ act: 'copy', label: t('design-studio.parts.copy', { name }), icon: 'mdi:content-copy', off: !canCopy(this.layers, layer), click: () => void this._copy(layer) })}
            ${this._button({ act: 'rename', label: t('design-studio.parts.rename', { name }), icon: 'mdi:rename-outline', click: () => this.rename(layer) })}
            ${this._button({ act: 'delete', label: t('design-studio.parts.delete', { name }), icon: 'mdi:delete-outline', click: () => void this.focus(this.remove(layer)) })}
          </div>`
        : nothing}
    </li>`;
  }

  private _list(): TemplateResult {
    const layers = this._order();
    const group = (heading: string, list: OwnLayer[]): TemplateResult | typeof nothing =>
      list.length
        ? html`<h3 class="pp-group">${heading}</h3>
            <ul>${repeat(list, (l) => l.id, (l) => this._layerRow(l))}</ul>`
        : nothing;
    const full = !canAdd(this.layers);
    return html`
      <h2 class="pp-title">${t('design-studio.parts.parts-and-layers')}</h2>
      ${this._refusal && !this._selected ? html`<p class="pp-refusal" role="alert" data-role="refusal">${this._refusal}</p>` : nothing}
      ${group(t('design-studio.parts.over-control'), layers.filter((l) => !l.behind))}
      <h3 class="pp-group">${t('design-studio.parts.control')}</h3>
      <ul>${(PART_NAMES[this.type] as readonly PartName[]).map((n) => this._partRow(n))}</ul>
      ${group(t('design-studio.parts.behind'), layers.filter((l) => l.behind))}
      <div class="pp-add">
        ${LAYER_KINDS.map(
          (kind) => html`<button type="button" class="btn btn-secondary btn-sm" data-add=${kind} aria-disabled=${full ? 'true' : nothing} @click=${() => this.add(kind)}>${KIND_LABELS[kind]()}</button>`,
        )}
      </div>
      ${full ? html`<p class="help" data-role="layers-full">${t('design-studio.parts.layers-full', { max: MAX_LAYERS })}</p>` : nothing}
    `;
  }

  private _partFields(name: PartName): TemplateResult {
    const look = this._config.parts?.[name] ?? {};
    const groups = this._groups[name] ?? [];
    const undrawn = this._undrawn(name, this._config);
    const number = (key: keyof typeof PART_LIMITS, label: string, standard?: number, step?: number): TemplateResult | typeof nothing => {
      if (!this.takes(name, key)) return nothing;
      const [min, max] = PART_LIMITS[key];
      return numberField({ id: `pp-${key}`, label, min, max, step, standard, value: look[key], write: (v) => this.writePart(name, { [key]: v }) });
    };
    const colour = (key: 'color' | 'background' | 'border_color', label: string): TemplateResult =>
      colourField({ id: `pp-${key}`, label, value: look[key], entityColour: ENTITY_COLOUR, write: (v) => this.writePart(name, { [key]: v }) });
    // the size is shown as a percentage, so 100 is the size of its own
    const [low, high] = PART_LIMITS.scale;
    return html`
      ${undrawn
        ? html`<div class="pp-undrawn" data-role="undrawn">
            <p class="help">${undrawn.why}</p>
            ${undrawn.patch
              ? html`<button type="button" class="btn btn-secondary btn-sm" data-role="turn-on" @click=${() => this._turnOn(undrawn.patch!)}>${t('design-studio.parts.show-this-part')}</button>`
              : nothing}
          </div>`
        : nothing}
      <div class="two">
        ${number('x', t('design-studio.parts.move-x'), 0)} ${number('y', t('design-studio.parts.move-y'), 0)}
        ${this.takes(name, 'scale')
          ? numberField({ id: 'pp-scale', label: t('design-studio.parts.size'), min: low * 100, max: high * 100, standard: 100, value: look.scale === undefined ? undefined : Math.round(look.scale * 100), write: (v) => this.writePart(name, { scale: v === undefined ? undefined : v / 100 }) })
          : nothing}
        ${number('rotate', t('design-studio.parts.turn'), 0)} ${number('opacity', t('design-studio.parts.opacity'), 1, 0.05)}
      </div>
      ${colour('color', t('design-studio.parts.colour'))}
      ${groups.includes('background') ? colour('background', t('design-studio.parts.background')) : nothing}
      ${groups.includes('font')
        ? html`${fontField({ id: 'pp-font_family', label: t('design-studio.parts.font'), hass: this.host.hass, value: look.font_family, write: (font_family) => this.writePart(name, { font_family }) })}
            <div class="two">
              ${number('font_size', t('design-studio.parts.font-size'))} ${number('font_weight', t('design-studio.parts.font-weight'), undefined, 100)}
              ${number('letter_spacing', t('design-studio.parts.letter-spacing'), undefined, 0.5)}
            </div>`
        : nothing}
      ${groups.includes('frame')
        ? html`<div class="two">
              ${number('border_width', t('design-studio.parts.border-width'))} ${number('radius', t('design-studio.parts.radius'))}
              ${number('padding', t('design-studio.parts.padding'))}
            </div>
            ${colour('border_color', t('design-studio.parts.border-colour'))}`
        : nothing}
      ${selectField({
        id: 'pp-shadow',
        label: t('design-studio.parts.shadow'),
        value: look.shadow ?? '',
        options: [['', t('design-studio.parts.shadow-standard')] as const, ...PART_SHADOWS.map((s) => [s, SHADOW_LABELS[s]()] as const)],
        write: (v) => this.writePart(name, { shadow: v || undefined }),
      })}
      ${effectFields(this, name)}
    `;
  }

  private _turnOn(patch: Bag): void {
    this.host.change(patch);
    this.host.update();
  }

  private _settings(target: PartTarget): TemplateResult | typeof nothing {
    const layer = target.kind === 'layer' ? this.layer(target.id) : undefined;
    if (target.kind === 'layer' && !layer) return nothing;
    const name = layer ? this.name(layer) : targetName(target);
    return html`<section class="pp-settings" aria-label=${t('design-studio.parts.settings-of', { name })}>
      <h3>${name}</h3>
      ${this._refusal ? html`<p class="pp-refusal" role="alert" data-role="refusal">${this._refusal}</p>` : nothing}
      ${keyed(keyOf(target), layer ? this._fields.render(layer) : this._partFields((target as { name: PartName }).name))}
    </section>`;
  }

  /** The list, then the settings of what is selected or, with nothing selected, all others. */
  drawer(rest: () => TemplateResult): TemplateResult {
    const target = this._selected;
    return html`<div class="look pp">
        ${target
          ? html`<div><button type="button" class="btn btn-text btn-sm" data-role="all-settings" @click=${() => this._back()}><ha-icon icon="mdi:arrow-left" class="pp-mirror"></ha-icon>${t('design-studio.parts.all-settings')}</button></div>`
          : nothing}
        ${this._list()} ${target ? this._settings(target) : nothing}
      </div>
      ${target ? nothing : rest()}`;
  }

  /** Whether the pointer edits the preview or tries the control. */
  modeSwitch(): TemplateResult {
    return html`<div data-role="edit-mode">
      ${seg({
        role: 'radiogroup',
        label: t('design-studio.parts.pointer-on-preview'),
        items: [
          { value: 'edit', label: t('design-studio.parts.edit') },
          { value: 'try', label: t('design-studio.parts.try') },
        ],
        value: this.editing ? 'edit' : 'try',
        onChange: (v) => {
          this.editing = v === 'edit';
          this.host.update();
        },
      })}
    </div>`;
  }
}

export const partPanelStyles = css`
  .pp ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .pp-title,
  .pp-group,
  .pp-settings h3 {
    margin: 0;
    font-size: 13px;
  }
  .pp-group {
    color: var(--secondary-text-color);
    font-weight: 400;
  }
  .pp-row {
    -webkit-touch-callout: none;
    user-select: none;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
  }
  .pp-row .icon-btn {
    min-inline-size: 28px;
    min-block-size: 28px;
  }
  .pp-row [aria-disabled='true'] {
    opacity: 0.4;
  }
  .pp-name {
    flex: 1 1 0;
    min-inline-size: 0;
    min-block-size: 32px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 2px 8px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 13px;
    text-align: start;
    overflow-wrap: anywhere;
    cursor: pointer;
  }
  .pp-name[aria-pressed='true'] {
    border-color: var(--primary-color);
    font-weight: 600;
  }
  .pp-name:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 1px;
  }
  .pp-muted .pp-name,
  .pp-why {
    color: var(--secondary-text-color);
  }
  .pp-why {
    font-size: 11px;
    font-weight: 400;
  }
  .pp-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    flex-basis: 100%;
    gap: 2px;
  }
  .pp-add {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .pp-settings,
  .pp-when {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .pp-when {
    margin: 0;
    padding: 8px;
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    min-inline-size: 0;
  }
  .pp-remove {
    align-self: start;
    min-block-size: 32px;
  }
  @media (pointer: coarse) {
    .pp-when .btn,
    .pp-when .input {
      min-block-size: 44px;
    }
  }
  .pp-code {
    inline-size: 100%;
    font-family: monospace;
    resize: vertical;
  }
  .pp-file:focus-within {
    outline: 2px solid var(--primary-color);
  }
  .pp-refusal {
    margin: 0;
    color: var(--error-color, #db4437);
    font-size: 13px;
  }
  .pp-mirror:dir(rtl) {
    transform: scaleX(-1);
  }
`;
