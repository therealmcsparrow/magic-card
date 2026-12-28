import type { ImageMorph, ImageTrack } from '../contracts/image-animation';
import type { ImageDrawLimit } from '../contracts/image-draw-limit';

// The work a browser does to draw an image: dashes, masks, clip paths and shapes far larger than the image can freeze a page.
// Magic Card Utils image_limits.py does the same sums in the same order: a change here is a change there. What is not known
// costs the most it can, so work that is NaN is refused. Slow but accepted images are estimated only here, for a warning.

/** The most work of an image that may be saved. One unit is about a millisecond of drawing on a desktop computer. */
const MAX_WORK = 1500;
/** How many times larger than the image a shape may be, and all shapes together for what each is larger. */
const MAX_LARGER = 300;
const MAX_LARGER_SUM = 5000;
/**
 * A shape of straight lines only costs the same at any size, so up to here it counts as no larger than the image, and its
 * line, as far as that is no wider than the image, counts for the sum as many times as the shape is larger. No shape
 * inside the flattest image that can be saved is larger than this, and a browser fills one of this size without delay.
 */
const MAX_STRAIGHT = 4096;
/** A dash, and the most a dash costs more when its line is wide. */
const DASH = 0.005;
const DASH_WIDE = 0.3;
/** One use of a mask or clip path, and what it costs more on a shape as large as the image. */
const USE = 0.1;
const MASK_USE = 4;
const CLIP_USE = 1.4;
/** A use costs the full price from 1 / SPREAD of the image. */
const SPREAD = 2.5;
/**
 * A masked group costs this much more, as it can get a layer of its own. That layer is as fine in both directions as in
 * the finest one, so it costs even more when the square of how uneven the scale is, divided by UNEVEN, is higher.
 */
const LAYER = 4;
const UNEVEN = 100;
/** A shape in a mask or clip path, each of its segments, and its outline when that is as long as the image. */
const SHAPE = 0.06;
const SEGMENT = 0.005;
const LENGTH = 0.04;
/** Two segments that may cross in a clip path of more than one shape, and two cubic curves of one shape that may. */
const PAIR = 0.02;
const KNOT = 0.2;
/** Above this many shapes the browser draws a clip path as a mask and does not join the shapes. */
const JOINED_SHAPES = 42;
const MAX_CHECKS = 500_000;
const MAX_REFERENCES_DEEP = 100;
/** An animation can enlarge a line by this much, and the segments in a mask or clip path until each is as long as the image. */
const GROWN = 100;
const GROWN_SEGMENT = 0.05;
/** Bounds beyond this are not known. */
const FAR = 1e9;
/** A browser draws no more pixels than this for each unit of an image, whatever the size of the view box. */
const PIXELS = 1000;
/** The longest dash and the largest letters of a browser, and what it reads as zero. */
const MAX_DASH = 33554400;
const MAX_FONT = 10000;
const ZERO = 1e-45;
const PI = 3.141592653589793;
/**
 * A solid drawing takes about two seconds from this many times the longer side of the image: the lines that are drawn,
 * SLOW_FILL of the outlines that are filled, and the outlines in the masks and clip paths. One line crosses itself more often
 * the longer it is, and costs twice as much at SLOW_ONE times the longer side. No more of a segment counts than fits in the image.
 */
const SLOW = 15000;
const SLOW_ONE = 30000;
const SLOW_FILL = 0.5;

/** The last number names the shape of a cubic curve, and is -1 for any other segment. */
type Box = [x0: number, y0: number, x1: number, y1: number, knot: number];
type Matrix = [number, number, number, number, number, number];
interface Shape {
  length: number;
  segments: number;
  boxes: Box[];
  /** True when not every segment is a straight line. */
  curved?: boolean;
}
/** What an element covers; the last number is 1 when that is not known. */
type Bounds = [x0: number, y0: number, x1: number, y1: number, unknown: number];
/** Work, drawn length, dashes, dashes by width, dashes of strokes that do not scale, work by area, and segments. */
type Work = [number, number, number, number, number, number, number];
interface Use {
  kind: string;
  id: string;
  scale: number;
  straight: boolean;
  /** The longest side and the part of the image that the element covers. */
  extent: number;
  area: number;
  /** How many times more a mask costs. */
  layer: number;
}
interface Scope {
  kind: string;
  own: Work;
  uses: Use[];
  /** The content is measured in the size of the shape that uses it. */
  fitted: boolean;
  /** The size of the region of a mask, in units of the user space or as a part of the shape. */
  region: [user: boolean, size: number];
  /** A clip path: the segments of its shapes, how many shapes surely count, and whether only one plain rectangle does. */
  boxes: Box[];
  shapes: number;
  sure: number;
  straight: boolean;
  /** The shapes that an animation moves apart from the others, their segments, and the pairs with a segment of another shape. */
  moving: Set<number>;
  moved: number;
  apart: number;
  total?: Work;
  busy?: boolean;
}
interface State {
  scope: Scope | undefined;
  matrix: Matrix;
  /** How many times larger one direction is than the other, by the view boxes. */
  uneven: number;
  /** What a percentage is a part of: the width, the height, and the size for everything else. */
  view: [number, number, number];
  font: number;
  width: number;
  miter: number;
  /** Dashes in one unit of length. */
  dash: number;
  painted: boolean;
  /** It has a line and a fill of its own, whatever a binding or an animation could add. */
  inked: boolean;
  filled: boolean;
  visible: boolean;
  /** Strokes keep their width whatever the scale. */
  still: boolean;
  /** Inside something with a mask or clip path. */
  used: boolean;
  /** An animation moves or changes it. */
  moving: boolean;
}

