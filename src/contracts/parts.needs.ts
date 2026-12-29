/** parts 1.0.0, the predicate magic-card.js needs at run time (magic-card, lazy-features). It sits in this file, not in
 * parts.ts, because the entry may import only *.needs.ts of a contract (see tools/check-entry-graph.mjs). */

/** True for a module with moved or styled parts, or with layers of its own: it needs the parts chunk. */
export const hasParts = (c: object | undefined): boolean => !!c && !!((c as { parts?: unknown }).parts || (c as { layers?: unknown }).layers);

/** True for a module that needs the parts chunk. An object without a type, such as the rig of an animated icon, has parts of another kind. */
export const wantsParts = (c: object | undefined): boolean => hasParts(c) && !!(c as { type?: unknown }).type;
