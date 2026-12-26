// One command to the Magic Card Utils library (mcu-library), with its failures as a few problems. Shared by every client.

export interface Hass {
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
}

export type LibraryProblem = 'missing' | 'readonly' | 'conflict' | 'full' | 'invalid' | 'unreachable';

export class LibraryError extends Error {
  constructor(public problem: LibraryProblem) {
    super(problem);
  }
}

/** What a rejected call means: the server's `error.code` as one of a few problems. */
export function libraryProblem(e: unknown): LibraryProblem {
  const c = typeof e === 'object' && e ? (e as { code?: unknown }).code : undefined;
  return c === 'unknown_command' ? 'missing' : c === 'unauthorized' ? 'readonly' : c === 'conflict' ? 'conflict' : c === 'library_full' ? 'full' : c === 'invalid_format' ? 'invalid' : 'unreachable';
}

/** One library command. A failure throws what `make` builds from the problem and the server's own error (none when there is no connection). */
export async function libraryCall<T>(hass: Hass | undefined, msg: Record<string, unknown>, make: (problem: LibraryProblem, raw?: unknown) => Error = (p) => new LibraryError(p)): Promise<T> {
  if (!hass?.callWS) throw make('missing');
  try {
    return await hass.callWS<T>(msg);
  } catch (e) {
    throw make(libraryProblem(e), e);
  }
}