const NUMBER = '[+-]?(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)(?:[eE][+-]?[0-9]+)?';
const PATH_RE = new RegExp(`[A-Za-z]|${NUMBER}`, 'g');
const NUMBERS_RE = new RegExp(NUMBER, 'g');
const SPACE = '[ \\t\\r\\n\\f]*';
const ITEM_RE = new RegExp(`${SPACE}(?:,${SPACE})?([+-]?(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)(?:[eE][+-]?[0-9]+)?)(%|[a-zA-Z]+(?![a-zA-Z0-9_-]))?${SPACE}`, 'g');
const TRANSFORM_RE = new RegExp(`${SPACE}(?:,${SPACE})?([a-zA-Z]+)${SPACE}[(]([^()]*)[)]${SPACE}`, 'g');
const NONE_RE = /^(none|initial)$/i;
const SCREEN_RE = /^([sld]?v|cq)(w|h|i|b|min|max)$/;
/** The largest number of a browser. */
const MAX_NUMBER = 3.4e38;
const UNITS = new Map<string, number>(Object.entries({ px: 1, rem: 16, rlh: 18, ric: 16, rex: 8, rch: 8, rcap: 11, cm: 37.8, mm: 3.78, q: 0.945, in: 96, pt: 1.333, pc: 16 }));
const FONT_UNITS = new Map<string, number>(Object.entries({ em: 1, ic: 1, lh: 1.2, ex: 0.5, ch: 0.5, cap: 0.7 }));
const FONTS = new Map<string, number>(Object.entries({ 'xx-small': 9, 'x-small': 10, small: 13, medium: 16, initial: 16, large: 18, 'x-large': 24, 'xx-large': 32, 'xxx-large': 48 }));
const ARGUMENTS = new Map<string, number[]>(Object.entries({ matrix: [6], translate: [1, 2], scale: [1, 2], rotate: [1, 3], skewX: [1], skewY: [1] }));
const COUNTS = new Map<string, number>(Object.entries({ m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 }));

const held = (x: number): number => Math.max(-MAX_NUMBER, Math.min(MAX_NUMBER, x));
/** The most when x is not a number. */
const atMost = (x: number, most: number): number => (x < most ? x : most);
const num = (text: string): number => held(Number(text));
const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);

/** The items of a list, or undefined when anything else is in it: the browser then ignores the whole value. */
function items(text: string | null, pattern: RegExp): RegExpMatchArray[] | undefined {
  if (!text || /^[ \t\r\n\f]*,/.test(text)) return undefined;
  const found = [...text.matchAll(pattern)];
  let end = 0;
  for (const m of found) {
    if (m.index !== end) return undefined;
    end += m[0].length;
  }
  return end === text.length ? found : undefined;
}

/** The numbers of a transform or view box, or none when the browser ignores them. */
function plain(text: string | null): number[] {
  const found = items(text, ITEM_RE) ?? [];
  return found.some((m) => m[2] || Math.abs(Number(m[1])) > MAX_NUMBER) ? [] : found.map((m) => num(m[1]));
}

/** `whole` is what a percentage is a part of, `screen` a hundredth of the screen. */
function lengths(text: string | null, whole: number, font: number, screen = 20): number[] | undefined {
  const found: number[] = [];
  for (const m of items(text, ITEM_RE) ?? []) {
    const unit = (m[2] ?? 'px').toLowerCase();
    const size = unit === '%' ? whole / 100 : SCREEN_RE.test(unit) ? screen : (UNITS.get(unit) ?? font * (FONT_UNITS.get(unit) ?? NaN));
    if (Number.isNaN(size)) return undefined;
    found.push(held(num(m[1]) * size));
  }
  return found.length ? found : undefined;
}

function length(text: string | null, whole: number, font: number): number | undefined {
  const found = lengths(text, whole, font);
  return found?.length === 1 ? found[0] : undefined;
}

/** Sine and cosine of an angle in degrees by a fixed sum, so that every computer gives the same bits. */
function turn(degrees: number): [sin: number, cos: number] {
  const x = ((degrees % 360) * PI) / 180;
  let sin = 0;
  let cos = 0;
  let term = 1;
  for (let i = 0; i < 40; i += 2) {
    cos += term;
    term = (term * x) / (i + 1);
    sin += term;
    term = (-term * x) / (i + 2);
  }
  return [sin, cos];
}

/** The larger of two scales divided by the smaller, from the sum of their squares and their product; 1 when nothing is drawn. */
function ratio(squares: number, product: number): number {
  if (product === 0) return 1;
  const half = squares / Math.abs(product) / 2;
  return half + Math.sqrt(Math.max(0, half * half - 1));
}

const SAME: Matrix = [1, 0, 0, 1, 0, 0];
const LOST: Matrix = [NaN, NaN, NaN, NaN, NaN, NaN];

