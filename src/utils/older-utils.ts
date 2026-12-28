/** Whether `e`, a refused save of a slider, comes from a Magic Card Utils from before one of its settings. */
export const isOlderUtils = (e: unknown): boolean => {
  const errors = (e as { errors?: unknown } | null | undefined)?.errors;
  return Array.isArray(errors) && errors.some((x: { path?: unknown; message?: unknown } | null) => x?.path === 'values' && String(x.message).startsWith('Unknown setting'));
};
