import {
  DRAWING_HANDLE_PX,
  DRAWING_MAX_DEPTH,
  DRAWING_MAX_MASKED,
  DRAWING_MAX_MASK_WORK,
  DRAWINGS_MAX_BYTES,
  type DrawingPart,
  type SliderDrawing,
  type SliderDrawings,
} from '../contracts/slider-drawings';

// The drawings of a slider as the card takes them from a config. A drawing is only ever an img source or a CSS mask; the
// check below also keeps out anything but plain shapes, whoever wrote the text.

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * The elements and attributes of the image policy (src/contracts/svg-image.ts) without those for text and dashes; case
 * matters. A browser draws every dash on its own, so a short text with dashes could take minutes.
 */
export const DRAWING_ELEMENTS: ReadonlySet<string> = /* @__PURE__ */ new Set(
  'svg g path circle ellipse rect line polyline polygon defs linearGradient radialGradient stop clipPath mask'.split(' '),
);
export const DRAWING_ATTRIBUTES: ReadonlySet<string> = /* @__PURE__ */ new Set(
  ('d cx cy r rx ry x y x1 y1 x2 y2 fx fy fr width height points fill stroke stroke-width stroke-linecap stroke-linejoin ' +
    'stroke-miterlimit opacity fill-opacity stroke-opacity transform viewBox id offset ' +
    'stop-color stop-opacity gradientUnits gradientTransform spreadMethod clip-path clipPathUnits mask maskUnits ' +
    'maskContentUnits fill-rule clip-rule paint-order vector-effect visibility preserveAspectRatio').split(' '),
);

