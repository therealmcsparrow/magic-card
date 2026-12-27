import {
  DRAWING_HANDLE_PX,
  DRAWING_MAX_DEPTH,
  DRAWING_MAX_MASKED,
  DRAWING_MAX_MASK_WORK,
  DRAWING_MAX_REACH,
  DRAWING_MAX_REACH_WORK,
  DRAWING_MAX_STEPS,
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

/**
 * The smaller and the larger side of a viewBox: four numbers as a browser reads them (single precision), with white
 * space, one comma or both between two of them.
 */
const sidesOf = (v = ''): [number, number] | undefined => {
  const p = v.trim().split(/\s+(?:,\s*)?|,\s*/).map((n) => (NUMBER_RE.test(n) ? Math.fround(+n) : NaN));
  const [, , w, h] = p;
  return p.length === 4 && p.every(Number.isFinite) && w > 0 && h > 0 ? [Math.min(w, h), Math.max(w, h)] : undefined;
};

const NUMBERS_RE = /[+-]?\d*\.?\d+(?:e[+-]?\d+)?/gi;
const numbersIn = (v: string): number[] => (v.match(NUMBERS_RE) ?? []).map(Number);

// Math.hypot may give another last bit than the check in Magic Card Utils
const long = (x: number, y: number): number => Math.sqrt(x * x + y * y);

/** The most a transform lengthens a line; Infinity for one that is not understood. */
function stretchOf(transform = ''): number {
  let most = 1;
  const rest = transform.replace(/([a-z]{1,9})\s*\(([\d\s.,e+-]*)\)/gi, (_m, name: string, args: string) => {
    const n = numbersIn(args);
    const [a, b, c, d] = n;
    const angle = Math.abs(a);
    most *=
      name === 'matrix' && n.length === 6 ? (long(a + d, b - c) + long(a - d, b + c)) / 2
      : name === 'scale' && (n.length === 1 || n.length === 2) ? Math.max(angle, Math.abs(b ?? a))
      : name === 'translate' || name === 'rotate' ? 1
      // never below the true value, which needs a tangent
      : /^skew[XY]$/.test(name) && angle < 90 ? 90 / (90 - angle)
      : Infinity;
    return '';
  });
  return /[^\s,]/.test(rest) ? Infinity : most;
}

const SIZE_RE = /^(?:d|points|[cr]?[xy]|[xy][12]|r|width|height|stroke-width)$/;

const PATH_RE = /[a-df-z]|[+-]?\d*\.?\d+(?:e[+-]?\d+)?/gi;
/** How many numbers one step of a path command has, where it is not two. */
const STEP_NUMBERS: Record<string, number> = { a: 7, c: 6, s: 4, q: 4, h: 1, v: 1 };

/**
 * An upper bound of the largest number of a path. An arc with radii that are too small for its two ends is enlarged until
 * it reaches both, so a flat one gets far larger than its numbers. The steps of relative and smooth commands add up.
 */
function pathReach(path: string): number {
  let [x, y, startX, startY, most, total] = [0, 0, 0, 0, 0, 0];
  let command = '';
  let n: number[] = [];
  PATH_RE.lastIndex = 0;
  for (let m; (m = PATH_RE.exec(path)); ) {
    let [token] = m;
    if (/[a-z]$/i.test(token)) {
      command = token;
      n = [];
      if (/z/i.test(token)) [x, y] = [startX, startY];
      continue;
    }
    const kind = command.toLowerCase();
    if (kind === 'a' && (n.length === 3 || n.length === 4) && /^[01]/.test(token)) {
      // a flag is one character, and the next number may follow at once
      [token] = token;
      PATH_RE.lastIndex = m.index + 1;
    }
    const last = +token;
    most = Math.max(most, Math.abs(last));
    total += Math.abs(last);
    if (n.push(last) < (STEP_NUMBERS[kind] ?? 2)) continue;
    const [fromX, fromY] = [x, y];
    const [baseX, baseY] = command === kind ? [x, y] : [0, 0];
    if (kind !== 'v') x = baseX + (kind === 'h' ? last : n[n.length - 2]);
    if (kind !== 'h') y = baseY + last;
    if (kind === 'm') [startX, startY] = [x, y];
    if (kind === 'a') {
      const [small, large] = [Math.abs(n[0]), Math.abs(n[1])].sort((a, b) => a - b);
      if (small > 0) most = Math.max(most, large * Math.max(1, long(x - fromX, y - fromY) / 2 / small));
    }
    n = [];
  }
  return /[a-yT]/.test(path) ? Math.max(most, (total * DRAWING_MAX_REACH) / DRAWING_MAX_STEPS) : most;
}

/** Units in units of the drawing; any other one counts as an inch, the longest. */
const UNITS: ReadonlyMap<string, number> = /* @__PURE__ */ new Map([['px', 1], ['mm', 96 / 25.4], ['cm', 96 / 2.54], ['pt', 96 / 72], ['pc', 16]]);

/** An upper bound of the largest number of an attribute in units of the drawing, `side` being the larger side of its box. */
function reachOf(name: string, value: string, side: number): number {
  if (name === 'd') return pathReach(value);
  const most = Math.max(0, ...numbersIn(value).map(Math.abs));
  if (name === 'points') return most;
  const unit = value.replace(NUMBERS_RE, '').trim().toLowerCase();
  return most * (/\(/.test(value) ? Infinity : /%/.test(value) ? side / 100 : /[a-z]/.test(unit) ? (UNITS.get(unit) ?? 96) : 1);
}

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
 * reason the DRAWING_MAX_ limits hold, and a clip path has one element: two detailed ones can hang the browser. A mask
 * takes the scale of the element that uses it, and a line width that of the element that inherits it, so both are
 * compared with the limit at the end.
 */
function plainSvg(svg: string): boolean {
  const open: string[] = [];
  let at = 0;
  let masked = 0;
  let inside = 0;
  let clipped = false;
  const scales: number[] = [];
  let [side, larger] = [0, 0];
  let inMask = 0;
  let elements = 0;
  let work = 0;
  let maskWork = 0;
  let line = 1;
  let topScale = 1;
  let useScale = 1;
  do {
    const first = at === 0;
    TAG_RE.lastIndex = at;
    const m = TAG_RE.exec(svg);
    if (!m) return false;
    at = TAG_RE.lastIndex;
    const [, close, name, attrs, empty] = m;
    if (close) {
      if (attrs || empty || open.pop() !== name) return false;
      scales.pop();
      continue;
    }
    const a = DRAWING_ELEMENTS.has(name) ? attributesOf(attrs) : undefined;
    if (!a || first !== (name === 'svg')) return false;
    if (first) {
      const sides = a.has('xmlns') && sidesOf(a.get('viewBox'));
      if (!sides) return false;
      [side, larger] = sides;
    }
    const masks = name === 'mask' || name === 'clipPath';
    const own = stretchOf(a.get('transform'));
    const scale = masks ? Math.max(1, own) : own * (scales[scales.length - 1] ?? 1);
    let reach = 0;
    // a browser cuts a shape without curves off at the picture, so its position costs nothing
    const straight = /^(?:line|poly\w+)$/.test(name) || (name === 'rect' && !a.has('rx') && !a.has('ry'));
    for (const [k, v] of a) {
      if (/^(?:maskC|clipPathU)/.test(k) && v[0] === 'o') return false;
      // the card leaves out the size of the root, and a gradient has no line
      if (!SIZE_RE.test(k) || (first && /^[whxy]/.test(k)) || /G/.test(name)) continue;
      const n = reachOf(k, v, larger);
      if (straight && k !== 'stroke-width') {
        if (!(n < Infinity)) return false;
        continue;
      }
      if (!(n * scale <= DRAWING_MAX_REACH * side)) return false;
      if (k === 'stroke-width') line = Math.max(line, n);
      else reach = Math.max(reach, n * scale);
    }
    if (!(scale < Infinity)) return false;
    topScale = Math.max(topScale, scale);
    const clip = open.includes('clipPath');
    const masking = clip || open.includes('mask');
    if (clip && clipped) return false;
    clipped = clip;
    if (masking) {
      inside++;
      inMask = Math.max(inMask, reach);
      maskWork += reach;
    }
    elements++;
    work += reach;
    for (const use of ['mask', 'clip-path']) {
      if (a.has(use) && (++masked > DRAWING_MAX_MASKED || masking || masks)) return false;
      if (a.has(use)) useScale = Math.max(useScale, scale);
    }
    if (!empty) {
      if (open.push(name) > DRAWING_MAX_DEPTH) return false;
      scales.push(scale);
    }
  } while (open.length);
  const thick = line * topScale;
  if (Math.max(inMask, thick) * useScale > DRAWING_MAX_REACH * side) return false;
  if (work + (maskWork * masked + (elements + inside * masked) * thick) * useScale > DRAWING_MAX_REACH_WORK * side) return false;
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