/** One transform after another. Above a scale of a million rounding hides what a smaller scale inside it draws. */
function joined(m: Matrix, t: Matrix): Matrix {
  const j: Matrix = [
    m[0] * t[0] + m[2] * t[1],
    m[1] * t[0] + m[3] * t[1],
    m[0] * t[2] + m[2] * t[3],
    m[1] * t[2] + m[3] * t[3],
    m[0] * t[4] + m[2] * t[5] + m[4],
    m[1] * t[4] + m[3] * t[5] + m[5],
  ];
  return j[0] * j[0] + j[1] * j[1] + j[2] * j[2] + j[3] * j[3] <= 1e12 ? j : LOST;
}

function transformOf(text: string | null): Matrix {
  let m = SAME;
  for (const [, kind, args] of items(text, TRANSFORM_RE) ?? []) {
    const v = plain(args);
    if (!ARGUMENTS.get(kind)?.includes(v.length)) return SAME;
    const x = v[0];
    const y = v[1] ?? 0;
    let t: Matrix;
    if (kind === 'matrix') t = v as Matrix;
    else if (kind === 'translate') t = [1, 0, 0, 1, x, y];
    else if (kind === 'scale') t = [x, 0, 0, v[1] ?? x, 0, 0];
    else {
      // a browser rounds a large angle to another one
      const [s, c] = turn(Math.abs(x) <= 1e4 ? x : NaN);
      const cy = v[2] ?? 0;
      const tan = Math.abs(c) > 1e-4 ? s / c : NaN;
      t = kind === 'rotate' ? [c, s, -s, c, y - c * y + s * cy, cy - s * y - c * cy] : kind === 'skewX' ? [1, 0, tan, 1, 0, 0] : [1, tan, 0, 1, 0, 0];
    }
    m = joined(m, t);
  }
  return m;
}

/** The level and upright box around a box after a transform, or everything when that is not known. */
function moved(m: Matrix, b: Box | Bounds): [number, number, number, number] {
  const x = [b[0], b[2], b[0], b[2]].map((v, i) => m[0] * v + m[2] * b[i < 2 ? 1 : 3] + m[4]);
  const y = [b[0], b[2], b[0], b[2]].map((v, i) => m[1] * v + m[3] * b[i < 2 ? 1 : 3] + m[5]);
  return [...x, ...y].every((v) => Math.abs(v) < FAR) ? [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] : [-FAR, -FAR, FAR, FAR];
}

function widen(b: Bounds | Box, x0: number, y0: number, x1: number, y1: number): void {
  b[0] = Math.min(b[0], x0);
  b[1] = Math.min(b[1], y0);
  b[2] = Math.max(b[2], x1);
  b[3] = Math.max(b[3], y1);
}

const scaleOf = (m: Matrix): number => Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1], m[2] * m[2] + m[3] * m[3]));
/** A transform that keeps the sides of a rectangle level and upright. */
const isStraight = (m: Matrix): boolean => {
  const [a, b, c, d] = m.map(Math.abs);
  return b + c <= 1e-9 * (a + d) || a + d <= 1e-9 * (b + c);
};

/** Adds one segment through the points; `room` is how far it may leave their box. */
function add(shape: Shape, points: number[], length: number, room = 0, knot = -1): void {
  let [x0, y0] = points;
  let x1 = x0;
  let y1 = y0;
  for (let i = 2; i < points.length; i += 2) {
    x0 = Math.min(x0, points[i]);
    x1 = Math.max(x1, points[i]);
    y0 = Math.min(y0, points[i + 1]);
    y1 = Math.max(y1, points[i + 1]);
  }
  shape.length += length;
  shape.segments++;
  shape.boxes.push([x0 - room, y0 - room, x1 + room, y1 + room, knot]);
}

/**
 * A browser counts an arc in 32 bits, which can change the size of a flat arc many times over. So an arc is measured closely only where
 * that cannot happen: an angle within one turn, no radius below 1 / HUGE, no end point beyond HUGE, and the limits below.
 */
const HUGE = 2 ** 32;
/** The most the larger radius is of the smaller one, and the least half the chord is, in radii. */
const ORDINARY = 4096;
const SHORT = 1 / 64;
/** How far the end points may be from the origin, in smaller radii for each radius in half the chord. */
const DISTANT = 8192;
/** The same for an arc that takes the long way round on a chord over STRETCHED times its radii: it bulges by what a browser rounds. */
const NEARBY = 512;
const STRETCHED = 1.5;
/** What rounding moves, and from a radius of 1 the points may go to whole numbers: a side moves WHOLE, the length 10 times that. */
const SPARE = 1 + 1 / 32;
const WHOLE = 0.5;

/**
 * One arc of a path in all its frames: the longest chord, the lowest and the highest of both radii as they are written, and whether a
 * frame takes the long way round.
 */
type Spread = [chord: number, rxLow: number, rxHigh: number, ryLow: number, ryHigh: number, long: number];

/**
 * The outline of a path: never shorter than the drawn one, as a curve is no longer than the line through its points.
 * `spreads`: the path is a frame of a morph whose frames hold an arc. Between frames an arc can be far larger than in both, so each
 * is noted there and measured roughly, with the longest chord and the largest and smallest radius of all frames. A radius that
 * changes its sign, or is zero in only some frames, counts as the smallest radius there is.
 */