/** One tag, with the white space before it: closing slash, name, attributes, empty-element slash. */
const TAG_RE = /[ \t\r\n]*<(\/?)([A-Za-z]+)((?:[ \t\r\n]+[A-Za-z][\w-]*[ \t\r\n]*=[ \t\r\n]*(?:"[^"<]*"|'[^'<]*'))*)[ \t\r\n]*(\/?)>/y;
const ATTR_RE = /\s+([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g;
/** No colon, backslash, ampersand, quote, at sign or control character: no address, escape or character reference. */
const VALUE_RE = /^[\w .,%/#()+\t\r\n-]*$/;
const LOCAL_URL_RE = /url\(#[A-Za-z][\w.-]*\)/gi;

const valueOk = (v: string): boolean => VALUE_RE.test(v) && !/url\(/i.test(v.replace(LOCAL_URL_RE, ''));

const NUMBER_RE = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;

/** Four numbers as a browser reads them (single precision), with white space, one comma or both between two of them. */
const viewBoxOk = (v = ''): boolean => {
  const p = v.trim().split(/\s+(?:,\s*)?|,\s*/).map((n) => (NUMBER_RE.test(n) ? Math.fround(+n) : NaN));
  return p.length === 4 && p.every(Number.isFinite) && p[2] > 0 && p[3] > 0;
};

/** The attributes of a start tag, or undefined when one is unknown, repeated or has a value that is not plain. */
function attributesOf(text: string): Map<string, string> | undefined {
  const out = new Map<string, string>();
  for (const [, name, quoted] of text.matchAll(ATTR_RE)) {
    const value = quoted.slice(1, -1);
    if (out.has(name) || !(name === 'xmlns' ? value === SVG_NS : DRAWING_ATTRIBUTES.has(name) && valueOk(value))) return undefined;
    out.set(name, value);
  }
  return out;
}

/**
 * True for one well-formed <svg> of known tags and plain values, with nothing between the tags. A mask or clip path may
 * not use another: the browser draws the inner one again for every use, so a short text could take minutes. For the same
 * reason the DRAWING_MAX_ limits hold, and a clip path has one element: two detailed ones can hang the browser.
 */
function plainSvg(svg: string): boolean {
  const open: string[] = [];
  let at = 0;
  let masked = 0;
  let inside = 0;
  let clipped = false;
  do {
    const first = at === 0;
    TAG_RE.lastIndex = at;
    const m = TAG_RE.exec(svg);
    if (!m) return false;
    at = TAG_RE.lastIndex;
    const [, close, name, attrs, empty] = m;
    if (close) {
      if (attrs || empty || open.pop() !== name) return false;
      continue;
    }
    const a = DRAWING_ELEMENTS.has(name) ? attributesOf(attrs) : undefined;
    if (!a || (first && !(name === 'svg' && a.has('xmlns') && viewBoxOk(a.get('viewBox'))))) return false;
    const clip = open.includes('clipPath');
    const masking = clip || open.includes('mask');
    if (clip && clipped) return false;
    clipped = clip;
    if (masking) inside++;
    for (const use of ['mask', 'clip-path']) {
      if (a.has(use) && (++masked > DRAWING_MAX_MASKED || masking || name === 'mask' || name === 'clipPath')) return false;
    }
    if (!empty && open.push(name) > DRAWING_MAX_DEPTH) return false;
  } while (open.length);
  return masked * inside <= DRAWING_MAX_MASK_WORK && /^[ \t\r\n]*$/.test(svg.slice(at));
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The drawings of a config that can be shown, or undefined when there is none. Unknown settings are left out. */
export function usableDrawings(v: unknown): SliderDrawings | undefined {
  if (!isRecord(v)) return undefined;
  const parts: [DrawingPart, Record<string, unknown>, string][] = [];
  let size = 0;
  for (const part of ['track', 'fill', 'handle'] as const) {
    const p = v[part];
    if (!isRecord(p) || typeof p.svg !== 'string') continue;
    size += p.svg.length;
    parts.push([part, p, p.svg]);
  }
  // the length is a lower bound of the size, so a text far over the limit is not encoded
  if (size > DRAWINGS_MAX_BYTES || new TextEncoder().encode(parts.map((p) => p[2]).join('')).length > DRAWINGS_MAX_BYTES) return undefined;
  const out: SliderDrawings = {};
  for (const [part, p, svg] of parts) {
    if (!plainSvg(svg)) continue;
    const drawing: SliderDrawing = { svg };
    if (p.colour === 'slider') drawing.colour = 'slider';
    if (part === 'track') out.track = p.fit === 'repeat' ? { ...drawing, fit: 'repeat' } : drawing;
    else if (part === 'fill') out.fill = drawing;
    else {
      out.handle = drawing;
      for (const side of ['width', 'height'] as const) {
        const n = p[side];
        if (typeof n === 'number' && Number.isFinite(n)) out.handle[side] = Math.min(DRAWING_HANDLE_PX.max, Math.max(DRAWING_HANDLE_PX.min, n));
      }
    }
  }
  return out.track || out.fill || out.handle ? out : undefined;
}

/**
 * A drawing that passed usableDrawings as a data URL; empty when it cannot be made. The root loses its width, height, x
 * and y, so the drawing takes any size. `stretch` gives the root preserveAspectRatio="none". `turn` is for a track or
 * fill: true shows it a quarter turned, its left side at the bottom; both values take off its own preserveAspectRatio.
 */
export function drawingUrl(svg: string, stretch: boolean, turn?: boolean): string {
  if (!/^\s*<svg/.test(svg)) return '';
  const fit = stretch ? ' preserveAspectRatio="none"' : '';
  const [, , w, h] = turn ? /\sviewBox\s*=\s*["']\s*([^"']*)/.exec(svg)?.[1].split(/[\s,]+/) ?? [] : [];
  const text = svg.replace(/<svg((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)/, (_m, attrs: string) => {
    const kept = attrs.replace(ATTR_RE, (a, name: string) =>
      /^(?:width|height|x|y)$/.test(name) || ((stretch || turn !== undefined) && name === 'preserveAspectRatio') ? '' : a,
    );
    const root = `<svg${h ? ` width="${w}" height="${h}"` : ''}${fit}${kept}`;
    return h ? `<svg xmlns="${SVG_NS}" viewBox="0 0 ${h} ${w}"${fit}><g transform="translate(0 ${w}) rotate(-90)">${root}` : root;
  }) + (h ? '</g></svg>' : '');
  try {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;
  } catch {
    return '';
  }
}
