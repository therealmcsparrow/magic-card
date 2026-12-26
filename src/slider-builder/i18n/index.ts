import type { KeyedNamespace } from '../../contracts/i18n-keys';
import { i18nFor } from '../../i18n/runtime';
import type { Keys } from './keys.gen';
import tables from './messages.gen';

/** Messages of the slider builder (namespace 'slider-builder', tables in magic-card-slider-builder.js). Write t('slider-builder.<file>.<text>'); the build replaces each key with its table index. */
export const { t, locale } = i18nFor('slider-builder', tables) as unknown as KeyedNamespace<Keys>;