function pathShape(d: string, spreads?: Spread[]): Shape {
  const shape: Shape = { length: 0, segments: 0, boxes: [] };
  let command = '';
  let args: number[] = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  // the last control point, for the smooth curves
  let cx = 0;
  let cy = 0;
  let last = '';
  let arcs = 0;
  // how far rounding in 32 bits may have moved this point, the start of the part, and the last control point
  let drift = 0;
  let startDrift = 0;
  let lean = 0;
  const through = (points: number[], knot?: number): void => {
    let length = 0;
    for (let i = 2; i < points.length; i += 2) length += hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1]);
    add(shape, points, length, 0, knot);
  };
  const run = (): void => {
    const kind = command.toLowerCase();
    const relative = command === kind;
    const dx = relative ? x : 0;
    const dy = relative ? y : 0;
    const a = args;
    args = [];
    const n = a.length;
    const nextX = kind === 'z' ? startX : kind === 'v' ? x : a[kind === 'h' ? 0 : n - 2] + dx;
    const nextY = kind === 'z' ? startY : kind === 'h' ? y : a[n - 1] + dy;
    // a browser rounds each point: relative steps add that up, an absolute point ends it, but the line to it runs from the moved point
    const step = 2 ** -22 * (Math.abs(x) + Math.abs(y) + Math.abs(nextX) + Math.abs(nextY));
    const loose = kind === 'z' ? drift + startDrift : relative ? 0 : drift;
    let slack = step + loose;
    if (kind === 'z') drift = startDrift;
    else if (relative || kind === 'h' || kind === 'v') drift += step;
    else drift = 0;
    if (kind === 'm') {
      startDrift = drift;
      slack = 0;
      // a fill closes the part before this one
      if (last && last !== 'z') add(shape, [x, y, startX, startY], 0);
      add(shape, [nextX, nextY], 0);
      startX = nextX;
      startY = nextY;
      command = relative ? 'l' : 'L';
    } else if (kind === 'a') {
      // the end points may lie that much further apart than they are written, and an arc grows with that
      let chord = hypot(nextX - x, nextY - y) + step + loose;
      slack = 0;
      let rx = Math.abs(a[0]);
      let ry = Math.abs(a[1]);
      let small = Math.min(rx, ry);
      let long = a[3];
      if (spreads) {
        const all = (spreads[arcs++] ??= [chord, a[0], a[0], a[1], a[1], long]);
        all[0] = chord = Math.max(all[0], chord);
        all[1] = Math.min(all[1], a[0]);
        all[2] = Math.max(all[2], a[0]);
        all[3] = Math.min(all[3], a[1]);
        all[4] = Math.max(all[4], a[1]);
        all[5] = long = Math.max(all[5], long);
        rx = Math.max(-all[1], all[2]);
        ry = Math.max(-all[3], all[4]);
        // a radius of zero in every frame leaves a line
        small = Math.min(rx, ry) < ZERO ? 0 : Math.max(ZERO, Math.min(Math.max(all[1], -all[2]), Math.max(all[3], -all[4])));
      }
      if (small < ZERO) through([x, y, nextX, nextY]);
      else {
        const big = Math.max(rx, ry);
        const hx = (nextX - x) / 2;
        const hy = (nextY - y) / 2;
        // never too short, whatever the angle: the chord enlarged by the ratio of the radii
        const ratio = big / small;
        const around = 2 * PI * Math.max(rx, ry, (chord * ratio) / 2);
        const rough = long ? around : Math.min((PI / 2) * chord * ratio, around);
        const [s, c] = turn(a[2]);
        // half the chord measured in radii; from 1 the radii grow with it, and the arc is half an ellipse on the chord
        const half = hypot((c * hx + s * hy) / rx, (c * hy - s * hx) / ry);
        const far = Math.max(Math.abs(x), Math.abs(y), Math.abs(nextX), Math.abs(nextY));
        const out = rough / 2;
        const furthest = (long && half > STRETCHED ? NEARBY : DISTANT) * small * half;
        if (!spreads && Math.abs(a[2]) <= 360 && small * HUGE >= 1 && far <= HUGE && big <= ORDINARY * small && half >= SHORT && far + loose * 2 ** 22 <= furthest) {
          // a short arc stays in the ellipse on its chord, a long one within twice its own ellipse from the middle of the chord
          const reach = (long ? Math.max(2, half) : half) * SPARE;
          const lip = small * Math.max(1, half) * SPARE < 1 ? 0 : WHOLE;
          const wide = reach * hypot(rx * c, ry * s) + lip;
          const high = reach * hypot(rx * s, ry * c) + lip;
          // and never beyond the rough measure
          const box = [
            Math.max(x + hx - wide, Math.min(x, nextX) - out),
            Math.max(y + hy - high, Math.min(y, nextY) - out),
            Math.min(x + hx + wide, Math.max(x, nextX) + out),
            Math.min(y + hy + high, Math.max(y, nextY) + out),
          ];
          add(shape, box, Math.min(rough, PI * reach * big + 10 * lip));
        } else add(shape, [x, y, nextX, nextY], rough, out);
        shape.curved = true;
      }
    } else if (kind === 'c' || kind === 's' || kind === 'q' || kind === 't') {
      const points = [x, y];
      const smooth = kind === 's' ? last === 'c' || last === 's' : kind === 't' && (last === 'q' || last === 't');
      // a mirrored control point is off by what the one before it was, and in a chain of t that adds up
      const off = (smooth ? lean : 0) + step + (kind === 't' ? step + loose : 0);
      lean = kind === 't' ? off : step;
      slack = 2 * off + loose;
      if (kind === 's' || kind === 't') {
        points.push(smooth ? 2 * x - cx : x, smooth ? 2 * y - cy : y);
      }
      for (let i = 0; i < n; i += 2) points.push(a[i] + dx, a[i + 1] + dy);
      through(points, kind === 'c' || kind === 's' ? 0 : -1);
      shape.curved = true;
      cx = points[points.length - 4];
      cy = points[points.length - 3];
    } else through([x, y, nextX, nextY]);
    shape.length += slack;
    x = held(nextX);
    y = held(nextY);
    last = kind;
  };
  for (const [token] of d.matchAll(PATH_RE)) {
    const count = COUNTS.get(token.toLowerCase());
    if (count !== undefined) {
      command = token;
      args = [];
      if (count === 0) run();
      continue;
    }
    // a path is drawn up to its first mistake
    if (/^[a-z]/i.test(token)) break;
    const wanted = COUNTS.get(command.toLowerCase());
    if (!wanted) continue;
    let rest = token;
    const flag = (): boolean => wanted === 7 && (args.length === 3 || args.length === 4);
    // the two flags of an arc may be written without a space after them
    while (flag() && (rest[0] === '0' || rest[0] === '1')) {
      args.push(Number(rest[0]));
      rest = rest.slice(1);
    }
    if (!rest) continue;
    if (flag() || !/^[+-]?[.]?[0-9]/.test(rest)) break;
    args.push(num(rest));
    if (args.length === wanted) run();
  }
  return shape;
}

