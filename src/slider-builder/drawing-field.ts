import { css, html, nothing, type LitElement, type TemplateResult } from 'lit';
import { DRAWINGS_MAX_BYTES, DRAWING_HANDLE_PX, type DrawingPart, type SliderDrawing, type SliderDrawings } from '../contracts/slider-drawings';
import { drawingUrl } from '../slider-look/drawings';
import { cleanDrawing, type DrawingError } from '../svg-image/clean-drawing';
import { loadSvgCss } from '../svg-safety/css-loader';
import { field, switchRow } from '../ui-kit/templates/field';
import { seg } from '../ui-kit/templates/choice';
import { locale, t } from './i18n';

// The Drawing group of one slider part: an own SVG from a file or from the image library, and how it is drawn.

/** Any option a part may have; each part only offers its own. */
type Drawing = SliderDrawing & { fit?: 'repeat'; width?: number; height?: number };

/** A file above this is refused unread. The markup may be larger than what is kept: cleaning takes a lot out. */
const FILE_MAX_BYTES = 2 * 1024 * 1024;
/** So many of the removed elements and attributes are named. */
const NAMED_MAX = 8;

const bytesOf = (text: string): number => new TextEncoder().encode(text).length;
/** The size of all drawings together, `except` one part. */
const sizeOf = (d: SliderDrawings | undefined, except?: DrawingPart): number =>
  (Object.keys(d ?? {}) as DrawingPart[]).reduce((n, p) => n + (p === except ? 0 : bytesOf(d![p]!.svg)), 0);
const kib = (bytes: number): string => new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(Math.ceil((bytes / 1024) * 10) / 10);

export const DRAWING_NAMES: Record<DrawingPart, () => string> = {
  track: () => t('slider-builder.drawing-field.track'),
  fill: () => t('slider-builder.drawing-field.fill'),
  handle: () => t('slider-builder.drawing-field.handle'),
};

const max = DRAWINGS_MAX_BYTES / 1024;
function why(e: DrawingError): string {
  switch (e) {
    case 'too_large':
      return t('slider-builder.drawing-field.too-large', { max });
    case 'bad_size':
      return t('slider-builder.drawing-field.bad-size');
    case 'bad_viewbox':
      return t('slider-builder.drawing-field.bad-viewbox');
    case 'unsafe_markup':
      return t('slider-builder.drawing-field.unsafe');
    case 'empty':
      return t('slider-builder.drawing-field.empty');
    case 'text':
      return t('slider-builder.drawing-field.text');
    default:
      return t('slider-builder.drawing-field.unusable');
  }
}

export interface DrawingFieldsIo {
  drawings(): SliderDrawings | undefined;
  /** One edit: always a new object, or undefined when no drawing is left. */
  setDrawings(next: SliderDrawings | undefined): void;
  /** The image library; without it there is no From Images. */
  pickImage(): (() => Promise<string | undefined>) | undefined;
}

interface Note {
  error?: string;
  removed?: string[];
}

export class DrawingFields {
  private _notes: Partial<Record<DrawingPart, Note>> = {};
  /** The latest request per part: an older file or choice that comes in later is dropped. */
  private _turn: Partial<Record<DrawingPart, object>> = {};
  private _busy = new Set<DrawingPart>();

  constructor(
    private readonly _host: LitElement,
    private readonly _io: DrawingFieldsIo,
  ) {}

  /** Forgets the messages and every file still being read, after a change from elsewhere. */
  reset(): void {
    this._notes = {};
    this._turn = {};
    this._busy.clear();
  }

  private _write(part: DrawingPart, drawing: Drawing | undefined): void {
    const next: SliderDrawings = { ...this._io.drawings() };
    delete next[part];
    if (drawing) next[part] = drawing as SliderDrawing;
    this._io.setDrawings(Object.keys(next).length ? next : undefined);
  }

