import { css, html, nothing, type TemplateResult } from 'lit';
import { BUTTON_VALUE_KEYS, type SavedDesign } from '../../contracts/mcu-library';
import { applySavedDesign, toSavedDesign } from '../../look-editor/designs/saved';
import { BUTTON_STATE_NAMES, MAX_LABEL_CHARS } from '../../look-editor/designs/values';
import { lookListStyles } from '../../look-editor/slider/look-list';
import type { ButtonFeedback, ButtonModuleConfig, ButtonOptions, ButtonState, ButtonStateLook, DesignConfig as ModuleDesign, HomeAssistant } from '../../types';
import { seg } from '../../ui-kit/templates/choice';
import { field, switchRow } from '../../ui-kit/templates/field';
import { shownValue } from '../../ui-kit/templates/shown-value';
import { cssLengths } from '../../utils/safe-css';
import { t as look } from '../../look-editor/i18n';
import { previewHass } from '../common/card-preview';
import { selectField } from '../common/layer-panel';
import { PartPanel, partPanelStyles, type Undrawn, type PartGroups, BOX, SURFACE } from '../common/part-panel';
import { colourField, designField, designFields, iconField, numberField, PartSections } from '../common/fields';
import { t } from '../i18n';
import type { PartName } from '../../contracts/parts';
import { isContinuous, type Bag, type DesignConfig, type StudioHost, type StudioPart } from '../plugin';
import { buttonPresets } from './presets';
import { BUTTON_ENTITY, BUTTON_PREVIEW_TAG, ButtonPreview } from './preview';

// The button in the design studio, on a light that does not exist: all its states side by side, and one to try.

if (!customElements.get(BUTTON_PREVIEW_TAG)) customElements.define(BUTTON_PREVIEW_TAG, ButtonPreview);

const EMPTY: DesignConfig = { type: 'button' };
const KEYS = {
  look: ['button_style', 'icon', 'icon_color', 'use_entity_color', 'show_state', 'button_options'],
  design: ['design'],
  feedback: ['feedback'],
};
/** The keys of the design that place the icon and the text, and their names. */
const LAYOUT = {
  icon_position: () => t('design-studio.button.icon-position'),
  content_align: () => t('design-studio.button.alignment'),
  content_vertical_align: () => t('design-studio.button.vertical-alignment'),
  icon_gap: () => t('design-studio.button.icon-gap'),
  icon_size: () => t('design-studio.button.icon-size'),
} as const;
type LayoutKey = keyof typeof LAYOUT;
/** The states shown next to each other; hover is the `hover` of the design. */
const VIEWS = ['off', 'on', 'unavailable', 'hover', 'pressed', 'busy', 'done', 'failed'] as const;
type View = (typeof VIEWS)[number];
type Outcome = 'works' | 'fails' | 'silent';

const RESULTS: readonly string[] = ['busy', 'done', 'failed'];
const WAIT = { min: 1, max: 60, standard: 10 };
const SHOW = { min: 0.5, max: 10, standard: 2 };
/** How long the made-up light takes to answer, in ms: less than the shortest wait. */
const ANSWER = 800;

type Config = ButtonModuleConfig;
type Style = NonNullable<Config['button_style']>;

const size = (o: object | undefined): number => Object.keys(o ?? {}).length;
/** The object without empty values; undefined when nothing is left. */
function filled<T extends object>(o: T): T | undefined {
  const next = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''));
  return size(next) ? (next as T) : undefined;
}

/** The one setting that is typed or dragged in two versions of the looks per state, as a name for the history. */
function statesField(before: Config['states'], after: Config['states']): string {
  const changed = BUTTON_STATE_NAMES.filter((s) => JSON.stringify(before?.[s]) !== JSON.stringify(after?.[s]));
  const [state] = changed;
  if (changed.length !== 1) return '';
  const a = (before?.[state] ?? {}) as Bag;
  const b = (after?.[state] ?? {}) as Bag;
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  const [key] = keys;
  if (keys.length !== 1) return '';
  const name = key === 'design' ? designField(a.design, b.design) : key === 'label' || isContinuous(key, b[key]) ? key : '';
  return name && `states.${state}.${name}`;
}

const GROUPS: PartGroups = { icon: BOX, label: BOX, state: BOX, background: SURFACE };

