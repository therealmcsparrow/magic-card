import { html, type TemplateResult } from 'lit';
import type { ButtonModuleConfig, GaugeModuleConfig } from '../../types';
import { DESIGN_LOOK_EDITOR_TAG } from '../../contracts/look-editor';
import { t } from '../i18n';
import { LookHost, type LookProps } from './look-host';

// The saved designs in the button and gauge editors: pick one, or save the look of this module.

type Config = ButtonModuleConfig | GaugeModuleConfig;

export class DesignLookHost extends LookHost<Config> {
  protected readonly tag = DESIGN_LOOK_EDITOR_TAG;

  protected texts(): { heading: string; loading: string; failed: string } {
    return {
      heading: t('card-editor.design-look-host.saved-looks'),
      loading: t('card-editor.design-look-host.loading-saved-looks'),
      failed: t('card-editor.design-look-host.could-not-load-the-saved-looks'),
    };
  }

  protected editor(p: LookProps<Config>): TemplateResult {
    return html`<mc-design-look-editor
      .config=${p.config}
      .hass=${this.hass}
      .template=${this.template}
      .undo=${p.undo}
      .onUndoChange=${p.onUndoChange}
      .onChange=${p.onChange}
    ></mc-design-look-editor>`;
  }
}

if (!customElements.get('mc-design-look-host')) customElements.define('mc-design-look-host', DesignLookHost);
