/**
 * Why a drawing is refused although all of it is allowed: drawing it would freeze the page. The same words as the
 * `reason` of an images_save refusal (library_images_contract.py REASON_TOO_MANY_DASHES, REASON_MASKS_TOO_HEAVY,
 * REASON_DRAWN_TOO_LARGE).
 */
export const IMAGE_DRAW_LIMITS = ['too_many_dashes', 'masks_too_heavy', 'drawn_too_large'] as const;
export type ImageDrawLimit = (typeof IMAGE_DRAW_LIMITS)[number];

/** The draw limit among the errors of a refused images_save. */
export const refusedDrawLimit = (error: unknown): ImageDrawLimit | undefined => {
  const errors = (error as { errors?: unknown } | null | undefined)?.errors;
  return Array.isArray(errors) ? IMAGE_DRAW_LIMITS.find((x) => errors.some((e: { reason?: unknown } | null) => e?.reason === x)) : undefined;
};