  private _patch(part: DrawingPart, patch: Partial<Drawing>): void {
    const next = { ...this._io.drawings()?.[part], ...patch } as Drawing;
    for (const k of Object.keys(patch) as (keyof Drawing)[]) if (next[k] === undefined) delete next[k];
    this._notes[part] = undefined;
    this._write(part, next);
  }

  /** Puts a cleaned drawing in the part, or says why not and changes nothing. */
  private async _take(part: DrawingPart, read: () => Promise<string | undefined>, failed: () => string): Promise<void> {
    const turn = (this._turn[part] = {});
    this._busy.add(part);
    this._host.requestUpdate();
    let note: Note | undefined = this._notes[part];
    let drawing: Drawing | undefined;
    let problem = failed;
    try {
      const markup = await read();
      problem = () => t('slider-builder.drawing-field.could-not-read');
      if (markup !== undefined) {
        const r = cleanDrawing(markup, await loadSvgCss());
        if ('error' in r) note = { error: why(r.error) };
        else if (sizeOf(this._io.drawings(), part) + bytesOf(r.svg) > DRAWINGS_MAX_BYTES) note = { error: t('slider-builder.drawing-field.too-large-together', { max }) };
        else {
          note = r.removed.length ? { removed: r.removed } : undefined;
          drawing = { ...this._io.drawings()?.[part], svg: r.svg };
        }
      }
    } catch {
      note = { error: problem() };
    }
    if (this._turn[part] !== turn) return;
    this._busy.delete(part);
    this._notes[part] = note;
    if (drawing) this._write(part, drawing);
    this._host.requestUpdate();
  }

  private _upload(part: DrawingPart, e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const read = async (): Promise<string | undefined> => file.text();
    if (file.size > FILE_MAX_BYTES) {
      // the latest choice counts, so a file still being read is dropped
      this._turn[part] = undefined;
      this._busy.delete(part);
      this._notes[part] = { error: why('too_large') };
      this._host.requestUpdate();
    } else void this._take(part, read, () => t('slider-builder.drawing-field.could-not-read'));
    // so the same file can be chosen again
    input.value = '';
  }

  private _remove(part: DrawingPart): void {
    this._turn[part] = undefined;
    this._busy.delete(part);
    this._notes[part] = undefined;
    this._write(part, undefined);
    // the button is gone after this: keep the focus in the group
    void this._host.updateComplete.then(() => this._host.renderRoot.querySelector<HTMLElement>(`[data-drawing=${part}] [data-role=upload]`)?.focus());
  }

  private _handleSize(key: 'width' | 'height', label: string, d: Drawing): TemplateResult {
    const id = `sb-handle-${key}`;
    const { min, max: most, default: usual } = DRAWING_HANDLE_PX;
    return field({
      id,
      label,
      control: html`<input
        class="input"
        id=${id}
        type="number"
        inputmode="numeric"
        min=${min}
        max=${most}
        step="1"
        placeholder=${String(usual)}
        .value=${d[key] === undefined ? '' : String(d[key])}
        @change=${(e: Event) => {
          const input = e.target as HTMLInputElement;
          const n = Math.round(Number(input.value));
          const v = input.value.trim() === '' || !Number.isFinite(n) ? undefined : Math.min(most, Math.max(min, n));
          input.value = v === undefined ? '' : String(v);
          if (v !== d[key]) this._patch('handle', { [key]: v });
        }}
      />`,
    });
  }

