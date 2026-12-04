import { motionState } from './motion-gate';

/** The viewer asks for less motion (prefers-reduced-motion). The state of the motion gate; the card, the pause strip and the sequence player share it. */
export const reducedMotion = (): boolean => motionState().reduced;