function polyline(p: number[], closed: boolean): Shape {
  const shape: Shape = { length: 0, segments: 0, boxes: [] };
  const n = p.length - (p.length % 2);
  for (let i = 0; i < n; i += 2) {
    if (i + 3 >= n && !closed) break;
    const j = i + 2 < n ? i + 2 : 0;
    add(shape, [p[i], p[i + 1], p[j], p[j + 1]], hypot(p[j] - p[i], p[j + 1] - p[i + 1]));
  }
  return shape;
}

function shapeOf(el: Element, view: State['view'], font: number): Shape | undefined {
  // the names say what a percentage is a part of: x, cx, rx, width; y, cy, ry, height; r
  const get = (name: string): number | undefined => length(el.getAttribute(name), view[/x|w/.test(name) ? 0 : /y|h/.test(name) ? 1 : 2], font);
  const at = (name: string): number => get(name) ?? 0;
  switch (el.localName) {
    case 'path': {
      // an arc changes only into the arc of another frame, so frames without one leave the arcs of the path as they are
      let morphs = false;
      for (let c = el.firstElementChild; c; c = c.nextElementSibling) morphs ||= /[aA]/.test(c.getAttribute('values') ?? '');
      const shape = pathShape(el.getAttribute('d') ?? '', morphs ? [] : undefined);
      for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
        const frames = (c.getAttribute('values') ?? '').split(';');
        const spreads: Spread[] = [];
        // the frames are read once for what every arc is in all of them, and then measured with that
        if (morphs) for (const frame of frames) pathShape(frame, spreads);
        for (const frame of frames) {
          const other = pathShape(frame, spreads);
          shape.length = Math.max(shape.length, other.length);
          shape.segments = Math.max(shape.segments, other.segments);
          shape.curved ||= other.curved;
          other.boxes.forEach((b, i) => {
            if (i < shape.boxes.length) widen(shape.boxes[i], b[0], b[1], b[2], b[3]);
            else shape.boxes.push(b);
          });
        }
      }
      return shape;
    }
    case 'polyline':
    case 'polygon':
      return polyline([...(el.getAttribute('points') ?? '').matchAll(NUMBERS_RE)].map((m) => num(m[0])), el.localName === 'polygon');
    case 'line':
      return polyline([at('x1'), at('y1'), at('x2'), at('y2')], false);
    case 'rect': {
      const x = at('x');
      const y = at('y');
      const right = x + Math.max(0, at('width'));
      const bottom = y + Math.max(0, at('height'));
      return { ...polyline([x, y, right, y, right, bottom, x, bottom], true), curved: el.hasAttribute('rx') || el.hasAttribute('ry') };
    }
    case 'circle':
    case 'ellipse': {
      const round = el.localName === 'circle';
      // a radius below zero is no radius, and then the other one counts for both
      const wide = Math.max(-1, get(round ? 'r' : 'rx') ?? -1);
      const high = round ? wide : Math.max(-1, get('ry') ?? -1);
      const rx = Math.max(0, wide < 0 ? high : wide);
      const ry = Math.max(0, high < 0 ? wide : high);
      const x = at('cx');
      const y = at('cy');
      const shape: Shape = { length: 0, segments: 0, boxes: [], curved: true };
      for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) add(shape, [x, y + sy * ry, x + sx * rx, y], (PI / 2) * Math.max(rx, ry));
      return shape;
    }
  }
  return undefined;
}

