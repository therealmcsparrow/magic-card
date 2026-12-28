import { BUILD_VERSION } from '../utils/build-version';
import { ButtonStates, type ButtonStatesHost } from './run';

/** Chunk entry of dist/magic-card-button-states.js: a look per state of a button, and the signs after a tap. */

export const BUILD: string = BUILD_VERSION;

export { buttonStateStyles as styles } from './style';

/** What the card calls into (a plain object, so the entry never imports this file at run time). */
export const api = { create: (host: ButtonStatesHost): ButtonStates => new ButtonStates(host) } as const;

export function install(): void {}