/** The parts that the style and switches of a button leave out. */
function undrawn(name: PartName, c: Bag): Undrawn | undefined {
  if (name === 'icon') return undefined;
  if (c.button_style === 'icon-only') return { why: t('design-studio.parts.no-text-in-icon-only'), patch: { button_style: undefined } };
  return name === 'state' && c.show_state !== true ? { why: t('design-studio.parts.state-is-off'), patch: { show_state: true } } : undefined;
}

class ButtonPart implements StudioPart {
  readonly empty = EMPTY;
  /** What the settings are for: the whole button, or one state. */
  private _view: View | 'all' = 'all';
  private _on = false;
  private _outcome: Outcome = 'works';
  private readonly _sections: PartSections;
  private readonly _panel: PartPanel;
  /** The made-up homes, kept so that a change elsewhere in the house does not draw every button again. */
  private _homes = new Map<string, HomeAssistant>();
  private _homesFor: unknown[] = [];

  constructor(private readonly _host: StudioHost) {
    this._sections = new PartSections(_host, EMPTY, KEYS, ['look', 'state', 'feedback']);
    this._panel = new PartPanel(_host, 'button', undrawn, GROUPS);
  }

  private get _config(): Config {
    return this._panel.config() as unknown as Config;
  }

  get name(): string {
    return t('design-studio.button.name');
  }

  get about(): string {
    return this._panel.about(t('design-studio.button.about-the-preview'));
  }

  open(item: SavedDesign | undefined, dropped: string[]): DesignConfig {
    this._view = 'all';
    return this._panel.open(item ? applySavedDesign(EMPTY, item, dropped) : EMPTY);
  }

  stored(): void {
    // nothing is kept from the stored design
  }

  toInput(config: DesignConfig, name: string, dropped: string[]): ReturnType<typeof toSavedDesign> {
    return toSavedDesign('button', config, name, dropped);
  }

  reset(): void {
    this._panel.reset();
  }

  field(patch: Bag, config: DesignConfig): string {
    const keys = Object.keys(patch);
    const [key] = keys;
    if (keys.length !== 1) return '';
    if (key === 'parts' || key === 'layers') return this._panel.field(patch, config);
    if (key === 'design') return designField(config.design, patch.design);
    if (key === 'states') return statesField(config.states as Config['states'], patch.states as Config['states']);
    return isContinuous(key, patch[key]) ? key : '';
  }

  settingName(path: string): string {
    const part = this._panel.settingName(path);
    if (part) return part;
    const [, state, rest] = /^states\.(\w+)\.?(.*)$/.exec(path) ?? [];
    if (state) {
      const name = this._stateName(state as View);
      return rest ? t('design-studio.button.setting-of-state', { state: name, setting: this.settingName(rest) }) : name;
    }
    if (path === 'icon') return t('design-studio.button.icon');
    if (path === 'icon_color') return t('design-studio.button.icon-colour');
    if (path === 'label') return t('design-studio.button.label');
    if (path === 'button_options.press') return t('design-studio.button.press');
    if (path.startsWith('button_options')) return t('design-studio.button.second-line');
    const placed = /^design\.(\w+)$/.exec(path)?.[1];
    if (placed && Object.prototype.hasOwnProperty.call(LAYOUT, placed)) return LAYOUT[placed as LayoutKey]();
    return path.startsWith('design') ? t('design-studio.common.design-setting', { name: path.replace(/^design\.?/, '').replace(/_/g, ' ') }) : path;
  }

  private _stateName(view: View | 'all'): string {
    switch (view) {
      case 'all':
        return t('design-studio.button.all-states');
      case 'off':
        return t('design-studio.button.off');
      case 'on':
        return t('design-studio.button.on');
      case 'unavailable':
        return t('design-studio.common.unavailable');
      case 'hover':
        return t('design-studio.button.hover');
      case 'pressed':
        return t('design-studio.button.pressed');
      case 'busy':
        return t('design-studio.button.busy');
      case 'done':
        return t('design-studio.button.done');
      case 'failed':
        return t('design-studio.button.failed');
      default:
        return view;
    }
  }

  notices(): typeof nothing {
    return nothing;
  }

  switches(): TemplateResult {
    return this._panel.modeSwitch();
  }

