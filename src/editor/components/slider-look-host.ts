import { html, type TemplateResult } from 'lit';
import type { SliderModuleConfig } from '../../types';
import { SLIDER_LOOK_EDITOR_TAG } from '../../contracts/look-editor';
import { t } from '../i18n';
import { cardStateOf } from '../custom/bridge';
import { LookHost, type LookProps } from './look-host';

// The Look block of the slider editor.

export class SliderLookHost extends LookHost<SliderModuleConfig> {
  protected readonly tag = SLIDER_LOOK_EDITOR_TAG;

  protected texts(): { heading: string; loading: string; failed: string } {
    return {
      heading: t('card-editor.slider-look-host.look'),
      loading: t('card-editor.slider-look-host.loading-slider-looks'),
      failed: t("card-editor.slider-look-host.couldn-t-load-the-slider-looks"),
    };
  }

  /**
   * This slider in the linked template, when the card merges the two: not inside a layout (it has no `template` here),
   * nor in a column whose whole module list is the card's own.
   */
  private _templateModule(): SliderModuleConfig | undefined {
    const id = this.config?.id;
    const card = this.template && id ? cardStateOf(this) : undefined;
    const own = card?.getConfig().rows?.some((r) => r.columns?.some((c) => c.not_synced?.includes('modules') && c.modules?.some((m) => m.id === id)));
    if (own) return undefined;
    for (const row of card?.getState().templateConfig?.rows ?? [])
      for (const col of row.columns ?? [])
        for (const m of col.modules ?? []) if (m.id === id && m.type === 'slider') return m as SliderModuleConfig;
    return undefined;
  }

  protected editor(p: LookProps<SliderModuleConfig>): TemplateResult {
    return html`<mc-slider-look-editor
      .config=${p.config}
      .hass=${this.hass}
      .template=${this.template}
      .templateModule=${this._templateModule()}
      .entity=${this.entity}
      .open=${p.open}
      .onToggle=${p.onToggle}
      .undo=${p.undo}
      .onUndoChange=${p.onUndoChange}
      .onChange=${p.onChange}
    ></mc-slider-look-editor>`;
  }
}

// guarded: a second copy of the bundle (or a hot reload) must not throw on a double define
if (!customElements.get('mc-slider-look-host')) customElements.define('mc-slider-look-host', SliderLookHost);
