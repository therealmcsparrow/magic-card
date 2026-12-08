import { LIBRARY_CARDS_REVISION, LOAD_TIMEOUT_MS } from '../contracts/preset-transfer';
import type { LibraryCards } from '../contracts/preset-transfer';

// The one import() of the library-cards chunk. Resolves undefined, never rejects (import failure, LOAD_TIMEOUT_MS, unknown revision); the next call tries again.

let pending: Promise<LibraryCards | undefined> | undefined;

export function loadLibraryCards(): Promise<LibraryCards | undefined> {
  pending ??= Promise.race([import(/* webpackChunkName: "library-cards" */ '../library-cards/chunk').then((m) => m.cards), new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), LOAD_TIMEOUT_MS))]).then(
    (c) => {
      if (c?.revision === LIBRARY_CARDS_REVISION) return c;
      pending = undefined;
      return undefined;
    },
    (err: unknown) => {
      pending = undefined;
      console.warn('Magic Card: library cards not loaded', err);
      return undefined;
    },
  );
  return pending;
}
