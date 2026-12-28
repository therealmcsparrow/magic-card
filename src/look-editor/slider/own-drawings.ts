import { css, html, nothing, type TemplateResult } from 'lit';
import type { DrawingPart } from '../../contracts/slider-drawings';
import { drawingUrl, usableDrawings } from '../../slider-look/drawings';
import type { SliderModuleConfig } from '../../types';
import { t } from '../i18n';

// The drawing of one part of a card's slider: a picture of it and a way to take it out.

type Bag = Record<string, unknown>;

const PARTS: readonly DrawingPart[] = ['track', 'fill', 'handle'];
export const LABELS: Record<DrawingPart, () => string> = {
  track: () => t('look-editor.own-drawings.track-drawing'),
  fill: () => t('look-editor.own-drawings.fill-drawing'),
  handle: () => t('look-editor.own-drawings.handle-drawing'),
};

/** The drawings as written in the card, also those that cannot be used. */
const written = (c: SliderModuleConfig): Bag => {
  const d: unknown = c.drawings;
  return typeof d === 'object' && d !== null && !Array.isArray(d) ? (d as Bag) : {};
};

/** `drawings` without one part, or undefined when no drawing is left. */
export function withoutDrawing(c: SliderModuleConfig, part: DrawingPart): Bag | undefined {
  const next = { ...written(c) };
  delete next[part];
  return PARTS.some((p) => next[p] !== undefined) ? next : undefined;
}

export function ownDrawing(c: SliderModuleConfig, part: DrawingPart, remove: () => void): TemplateResult | typeof nothing {
  if (written(c)[part] === undefined) return nothing;
  const d = usableDrawings(c.drawings)?.[part];
  return html`<div class="own-drawing" data-drawing=${part}>
    <span class="lbl" id="sl-dw-${part}">${LABELS[part]()}</span>
    ${d ? html`<img src=${drawingUrl(d.svg, false)} alt="" />` : nothing}
    <button type="button" class="btn btn-secondary btn-sm" id="sl-dw-${part}-x" aria-labelledby="sl-dw-${part}-x sl-dw-${part}" @click=${remove}>${t('look-editor.own-drawings.remove')}</button>
    ${d ? nothing : html`<p class="help">${t('look-editor.own-drawings.this-drawing-cannot-be-shown')}</p>`}
  </div>`;
}

export const ownDrawingStyles = css`
  .own-drawing {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
  }
  .own-drawing .lbl {
    flex: 1 1 8rem;
    font-size: 0.8125rem;
    font-weight: 500;
  }
  .own-drawing .help {
    flex: 1 0 100%;
  }
  .own-drawing img {
    box-sizing: border-box;
    inline-size: 72px;
    block-size: 32px;
    object-fit: contain;
    padding: 2px;
    border-radius: 4px;
    /* a middle grey: a black and a white drawing both show */
    background: #9aa0a6;
  }
`;