/** True for one rectangle with level and upright sides, which a browser clips to without any mask. */
const plainRect = (el: Element, shape: Shape): boolean =>
  shape.segments <= 5 &&
  !el.hasAttribute('rx') &&
  !el.hasAttribute('ry') &&
  !el.firstElementChild &&
  !/[acqst]/i.test(el.getAttribute('d') ?? '') &&
  el.localName !== 'circle' &&
  el.localName !== 'ellipse' &&
  shape.boxes.every((b) => b[0] === b[2] || b[1] === b[3]);

/**
 * What joining the shapes of a clip path costs: the pairs of segments whose boxes meet. A shape that moves can meet every
 * other one.
 */
function joining({ boxes, moving, apart }: Scope, checks: { left: number }): number {
  boxes.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
  let found = 0;
  let knots = 0;
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length && boxes[j][0] <= a[2]; j++) {
      if (--checks.left < 0) return NaN;
      const b = boxes[j];
      if (b[1] > a[3] || a[1] > b[3]) continue;
      const [one, other] = [Math.abs(a[4]), Math.abs(b[4])];
      if (one !== other && (moving.has(one) || moving.has(other))) continue;
      if (a[4] > 0 && a[4] === b[4]) knots++;
      else found++;
    }
  }
  return PAIR * (found + apart) + KNOT * knots;
}

const NO_CONTENT = new Set(['defs', 'linearGradient', 'radialGradient', 'title']);
const FIRST_REF_RE = /#([A-Za-z][\w.-]*)/;

/** The ids of the parts an animation moves or changes. It is not checked yet, so anything can be in it. */
function targetsOf(animation: unknown): Set<string> {
  const list = (of: unknown, key: string): unknown[] => {
    const value = (of as Record<string, unknown> | null | undefined)?.[key];
    return Array.isArray(value) ? value : [];
  };
  const found = new Set<string>();
  for (const clip of list(animation, 'clips')) {
    for (const track of list(clip, 'tracks')) {
      const target = String((track as ImageTrack | null)?.target);
      if (target.startsWith('part:')) found.add(target.slice(5));
    }
    for (const morph of list(clip, 'morphs')) found.add(String((morph as ImageMorph | null)?.target));
  }
  return found;
}

/**
 * The work of the dashes and of the masks and clip paths in a cleaned tree, whether shapes are too large, and how much
 * there is to draw of solid lines, fills, masks and clip paths. With an animation parts may move, grow and get a stroke.
 */
