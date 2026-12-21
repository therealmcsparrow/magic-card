import { html, TemplateResult } from 'lit';
import { currentRenderContext } from '../services/render-context';
import { hasJinja, templateResultToString } from '../services/template-controller';
import { templateVars } from './entity-scope';
import { t } from '../card/i18n';

/** The text to show, or the template error; Jinja is rendered by the card's subscription. */
function resolve(raw: unknown, entity?: string): { text: string } | { error: string } {
  if (typeof raw === 'number') return { text: String(raw) };
  if (typeof raw !== 'string' || !raw) return { text: '' };
  const ctx = currentRenderContext();
  if (!ctx || !hasJinja(raw)) return { text: raw };
  const result = ctx.template(raw, templateVars(raw, entity ?? ctx.entity, ctx.cardEntity));
  switch (result.status) {
    case 'ok': return { text: templateResultToString(result.result) };
    case 'pending': return { text: '' };
    case 'error': return { error: result.error };
    default: return { text: raw };
  }
}

/** Plain-string form of a possibly templated text; a template error gives ''. */
export function displayString(raw: unknown, entity?: string): string {
  const r = resolve(raw, entity);
  return 'text' in r ? r.text : '';
}

/** Like displayString, but a template error is shown as an inline notice. */
export function displayText(raw: unknown, entity?: string): string | TemplateResult {
  const r = resolve(raw, entity);
  if ('text' in r) return r.text;
  return html`<span class="mc-template-error" role="status" title=${r.error}>${t('card.display-text.template-error', { error: r.error })}</span>`;
}
