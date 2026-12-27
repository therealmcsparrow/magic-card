import { K } from './kit';
import { t } from './i18n';
import { refusedDrawLimit } from '../contracts/image-draw-limit';
import type { LibraryProblem } from '../svg-editor/library';
import { IMAGE_CMD, type ImageListResult, type ImageSummary, type SavedImage, type SavedImageInput } from '../contracts/mcu-library-images';
import { saveNewImage, type NewImageOptions } from '../services/image-save-new';

/* The editor's side of the image library (mcu-library 1.1.0 images part). The call and its error map are the shared client (handed over through the kit); here a failure becomes an ImageError. */

export interface ImageHass {
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
}

export type ImageProblem = LibraryProblem | 'too_large' | 'failed';

export class ImageError extends Error {
  constructor(
    public problem: ImageProblem,
    public bytes?: number,
    public limit?: number,
    /** The library's own reason for refusing the markup, and the denied word when that was the reason. */
    public detail?: string,
    public word?: string,
  ) {
    super(problem);
  }
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v ? (v as Record<string, unknown>) : {});

/** The reason a drawing that would freeze the page is refused; undefined for any other error. */
export const drawLimitText = (error: string | undefined): string | undefined =>
  error === 'too_many_dashes' ? t('image-editor.library.too-many-dashes') : error === 'masks_too_heavy' ? t('image-editor.library.masks-too-heavy') : error === 'drawn_too_large' ? t('image-editor.library.drawn-too-large') : undefined;

/** The image library's reading of a failure: the size when too large, its reason or the denied word when it refused the markup, `failed` for any other server error. */
function fault(problem: LibraryProblem, raw?: unknown): ImageError {
  const err = obj(raw);
  if (problem === 'invalid') {
    const list = Array.isArray(err.errors) ? err.errors.map(obj) : [];
    const big = list.find((x) => x.message === 'too_large');
    if (big) return new ImageError('too_large', big.bytes as number, big.limit as number);
    const first = list.find((x) => x.message === 'forbidden_text') ?? list[0];
    const word = first?.message === 'forbidden_text';
    return new ImageError('invalid', undefined, undefined, word ? undefined : (drawLimitText(refusedDrawLimit(err)) ?? (first?.message as string)), word ? (first.word as string) : undefined);
  }
  return new ImageError(problem === 'unreachable' && err.code ? 'failed' : problem);
}

const call = <T>(hass: ImageHass | undefined, msg: Record<string, unknown>): Promise<T> => K.libraryCall<T>(hass, msg, fault);

export const listImages = (h?: ImageHass): Promise<ImageSummary[]> => call<{ images: ImageSummary[] }>(h, { type: IMAGE_CMD.list }).then((r) => r.images ?? []);

/** The stored image straight from the library (not the card's cache). */
export const fetchImage = (h: ImageHass | undefined, id: string): Promise<SavedImage | undefined> => call<{ images: SavedImage[] }>(h, { type: IMAGE_CMD.get, ids: [id] }).then((r) => r.images?.[0]);

/** The ids the library holds and whether it refuses a held id on request; the plain defaults when it cannot be read. */
export async function newImageOptions(h: ImageHass | undefined): Promise<NewImageOptions> {
  try {
    const r = await call<ImageListResult>(h, { type: IMAGE_CMD.list });
    return { taken: new Set((r.images ?? []).map((i) => i.id)), createOnly: r.caps?.create_only === true };
  } catch {
    return { taken: new Set(), createOnly: false };
  }
}

/**
 * Saves with the stored version for an existing image. A new image (no stored version) takes `fresh`: the save then never
 * overwrites a held id, and the summary says which id it landed under.
 */
export const storeImage = (h: ImageHass | undefined, image: SavedImageInput, baseUpdatedAt?: string, fresh?: NewImageOptions): Promise<ImageSummary> =>
  fresh && !baseUpdatedAt
    ? saveNewImage({ callWS: <T>(msg: Record<string, unknown>) => K.libraryCall<T>(h, msg, (p, raw) => Object.assign(fault(p, raw), { code: obj(raw).code })) }, image, fresh)
    : call<{ image: ImageSummary }>(h, { type: IMAGE_CMD.save, image, ...(baseUpdatedAt ? { base_updated_at: baseUpdatedAt } : {}) }).then((r) => r.image);