  private _hass(state: string, tried = false): HomeAssistant {
    const { language, locale } = (this._host.hass ?? {}) as { language?: string; locale?: unknown };
    if (this._homesFor[0] !== language || this._homesFor[1] !== locale) {
      this._homes.clear();
      this._homesFor = [language, locale];
    }
    const key = `${state} ${tried}`;
    let home = this._homes.get(key);
    if (!home) {
      home = previewHass(this._host.hass, BUTTON_ENTITY, { state, attributes: { friendly_name: t('design-studio.button.sample-label') } }, tried ? () => this._answer() : undefined);
      this._homes.set(key, home);
    }
    return home;
  }

  /** The button on a card; `extra` goes over the design's own settings. */
  private _module(extra: Partial<Config>): Record<string, unknown> {
    return { ...this._config, id: 'button', label: t('design-studio.button.sample-label'), icon: this._config.icon ?? 'mdi:lightbulb', entity: BUTTON_ENTITY, ...extra } as unknown as Record<string, unknown>;
  }

  /** What the made-up light does with a tap. Nothing leaves this page. */
  private _answer(): Promise<void> {
    if (this._outcome === 'silent') return new Promise(() => undefined);
    return new Promise((ok, no) => {
      window.setTimeout(() => {
        if (this._outcome === 'fails') return no(new Error(t('design-studio.button.failed')));
        this._on = !this._on;
        this._host.update();
        ok();
      }, ANSWER);
    });
  }

  private _tile(view: View): TemplateResult {
    const c = this._config;
    const { hover, ...design } = c.design ?? {};
    const name = this._stateName(view);
    const changed = view === 'hover' ? size(hover) : size(c.states?.[view]);
    const module = this._module({
      // every state is drawn, also when the results of a tap are off
      feedback: { ...c.feedback, enabled: true },
      states: c.states ?? {},
      design: view === 'hover' ? { ...design, ...hover } : c.design,
      actions: { tap_action: { action: 'none' }, hold_action: { action: 'none' }, double_tap_action: { action: 'none' } },
    });
    return html`<div class="state" data-state=${view} ?data-current=${this._view === view}>
      <mc-design-button-preview
        inert
        .module=${module}
        .hass=${this._hass(view === 'on' || view === 'unavailable' ? view : 'off')}
        .buttonState=${(view === 'hover' ? 'off' : view) as ButtonState}
        .dark=${this._host.dark}
      ></mc-design-button-preview>
      <button type="button" aria-pressed=${String(this._view === view)} @click=${() => this._show(this._view === view ? 'all' : view)}>
        ${name}${changed ? html`<span class="own">${t('design-studio.button.own-look')}</span>` : nothing}
      </button>
    </div>`;
  }

  private _show(view: View | 'all'): void {
    this._view = view;
    this._panel.select(undefined);
    this._host.say(t('design-studio.button.settings-for', { state: this._stateName(view) }));
    this._host.update();
  }

  preview(): TemplateResult {
    const outcome = this._outcome;
    return html`<div class="look try" data-role="try">
        <mc-design-button-preview
          .edit=${this._panel.editing}
          .selected=${this._panel.selected}
          @mc-part-select=${this._panel.onSelect}
          @mc-part-edit=${this._panel.onEdit}
          .module=${this._module({ actions: { tap_action: { action: 'toggle' }, hold_action: { action: 'none' }, double_tap_action: { action: 'none' } } })}
          .hass=${this._hass(this._on ? 'on' : 'off', true)}
          .dark=${this._host.dark}
        ></mc-design-button-preview>
        ${this._panel.editing
          ? nothing
          : html`${seg<Outcome>({
              role: 'radiogroup',
              label: t('design-studio.button.what-happens'),
              full: true,
              items: [
                { value: 'works', label: t('design-studio.button.it-works') },
                { value: 'fails', label: t('design-studio.button.it-fails') },
                { value: 'silent', label: t('design-studio.button.no-answer') },
              ],
              value: outcome,
              onChange: (v) => {
                this._outcome = v;
                this._host.update();
              },
            })}${this._config.feedback?.enabled ? nothing : html`<p class="help">${t('design-studio.button.try-it-without-results')}</p>`}`}
      </div>
      <div class="states" role="group" aria-label=${t('design-studio.button.all-states')}>${VIEWS.map((v) => this._tile(v))}</div>`;
  }

  private _switch(key: 'use_entity_color' | 'show_state', label: string, help?: string): TemplateResult {
    return switchRow({ id: `db-${key}`, label, help, checked: this._config[key] === true, onChange: (v) => this._host.change({ [key]: v || undefined }) });
  }

