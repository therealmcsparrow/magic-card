import { STUDIO_RULER_STORAGE_KEY } from '../../contracts/studio-frame';

declare const __MC_STUDIO_RULER__: boolean | undefined;

/** Build flag: true only in development builds; production folds it to false and drops the dynamic import below. */
const BUILT_IN: boolean = typeof __MC_STUDIO_RULER__ !== 'undefined' && __MC_STUDIO_RULER__;

/**
 * Developer ruler gate. In a development build with localStorage 'mc-studio-ruler' = '1' it loads the ruler overlay
 * for the frame; everywhere else it does nothing. Returns a detach function (always safe to call).
 */
export function attachRuler(frame: HTMLElement): () => void {
  if (!BUILT_IN) return () => {};
  let on: boolean;
  try { on = localStorage.getItem('mc-studio-ruler') === '1'; } catch { on = false; }
  if (!on) return () => {};
  let stop = (): void => {};
  let gone = false;
  void import('./studio-ruler').then((m) => {
    if (gone) return;
    stop = m.mountRuler(frame);
  });
  return () => { gone = true; stop(); };
}

void STUDIO_RULER_STORAGE_KEY;
