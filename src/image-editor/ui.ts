import { html, nothing, svg, type TemplateResult } from 'lit';
import { IMAGE_CANVAS_MIN, IMAGE_CANVAS_PRESETS } from '../contracts/image-editor';
import { MAX_IMAGE_BOX } from '../contracts/mcu-library-images';
import { glyph } from '../ui-kit/glyphs';
import { button, field, notice, switchRow, tiles } from '../ui-kit/templates';
import type { McSvgEditor } from '../svg-editor/mc-svg-editor';
import type { Doc, Shape } from '../svg-editor/model';
import { K } from './kit';
import { gradientRef, type ImageExt } from './chunk';
import { outsideCount, readSize } from './canvas';
import { t } from './i18n';
import { kibShown, meterLevel } from './meter';
import { importFile } from './importer';
import { refButton, refPanel, refPill } from './reference-ui';
import { ACCENT, MAIN, cssOf, gradGeo, paintOf, stopsOf, type Box, type Grad } from './paint';

/* The image editor's templates: functions of the ImageExt (state lives there). */

const aria = (b: boolean): string => (b ? 'true' : 'false');

type BarBtn = (o: Parameters<typeof button>[0]) => TemplateResult;

function meter(x: ImageExt): TemplateResult {
  const o = x.shell.out;
  const bytes = o.error === 'empty' ? 0 : o.bytes;
  const l = meterLevel(bytes, x.cap);
  const used = kibShown(bytes, x.cap);
  const cap = x.cap / 1024;
  const pct = Math.min(100, (bytes / x.cap) * 100);
  return html`<div class=${`img-meter is-${l}`}>
    <div class="bar" role="meter" aria-label=${t('image-editor.ui.image-size')} aria-valuemin="0" aria-valuemax=${cap} aria-valuenow=${Math.min(used, cap)} aria-valuetext=${t('image-editor.ui.used-of-256-kib-word', { used, cap, word: x.word(l) })}><span style=${`width:${pct}%`}></span></div>
    ${l === 'over'
      ? html`<p class="sentence" role="alert">${glyph('alertCircle', 18)} ${x.sentence(bytes)}${x.bindings().length ? html` ${t('image-editor.ui.includes-connections')}` : nothing}</p>`
      : html`<p class="sentence">${l === 'small' ? nothing : glyph(l === 'big' ? 'information' : 'alertCircle', 18)} ${x.sentence(bytes)}${x.bindings().length ? html` ${t('image-editor.ui.includes-connections')}` : nothing}</p>`}
    <button type="button" class="btn btn-text btn-sm" aria-expanded=${aria(x.kibOpen)} aria-controls="kib" @click=${() => ((x.kibOpen = !x.kibOpen), x.shell.requestUpdate())}>${t('image-editor.ui.what-is-kib')}</button>
    ${x.kibOpen ? html`<p id="kib" class="kib help">${t('image-editor.ui.kib-is-a-kibibyte-a-little-over-a')}</p>` : nothing}
  </div>`;
}

/** Animate in the top bar; when it is unavailable the reason stays visible next to it and is its accessible description. */
function animateSlot(x: ImageExt, size: 'sm' | 'md', bar?: BarBtn): TemplateResult {
  const why = x.animateReason;
  if (!why) return (bar ?? button)({ label: t('image-editor.ui.animate'), variant: 'secondary', size, onClick: (e) => x.openAnimator(e.currentTarget as HTMLElement) });
  return html`<button type="button" class=${bar ? 'bar-btn' : `btn btn-secondary${size === 'sm' ? ' btn-sm' : ''}`} aria-disabled="true" aria-describedby="img-animate-why">${t('image-editor.ui.animate')}</button><span id="img-animate-why" class="help">${why}</span>`;
}

