import { CMD, type SavedDesign, type SavedDesignInput, type SavedDesignModule } from '../../contracts/mcu-library';
import { libraryCall, type Hass } from '../../services/library-call';
import { SliderLibraryError as LibraryError } from '../slider/library';

// Reads and writes the saved designs of Magic Card Utils. Failures are the short codes of the slider library: `missing` (no
// connection or no Magic Card Utils) and `unsupported` (a Magic Card Utils from before saved designs) among them.

export { LibraryError };
const utilsHere = (): boolean => (window as unknown as { magicCardUtils?: unknown }).magicCardUtils !== undefined;

const call = (h: Hass | undefined, msg: Record<string, unknown>): Promise<Record<string, unknown> | undefined> =>
  libraryCall(h, msg, (problem, raw) => new LibraryError(problem === 'missing' && raw !== undefined && utilsHere() ? 'unsupported' : problem));

/** The saved designs of one module, by name. */
export async function listDesigns(h: Hass | undefined, module: SavedDesignModule): Promise<SavedDesign[]> {
  const all = (await call(h, { type: CMD.designsList }))?.designs;
  if (!Array.isArray(all)) throw new LibraryError('unreachable');
  return (all as SavedDesign[])
    .filter((d) => d?.module === module && typeof d.id === 'string' && typeof d.name === 'string' && d.name !== '')
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

/** Saves a new design; the answer is the design as it was stored. */
export async function saveDesign(h: Hass | undefined, design: SavedDesignInput): Promise<SavedDesign> {
  let answer: Record<string, unknown> | undefined;
  try {
    answer = await call(h, { type: CMD.designsSave, design });
  } catch (err) {
    // what is sent has passed the checks here, so an older Magic Card Utils does not know the module
    const older = design.module !== 'button' && design.module !== 'gauge' && (err as { problem?: string }).problem === 'invalid';
    throw older ? new LibraryError('unsupported') : err;
  }
  const saved = answer?.design as SavedDesign | undefined;
  if (typeof saved?.id !== 'string') throw new LibraryError('unreachable');
  return saved;
}
