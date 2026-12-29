import type { KeyedNamespace } from '../../contracts/i18n-keys';
import { i18nFor } from '../../i18n/runtime';
import type { Keys } from './keys.gen';
import tables from './messages.gen';

/** Messages of the design studio (namespace 'design-studio', tables in magic-card-design-studio.js and the file of each part). Write t('design-studio.<file>.<text>'); the build replaces each key with its table index. */
export const { t, locale } = i18nFor('design-studio', tables) as unknown as KeyedNamespace<Keys>;