/** The image profile's own slots of the shell's top bar (the Save button and the rest are the shell's). */
export function slotView(x: ImageExt, slot: 'canvas' | 'reference' | 'transfer' | 'animate' | 'more', size: 'sm' | 'md', tight: boolean, bar?: BarBtn): TemplateResult {
  const b = bar ?? button;
  switch (slot) {
    case 'animate':
      return animateSlot(x, size, bar);
    case 'canvas':
      return b({ label: t('image-editor.ui.canvas-size'), glyph: 'resizeCorner', variant: 'secondary', size, iconOnly: tight, haspopup: 'dialog', onClick: (e) => x.openSize(e.currentTarget as HTMLElement) });
    case 'reference':
      return refButton(x, size === 'sm', tight, !!bar);
    case 'transfer':
      return b({ label: t('image-editor.ui.export-file'), glyph: 'swapVertical', variant: 'secondary', size, iconOnly: tight, disabledReason: x.shell.out.svg ? undefined : t('image-editor.ui.nothing-to-export-yet'), onClick: () => x.download() });
    default:
      return b({ label: t('image-editor.ui.more'), glyph: 'dotsHorizontal', variant: 'secondary', size, iconOnly: tight, haspopup: 'menu', onClick: (e) => x.openMenu(e.currentTarget as HTMLElement) });
  }
}

/** What follows the bar: the size meter, the file input of Import, the reference picture's pill and panel, and the conflict notice. */
/** Reference, import and conflict UI that floats on the stage; the Text tool (railTool) lives in the tool rail. */
export function barTail(x: ImageExt): TemplateResult {
  return html`${meter(x)}<input id="img-import" type="file" hidden accept=".svg,image/svg+xml" @change=${(e: Event) => {
      const i = e.target as HTMLInputElement;
      const f = i.files?.[0];
      i.value = '';
      if (f) void importFile(x, f);
    }} />${refPill(x)}${refPanel(x)}
    ${x.conflict
      ? html`<div class="img-notice notice warn" role="alert">${glyph('alertCircle', 20)}<div class="body"><p>${t('image-editor.ui.this-image-was-changed-somewhere-else')}</p><div class="actions">${button({ label: t('image-editor.ui.save-as-a-copy'), variant: 'text', size: 'sm', onClick: () => x.openDetails('copy') })}${button({ label: t('image-editor.ui.reload'), variant: 'text', size: 'sm', onClick: () => void x.reload() })}</div></div></div>`
      : nothing}`;
}

// ── windows ──

const enter = (ok: () => void) => (e: KeyboardEvent) => {
  const el = e.target as HTMLInputElement;
  if (e.key !== 'Enter' || el.tagName !== 'INPUT' || el.type === 'checkbox') return;
  e.preventDefault();
  ok();
};

/** Shape, Width, Height and Keep ratio: the fields of the Canvas size window and of the start window's Blank canvas. */
function sizeFields(x: ImageExt): TemplateResult {
  const s = x.size!;
  const r = readSize(s.w, s.h);
  const bad = r.ok ? [] : r.bad;
  const msg = t('image-editor.ui.use-a-number-from-min-to-max', { min: String(IMAGE_CANVAS_MIN), max: String(MAX_IMAGE_BOX) });
  const side = (id: 'w' | 'h', label: string): TemplateResult =>
    field({
      id: `size-${id}`,
      label,
      error: bad.includes(id) ? msg : undefined,
      control: html`<input id=${`size-${id}`} class="input" type="text" inputmode="numeric" autocomplete="off" aria-invalid=${aria(bad.includes(id))} aria-describedby=${bad.includes(id) ? `size-${id}-error` : nothing} .value=${s[id]} @input=${(e: Event) => x.setSize({ [id]: (e.target as HTMLInputElement).value, preset: 'custom' }, id)} />`,
    });
  return html`<p class="help">${t('image-editor.ui.pick-a-shape-pixel-numbers-only-set-the')}</p>
    ${tiles({
      label: t('image-editor.ui.shape'),
      value: s.preset,
      items: [
        ...IMAGE_CANVAS_PRESETS.map((p) => ({ value: p.ratio, label: `${p.ratio} · ${p.width} x ${p.height}`, preview: html`<span class="ratio" style=${`width:${p.width >= p.height ? 36 : Math.round((36 * p.width) / p.height)}px;height:${p.height >= p.width ? 36 : Math.round((36 * p.height) / p.width)}px`}></span>` })),
        { value: 'custom', label: t('image-editor.ui.custom') },
      ],
      onPick: (v) => x.setSize({ preset: v }),
    })}
    <div class="sizes">${side('w', t('image-editor.ui.width'))}${side('h', t('image-editor.ui.height'))}</div>
    ${switchRow({ id: 'size-keep', label: t('image-editor.ui.keep-ratio'), checked: s.keep, onChange: (v) => x.setSize({ keep: v }) })}
    <p class="help">${t('image-editor.ui.min-to-max-pixels-per-side', { min: String(IMAGE_CANVAS_MIN), max: String(MAX_IMAGE_BOX) })}</p>`;
}

