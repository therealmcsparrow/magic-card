import { html, type TemplateResult } from 'lit';
import { renderNumberField } from '../../utils/form-utils';
import type { SyncContext } from '../../utils/sync-path';
import { t } from '../i18n';

/** Fields of a number format that the editor can change. */
export interface NumberFormatFields {
  decimals?: number;
  min_digits?: number;
}

/**
 * Decimals and Minimum digits fields, side by side. A cleared field removes its key, so the
 * number falls back to automatic decimals and no zero padding.
 */
export function renderNumberFormatFields(
  c: NumberFormatFields,
  onChange: (patch: NumberFormatFields) => void,
  syncCtx?: SyncContext,
  opts?: { decimalsPlaceholder?: string },
): TemplateResult {
  const keep = (v: number): number | undefined => (Number.isFinite(v) ? v : undefined);
  return html`
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;">
    ${renderNumberField(
      t('card-editor.number-format.decimals'),
      c.decimals,
      (v) => onChange({ decimals: keep(v) }),
      { min: 0, max: 6, optional: true, placeholder: opts?.decimalsPlaceholder ?? t('card-editor.number-format.automatic') },
      'decimals',
      syncCtx,
    )}
    ${renderNumberField(
      t('card-editor.number-format.min-digits'),
      c.min_digits,
      (v) => onChange({ min_digits: keep(v) }),
      { min: 1, max: 10, optional: true, placeholder: t('card-editor.number-format.off') },
      'min_digits',
      syncCtx,
    )}
    </div>
    <p class="help">${t('card-editor.number-format.min-digits-help')}</p>
  `;
}
