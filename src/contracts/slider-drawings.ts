/** Contract: slider drawings. Version 1.0.0. The `drawings` key of a slider look: up to three SVG texts of the user's own,
 * kept in the card's config, drawn for a horizontal slider. The card shows each only as a picture or a mask. */

export const SLIDER_DRAWINGS_CONTRACT = '1.0.0';

export type DrawingPart = 'track' | 'fill' | 'handle';

export interface SliderDrawing {
  /**
   * SVG text with xmlns and a viewBox on the root, shapes only: no text, comments, prolog, character references, styles,
   * animation, dashes or links. References are `url(#id)`, a mask or clip path uses no other, and a clip path holds one element. A text that breaks this
   * or the limits below is left out and the slider's own part is drawn.
   */
  svg: string;
  /** slider: the drawing is a mask filled with the slider's fill colour or gradient; unset = its own colours. */
  colour?: 'slider';
}

export interface SliderDrawings {
  /** fit: repeat along the track; unset = stretch. */
  track?: SliderDrawing & { fit?: 'repeat' };
  /** Shown over the track up to the value; uses the track's fit. */
  fill?: SliderDrawing;
  /** Size in px, held between DRAWING_HANDLE_PX.min and .max. */
  handle?: SliderDrawing & { width?: number; height?: number };
}

/** UTF-8 size of all drawings of one slider together; above it none is used. */
export const DRAWINGS_MAX_BYTES = 32 * 1024;

/** Elements open inside one another in one drawing, the root included. */
export const DRAWING_MAX_DEPTH = 65;

/** Uses of a mask or clip path in one drawing. */
export const DRAWING_MAX_MASKED = 32;

/** Uses of a mask or clip path, times the elements inside all masks and clip paths of the drawing. */
export const DRAWING_MAX_MASK_WORK = 2048;

export const DRAWING_HANDLE_PX = { min: 8, max: 96, default: 32 } as const;
