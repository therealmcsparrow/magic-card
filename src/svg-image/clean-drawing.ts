import { parseImage, sanitizeImage, serializeImage, type ImageError } from './sanitize';

// Editor side: an SVG file as a drawing of a slider (contract slider-drawings), so shapes only.

/** CSS px per absolute unit. */
const UNIT_PX: Record<string, number> = { '': 1, px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4 };
const SIZE_RE = /^\s*\+?(\d+(?:\.\d+)?|\.\d+)\s*(px|pt|pc|in|cm|mm)?\s*$/i;

/** Attributes that mean nothing without text and style sheets. */
const TEXT_ATTRIBUTES = [
  'class', 'data-name', 'dx', 'dy', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline',
  'letter-spacing',
];

function px(raw: string | null): number | undefined {
  const m = raw && raw.length < 40 ? SIZE_RE.exec(raw) : null;
  return m ? Math.round(Number(m[1]) * UNIT_PX[(m[2] ?? '').toLowerCase()] * 1000) / 1000 : undefined;
}

/** The text with a viewBox made from the root's width and height, or undefined when they give no size. */
function withViewBox(text: string): string | undefined {
  const parser = new DOMParser();
  const xml = parser.parseFromString(text, 'image/svg+xml');
  const strict = xml.documentElement?.localName === 'svg' && !xml.getElementsByTagName('parsererror').length;
  const html = strict ? undefined : parser.parseFromString(text, 'text/html');
  const root = html ? html.body.firstElementChild : xml.documentElement;
  const w = px(root?.getAttribute('width') ?? null);
  const h = px(root?.getAttribute('height') ?? null);
  if (!root || !w || !h) return undefined;
  root.setAttribute('viewBox', `0 0 ${w} ${h}`);
  return html ? html.body.innerHTML : new XMLSerializer().serializeToString(root);
}

/**
 * Cleans an SVG file to a drawing: the image sanitiser's result without text elements, titles and text attributes. The
 * root has xmlns and a viewBox, and no width or height. `removed` names what was taken out, as `element` or
 * `element@attribute`; titles and text attributes are not named. The error is `text` when a drawing has nothing but text.
 */
export function cleanDrawing(markup: string): { svg: string; bytes: number; removed: string[] } | { error: ImageError | 'text' } {
  let parsed = parseImage(markup, { file: true });
  if ('error' in parsed && parsed.error === 'bad_viewbox') {
    const sized = withViewBox(markup);
    if (sized) parsed = parseImage(sized, { file: true });
  }
  if ('error' in parsed) return { error: parsed.error };
  const { root, stripped } = parsed;
  const hasText = !!root.querySelector('text, tspan');
  for (const el of Array.from(root.querySelectorAll('text, tspan, title'))) el.remove();
  for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) for (const a of TEXT_ATTRIBUTES) el.removeAttribute(a);
  // the check for something to draw again, now without the text
  const { markup: svg, error } = sanitizeImage(serializeImage(root));
  if (error) return { error: error === 'empty' && hasText ? 'text' : error };
  return { svg, bytes: new TextEncoder().encode(svg).length, removed: [...new Set(hasText ? [...stripped, 'text'] : stripped)] };
}