  private _options(part: DrawingPart, d: Drawing): TemplateResult {
    return html`${switchRow({
      id: `sb-colour-${part}`,
      label: t('slider-builder.drawing-field.use-slider-colour'),
      help: d.colour ? t('slider-builder.drawing-field.the-shape-in-the-slider-colour') : t('slider-builder.drawing-field.keeps-its-own-colours'),
      checked: d.colour === 'slider',
      onChange: (on) => this._patch(part, { colour: on ? 'slider' : undefined }),
    })}
    ${part === 'track'
      ? html`<div class="field">
          <div class="field-head"><span class="lbl">${t('slider-builder.drawing-field.fit')}</span></div>
          ${seg({
            role: 'radiogroup',
            label: t('slider-builder.drawing-field.fit'),
            full: true,
            items: [
              { value: 'stretch', label: t('slider-builder.drawing-field.stretch') },
              { value: 'repeat', label: t('slider-builder.drawing-field.repeat') },
            ],
            value: d.fit ?? 'stretch',
            onChange: (v) => this._patch(part, { fit: v === 'repeat' ? 'repeat' : undefined }),
          })}
        </div>`
      : nothing}
    ${part === 'handle'
      ? html`<div class="two">${this._handleSize('width', t('slider-builder.drawing-field.width-px'), d)}${this._handleSize('height', t('slider-builder.drawing-field.height-px'), d)}</div>`
      : nothing}`;
  }

  private _note(part: DrawingPart): TemplateResult | typeof nothing {
    const n = this._notes[part];
    if (n?.error) return html`<p class="help error" role="alert">${n.error}</p>`;
    if (!n?.removed) return nothing;
    const list = new Intl.ListFormat(locale(), { type: 'unit' }).format(n.removed.slice(0, NAMED_MAX));
    const more = n.removed.length - NAMED_MAX;
    return html`<p class="help" role="status">
      ${more > 0 ? t('slider-builder.drawing-field.removed-and-more', { list, more }) : t('slider-builder.drawing-field.removed', { list })}
    </p>`;
  }

  render(part: DrawingPart): TemplateResult {
    const all = this._io.drawings();
    const d = all?.[part] as Drawing | undefined;
    const pick = this._io.pickImage();
    const name = DRAWING_NAMES[part]();
    const busy = this._busy.has(part);
    return html`<div class="drawing" data-drawing=${part} role="group" aria-label=${name} aria-busy=${busy ? 'true' : 'false'}>
      <div class="drawing-head">
        <span class="lbl">${name}</span>
        ${d ? html`<img class="drawing-thumb" src=${drawingUrl(d.svg, false)} alt=${t('slider-builder.drawing-field.the-drawing')} />` : nothing}
      </div>
      ${part === 'fill' && (d || all?.track) ? html`<p class="help">${t('slider-builder.drawing-field.fill-help')}</p>` : nothing}
      <div class="inline">
        <button type="button" class="btn btn-secondary btn-sm" data-role="upload" @click=${(e: Event) => ((e.currentTarget as HTMLElement).nextElementSibling as HTMLInputElement).click()}>
          ${d ? t('slider-builder.drawing-field.replace-svg') : t('slider-builder.drawing-field.upload-svg')}
        </button>
        <input type="file" hidden accept=".svg,image/svg+xml" aria-label=${t('slider-builder.drawing-field.upload-svg')} @change=${(e: Event) => this._upload(part, e)} />
        ${pick
          ? html`<button type="button" class="btn btn-secondary btn-sm" data-role="from-images" @click=${() => void this._take(part, async () => pick(), () => t('slider-builder.drawing-field.could-not-open-images'))}>
              ${t('slider-builder.drawing-field.from-images')}
            </button>`
          : nothing}
        ${d ? html`<button type="button" class="btn btn-secondary btn-sm" data-role="remove" @click=${() => this._remove(part)}>${t('slider-builder.drawing-field.remove')}</button>` : nothing}
      </div>
      ${this._note(part)}
      ${d ? html`<p class="help">${t('slider-builder.drawing-field.size-of-max', { size: kib(sizeOf(all)), max })}</p>${this._options(part, d)}` : nothing}
    </div>`;
  }
}

export const drawingFieldStyles = css`
  .drawing {
    display: grid;
    gap: 8px;
    min-inline-size: 0;
    padding: 12px;
    border: 1px solid var(--bp-line);
    border-radius: var(--bp-r-s);
  }
  .drawing p {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .drawing-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-block-size: 32px;
    font-weight: 600;
  }
  .drawing-thumb {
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
