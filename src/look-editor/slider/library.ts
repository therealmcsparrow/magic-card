import { CMD, type SavedSlider, type SavedSliderInput, type SliderSummary } from '../../contracts/mcu-library';
import { libraryCall, type Hass, type LibraryProblem } from '../../services/library-call';
import { t } from '../i18n';

// The saved sliders of Magic Card Utils: the one client for the slider commands, failures as short codes.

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

/** What to tell the user about `unsupported`. */
export const unsupportedText = (): string => t('look-editor.library.saved-sliders-need-a-newer-magic-card-utils');

/** The named part of a reply; an empty or malformed reply is a failure like any other. */
const part =
  <T>(key: string, ok: (v: unknown) => boolean) =>
  (reply: unknown): T => {
    const v = (reply as Record<string, unknown> | null | undefined)?.[key];
    if (!ok(v)) throw new SliderLibraryError('unreachable');
    return v as T;
  };
const isObject = (v: unknown): boolean => typeof v === 'object' && v !== null;

/** The list, without the drawings themselves. */
export const listSliders = (h?: Hass): Promise<SliderSummary[]> => call<unknown>(h, { type: CMD.slidersList }).then(part<SliderSummary[]>('sliders', Array.isArray));

/** The sliders with their drawings; one that is gone is not in the answer. */
export const getSliders = (h: Hass | undefined, ids: string[]): Promise<SavedSlider[]> => call<unknown>(h, { type: CMD.slidersGet, ids }).then(part<SavedSlider[]>('sliders', Array.isArray));

export const getSlider = (h: Hass | undefined, id: string): Promise<SavedSlider | undefined> => getSliders(h, [id]).then((list) => list[0]);

/** Without an id the library makes one. `baseUpdatedAt`: refuse with `conflict` when the stored slider is newer. */
export const saveSlider = (h: Hass | undefined, slider: SavedSliderInput, baseUpdatedAt?: string): Promise<SavedSlider> =>
  call<unknown>(h, { type: CMD.slidersSave, slider, ...(baseUpdatedAt ? { base_updated_at: baseUpdatedAt } : {}) }).then(part<SavedSlider>('slider', isObject));

export const deleteSlider = (h: Hass | undefined, id: string): Promise<void> => call<unknown>(h, { type: CMD.slidersDelete, slider_id: id }).then(() => undefined);
