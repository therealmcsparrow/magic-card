import { html, nothing, type TemplateResult } from 'lit';
import { hasParts } from '../../contracts/parts.needs';
import { renderFieldHead, renderFieldHint } from '../../utils/form-utils';
import { t } from '../i18n';

/** Tells that a button, gauge or slider has moved parts or own layers, and removes them. The Design studio edits them. */
export function renderPartsField<T extends object>(config: T, onChange: (next: T) => void): TemplateResult | typeof nothing {
  if (!hasParts(config)) return nothing;
  const remove = () => {
    const next = { ...config } as T & { parts?: unknown; layers?: unknown };
    delete next.parts;
    delete next.layers;
    onChange(next);
  };
  return html`<div class="mc-field" data-role="own-parts">
    ${renderFieldHead(t('card-editor.parts-field.moved-parts-and-own-layers'))}
    ${renderFieldHint(t('card-editor.parts-field.change-them-in-the-design-studio'))}
    <div>
      <button type="button" class="btn btn-text btn-sm" aria-label=${t('card-editor.parts-field.remove-moved-parts-and-own-layers')} @click=${remove}>
        <ha-icon icon="mdi:delete-outline"></ha-icon>${t('card-editor.parts-field.remove')}
      </button>
    </div>
  </div>`;
}
