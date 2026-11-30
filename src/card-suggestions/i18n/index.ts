import type { KeyedNamespace } from '../../contracts/i18n-keys';
import { i18nFor } from '../../i18n/runtime';
import type { Keys } from './keys.gen';
import tables from './messages.gen';

/** Messages of the card picker's suggested cards (namespace 'card-suggestions', tables in magic-card-suggestions.js). Write t('card-suggestions.<file>.<text>'). */
export const { t } = i18nFor('card-suggestions', tables) as unknown as KeyedNamespace<Keys>;
