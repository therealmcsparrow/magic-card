import { DESIGN_MAX_BYTES, DESIGN_VALUE_KEYS, type SavedDesignModule } from '../../contracts/mcu-library';
import type { TransferDataByKind, TransferNote } from '../../contracts/preset-transfer';
import { designValues, type LeftOut } from '../../look-editor/designs/values';
import { t } from '../i18n';
import { compactBytes, isObj, note } from '../types';
import type { KindResult } from '../types';

/**
 * A saved design: the settings a saved design may hold; the rest is left out and listed. `head` is what the
 * item has besides its data: Magic Card Utils counts all of it for the largest size.
 */
export function readDesign(index: number, data: unknown, head: object = {}): KindResult<TransferDataByKind['design']> {
  const invalid = (message: string, notes: TransferNote[] = [], path = 'data'): KindResult<never> => ({ ok: false, notes: [...notes, note('invalid_item', index, path, message)] });
  if (!isObj(data)) return invalid(t('transfer.design.no-usable-settings'));
  if (typeof data.module !== 'string' || !Object.prototype.hasOwnProperty.call(DESIGN_VALUE_KEYS, data.module)) return invalid(t('transfer.design.module-is-not-known'), [], 'data.module');
  const module = data.module as SavedDesignModule;
  const large = (v: unknown): boolean => compactBytes(v) > DESIGN_MAX_BYTES;
  const tooLarge = (): string => t('transfer.design.too-large', { max: DESIGN_MAX_BYTES / 1024 });
  if (large(data)) return invalid(tooLarge());

  const notes: TransferNote[] = [];
  const unknown = (path: string, key: string) => notes.push(note('dropped_key', index, `data.${path}`, t('transfer.design.key-is-not-a-setting', { key })));
  const bad = (path: string, key: string) => notes.push(note('dropped_value', index, `data.${path}`, t('transfer.slider.key-is-not-valid', { key })));
  for (const k of Object.keys(data)) if (k !== 'module' && k !== 'values') unknown(k, k);

  const left: LeftOut[] = [];
  const values = designValues(module, data.values, left);
  if (data.values !== undefined && !isObj(data.values)) bad('values', 'values');
  for (const l of left) (l.unknown ? unknown : bad)(`values.${l.path}`, l.key);

  if (!Object.keys(values).length) return invalid(t('transfer.design.no-usable-settings'), notes);
  const out = { module, values };
  return large({ ...head, ...out }) ? invalid(tooLarge()) : { ok: true, data: out, notes };
}
