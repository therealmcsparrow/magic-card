import type { ImageDrawLimit } from '../contracts/image-draw-limit';

/**
 * The work a browser does to draw an image, estimated from the cleaned tree. Only what can freeze a page counts: dashes,
 * masks and clip paths. Magic Card Utils image_limits.py does the same sums in the same order and must refuse the same
 * images, so a change here is a change there. Every number is held within FAR, so no sum gives infinity or NaN.
 */

/** The most work of an image that may be saved. One unit is about a millisecond of drawing on a desktop computer. */
const MAX_WORK = 1500;
/** A dash, and the most a dash costs more when its line is wide. */
const DASH = 0.005;
const DASH_WIDE = 0.3;
const MASK_USE = 4;
const CLIP_USE = 1.5;
const RECT_CLIP_USE = 0.1;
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
const FAR = 1e9;
const NEAR = 1e-9;
const PI = 3.141592653589793;

/** The last number names the shape of a cubic curve, and is -1 for any other segment. */
type Box = [x0: number, y0: number, x1: number, y1: number, knot: number];
type Matrix = [number, number, number, number, number, number];
interface Shape {
  length: number;
  segments: number;
  boxes: Box[];
}
/** Work, drawn length, dashes, dashes by width, and dashes of strokes that do not scale. */
type Work = [number, number, number, number, number];
interface Scope {
  kind: string;
  own: Work;
  uses: { kind: string; id: string; scale: number; straight: boolean }[];
  /** A clip path: the segments of its shapes, how many shapes surely draw, and whether only one plain rectangle does. */
  boxes: Box[];
  shapes: number;
  sure: number;
  straight: boolean;
  total?: Work;
  busy?: boolean;
}
interface State {
  scope: Scope | undefined;
  matrix: Matrix;
  /** The longest side of the user space. */
  side: number;
  font: number;
  width: number;
  /** Dashes in one unit of length. */
  dash: number;
}

const NUMBER = '[+-]?(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)(?:[eE][+-]?[0-9]+)?';
const PATH_RE = new RegExp(`[A-Za-z]|${NUMBER}`, 'g');
const NUMBERS_RE = new RegExp(NUMBER, 'g');
const LENGTHS_RE = new RegExp(`(${NUMBER})(%|[a-zA-Z]*)`, 'g');
const TRANSFORM_RE = /([a-zA-Z]+)[ \t\r\n]*\(([^()]*)\)/g;
const UNITS: Record<string, number> = { '': 1, px: 1, rem: 16, cm: 37.8, mm: 3.78, q: 0.945, in: 96, pt: 1.333, pc: 16 };
const COUNTS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

const held = (x: number): number => Math.max(-FAR, Math.min(FAR, x));
const num = (text: string): number => held(Number(text));
const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);

function lengths(text: string | null, side: number, font: number): number[] {
  return Array.from((text ?? '').matchAll(LENGTHS_RE), (m) => {
    const unit = m[2].toLowerCase();
    return num(m[1]) * (unit === '%' ? side / 100 : unit === 'em' ? font : unit === 'ex' || unit === 'ch' ? font / 2 : (UNITS[unit] ?? 10));
  });
}

const numbers = (text: string | null): number[] => Array.from((text ?? '').matchAll(NUMBERS_RE), (m) => num(m[0]));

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

function transformed(m: Matrix, text: string | null): Matrix {
  for (const [, name, args] of (text ?? '').matchAll(TRANSFORM_RE)) {
    const v = numbers(args);
    const kind = name.toLowerCase();
    const x = v[0] ?? 0;
    const y = v[1] ?? 0;
    let t: Matrix = [1, 0, 0, 1, 0, 0];
    if (kind === 'matrix' && v.length > 5) t = v.slice(0, 6) as Matrix;
    else if (kind === 'translate') t = [1, 0, 0, 1, x, y];
    else if (kind === 'scale' && v.length) t = [x, 0, 0, v.length > 1 ? y : x, 0, 0];
    else if (kind === 'rotate') {
      const [s, c] = turn(x);
      const cx = v[1] ?? 0;
      const cy = v[2] ?? 0;
      t = [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy];
    } else if (kind === 'skewx' || kind === 'skewy') {
      const [s, c] = turn(x);
      const tan = s / (Math.abs(c) < 1e-6 ? 1e-6 : c);
      t = kind === 'skewx' ? [1, 0, tan, 1, 0, 0] : [1, tan, 0, 1, 0, 0];
    }
    m = [
      m[0] * t[0] + m[2] * t[1],
      m[1] * t[0] + m[3] * t[1],
      m[0] * t[2] + m[2] * t[3],
      m[1] * t[2] + m[3] * t[3],
      m[0] * t[4] + m[2] * t[5] + m[4],
      m[1] * t[4] + m[3] * t[5] + m[5],
    ];
  }
  return m.map(held) as Matrix;
}

