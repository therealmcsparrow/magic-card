import type { KeyedNamespace } from '../../contracts/i18n-keys';
import { i18nFor } from '../../i18n/runtime';
import type { Keys } from './keys.gen';
import tables from './messages.gen';

/**
 * Messages of the button-states chunk (namespace 'button-states', tables in magic-card-button-states.js).
 * Write t('button-states.<file>.<text>'); the build replaces each key with its table index.
 */
export const { t, tx, m } = i18nFor('button-states', tables) as unknown as KeyedNamespace<Keys>;