/** The start window's Blank canvas fields; Enter in a number field presses its Create button. */
export function sizeForm(x: ImageExt): TemplateResult {
  return html`<div class="dlg" @keydown=${enter(() => x.shell.renderRoot.querySelector<HTMLElement>('#start-create')?.click())}>${sizeFields(x)}</div>`;
}

export function sizeWin(x: ImageExt): TemplateResult {
  const s = x.size!;
  const sh = x.shell;
  const r = readSize(s.w, s.h);
  const outside = r.ok ? outsideCount(sh.doc, r.w, r.h) : 0;
  const msg = t('image-editor.ui.use-a-number-from-min-to-max', { min: String(IMAGE_CANVAS_MIN), max: String(MAX_IMAGE_BOX) });
  const go = (): void => (r.ok ? x.commitSize() : undefined);
  return html`<mc-ui-window variant="dialog" size="m" heading=${t('image-editor.ui.canvas-size')} closeLabel=${t('image-editor.ui.close')} @mc-window-close=${() => x.closeSize()}>
    <div class="dlg" @keydown=${enter(go)}>
      ${sizeFields(x)}
      ${x.ref ? button({ label: t('image-editor.ui.match-reference-picture'), variant: 'secondary', size: 'sm', onClick: () => x.matchSize() }) : nothing}
      <p class="help">${t("image-editor.ui.cards-that-set-their-own-shape-keep-it")}</p>
      ${s.warned && outside ? notice({ tone: 'warn', text: t('image-editor.ui.c-outside-the-new-canvas-they-are-kept', { c: outside }) }) : nothing}
    </div>
    <div slot="footer" class="foot">
      ${button({ label: s.warned ? t('image-editor.ui.back') : t('image-editor.ui.cancel'), variant: 'text', size: 'md', onClick: () => (s.warned ? x.setSize({}) : x.closeSize()) })}
      ${button({ label: s.warned ? t('image-editor.ui.apply-anyway') : t('image-editor.ui.apply'), variant: 'primary', size: 'md', disabledReason: r.ok ? undefined : msg, onClick: go })}
    </div>
  </mc-ui-window>`;
}

export function detailsWin(x: ImageExt): TemplateResult {
  const d = x.details!;
  const set = (patch: Parameters<ImageExt['setDetails']>[0]) => x.setDetails(patch);
  const heading = d.mode === 'first' ? t('image-editor.ui.save-image') : d.mode === 'copy' ? t('image-editor.ui.save-as-a-copy') : t('image-editor.ui.duplicate');
  const input = (id: string, label: string, value: string, on: (v: string) => void, extra?: { error?: string; required?: boolean; max?: number }): TemplateResult =>
    field({ id, label, error: extra?.error, control: html`<input id=${id} class="input" type="text" maxlength=${extra?.max ?? 200} aria-required=${extra?.required ? 'true' : nothing} aria-invalid=${aria(!!extra?.error)} aria-describedby=${extra?.error ? `${id}-error` : nothing} .value=${value} @input=${(e: Event) => on((e.target as HTMLInputElement).value)} />` });
  const go = (): void => void x.confirmDetails();
  return html`<mc-ui-window variant="dialog" size="m" heading=${heading} closeLabel=${t('image-editor.ui.close')} @mc-window-close=${() => x.closeDetails()}>
    <div class="dlg" @keydown=${enter(go)}>
      ${input('img-name', t('image-editor.ui.name'), d.name, (v) => set({ name: v }), { error: d.error, required: true, max: 80 })}
      <p class="help id-line">${t('image-editor.ui.the-address-is-mcu-image-id-it-cannot-be', { id: x.idFor(d.name) })}</p>
      <p class="help">${t('image-editor.ui.name-is-the-only-thing-you-need')}</p>
      ${d.fault ? notice({ tone: 'error', text: d.fault }) : nothing}
      ${x.libraryWarn ? notice({ tone: 'warn', text: t('image-editor.ui.the-library-holds-mib-mib-very-large-libraries', { mib: Math.round(x.libraryWarn.bytes / 1048576) }) }) : nothing}
      ${x.shell.out.slow ? notice({ tone: 'warn', text: t('image-editor.library.slow-to-draw') }) : nothing}
      <details class="more" ?open=${d.more} @toggle=${(e: Event) => (d.more = (e.target as HTMLDetailsElement).open)}>
        <summary>${t('image-editor.ui.more-details')}</summary>
        ${input('img-keywords', t('image-editor.ui.keywords'), d.keywords, (v) => set({ keywords: v }))}
        ${input('img-author', t('image-editor.ui.author'), d.author, (v) => set({ author: v }))}
        ${field({ id: 'img-desc', label: t('image-editor.ui.description'), control: html`<textarea id="img-desc" class="input" rows="3" maxlength="500" .value=${d.description} @input=${(e: Event) => set({ description: (e.target as HTMLTextAreaElement).value })}></textarea>` })}
      </details>
    </div>
    <div slot="footer" class="foot">
      ${button({ label: t('image-editor.ui.cancel'), variant: 'text', size: 'md', onClick: () => x.closeDetails() })}
      ${button({ label: d.mode === 'duplicate' ? t('image-editor.ui.duplicate') : t('image-editor.ui.save'), variant: 'primary', size: 'md', disabledReason: x.busy ? t('image-editor.ui.saving') : undefined, onClick: go })}
    </div>
  </mc-ui-window>`;
}

