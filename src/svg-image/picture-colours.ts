/** Main and Accent as a picture can have them: it has no page styles, so theme variables become these colours. */
const PICTURE_MAIN = '#555555';
const PICTURE_ACCENT = '#03a9f4';
const VAR_RE = /^var\(\s*(--[a-z0-9-]+)\s*(?:,\s*([^)]+?)\s*)?\)$/;

/** Gives every paint that is a theme variable a fixed colour. */
export function resolveVars(el: Element): void {
  for (const name of ['fill', 'stroke', 'stop-color']) {
    const v = el.getAttribute(name);
    if (!v?.startsWith('var(')) continue;
    const m = VAR_RE.exec(v);
    const fallback = m?.[1] === '--mc-image-main' ? PICTURE_MAIN : m?.[1] === '--mc-image-accent' ? PICTURE_ACCENT : m?.[2] || PICTURE_MAIN;
    el.setAttribute(name, fallback);
  }
  for (const c of Array.from(el.children)) resolveVars(c);
}