export function drawWork(root: Element, animation?: unknown): { dashes: number; masks: number; large: boolean; slow: number } {
  const animated = !!animation;
  const targets = targetsOf(animation);
  const box = plain(root.getAttribute('viewBox'));
  // an image can be shown stretched, cropped or at its own size, so the shortest side may fill the screen
  const [w, h] = [box[2] ?? 1, box[3] ?? 1];
  const whole = Math.min(w, h, PIXELS);
  const longer = Math.max(w, h);
  const scopes = new Map<string, Scope>();
  const scopeOf = (kind: string): Scope => ({
    kind, own: [0, 0, 0, 0, 0, 0, 0], uses: [], fitted: false, region: [false, 1], boxes: [], shapes: 0, sure: 0, straight: false,
    moving: new Set(), moved: 0, apart: 0,
  });
  const page = scopeOf('page');
  let largest = 0;
  let larger = 0;
  let slow = 0;
  const viewOf = (w: number, h: number): State['view'] => [w, h, hypot(w, h) / hypot(1, 1)];

  /** Counts an element and adds what it covers to `outer`. */
  const visit = (el: Element, parent: State, outer: Bounds): void => {
    const name = el.localName;
    const get = (attribute: string): string | null => el.getAttribute(attribute);
    let { scope, matrix, uneven, view, font, width, miter, dash, painted, inked, filled, visible, used, moving } = parent;
    const id = get('id');
    if (NO_CONTENT.has(name)) scope = undefined;
    else if (name === 'mask' || name === 'clipPath') {
      scope = scopeOf(name);
      matrix = SAME;
      used = false;
      moving = false;
      scope.fitted = get(name === 'mask' ? 'maskContentUnits' : 'clipPathUnits') === 'objectBoundingBox';
      if (name === 'mask') {
        const user = get('maskUnits') === 'userSpaceOnUse';
        const [w, h] = ['width', 'height'].map((side) => {
          const part = length(get(side), user ? MAX_NUMBER : 1, font) ?? -1;
          return part >= 0 ? part : user ? MAX_NUMBER : 1.2;
        });
        scope.region = [user, w * h];
      }
      if (id && !scopes.has(id)) scopes.set(id, scope);
    }
    // what moves with the whole clip path does not meet more of it
    if (name !== 'clipPath') moving ||= animated && ((!!id && targets.has(id)) || Array.from(el.children).some((c) => c.localName === 'animate'));
    // a transform of these two is ignored
    const own = name === 'mask' || name === 'tspan' ? SAME : transformOf(get('transform'));
    matrix = joined(matrix, own);
    if (name === 'svg' && el !== root) {
      const inner = plain(get('viewBox'));
      let w = length(get('width'), view[0], font) ?? -1;
      let h = length(get('height'), view[1], font) ?? -1;
      if (w < 0) w = view[0];
      if (h < 0) h = view[1];
      view = viewOf(w, h);
      if (inner.length === 4 && inner[2] > 0 && inner[3] > 0) {
        const x = w / inner[2];
        const y = h / inner[3];
        const zoom = Math.max(x, y);
        uneven *= ratio(x * x + y * y, x * y);
        matrix = joined(matrix, [zoom, 0, 0, zoom, 0, 0]);
        view = viewOf(inner[2], inner[3]);
      }
    }
    const size = get('font-size')?.toLowerCase() ?? '';
    const letter = FONTS.get(size) ?? (size === 'smaller' ? font / 1.2 : size === 'larger' ? font * 1.2 : length(size, font, font));
    if (letter !== undefined && letter >= 0) font = Math.min(letter, MAX_FONT);
    const thick = get('stroke-width')?.toLowerCase() === 'initial' ? 1 : length(get('stroke-width'), view[2], font);
    if (thick !== undefined && thick >= 0) width = thick;
    miter = Math.max(miter, length(get('stroke-miterlimit'), 1, font) ?? 0);
    const list = get('stroke-dasharray') ?? '';
    const parts = lengths(list, view[2], font, 4);
    if (NONE_RE.test(list)) dash = 0;
    // a list with a negative length is not valid and leaves the dashes of the parent
    else if (parts?.every((x) => x >= 0)) {
      let period = 0;
      for (const x of parts) period += Math.min(x, MAX_DASH);
      dash = period < ZERO ? 0 : parts.length / 2 / period;
    }
    // a binding or an animation can set the stroke of anything with an id
    const ink = get('stroke');
    if (ink !== null) inked = !NONE_RE.test(ink);
    painted = !!id || (ink === null ? painted : inked);
    const fill = get('fill');
    if (fill !== null) filled = !/^none$/i.test(fill);
    const shown = get('visibility')?.toLowerCase() ?? '';
    if (/^(visible|initial|hidden|collapse)$/.test(shown)) visible = /^[vi]/.test(shown);
    const effect = get('vector-effect')?.toLowerCase();
    const still = effect === 'non-scaling-stroke' || (effect === 'inherit' && parent.still);
    const scale = scaleOf(matrix);

    const bounds: Bounds = [FAR, FAR, -FAR, -FAR, name === 'svg' ? 1 : 0];
    const uses: [kind: string, id: string][] = [];
    if (scope) {
      for (const [attribute, kind] of [['mask', 'mask'], ['clip-path', 'clipPath']]) {
        const target = FIRST_REF_RE.exec(get(attribute) ?? '')?.[1];
        if (target) uses.push([kind, target]);
      }
      if (uses.length) used = true;
      const lines = painted ? dash : 0;
      let shape: Shape | undefined;
      if (name === 'text' || name === 'tspan') {
        let letters = 0;
        for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) letters += Array.from((c as Text).data.replace(/[ \t\r\n]+/g, '')).length;
        // no letter has an outline longer than about six times its size
        shape = { length: 6 * font * letters, segments: 20 * letters, boxes: [] };
        bounds[4] = 1;
      } else shape = shapeOf(el, view, font);
      if (shape) {
        const work = scope.own;
        const line = painted ? width : 0;
        for (const b of shape.boxes) widen(bounds, b[0], b[1], b[2], b[3]);
        if (scope === page && shape.boxes.length) {
          const side = (Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) * scale) / whole;
          const wide = still ? line / PIXELS : (line * scale) / whole;
          const straight = !shape.curved && side <= MAX_STRAIGHT;
          const size = (straight ? atMost(side, 1) : side) + wide;
          if (!(size <= largest)) largest = size;
          if (!(size <= 1)) larger += size - 1 + (straight && side > 1 ? atMost(wide, 1) * (side - 1) : 0);
          if (visible) {
            // no more of a segment is drawn than fits in the image
            const seen = Math.min(shape.length * scale, shape.segments * (w + h)) / longer;
            if (inked && width > 0) slow += seen * (1 + seen / SLOW_ONE);
            if (filled && shape.segments > 1) slow += SLOW_FILL * seen;
          }
        }
        if (used) {
          // the corners of a stroke reach this far; a stroke that does not scale has no size in these units
          const room = (line * miter) / 2;
          if (shape.boxes.length) widen(bounds, bounds[0] - room, bounds[1] - room, bounds[2] + room, bounds[3] + room);
          if (still && painted) bounds[4] = 1;
        }
        if (scope !== page) {
          work[0] += SHAPE + (animated ? GROWN_SEGMENT : SEGMENT) * shape.segments;
          work[1] += (shape.length * scale) / whole;
          work[6] += shape.segments;
          if (scope.kind === 'clipPath') {
            scope.straight = !scope.shapes && isStraight(matrix) && plainRect(el, shape);
            scope.shapes++;
            // a browser skips what is hidden or not directly in the clip path, and a binding can hide what has an id
            if (visible && !id && !bounds[4] && el.parentElement?.localName === 'clipPath') scope.sure++;
            if (moving) scope.moving.add(scope.shapes);
            scope.apart += shape.boxes.length * (moving ? scope.boxes.length : scope.moved);
            if (moving) scope.moved += shape.boxes.length;
            for (const b of shape.boxes) scope.boxes.push([...moved(matrix, b), b[4] < 0 ? -scope.shapes : scope.shapes]);
          }
        }
        if (lines > 0) {
          if (still) {
            // the pattern is in pixels of the screen
            const count = ((shape.length * scale) / whole) * PIXELS * lines;
            work[3] += count * width;
            work[4] += count;
          } else {
            const count = shape.length * lines;
            work[2] += count;
            work[3] += (count * width * scale * PIXELS) / whole;
          }
        }
      }
    }
    for (let c = el.firstElementChild; c; c = c.nextElementSibling) visit(c, { scope, matrix, uneven, view, font, width, miter, dash, painted, inked, filled, visible, still, used, moving }, bounds);
    if (!used) return;
    const wide = Math.max(0, bounds[2] - bounds[0]);
    const high = Math.max(0, bounds[3] - bounds[1]);
    const known = wide < FAR && high < FAR;
    if (!known) bounds[4] = 1;
    const reach = known ? scale * Math.max(wide, high) : NaN;
    const extent = bounds[4] ? Math.max(reach, 10 * whole) : reach;
    const part = scale / whole;
    const area = bounds[4] ? NaN : wide * part * high * part;
    const [a, b, c, d] = matrix;
    const skewed = uneven * ratio(a * a + b * b + c * c + d * d, a * d - b * c);
    const layer = name === 'g' || name === 'svg' ? Math.max(LAYER, (skewed * skewed) / UNEVEN) : 1;
    for (const [kind, target] of uses) scope!.uses.push({ kind, id: target, scale, straight: isStraight(matrix), extent, area, layer });
    if (scope && bounds[0] <= bounds[2]) widen(outer, ...moved(own, bounds));
    if (scope) outer[4] = Math.max(outer[4], bounds[4]);
  };
  const none: Bounds = [FAR, FAR, -FAR, -FAR, 0];
  visit(root, { scope: page, matrix: SAME, uneven: ratio(w * w + h * h, w * h), view: viewOf(w, h), font: 16, width: 1, miter: 4, dash: 0, painted: animated, inked: false, filled: true, visible: true, still: false, used: false, moving: false }, none);

  const checks = { left: MAX_CHECKS };
  let joins = 0;
  // no more of a segment is drawn than fits in the image
  const room = (w + h) / whole;
  let masked = 0;
  const totalOf = (scope: Scope, deep: number): Work => {
    if (scope.total) return scope.total;
    const sum: Work = [...scope.own];
    if (scope.busy || deep > MAX_REFERENCES_DEEP) return [NaN, 0, 0, 0, 0, 0, 0];
    scope.busy = true;
    if (scope.kind === 'clipPath' && scope.shapes > 1 && scope.sure <= JOINED_SHAPES) joins += joining(scope, checks);
    for (const use of scope.uses) {
      const found = scopes.get(use.id);
      // a browser makes a layer for a mask that does not exist too
      const target = found?.kind === use.kind ? found : scopeOf(use.kind);
      const inner = totalOf(target, deep + 1);
      sum[0] += USE;
      if (!animated && target.straight && target.shapes === 1 && !target.uses.length && use.straight) continue;
      const scale = target.fitted ? use.extent : use.scale;
      const [user, size] = target.region;
      const most = use.kind === 'mask' || target.uses.length ? MASK_USE : CLIP_USE;
      const covered = size * (user ? (use.scale / whole) * (use.scale / whole) : use.area);
      sum[0] += inner[0];
      sum[1] += inner[1] * scale;
      sum[2] += inner[2];
      sum[3] += inner[3] * scale;
      sum[4] += inner[4] * scale;
      sum[5] += (most * (scope === page && !animated ? atMost(SPREAD * covered, 1) : 1) + inner[5]) * (use.kind === 'mask' ? use.layer : 1);
      sum[6] += inner[6];
      if (scope === page) masked += Math.min(inner[1] * scale, inner[6] * room);
    }
    scope.busy = false;
    scope.total = sum;
    return sum;
  };
  const all = [...totalOf(page, 0)];
  // a browser also follows the references of what nothing uses
  for (const scope of scopes.values()) {
    if (scope.total) continue;
    const rest = totalOf(scope, 0);
    rest.forEach((x, i) => (all[i] += x));
    masked += Math.min(rest[1], rest[6] * room);
  }
  const grown = animated ? GROWN : 1;
  const count = all[2] + all[4] * grown;
  const wider = (all[3] * grown) / 1000 + (animated ? DASH_WIDE * all[2] : 0);
  return {
    dashes: DASH * count + atMost(wider, DASH_WIDE * count),
    masks: all[0] + all[5] + LENGTH * all[1] + joins,
    large: !(largest <= MAX_LARGER && larger <= MAX_LARGER_SUM),
    slow: slow + (masked * whole) / longer,
  };
}

/** What makes an image too heavy to save, and whether an image that can be saved may take seconds to draw. */
export function drawCheck(root: Element, animation?: unknown): { limit: ImageDrawLimit | undefined; slow: boolean } {
  const { dashes, masks, large, slow } = drawWork(root, animation);
  const limit = dashes + masks <= MAX_WORK ? (large ? 'drawn_too_large' : undefined) : dashes > masks ? 'too_many_dashes' : 'masks_too_heavy';
  return { limit, slow: !limit && slow > SLOW };
}

/** What makes an image too heavy to save, or undefined when it draws in time. */
export function drawLimit(root: Element, animation?: unknown): ImageDrawLimit | undefined {
  return drawCheck(root, animation).limit;
}
