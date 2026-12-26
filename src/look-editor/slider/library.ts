import { CMD, type SavedSlider, type SliderSummary } from '../../contracts/mcu-library';
import { libraryCall, type Hass, type LibraryProblem } from '../../services/library-call';

// Reads the saved sliders of Magic Card Utils: the list and single sliders, failures as short codes.

/** `missing`: no connection or no Magic Card Utils. `unsupported`: a Magic Card Utils from before saved sliders. */
export type SliderProblem = LibraryProblem | 'unsupported';

export class SliderLibraryError extends Error {
  constructor(public problem: SliderProblem) {
    super(problem);
  }
}

const utilsHere = (): boolean => (window as unknown as { magicCardUtils?: unknown }).magicCardUtils !== undefined;

const call = <T>(h: Hass | undefined, msg: Record<string, unknown>): Promise<T> =>
  libraryCall<T>(h, msg, (problem, raw) => new SliderLibraryError(problem === 'missing' && raw !== undefined && utilsHere() ? 'unsupported' : problem));

/** The named part of a reply; an empty or malformed reply is a failure like any other. */
const part =
  <T>(key: string, ok: (v: unknown) => boolean) =>
  (reply: unknown): T => {
    const v = (reply as Record<string, unknown> | null | undefined)?.[key];
    if (!ok(v)) throw new SliderLibraryError('unreachable');
    return v as T;
  };

/** The list, without the drawings themselves. */
export const listSliders = (h?: Hass): Promise<SliderSummary[]> => call<unknown>(h, { type: CMD.slidersList }).then(part<SliderSummary[]>('sliders', Array.isArray));

/** The sliders with their drawings; one that is gone is not in the answer. */
export const getSliders = (h: Hass | undefined, ids: string[]): Promise<SavedSlider[]> => call<unknown>(h, { type: CMD.slidersGet, ids }).then(part<SavedSlider[]>('sliders', Array.isArray));

export const getSlider = (h: Hass | undefined, id: string): Promise<SavedSlider | undefined> => getSliders(h, [id]).then((list) => list[0]);
