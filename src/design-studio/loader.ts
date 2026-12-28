import type { DesignModule } from '../contracts/design-studio';
import type { StudioPartFile } from './plugin';

// Loads the part of the design studio for one module, the first time that module is designed.

type Files = Partial<Record<DesignModule, () => Promise<StudioPartFile>>>;

const REAL: Files = {
  slider: () => import(/* webpackChunkName: "design-slider" */ './slider/part'),
  button: () => import(/* webpackChunkName: "design-button" */ './button/part'),
  gauge: () => import(/* webpackChunkName: "design-gauge" */ './gauge/part'),
};
let files = REAL;

declare const __webpack_require__: { u: (id: unknown) => string } | undefined;
const failed = new Map<DesignModule, number>();

/** Test seam: other files, or without an argument the real ones. */
export function setPartFiles(other?: Files): void {
  files = other ?? REAL;
  failed.clear();
}

export const hasPart = (module: unknown): module is DesignModule => typeof module === 'string' && Object.prototype.hasOwnProperty.call(files, module);

/**
 * The part for a module. Browsers remember a failed import() of a URL, so a try after a failure asks for another URL; webpack
 * reads the URL while import() is being called.
 */
export async function loadPart(module: DesignModule): Promise<StudioPartFile> {
  const n = failed.get(module) ?? 0;
  const load = files[module]!;
  try {
    if (!n || typeof __webpack_require__ === 'undefined') return await load();
    const u = __webpack_require__.u;
    __webpack_require__.u = (id) => `${u(id)}?r=${n}`;
    let file: Promise<StudioPartFile>;
    try {
      file = load();
    } finally {
      __webpack_require__.u = u;
    }
    return await file;
  } catch (err) {
    failed.set(module, n + 1);
    throw err;
  }
}
