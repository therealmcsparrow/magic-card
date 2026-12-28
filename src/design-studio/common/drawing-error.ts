import type { DrawingError } from '../../svg-image/clean-drawing';
import { t } from '../i18n';

/** Why an own drawing is refused; `max` is its size limit in KiB. */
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
