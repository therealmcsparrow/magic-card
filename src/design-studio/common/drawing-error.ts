import type { DrawingError } from '../../svg-image/clean-drawing';
import { locale, t } from '../i18n';

/** So many of the removed elements and attributes are named. */
const NAMED_MAX = 8;

/** What was taken out of an image, for the reader. */
export function removedText(removed: readonly string[]): string {
  const list = new Intl.ListFormat(locale(), { type: 'unit' }).format(removed.slice(0, NAMED_MAX));
  const more = removed.length - NAMED_MAX;
  return more > 0 ? t('design-studio.drawing-field.removed-and-more', { list, more }) : t('design-studio.drawing-field.removed', { list });
}

/** Why an image is refused; `max` is its size limit in KiB. */
export function drawingError(e: DrawingError, max: number): string {
  switch (e) {
    case 'too_large':
      return t('design-studio.drawing-field.too-large', { max });
    case 'bad_size':
      return t('design-studio.drawing-field.bad-size');
    case 'bad_viewbox':
      return t('design-studio.drawing-field.bad-viewbox');
    case 'unsafe_markup':
      return t('design-studio.drawing-field.unsafe');
    case 'empty':
      return t('design-studio.drawing-field.empty');
    case 'text':
      return t('design-studio.drawing-field.text');
    default:
      return t('design-studio.drawing-field.unusable');
  }
}
