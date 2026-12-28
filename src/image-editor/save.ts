import { THUMB_SIDE_PX } from '../contracts/image-editor';
import { IMAGE_LEGACY_MAX_BYTES, THUMB_MAX_BYTES, type ImageBinding, type SavedImageInput } from '../contracts/mcu-library-images';
import type { SvgImageApi } from '../contracts/svg-image';
import type { ImageAnimation } from '../contracts/image-animation';
import { savedBytes } from './meter';

export interface SaveMeta {
  id: string;
  name: string;
  keywords?: string[];
  author?: string;
  description?: string;
}

export type Built = { ok: true; input: SavedImageInput; bytes: number; slow?: boolean } | { ok: false; reason: 'too_large' | 'invalid' | 'empty'; bytes: number };

/**
 * The save payload: the markup goes through the image sanitiser last (keeping the `<animate>` copies of `animation`'s
 * morphs), the view box comes from its result, the size counts the markup and the compact JSON of the connections
 * (the `bindings` key is left out when there are none) and of the animation, against `cap` (the effective cap of the
 * library), and the thumbnail is the browser's drawing of the sanitised markup (left out when it cannot be made).
 * `slow` says that the drawing may take seconds to draw: it is saved all the same.
 */
export async function buildSave(
  api: SvgImageApi,
  raw: string,
  bindings: readonly ImageBinding[],
  meta: SaveMeta,
  cap: number = IMAGE_LEGACY_MAX_BYTES,
  animation?: ImageAnimation,
): Promise<Built> {
  const s = api.sanitizeImage(raw, animation ? { animation, save: true } : { save: true });
  if (s.error) return { ok: false, reason: s.error === 'too_large' ? 'too_large' : s.error === 'empty' ? 'empty' : 'invalid', bytes: s.bytes };
  const bytes = savedBytes(s.markup, bindings, animation);
  if (bytes > cap) return { ok: false, reason: 'too_large', bytes };
  const thumb = await api.thumbnail(s.markup, THUMB_SIDE_PX, THUMB_MAX_BYTES);
  const input: SavedImageInput = {
    id: meta.id,
    name: meta.name,
    ...(meta.keywords?.length ? { keywords: meta.keywords } : {}),
    ...(meta.author ? { author: meta.author } : {}),
    ...(meta.description ? { description: meta.description } : {}),
    view_box: s.viewBox,
    svg: s.markup,
    ...(bindings.length ? { bindings: [...bindings] } : {}),
    ...(animation ? { animation } : {}),
    ...(thumb ? { thumb } : {}),
  };
  return { ok: true, input, bytes, slow: s.slow };
}
