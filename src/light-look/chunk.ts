import { VERSION } from '../version';

// Chunk entry of dist/magic-card-light-look.js: a light with `light_options`, loaded by the controls chunk.
declare const __MC_BUILD_VERSION__: string | undefined;

export const BUILD: string = typeof __MC_BUILD_VERSION__ === 'string' ? __MC_BUILD_VERSION__ : VERSION;

export function install(): void {}

export { lightLook } from './view';
export { lightLookStyles as styles } from './styles';