  private _option(patch: Partial<ButtonOptions>): void {
    const next = Object.fromEntries(Object.entries({ ...this._config.button_options, ...patch }).filter(([, v]) => v !== undefined));
    this._host.change({ button_options: Object.keys(next).length ? next : undefined });
  }

  private _words(key: 'second_text' | 'second_attribute', label: string, help: string): TemplateResult {
    const id = `db-${key}`;
    return field({
      id,
      label,
      help,
      control: html`<input id=${id} class="input" type="text" maxlength=${MAX_LABEL_CHARS} aria-describedby=${`${id}-help`}
        .value=${this._config.button_options?.[key] ?? ''} @change=${(e: Event) => this._option({ [key]: (e.target as HTMLInputElement).value.trim() || undefined })} />`,
    });
  }

  private _options(): TemplateResult {
    const o = this._config.button_options ?? {};
    return html`
      ${selectField({
        id: 'db-press',
        label: t('design-studio.button.press'),
        value: o.press ?? '',
        options: [
          ['', t('design-studio.button.press-none')],
          ['shrink', t('design-studio.button.press-shrink')],
          ['sink', t('design-studio.button.press-sink')],
          ['glow', t('design-studio.button.press-glow')],
        ],
        write: (v) => this._option({ press: (v || undefined) as ButtonOptions['press'] }),
      })}
      ${this._config.button_style === 'icon-only'
        ? nothing
        : html`${switchRow({ id: 'db-second-line', label: t('design-studio.button.second-line'), help: t('design-studio.button.second-line-help'), checked: o.second_line === true, onChange: (v) => this._option({ second_line: v || undefined }) })}
          ${o.second_line
            ? html`${this._words('second_text', t('design-studio.button.second-text'), t('design-studio.button.second-text-help'))}
                ${this._words('second_attribute', t('design-studio.button.second-attribute'), t('design-studio.button.second-attribute-help'))}`
            : nothing}`}
    `;
  }

  private _place(key: LayoutKey, value: string | undefined): void {
    this._host.change({ design: filled({ ...this._config.design, [key]: value }) });
  }

