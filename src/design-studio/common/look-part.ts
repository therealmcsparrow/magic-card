import { html, nothing, type TemplateResult } from 'lit';
import { DESIGN_VALUE_KEYS, type SavedDesign } from '../../contracts/mcu-library';
import type { PartsModule } from '../../contracts/parts';
import { applySavedDesign, toSavedDesign } from '../../look-editor/designs/saved';
import { lookListStyles } from '../../look-editor/slider/look-list';
import type { DesignConfig as ModuleDesign } from '../../types';
import { switchRow } from '../../ui-kit/templates/field';
import { t } from '../i18n';
import { isContinuous, type Bag, type DesignConfig, type StudioHost, type StudioPart, type StudioPartFile } from '../plugin';
import { CardPreview } from './card-preview';
import { designField, designFields, PartSections, type PartPreset } from './fields';
import { selectField } from './layer-panel';
import { PartPanel, partPanelStyles, type PartGroups, type Undrawn } from './part-panel';

// A module that is drawn from a few settings: its fields, starting designs and preview in the studio.

/** The module's preview element: the card with parts and layers that can be picked. */
export function definePreview(tag: string, type: PartsModule): void {
  if (customElements.get(tag)) return;
  customElements.define(
    tag,
    class extends CardPreview {
      constructor() {
        super();
        this.selectable(type);
      }
    },
  );
}

type LookModule = 'clock' | 'weather' | 'forecast' | 'bar' | 'graphs' | 'separator' | 'light';

export abstract class LookPart implements StudioPart {
  readonly empty: DesignConfig;
  protected readonly panel: PartPanel;
  private readonly _sections: PartSections;
  private readonly _keys: readonly string[];

  constructor(protected readonly host: StudioHost, private readonly _module: LookModule, groups: PartGroups) {
    this.empty = { type: _module };
    this._keys = DESIGN_VALUE_KEYS[_module].filter((k) => k !== 'design' && k !== 'parts' && k !== 'layers');
    this._sections = new PartSections(host, this.empty, { content: this._keys, design: ['design'] }, ['content']);
    this.panel = new PartPanel(host, _module, (name, config) => this.undrawn(name, config), groups);
  }

  abstract readonly name: string;
  /** The sentence under the preview. */
  protected abstract readonly sentence: string;
  protected abstract readonly heading: string;
  protected abstract presets(): PartPreset[];
  /** The fields of the module's own settings. */
  protected abstract fields(): TemplateResult;
  protected abstract settingWords(): Record<string, string>;
  /** The preview element and the test values under it. */
  abstract preview(): TemplateResult;

  protected undrawn(_name: string, _config: Bag): Undrawn | undefined {
    return undefined;
  }

  /** The settings as shown, a drag that goes on included. */
  protected get config(): Bag {
    return this.panel.config() as Bag;
  }

  get about(): string {
    return this.panel.about(this.sentence);
  }

  open(item: SavedDesign | undefined, dropped: string[]): DesignConfig {
    return this.panel.open(item ? applySavedDesign(this.empty, item, dropped) : this.empty);
  }

  stored(): void {
    // nothing is kept from the stored design
  }

  toInput(config: DesignConfig, name: string, dropped: string[]): ReturnType<typeof toSavedDesign> {
    return toSavedDesign(this._module, config, name, dropped);
  }

  reset(): void {
    this.panel.reset();
  }

  field(patch: Bag, config: DesignConfig): string {
    const keys = Object.keys(patch);
    const [key] = keys;
    if (keys.length !== 1) return '';
    if (key === 'parts' || key === 'layers') return this.panel.field(patch, config);
    if (key === 'design') return designField(config.design, patch.design);
    return isContinuous(key, patch[key]) ? key : '';
  }

  settingName(path: string): string {
    const part = this.panel.settingName(path);
    if (part) return part;
    if (path.startsWith('design')) return t('design-studio.common.design-setting', { name: path.replace(/^design\.?/, '').replace(/_/g, ' ') });
    return this.settingWords()[path] ?? path;
  }

  notices(): typeof nothing {
    return nothing;
  }

  switches(): TemplateResult {
    return this.panel.modeSwitch();
  }

  get menu(): PartPanel['menu'] {
    return this.panel.menu;
  }

  drawer(): TemplateResult {
    return this.panel.drawer(() => {
      const s = this._sections;
      const all = !this.host.modifiedOnly;
      return html`<div class="look">
        ${all ? html`${s.presets(this.presets(), DESIGN_VALUE_KEYS[this._module], ['design'])} ${s.startEmpty()}` : nothing}
        ${s.shows('content') ? s.fold({ name: 'content', heading: this.heading, body: () => this.fields() }) : nothing}
        ${s.shows('design')
          ? s.fold({
              name: 'design',
              heading: t('design-studio.common.design'),
              body: () => designFields({ hass: this.host.hass, design: this.config.design as ModuleDesign | undefined, entity: '', moduleType: this._module, write: (design) => this.host.change({ design }) }),
            })
          : nothing}
        ${!all && !this.panel.used && !s.shows('content') && !s.shows('design') ? s.noneModified() : nothing}
      </div>`;
    });
  }

  /** `standard` is what counts without a value; choosing it removes the setting. */
  protected toggle(key: string, label: string, standard: boolean): TemplateResult {
    const on = (this.config[key] as boolean | undefined) ?? standard;
    return switchRow({ id: `dm-${key}`, label, checked: on, onChange: (v) => this.host.change({ [key]: v === standard ? undefined : v }) });
  }

  protected choice(key: string, label: string, standard: string, options: readonly (readonly [string, string])[]): TemplateResult {
    const value = String(this.config[key] ?? standard);
    // a value of the user's own stays in the list
    const list = options.some(([v]) => v === value) ? options : [...options, [value, value] as const];
    return selectField({ id: `dm-${key}`, label, value, options: list, write: (v) => this.host.change({ [key]: v === standard ? undefined : v }) });
  }

  /** A test value of the preview: it is not part of the design. */
  protected testSelect(id: string, label: string, value: string, options: readonly (readonly [string, string])[], write: (v: string) => void): TemplateResult {
    return selectField({ id, label, value, options, write: (v) => this._test(() => write(v)) });
  }

  protected testSwitch(id: string, label: string, checked: boolean, write: (v: boolean) => void): TemplateResult {
    return switchRow({ id, label, checked, onChange: (v) => this._test(() => write(v)) });
  }

  private _test(write: () => void): void {
    write();
    this.host.update();
  }
}

export const lookPartFile = (create: (host: StudioHost) => StudioPart): StudioPartFile => ({ create, styles: [lookListStyles, partPanelStyles] });