/** Layers that carry the most anchors, then the hidden ones: what the Too big window offers. */
const weight = (s: Shape): number => s.paths.reduce((n, p) => n + p.anchors.length, 0);
const hiddenOf = (d: Doc): Shape[] => d.shapes.filter((s) => K.isOff(d, s, 'hidden'));

export function tooBigWin(x: ImageExt): TemplateResult {
  const sh = x.shell;
  const b = x.big!;
  const used = kibShown(b.bytes, x.cap);
  const close = (): void => {
    x.big = undefined;
    sh.requestUpdate();
  };
  const hidden = hiddenOf(sh.base);
  const biggest = [...sh.base.shapes].sort((p, q) => weight(q) - weight(p))[0];
  return html`<mc-ui-window variant="alert" size="m" heading=${t('image-editor.ui.too-big-to-save')} closeLabel=${t('image-editor.ui.close')} @mc-window-close=${close}>
    <div class="confirm">
      <p>${t('image-editor.ui.image-size-used-kib-of-256-kib-too-big', { used, cap: x.cap / 1024 })}</p>
      <p class="help">${t('image-editor.ui.select-the-biggest-layer-and-simplify-it')}</p>
    </div>
    <div slot="footer" class="foot">
      ${biggest
        ? button({
            label: t('image-editor.ui.select-the-biggest-layer'),
            variant: 'secondary',
            size: 'md',
            onClick: () => {
              sh.select([biggest.id]);
              close();
            },
          })
        : nothing}
      ${hidden.length
        ? button({
            label: t('image-editor.ui.c', { c: hidden.length }),
            variant: 'secondary',
            size: 'md',
            onClick: () => {
              sh.apply(K.removeShapes(sh.base, hidden.map((s) => s.id)), 'Delete hidden layers');
              sh.showToast(t('image-editor.ui.c-2', { c: hidden.length }), { label: t('image-editor.ui.undo'), run: () => sh.undo() });
              close();
            },
          })
        : nothing}
      ${button({ label: t('image-editor.ui.close'), variant: 'primary', size: 'md', onClick: close })}
    </div>
  </mc-ui-window>`;
}

// ── view-only workspace ──

