import { html, type TemplateResult } from 'lit';
import { DRAWING_HANDLE_PX, type SliderDrawing, type SliderDrawings } from '../contracts/slider-drawings';
import { drawingUrl, usableDrawings } from './drawings';

// Chunk entry of dist/magic-card-slider-drawings.js: the slider parts drawn from the user's own SVG drawings. A drawing is
// only a CSS picture or mask (--d), never markup of the page.

export { BUILD_VERSION as BUILD } from '../utils/build-version';

export function install(): void {}

const MASK = ['-webkit-mask-', 'mask-'].map((p) => `${p}image:var(--d);${p}size:var(--ds);${p}position:var(--dp);${p}repeat:var(--dr)`).join(';');

/**
 * The rules of the drawn parts. When the browser forces colours, a picture keeps its own and could vanish against the
 * page, so every drawing is then a silhouette in system colours.
 */
export const DRAWINGS_CSS = `
.mc-sl-dt,.mc-sl-df,.mc-sl-dh{--ds:100% 100%;--dr:no-repeat;--dp:0 0;position:absolute;pointer-events:none;background-image:var(--d);background-size:var(--ds);background-position:var(--dp);background-repeat:var(--dr)}
.mc-sl-dt,.mc-sl-df{top:0;right:0;bottom:0;left:0}
.mc-sl-dm{background:var(--sl-grad,var(--mc-slider-color));${MASK}}
.mc-sl-dr{--ds:auto 100%;--dr:repeat-x}
.mc-tile-slider--vertical .mc-sl-dr{--ds:100% auto;--dr:repeat-y;--dp:0 100%}
.mc-sl-dt--e{opacity:.3}
.mc-sl-df{clip-path:inset(0 calc((1 - var(--v)) * 100%) 0 0 round var(--sl-r));transition:clip-path 180ms ease-in-out}
.mc-tile-slider--vertical .mc-sl-df{clip-path:inset(calc((1 - var(--v)) * 100%) 0 0 0 round var(--sl-r))}
.mc-dragging .mc-sl-df{transition:none}
.mc-sl-dh{left:calc(var(--v) * 100%);top:50%;transform:translate(-50%,-50%) scale(var(--sc,1));transition:transform 120ms}
.mc-tile-slider--vertical .mc-sl-dh{left:50%;top:calc((1 - var(--v)) * 100%)}
.mc-dragging .mc-sl-dh{--sc:1.15}
.mc-tile-slider[data-mc-rtl] .mc-sl-dt,.mc-tile-slider[data-mc-rtl] .mc-sl-df{transform:scaleX(-1)}
.mc-tile-slider[data-mc-rtl] .mc-sl-dh{left:auto;right:calc(var(--v) * 100%);transform:translate(50%,-50%) scale(var(--sc,1))}
@media (forced-colors:active){.mc-sl-dt,.mc-sl-df,.mc-sl-dh{forced-color-adjust:none;background:CanvasText;${MASK}}.mc-sl-dt{opacity:.4}.mc-sl-df{background:Highlight}}
@media (prefers-reduced-motion:reduce){.mc-sl-df,.mc-sl-dh{transition:none}.mc-dragging .mc-sl-dh{--sc:1}}
`.replace(/\n/g, '');

/** The parts that take the place of the normal ones. */
export interface OwnParts {
  track?: TemplateResult;
  /** Set whenever `track` is: the track drawing at full strength when there is no fill drawing. */
  fill?: TemplateResult;
  handle?: TemplateResult;
  /** The handle's size across the track (px), 0 without a handle drawing. */
  across: number;
  css: string;
}

const part = (cls: string, url: string, d: SliderDrawing, size = '') =>
  html`<div class="${cls}${d.colour ? ' mc-sl-dm' : ''}" style=${`--d: url("${url}")${size}`}></div>`;

function build(drawings: SliderDrawings, vertical: boolean): OwnParts | undefined {
  const { track, fill = track, handle } = drawings;
  const repeat = track?.fit === 'repeat';
  const cls = repeat ? ' mc-sl-dr' : '';
  const trackUrl = track && drawingUrl(track.svg, !repeat, vertical);
  const fillUrl = fill && (fill === track ? trackUrl : drawingUrl(fill.svg, !repeat, vertical));
  const handleUrl = handle && drawingUrl(handle.svg, false);
  const { width = DRAWING_HANDLE_PX.default, height = DRAWING_HANDLE_PX.default } = handle ?? {};
  if (!fillUrl && !handleUrl) return undefined;
  return {
    track: track && trackUrl ? part(`mc-sl-dt${fill === track ? ' mc-sl-dt--e' : ''}${cls}`, trackUrl, track) : undefined,
    fill: fill && fillUrl ? part(`mc-sl-df${cls}`, fillUrl, fill) : undefined,
    handle: handle && handleUrl ? part('mc-sl-dh', handleUrl, handle, `; width: ${width}px; height: ${height}px`) : undefined,
    across: handleUrl ? (vertical ? width : height) : 0,
    css: DRAWINGS_CSS,
  };
}

/** Per drawings object of a config, so a drag or a new state neither checks nor encodes a drawing again. */
const cache = new WeakMap<object, { usable?: SliderDrawings; parts: Map<boolean, OwnParts | undefined> }>();

/** The drawn parts for the `drawings` of a config, or undefined when none of them can be shown. */
export function ownParts(raw: unknown, vertical: boolean): OwnParts | undefined {
  if (typeof raw !== 'object' || !raw) return undefined;
  let hit = cache.get(raw);
  if (!hit) cache.set(raw, (hit = { usable: usableDrawings(raw), parts: new Map() }));
  if (hit.usable && !hit.parts.has(vertical)) hit.parts.set(vertical, build(hit.usable, vertical));
  return hit.parts.get(vertical);
}
