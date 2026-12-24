import { t } from '../i18n';

/** Help line under a field whose text Home Assistant renders as a Jinja template. */
export function jinjaHelp(example = '{{ states(entity) }}'): string {
  return t('card-editor.jinja-hint.jinja-templates-work-in-this-field-for', { example });
}