  /** One layout setting, with its own way back to the standard. */
  private _placed(key: LayoutKey, control: (id: string, value: string) => TemplateResult, help?: string): TemplateResult {
    const id = `db-${key.replace(/_/g, '-')}`;
    const value = this._config.design?.[key];
    const label = LAYOUT[key]();
    return field({
      id,
      label,
      help,
      onReset: value === undefined ? undefined : () => this._place(key, undefined),
      resetLabel: look('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() }),
      control: control(id, value ?? ''),
    });
  }

  private _word(key: LayoutKey, options: [string, string][]): TemplateResult {
    return this._placed(key, (id, value) => html`<select id=${id} class="input" .value=${value} @change=${(e: Event) => this._place(key, (e.target as HTMLSelectElement).value || undefined)}>
      ${[['', t('design-studio.button.standard')], ...options].map(([v, label]) => html`<option value=${v} ?selected=${v === value}>${label}</option>`)}
    </select>`);
  }

  /** A CSS length; a number counts as px, anything else is not taken. */
  private _size(key: 'icon_gap' | 'icon_size'): TemplateResult {
    const help = t('design-studio.button.size-help');
    return this._placed(
      key,
      (id, value) => html`<input id=${id} class="input" type="text" aria-describedby=${`${id}-help`} .value=${shownValue(value)}
        @change=${(e: Event) => {
          const input = e.target as HTMLInputElement;
          const typed = input.value.trim();
          const length = cssLengths(typed, 1);
          if (typed && (!length || length.includes('%'))) input.value = value;
          else this._place(key, length);
        }} />`,
      help,
    );
  }

  private _layout(): TemplateResult {
    const text = this._config.button_style !== 'icon-only';
    return html`
      ${text
        ? this._word('icon_position', [
            ['left', t('design-studio.button.icon-before')],
            ['right', t('design-studio.button.icon-after')],
            ['above', t('design-studio.button.icon-above')],
            ['below', t('design-studio.button.icon-below')],
          ])
        : nothing}
      ${this._word('content_align', [
        ['start', t('design-studio.button.align-start')],
        ['center', t('design-studio.button.align-centre')],
        ['end', t('design-studio.button.align-end')],
      ])}
      ${this._word('content_vertical_align', [
        ['start', t('design-studio.button.align-top')],
        ['center', t('design-studio.button.align-centre')],
        ['end', t('design-studio.button.align-bottom')],
      ])}
      ${text ? this._size('icon_gap') : nothing}
      ${this._size('icon_size')}
    `;
  }

  private _writeState(state: ButtonState, patch: Partial<ButtonStateLook>): void {
    const c = this._config;
    this._host.change({ states: filled({ ...c.states, [state]: filled({ ...c.states?.[state], ...patch }) }) });
  }

  private _feedback(patch: Partial<ButtonFeedback>): void {
    this._host.change({ feedback: filled({ ...this._config.feedback, ...patch }) });
  }

  private _stateSettings(state: ButtonState): TemplateResult {
    const c = this._config;
    const look = c.states?.[state] ?? {};
    const label = t('design-studio.button.label');
    return html`
      ${RESULTS.includes(state) && !c.feedback?.enabled ? html`<p class="help" data-role="results-off">${t('design-studio.button.results-are-off')}</p>` : nothing}
      ${c.button_style === 'icon-only'
        ? nothing
        : field({
            id: `db-${state}-label`,
            label,
            help: t('design-studio.button.label-help'),
            control: html`<input
              id=${`db-${state}-label`}
              class="input"
              type="text"
              maxlength=${MAX_LABEL_CHARS}
              aria-describedby=${`db-${state}-label-help`}
              .value=${shownValue(look.label ?? '')}
              @change=${(e: Event) => this._writeState(state, { label: (e.target as HTMLInputElement).value.trim() || undefined })}
            />`,
          })}
      ${iconField({ id: `db-${state}-icon`, label: t('design-studio.button.icon'), hass: this._host.hass, value: look.icon, write: (icon) => this._writeState(state, { icon }) })}
      ${colourField({ id: `db-${state}-icon-color`, label: t('design-studio.button.icon-colour'), value: look.icon_color, write: (icon_color) => this._writeState(state, { icon_color }) })}
      ${designFields({ hass: this._hass('off'), design: look.design, entity: BUTTON_ENTITY, moduleType: 'button', variant: c.button_style, write: (design) => this._writeState(state, { design }) })}
    `;
  }

  /** The settings of the chosen state, and the way back to the whole button. */
  private _state(view: View): TemplateResult {
    const c = this._config;
    const s = this._sections;
    const name = this._stateName(view);
    const own = view === 'hover' ? size(c.design?.hover) : size(c.states?.[view]);
    const design = (d: ModuleDesign | undefined): void => this._host.change({ design: d });
    return html`<div class="state-head">
        <button type="button" class="btn btn-text btn-sm" data-role="all-states" @click=${() => this._show('all')}>
          <ha-icon icon="mdi:arrow-left" class="mirror"></ha-icon>${t('design-studio.button.all-states')}
        </button>
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          data-role="reset-state"
          aria-disabled=${own ? nothing : 'true'}
          @click=${() => {
            if (!own) return;
            if (view === 'hover') design(filled({ ...c.design, hover: undefined }) as ModuleDesign | undefined);
            else this._host.change({ states: filled({ ...c.states, [view]: undefined }) });
          }}
        >
          ${t('design-studio.button.reset-state')}
        </button>
      </div>
      ${this._host.modifiedOnly && !own
        ? s.noneModified()
        : s.fold({
            name: 'state',
            heading: name,
            body: () =>
              view === 'hover'
                ? designFields({ hass: this._hass('off'), design: c.design, entity: BUTTON_ENTITY, moduleType: 'button', variant: c.button_style, hoverOnly: true, write: design })
                : this._stateSettings(view),
          })}`;
  }

  get menu(): PartPanel['menu'] {
    return this._panel.menu;
  }

  drawer(): TemplateResult {
    return this._panel.drawer(() => this._settings());
  }

  private _settings(): TemplateResult {
    const c = this._config;
    const s = this._sections;
    if (this._view !== 'all') return html`<div class="look" data-view=${this._view}>${this._state(this._view)}</div>`;
    const all = !this._host.modifiedOnly;
    const f = c.feedback ?? {};
    const placed = Object.keys(LAYOUT).some((key) => c.design?.[key as LayoutKey] !== undefined);
    return html`<div class="look" data-view="all">
      ${all ? html`${s.presets(buttonPresets(), BUTTON_VALUE_KEYS, ['icon'])} ${s.startEmpty()}` : nothing}
      <p class="help">${t('design-studio.button.pick-a-state')}</p>
      ${s.shows('look')
        ? s.fold({
            name: 'look',
            heading: t('design-studio.button.all-states'),
            body: () => html`
              <div class="field" data-field="button_style">
                <div class="field-head"><span class="label">${t('design-studio.button.style')}</span></div>
                ${seg<Style>({
                  role: 'radiogroup',
                  label: t('design-studio.button.style'),
                  full: true,
                  items: [
                    { value: 'default', label: t('design-studio.button.filled') },
                    { value: 'outline', label: t('design-studio.button.outline') },
                    { value: 'flat', label: t('design-studio.button.flat') },
                    { value: 'icon-only', label: t('design-studio.button.icon-only') },
                  ],
                  value: c.button_style ?? 'default',
                  onChange: (v) => this._host.change({ button_style: v === 'default' ? undefined : v }),
                })}
              </div>
              ${iconField({ id: 'db-icon', label: t('design-studio.button.icon'), hass: this._host.hass, value: c.icon, write: (icon) => this._host.change({ icon }) })}
              ${this._switch('use_entity_color', t('design-studio.button.icon-follows-entity'))}
              ${c.use_entity_color ? nothing : colourField({ id: 'db-icon-color', label: t('design-studio.button.icon-colour'), value: c.icon_color, write: (icon_color) => this._host.change({ icon_color }) })}
              ${c.button_style === 'icon-only' ? nothing : this._switch('show_state', t('design-studio.button.show-state'))}
              ${this._options()}
            `,
          })
        : nothing}
      ${all || placed ? s.fold({ name: 'layout', heading: t('design-studio.button.layout'), body: () => this._layout() }) : nothing}
      ${s.shows('design')
        ? s.fold({
            name: 'design',
            heading: t('design-studio.common.design'),
            body: () => designFields({ hass: this._hass('off'), design: c.design, entity: BUTTON_ENTITY, moduleType: 'button', variant: c.button_style, write: (design) => this._host.change({ design }) }),
          })
        : nothing}
      ${s.shows('feedback')
        ? s.fold({
            name: 'feedback',
            heading: t('design-studio.button.after-a-tap'),
            body: () => html`
              ${switchRow({
                id: 'db-feedback',
                label: t('design-studio.button.show-results'),
                help: t('design-studio.button.show-results-help'),
                checked: f.enabled === true,
                onChange: (v) => this._feedback({ enabled: v || undefined }),
              })}
              ${f.enabled
                ? html`<div class="two">
                    ${numberField({ id: 'db-wait', label: t('design-studio.button.wait'), help: t('design-studio.button.wait-help'), ...WAIT, value: f.wait, write: (wait) => this._feedback({ wait }) })}
                    ${numberField({ id: 'db-show', label: t('design-studio.button.show-for'), help: t('design-studio.button.show-for-help'), ...SHOW, step: 0.5, value: f.show, write: (show) => this._feedback({ show }) })}
                  </div>`
                : nothing}
            `,
          })
        : nothing}
      ${!all && !this._panel.used && !Object.keys(KEYS).some((name) => s.shows(name)) ? s.noneModified() : nothing}
    </div>`;
  }
}

export const styles = [
  lookListStyles,
  partPanelStyles,
  css`
    .states {
      inline-size: 100%;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(180px, 45%), 1fr));
      gap: 12px;
    }
    .state {
      position: relative;
      min-inline-size: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 4px;
      padding: 8px;
      border: 1px solid var(--divider-color);
      border-radius: 12px;
    }
    .state[data-current] {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 1px var(--primary-color);
    }
    .state > button {
      min-block-size: 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 0 4px;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 13px;
      text-align: start;
      cursor: pointer;
    }
    .state > button::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 12px;
    }
    .state > button:focus-visible {
      outline: none;
    }
    .state > button:focus-visible::after {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .own {
      font-size: 11px;
      color: var(--secondary-text-color);
    }
    .try {
      /* handles that reach past the preview stay above the states below it */
      position: relative;
      z-index: 1;
      inline-size: 100%;
      max-inline-size: 420px;
    }
    .state-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .mirror:dir(rtl) {
      transform: scaleX(-1);
    }
  `,
];
export const create = (host: StudioHost): StudioPart => new ButtonPart(host);

declare global {
  interface HTMLElementTagNameMap {
    'mc-design-button-preview': ButtonPreview;
  }
}
