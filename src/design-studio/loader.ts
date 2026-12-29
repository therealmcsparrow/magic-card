import type { DesignModule } from '../contracts/design-studio';
import type { StudioPartFile } from './plugin';

// Loads the part of the design studio for one module, the first time that module is designed.

/** Runs an import(), with another URL after a failure. */
type Get = <T>(load: () => Promise<T>) => Promise<T>;
type Files = Partial<Record<DesignModule, (get: Get) => Promise<StudioPartFile>>>;

const shared = (get: Get) => get(() => import(/* webpackChunkName: "design-parts" */ './part-files'));
const REAL: Files = {
  slider: async (get) => get((await shared(get)).slider),
  button: async (get) => get((await shared(get)).button),
  gauge: async (get) => get((await shared(get)).gauge),
  bar: async (get) => get((await shared(get)).bar),
  graphs: async (get) => get((await shared(get)).graphs),
  clock: async (get) => get((await shared(get)).clock),
  weather: async (get) => get((await shared(get)).weather),
  light: async (get) => get((await shared(get)).light),
  forecast: async (get) => get((await shared(get)).forecast),
  separator: async (get) => get((await shared(get)).separator),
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
  const get: Get = (load) => {
    if (!n || typeof __webpack_require__ === 'undefined') return load();
    const u = __webpack_require__.u;
    __webpack_require__.u = (id) => `${u(id)}?r=${n}`;
    try {
      return load();
    } finally {
      __webpack_require__.u = u;
    }
  };
  try {
    return await files[module]!(get);
  } catch (err) {
    failed.set(module, n + 1);
    throw err;
  }
}
