import type { KeyedNamespace } from '../../contracts/i18n-keys';
import { i18nFor } from '../../i18n/runtime';
import type { Keys } from './keys.gen';
import tables from './messages.gen';

/** Messages of the light-look chunk (namespace 'light-look', tables in magic-card-light-look.js). */
export const { t, tx, m } = i18nFor('light-look', tables) as unknown as KeyedNamespace<Keys>;