const scaleOf = (m: Matrix): number => Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1], m[2] * m[2] + m[3] * m[3]));
/** A transform that keeps the sides of a rectangle level and upright. */
const isStraight = (m: Matrix): boolean =>
  (Math.abs(m[1]) < 1e-9 && Math.abs(m[2]) < 1e-9) || (Math.abs(m[0]) < 1e-9 && Math.abs(m[3]) < 1e-9);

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

/** The outline of a path: never shorter than the drawn one, because a curve is no longer than the line through its points. */
function pathShape(d: string): Shape {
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
    if (kind === 'm') {
      startX = nextX;
      startY = nextY;
      command = relative ? 'l' : 'L';
    } else if (kind === 'a') {
      const chord = hypot(nextX - x, nextY - y);
      const rx = Math.abs(a[0]);
      const ry = Math.abs(a[1]);
      const small = Math.min(rx, ry);
      if (small === 0) through([x, y, nextX, nextY]);
      else {
        const ratio = Math.max(rx, ry) / Math.max(small, NEAR);
        const around = 2 * PI * Math.max(rx, ry, (chord * ratio) / 2);
        const length = a[3] ? around : Math.min((PI / 2) * chord * ratio, around);
        add(shape, [x, y, nextX, nextY], length, length / 2);
      }
    } else if (kind === 'c' || kind === 's' || kind === 'q' || kind === 't') {
      const points = [x, y];
      if (kind === 's' || kind === 't') {
        const smooth = kind === 's' ? last === 'c' || last === 's' : last === 'q' || last === 't';
        points.push(smooth ? 2 * x - cx : x, smooth ? 2 * y - cy : y);
      }
      for (let i = 0; i < n; i += 2) points.push(a[i] + dx, a[i + 1] + dy);
      through(points, kind === 'c' || kind === 's' ? 0 : -1);
      cx = points[points.length - 4];
      cy = points[points.length - 3];
    } else through([x, y, nextX, nextY]);
    x = held(nextX);
    y = held(nextY);
    last = kind;
  };
  for (const [token] of d.matchAll(PATH_RE)) {
    const count = COUNTS[token.toLowerCase()];
    if (count !== undefined) {
      command = token;
      args = [];
      if (count === 0) run();
      continue;
    }
    // a path is drawn up to its first mistake
    if (/^[a-z]/i.test(token)) break;
    const wanted = COUNTS[command.toLowerCase()];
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

function shapeOf(el: Element, side: number, font: number): Shape | undefined {
  const get = (name: string): number | undefined => lengths(el.getAttribute(name), side, font)[0];
  const at = (name: string): number => get(name) ?? 0;
  switch (el.localName) {
    case 'path': {
      let shape = pathShape(el.getAttribute('d') ?? '');
      for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
        for (const frame of (c.getAttribute('values') ?? '').split(';')) {
          const other = pathShape(frame);
          if (other.length > shape.length) shape = other;
        }
      }
      return shape;
    }
    case 'polyline':
    case 'polygon':
      return polyline(numbers(el.getAttribute('points')), el.localName === 'polygon');
    case 'line':
      return polyline([at('x1'), at('y1'), at('x2'), at('y2')], false);
    case 'rect': {
      const x = at('x');
      const y = at('y');
      const right = x + Math.max(0, at('width'));
      const bottom = y + Math.max(0, at('height'));
      return polyline([x, y, right, y, right, bottom, x, bottom], true);
    }
    case 'circle':
    case 'ellipse': {
      const round = el.localName === 'circle';
      const rx = Math.max(0, (round ? get('r') : (get('rx') ?? get('ry'))) ?? 0);
      const ry = Math.max(0, (round ? get('r') : (get('ry') ?? get('rx'))) ?? 0);
      const x = at('cx');
      const y = at('cy');
      const shape: Shape = { length: 0, segments: 0, boxes: [] };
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

/** What joining the shapes of a clip path costs: the pairs of segments whose boxes meet. */
function joining(boxes: Box[], checks: { left: number }): number {
  boxes.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
  let found = 0;
  let knots = 0;
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length && boxes[j][0] <= a[2]; j++) {
      if (--checks.left < 0) return FAR;
      if (boxes[j][1] > a[3] || a[1] > boxes[j][3]) continue;
      if (a[4] >= 0 && a[4] === boxes[j][4]) knots++;
      else found++;
    }
  }
  return PAIR * found + KNOT * knots;
}

const NO_CONTENT = new Set(['defs', 'linearGradient', 'radialGradient', 'title']);
const FIRST_REF_RE = /#([A-Za-z][\w.-]*)/;

/** The work of the dashes and of the masks and clip paths in a cleaned tree. */
export function drawWork(root: Element): { dashes: number; masks: number } {
  const view = numbers(root.getAttribute('viewBox'));
  const whole = Math.max(view[2] ?? 1, view[3] ?? 1, NEAR);
  const scopes = new Map<string, Scope>();
  const scopeOf = (kind: string): Scope => ({ kind, own: [0, 0, 0, 0, 0], uses: [], boxes: [], shapes: 0, sure: 0, straight: false });
  const page = scopeOf('page');

  const visit = (el: Element, parent: State): void => {
    const name = el.localName;
    let { scope, matrix, side, font, width, dash } = parent;
    const holder = name === 'mask' || name === 'clipPath';
    if (NO_CONTENT.has(name)) scope = undefined;
    else if (holder) {
      scope = scopeOf(name);
      matrix = [1, 0, 0, 1, 0, 0];
      const id = el.getAttribute('id');
      if (id && !scopes.has(id)) scopes.set(id, scope);
    }
    matrix = transformed(matrix, el.getAttribute('transform'));
    if (el.getAttribute(name === 'mask' ? 'maskContentUnits' : 'clipPathUnits') === 'objectBoundingBox' && holder) {
      matrix = matrix.map((x, i) => (i < 4 ? held(x * side) : x)) as Matrix;
    }
    if (name === 'svg' && el !== root) {
      const box = numbers(el.getAttribute('viewBox'));
      if (box.length === 4 && box[2] > 0 && box[3] > 0) {
        const w = lengths(el.getAttribute('width'), side, font)[0] ?? side;
        const h = lengths(el.getAttribute('height'), side, font)[0] ?? side;
        const zoom = held(Math.max(w / box[2], h / box[3]));
        matrix = matrix.map((x, i) => (i < 4 ? held(x * zoom) : x)) as Matrix;
        side = Math.max(box[2], box[3]);
      }
    }
    const size = el.getAttribute('font-size');
    if (size !== null) {
      const letter = /%/.test(size) ? (font * (numbers(size)[0] ?? 100)) / 100 : (lengths(size, side, font)[0] ?? font);
      if (letter >= 0) font = held(letter);
    }
    const thick = lengths(el.getAttribute('stroke-width'), side, font)[0];
    if (thick !== undefined && thick >= 0) width = thick;
    const list = el.getAttribute('stroke-dasharray');
    if (list !== null) {
      const items = lengths(list, side, font);
      let period = 0;
      for (const x of items) period += x;
      if (/none/i.test(list) || (items.length && period === 0)) dash = 0;
      // a list with a negative length is not valid and leaves the dashes of the parent
      else if (items.length && items.every((x) => x >= 0)) dash = held(items.length / 2 / period);
    }
    const scale = scaleOf(matrix);

    if (scope) {
      for (const [attribute, kind] of [['mask', 'mask'], ['clip-path', 'clipPath']]) {
        const id = FIRST_REF_RE.exec(el.getAttribute(attribute) ?? '')?.[1];
        if (id) scope.uses.push({ kind, id, scale, straight: isStraight(matrix) });
      }
      let shape: Shape | undefined;
      if (name === 'text' || name === 'tspan') {
        let letters = 0;
        for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) letters += Array.from((c as Text).data.replace(/[ \t\r\n]+/g, '')).length;
        // no letter has an outline longer than about six times its size
        shape = { length: 6 * font * letters, segments: 20 * letters, boxes: [] };
      } else if (dash > 0 || scope !== page) shape = shapeOf(el, side, font);
      if (shape) {
        const own = scope.own;
        if (scope !== page) {
          own[0] += SHAPE + SEGMENT * shape.segments;
          own[1] += (shape.length * scale) / whole;
          if (scope.kind === 'clipPath') {
            scope.straight = !scope.shapes && isStraight(matrix) && plainRect(el, shape);
            scope.shapes++;
            if (!el.hasAttribute('visibility') && shape.segments) scope.sure++;
            for (const b of shape.boxes) {
              const x = [b[0], b[2], b[0], b[2]].map((v, i) => matrix[0] * v + matrix[2] * b[i < 2 ? 1 : 3] + matrix[4]);
              const y = [b[0], b[2], b[0], b[2]].map((v, i) => matrix[1] * v + matrix[3] * b[i < 2 ? 1 : 3] + matrix[5]);
              scope.boxes.push([Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y), b[4] < 0 ? -1 : scope.shapes]);
            }
          }
        }
        if (dash > 0) {
          if (el.getAttribute('vector-effect') === 'non-scaling-stroke') {
            // the pattern is in pixels of the screen; an image of 1000 pixels is assumed
            const count = ((shape.length * scale) / whole) * 1000 * dash;
            own[3] += count * width;
            own[4] += count;
          } else {
            const count = shape.length * dash;
            own[2] += count;
            own[3] += (count * width * scale * 1000) / whole;
          }
        }
      }
    }
    for (let c = el.firstElementChild; c; c = c.nextElementSibling) visit(c, { scope, matrix, side, font, width, dash });
  };
  visit(root, { scope: page, matrix: [1, 0, 0, 1, 0, 0], side: whole, font: 16, width: 1, dash: 0 });

  const checks = { left: MAX_CHECKS };
  let joins = 0;
  const totalOf = (scope: Scope, deep: number): Work => {
    if (scope.total) return scope.total;
    const sum: Work = [...scope.own];
    if (scope.busy) return sum;
    if (deep > MAX_REFERENCES_DEEP) return [FAR, 0, 0, 0, 0];
    scope.busy = true;
    if (scope.kind === 'clipPath' && scope.shapes > 1 && scope.sure <= JOINED_SHAPES) joins += joining(scope.boxes, checks);
    for (const use of scope.uses) {
      const target = scopes.get(use.id);
      if (target?.kind !== use.kind) continue;
      const inner = totalOf(target, deep + 1);
      const rect = target.straight && target.shapes === 1 && !target.uses.length && use.straight;
      sum[0] += (use.kind === 'mask' || target.uses.length ? MASK_USE : rect ? RECT_CLIP_USE : CLIP_USE) + (rect ? 0 : inner[0]);
      if (!rect) sum[1] += inner[1] * use.scale;
      sum[2] += inner[2];
      sum[3] += inner[3] * use.scale;
      sum[4] += inner[4] * use.scale;
    }
    for (let i = 0; i < 5; i++) sum[i] = Math.min(sum[i], FAR);
    scope.busy = false;
    scope.total = sum;
    return sum;
  };
  const all = totalOf(page, 0);
  const count = all[2] + all[4];
  return { dashes: DASH * count + Math.min(DASH_WIDE * count, all[3] / 1000), masks: all[0] + LENGTH * all[1] + joins };
}

/** What makes an image too heavy to save, or undefined when it draws in time. */
export function drawLimit(root: Element): ImageDrawLimit | undefined {
  const { dashes, masks } = drawWork(root);
  return dashes + masks <= MAX_WORK ? undefined : dashes > masks ? 'too_many_dashes' : 'masks_too_heavy';
}
