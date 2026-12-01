import { IMAGE_CMD, IMAGE_ERR_EXISTS, type ImageSummary, type SavedImageInput } from '../contracts/mcu-library-images';

/** The most saves one new image costs when its id keeps turning out to be taken. */
export const NEW_IMAGE_TRIES = 3;

export interface NewImageHass {
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
}

export interface NewImageOptions {
  /** Ids the caller knows are in use. */
  taken: ReadonlySet<string>;
  /** The library advertises `caps.create_only`; an older one rejects the key, so it is only sent when true. */
  createOnly: boolean;
}

const idWith = (base: string, n: number): string => `${base.slice(0, 56 - String(n).length - 1).replace(/-+$/, '')}-${n}`;

/**
 * Saves an image that is not in the library yet, without base_updated_at. With `createOnly` the library refuses a held id
 * (`exists`) and the save is retried under a free id, at most NEW_IMAGE_TRIES saves in all; any other error is passed on.
 * Resolves with the summary the library returned, whose id is the one the image was stored under.
 */
export async function saveNewImage(hass: NewImageHass, image: SavedImageInput, opts: NewImageOptions): Promise<ImageSummary> {
  const spent = new Set(opts.taken);
  let id = image.id;
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await hass.callWS<{ image: ImageSummary }>({ type: IMAGE_CMD.save, image: { ...image, id }, ...(opts.createOnly ? { create_only: true } : {}) });
      return r.image;
    } catch (err) {
      if (!opts.createOnly || (err as { code?: unknown } | null)?.code !== IMAGE_ERR_EXISTS || attempt >= NEW_IMAGE_TRIES) throw err;
      spent.add(id);
      let n = 2;
      while (spent.has(idWith(image.id, n))) n++;
      id = idWith(image.id, n);
    }
  }
}
