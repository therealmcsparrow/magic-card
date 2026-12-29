import { html, nothing, type TemplateResult } from 'lit';
import type { SavedDesign, SavedDesignModule } from '../../contracts/mcu-library';
import { applySavedDesign, toSavedDesign } from '../../look-editor/designs/saved';
import type { Bag, DesignConfig, StudioHost, StudioPart, StudioPartFile } from '../plugin';
import { CardPreview, previewHass } from './card-preview';
import { PartPanel, partPanelStyles } from './part-panel';

// A module without settings of its own in the studio: its designs open, save and preview.

const TAG = 'mc-design-basic-preview';
class BasicPreview extends CardPreview {}

/** The made-up entity of the preview. */
export interface Sample {
  entity: string;
  state: { state: string; attributes: Record<string, unknown> };
}

class BasicPart implements StudioPart {
  readonly empty: DesignConfig;
  private readonly _panel: PartPanel;

  constructor(private readonly _host: StudioHost, private readonly _module: SavedDesignModule, private readonly _name: () => string, private readonly _sample?: Sample) {
    this.empty = { type: _module };
    this._panel = new PartPanel(_host, _module, () => undefined, {});
  }

  get name(): string {
    return this._name();
  }

  get about(): string {
    return '';
  }

  open(item: SavedDesign | undefined, dropped: string[]): DesignConfig {
    return this._panel.open(item ? applySavedDesign(this.empty, item, dropped) : this.empty);
  }

  stored(): void {
    // nothing is kept from the stored design
  }

  toInput(config: DesignConfig, name: string, dropped: string[]): ReturnType<typeof toSavedDesign> {
    return toSavedDesign(this._module, config, name, dropped);
  }

  reset(): void {
    this._panel.reset();
  }

  field(patch: Bag, config: DesignConfig): string {
    return this._panel.field(patch, config);
  }

  settingName(path: string): string {
    return this._panel.settingName(path) || path;
  }

  notices(): typeof nothing {
    return nothing;
  }

  switches(): typeof nothing {
    return nothing;
  }

  preview(): TemplateResult {
    const sample = this._sample;
    const module = { ...this._host.config, id: this._module, ...(sample ? { entity: sample.entity } : {}) };
    const hass = previewHass(this._host.hass, sample?.entity ?? 'sensor.magic_design', sample?.state ?? { state: '0', attributes: {} });
    return html`<mc-design-basic-preview .module=${module} .hass=${hass} .dark=${this._host.dark}></mc-design-basic-preview>`;
  }

  drawer(): TemplateResult {
    return html``;
  }

  get menu(): PartPanel['menu'] {
    return this._panel.menu;
  }
}

export function basicPart(module: SavedDesignModule, name: () => string, sample?: Sample): StudioPartFile {
  if (!customElements.get(TAG)) customElements.define(TAG, BasicPreview);
  return { create: (host) => new BasicPart(host, module, name, sample), styles: [partPanelStyles] };
}