/** The view-only editor shown when the image is readOnly: layer list, canvas and the reason notice. */
export function viewer(x: ImageExt): TemplateResult {
  const s = x.shell;
  const sel = s.sel.length === 1 ? s.doc.shapes.find((l) => l.id === s.sel[0]) : undefined;
  const locked = s.flat.paths.map(() => ({ fill: 'none' as const, stroke: 'none' as const, locked: true }));
  const paint = (l: Shape, k: 'fill' | 'stroke'): string => {
    const v = paintOf(l, k);
    return v === 'none' ? t('image-editor.ui.none') : v === MAIN ? t('image-editor.ui.main') : v === ACCENT ? t('image-editor.ui.accent') : typeof v === 'string' ? v : v.t === 'linear' ? t('image-editor.ui.linear-gradient') : t('image-editor.ui.radial-gradient');
  };
  return html`<div class="vw">
    <aside class="left" aria-label=${t('image-editor.ui.layers')}>
      <h2 class="sr">${t('image-editor.ui.layers')}</h2>
      ${s.doc.shapes.length
        ? html`<div class="layer-btns">${[...s.doc.shapes].reverse().map((l) => html`<button type="button" class="btn btn-secondary btn-sm" aria-pressed=${aria(s.sel.includes(l.id))} @click=${() => s.select([l.id])}>${l.name}</button>`)}</div>`
        : html`<p class="help">${t('image-editor.ui.no-layers-yet')}</p>`}
    </aside>
    <section class="center" aria-label=${t('image-editor.ui.canvas')}>
      <div class="notice warn view-note" role="status">${glyph('information', 20)}<div class="body"><p>${x.readReason}</p></div></div>
      <div class="toolbar" role="toolbar" aria-label=${t('image-editor.ui.image-canvas')}>
        ${button({ label: t('image-editor.ui.zoom-out'), glyph: 'minus', iconOnly: true, size: 'sm', variant: 'secondary', onClick: () => s.zoomBy(0.8) })}${button({ label: t('image-editor.ui.zoom-in'), glyph: 'add', iconOnly: true, size: 'sm', variant: 'secondary', onClick: () => s.zoomBy(1.25) })}${button({ label: t('image-editor.ui.fit-to-view'), glyph: 'fitToScreenOutline', iconOnly: true, size: 'sm', variant: 'secondary', onClick: () => s.fitView() })}
      </div>
      <div class="stagebox">
        <div class="stage tool-hand" @pointerdown=${s.cap.down} @pointermove=${s.onStageMove} @pointerup=${s.onStageUp} @pointercancel=${s.onStageUp}>
          ${K.artLayer(s as unknown as McSvgEditor)}
          <mc-path-canvas role="group" aria-label=${t('image-editor.ui.image-canvas')} .frame=${s.doc.vb} .paths=${s.flat.paths} .paint=${locked} .mode=${'select'} .snap=${{ enabled: false, grid: s.grid, anchors: false, frame: false, safeArea: false }} .pixelGrid=${false} .maxPaths=${512} .kinds=${['corner', 'smooth']} @mc-path-view=${s.onView}></mc-path-canvas>
        </div>
      </div>
    </section>
    <aside class="insp" aria-label=${t('image-editor.ui.inspector')}>
      <h2>${sel ? sel.name : t('image-editor.ui.image')}</h2>
      ${sel
        ? html`<p>${t('image-editor.ui.fill-paint', { paint: paint(sel, 'fill') })}</p><p>${t('image-editor.ui.outline-paint', { paint: paint(sel, 'stroke') })}</p>`
        : html`<p class="help">${t('image-editor.ui.w-x-h-units-pick-a-layer-to-read-its', { w: s.doc.vb.w, h: s.doc.vb.h })}</p>`}
      ${button({ label: t('image-editor.ui.close'), variant: 'primary', size: 'md', onClick: () => s.back() })}
    </aside>
  </div>`;
}

// ── canvas ──

const gradientNode = (g: Grad, id: string, b: Box): TemplateResult => {
  const n = gradGeo(g, b);
  const stops = stopsOf(g).map((s) => svg`<stop offset=${s.o} style=${`stop-color:${cssOf(s.c)}${s.a !== undefined && s.a < 1 ? `;stop-opacity:${s.a}` : ''}`}></stop>`);
  return g.t === 'linear'
    ? svg`<linearGradient id=${id} gradientUnits="userSpaceOnUse" x1=${n[0]} y1=${n[1]} x2=${n[2]} y2=${n[3]}>${stops}</linearGradient>`
    : svg`<radialGradient id=${id} gradientUnits="userSpaceOnUse" cx=${n[0]} cy=${n[1]} r=${n[2]}>${stops}</radialGradient>`;
};

/** The gradients of every layer, in drawing units like the saved file (ids per layer and paint). */
export function canvasDefs(d: Doc): TemplateResult[] {
  const out: TemplateResult[] = [];
  for (const s of d.shapes) {
    const b = s.look && K.shapeBox(s);
    if (b)
      for (const k of ['fill', 'stroke'] as const) {
        const v = paintOf(s, k);
        if (typeof v !== 'string') out.push(gradientNode(v, gradientRef(s, k), b));
      }
  }
  return out;
}
