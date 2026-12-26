import { SLIDER_MAX_BYTES } from '../../contracts/mcu-library';
import { DRAWING_HANDLE_PX } from '../../contracts/slider-drawings';
import type { TransferDataByKind, TransferNote } from '../../contracts/preset-transfer';
import { sliderValues, type LeftOut } from '../../look-editor/slider/saved-values';
import { usableDrawings } from '../../slider-look/drawings';
import { t } from '../i18n';
import { compactBytes, isObj, note } from '../types';
import type { KindResult } from '../types';

const PARTS: readonly string[] = ['track', 'fill', 'handle'];
const DRAWING_KEYS: readonly string[] = ['colour', 'fit', 'width', 'height'];

/**
 * A slider item: the settings and drawings a saved slider may hold; the rest is left out and listed. `head` is what the
 * item has besides its data: Magic Card Utils counts all of it, with the settings and drawings, for the largest size.
 */
export function readSlider(index: number, data: unknown, head: object = {}): KindResult<TransferDataByKind['slider']> {
  const invalid = (message: string, notes: TransferNote[] = []): KindResult<never> => ({ ok: false, notes: [...notes, note('invalid_item', index, 'data', message)] });
  if (!isObj(data)) return invalid(t('transfer.slider.no-usable-settings'));
  const large = (v: unknown): boolean => compactBytes(v) > SLIDER_MAX_BYTES;
  const tooLarge = (): string => t('transfer.slider.too-large', { max: SLIDER_MAX_BYTES / 1024 });
  if (large(data)) return invalid(tooLarge());

  const notes: TransferNote[] = [];
  const unknown = (path: string, key: string) => notes.push(note('dropped_key', index, `data.${path}`, t('transfer.slider.key-is-not-a-setting', { key })));
  const bad = (path: string, key: string) => notes.push(note('dropped_value', index, `data.${path}`, t('transfer.slider.key-is-not-valid', { key })));

  for (const k of Object.keys(data)) if (k !== 'values' && k !== 'drawings') unknown(k, k);

  const left: LeftOut[] = [];
  const values = sliderValues(data.values, left);
  if (data.values !== undefined && !isObj(data.values)) bad('values', 'values');
  for (const l of left) (l.unknown ? unknown : bad)(`values.${l.path}`, l.key);

  const drawings = usableDrawings(data.drawings);
  if (data.drawings !== undefined && !isObj(data.drawings)) bad('drawings', 'drawings');
  for (const [part, raw] of isObj(data.drawings) ? Object.entries(data.drawings) : []) {
    const path = `drawings.${part}`;
    const kept = drawings?.[part as keyof typeof drawings] as Record<string, unknown> | undefined;
    if (!PARTS.includes(part)) unknown(path, part);
    else if (!kept) notes.push(note('dropped_value', index, `data.${path}`, t('transfer.slider.drawing-is-not-usable', { part })));
    else
      for (const [k, v] of Object.entries(raw as object)) {
        if (!Object.keys(kept).includes(k)) (DRAWING_KEYS.includes(k) ? bad : unknown)(`${path}.${k}`, k);
        // only a handle size is changed rather than left out
        else if (kept[k] !== v && typeof v === 'number') notes.push(note('dropped_value', index, `data.${path}.${k}`, t('transfer.slider.key-was-changed-to-fit', { key: k, ...DRAWING_HANDLE_PX })));
      }
  }

  if (!drawings && !Object.keys(values).length) return invalid(t('transfer.slider.no-usable-settings'), notes);
  const out = { values, ...(drawings ? { drawings } : {}) };
  return large({ ...head, ...out }) ? invalid(tooLarge()) : { ok: true, data: out, notes };
}
