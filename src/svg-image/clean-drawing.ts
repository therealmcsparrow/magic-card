import { DRAWING_MAX_MASKED, DRAWING_MAX_MASK_WORK, DRAWINGS_MAX_BYTES } from '../contracts/slider-drawings';
import { MAX_IMAGE_BOX } from '../contracts/svg-image';
import type { SvgCssResolve } from '../contracts/svg-safety';
import { usableDrawings } from '../slider-look/drawings';
import { resolveVars } from './picture-colours';
import { parseImage, sanitizeImage, serializeImage, type ImageError } from './sanitize';

// Editor side: an SVG file as a drawing of a slider (contract slider-drawings), so shapes only.

/** CSS px per absolute unit. */
const UNIT_PX: Record<string, number> = { '': 1, px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4 };
const SIZE_RE = /^\s*\+?((?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)\s*(px|pt|pc|in|cm|mm)?\s*$/i;

/** Attributes that mean nothing without text and style sheets. */
const TEXT_ATTRIBUTES = [
  'class', 'data-name', 'dx', 'dy', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline',
  'letter-spacing',
];

function px(raw: string | null): number | undefined {
  const m = raw && raw.length < 40 ? SIZE_RE.exec(raw) : null;
  return m ? Number(m[1]) * UNIT_PX[(m[2] ?? '').toLowerCase()] : undefined;
}

/**
 * `bad_size`: the viewBox, or the size it is made from, is outside 1 to 4096 units. `text`: nothing but text to draw.
 * `unusable`: the card would refuse the result for another reason. `too_large` also stands for a result above
 * DRAWINGS_MAX_BYTES.
 */
export type DrawingError = ImageError | 'bad_size' | 'text' | 'unusable';

/** The text with a plain viewBox: its own when that has a size, else one made from the root's width and height. */
function withViewBox(text: string): { text: string } | { error: DrawingError } {
  const parser = new DOMParser();
  const xml = parser.parseFromString(text, 'image/svg+xml');
  const strict = xml.documentElement?.localName === 'svg' && !xml.getElementsByTagName('parsererror').length;
  const html = strict ? undefined : parser.parseFromString(text, 'text/html');
  const root = html ? html.body.firstElementChild : xml.documentElement;
  if (!root) return { error: 'bad_viewbox' };
  let box = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  if (box.length !== 4 || !box.every(Number.isFinite) || !(box[2] > 0 && box[3] > 0)) {
    const w = px(root.getAttribute('width'));
    const h = px(root.getAttribute('height'));
    if (!w || !h) return { error: 'bad_viewbox' };
    box = [0, 0, w, h];
  }
  if (box.slice(2).some((n) => n < 1 || n > MAX_IMAGE_BOX)) return { error: 'bad_size' };
  root.setAttribute('viewBox', box.map((n) => Math.round(n * 1000) / 1000).join(' '));
  return { text: html ? html.body.innerHTML : new XMLSerializer().serializeToString(root) };
}

/**
 * Cleans an SVG file to a drawing that usableDrawings accepts: no text, dashes, or masks and clip paths inside another.
 * `removed` names what was taken out, as `element` or `element@attribute`, without titles and text attributes.
 * `css` turns styles into attributes; without it a file loses their colours. It comes from loadSvgCss(), which gives
 * undefined when its chunk does not load; a caller has to be listed in SVG_CSS_OPEN_SITES (src/contracts/svg-safety.ts).
 */
export function cleanDrawing(markup: string, css?: SvgCssResolve): { svg: string; bytes: number; removed: string[] } | { error: DrawingError } {
  const options = { file: true, css };
  let parsed = parseImage(markup, options);
  if ('error' in parsed && parsed.error === 'bad_viewbox') {
    const sized = withViewBox(markup);
    if ('error' in sized) return sized;
    parsed = parseImage(sized.text, options);
  }
  if ('error' in parsed) return { error: parsed.error };
  const { root } = parsed;
  // a drawing is a picture of its own, where the variables of the page do not exist
  resolveVars(root);
  const removed = new Set(parsed.stripped);
  if (root.querySelector('text, tspan')) removed.add('text');
  const hasText = removed.has('text');
  for (const el of Array.from(root.querySelectorAll('text, tspan, title'))) el.remove();
  const masking = new Set<Element | null>();
  let masked = 0;
  for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
    for (const a of TEXT_ATTRIBUTES) el.removeAttribute(a);
    // the card takes no white space but these four
    for (const a of Array.from(el.attributes)) if (/[^\S \t\r\n]/.test(a.value)) a.value = a.value.replace(/[^\S \t\r\n]/g, ' ');
    const inside = el.localName === 'mask' || el.localName === 'clipPath' || masking.has(el.parentElement);
    if (inside) masking.add(el);
    for (const a of ['stroke-dasharray', 'stroke-dashoffset', 'mask', 'clip-path']) {
      if (!el.hasAttribute(a)) continue;
      if (!inside && !a.startsWith('stroke')) {
        masked++;
        continue;
      }
      el.removeAttribute(a);
      removed.add(`${el.localName}@${a}`);
    }
  }
  const inside = root.querySelectorAll('mask *, clipPath *').length;
  const clips = Array.from(root.querySelectorAll('clipPath'));
  if (masked > DRAWING_MAX_MASKED || masked * inside > DRAWING_MAX_MASK_WORK || clips.some((c) => c.querySelectorAll('*').length > 1)) return { error: 'too_complex' };
  // the check for something to draw again, now without the text
  const { markup: svg, error } = sanitizeImage(serializeImage(root));
  if (error) return { error: error === 'empty' && hasText ? 'text' : error };
  const bytes = new TextEncoder().encode(svg).length;
  if (bytes > DRAWINGS_MAX_BYTES) return { error: 'too_large' };
  return usableDrawings({ track: { svg } }) ? { svg, bytes, removed: [...removed] } : { error: 'unusable' };
}
