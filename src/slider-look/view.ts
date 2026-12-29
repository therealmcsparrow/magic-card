import { html, nothing, svg, TemplateResult } from 'lit';
import { createRef, ref, type Ref } from 'lit/directives/ref.js';
import type { CardModule, DesignConfig, HomeAssistant, SliderModuleConfig } from '../types';
import type { ModuleView } from '../contracts/lazy-module';
import { formatControlValue, numericControl, runServiceCall } from '../utils/entity-control';
import { clearPendingValue, controlKey, pendingValue, setPendingValue } from '../utils/pending-value';
import { renderTrack } from '../utils/slider-track';
import { pairControl, type Pair } from './pair';
import { renderRangeTrack } from './range-track';
import { entityStateColor } from '../utils/entity-color';
import { entityDisplayName, formatEntityValue } from '../utils/entity-value';
import { safeColor } from '../utils/safe-css';
import { currentRenderContext, currentRenderPass } from '../services/render-context';
import { t } from '../card/i18n';
import { alphaOf, css, lift, LIGHT_CARD, mix, parseColour, PRIMARY_SHADE, ratio, SURFACE_DARK, SURFACE_LIGHT, thumbColours, type RGB } from './colour';
import { bigFillColours, bigFillIcon, fillSamples } from './big-fill';
import { segmentCut, segmentShift, sliderAnimationEntries, sliderFx } from './animations';
import { ownParts } from './drawings-loader';
import { createLive, type Live } from './live';
import { rangeFill, rangeGradient } from './ranges';
import { ShapeBox, trackShape } from './shape';
import { ERROR_MS, HIT_PX, LINGER_MS, nearestStop, resolveLook, segmentCount, stopKey, stopsIn, tickValues } from './resolve';
import { SLIDER_ANIMATED_CSS, SLIDER_LOOK_CSS, SLIDER_PAIR_CSS, SLIDER_RANGES_CSS } from './css';
import { lookRtlSheet } from './rtl-sheet';

// The slider-look view: the whole slider for a module with look keys. Interaction, ARIA and keys stay in renderTrack; this
// file draws the parts and keeps transient state. Fill, ticks, thumb and value follow one custom property (--v).

const DEFAULT_FILL = 'var(--primary-color, #03a9f4)';
const ALERT = 'M13 14H11V10H13M13 18H11V16H13M1 21H23L12 2L1 21Z';
const MAX_NAME = 80;
/** Above this fill the Big fill value moves to the far end, away from the thumb. */
const HIGH = 0.7;

/** Per-slider state that outlives a render: timers started by input and the elements they touch. */
interface State {
  wrap: Ref<HTMLElement>;
  status: Ref<HTMLElement>;
  err: boolean;
  errTimer?: ReturnType<typeof setTimeout>;
  lingerTimer?: ReturnType<typeof setTimeout>;
  /** The card's render request of the last render. */
  update?: () => void;
  /** Value fraction and text of the last render (what a cancelled drag goes back to). */
  frac: number;
  text: string;
  /** The current drag ended in a commit (the render shows the value then). */
  committed: boolean;
  /** The drag in progress (fraction and text): a render meanwhile (the entity echoes a live call) keeps it. */
  drag?: { f: number; text: string; f0: number; text0: string };
  /** The lower value of the last render (two handles). */
  low: { f: number; text: string };
  /** Live throttle and send of a slider with two handles; `sent` is what went out last. */
  livePair?: Live<string>;
  sendPair?: (values: string) => void;
  sent?: Pair;
  /** Live throttle (created on the first live drag) and the send of the latest render. */
  live?: Live;
  send?: (v: number) => void;
  /** Waits for the drawings chunk. */
  waits?: boolean;
  /** Track shape clip. */
  shape: ShapeBox;
  /** Stops the throttle when the slider is removed (Lit calls a ref callback with undefined then). */
  gone: (el?: Element) => void;
}
const states = new Map<string, State>();
/** How often a key was asked for in a render pass: the second slider with the same entity and id (the pop-up copy) gets its own state. */
const seen = new WeakMap<object, Map<string, number>>();

const stateFor = (base: string): State => {
  const pass = currentRenderPass();
  let n = 0;
  if (pass) {
    let counts = seen.get(pass);
    if (!counts) seen.set(pass, (counts = new Map()));
    n = counts.get(base) ?? 0;
    counts.set(base, n + 1);
  }
  const id = n ? `${base}|${n}` : base;
  let s = states.get(id);
  if (!s) {
    const st: State = {
      wrap: createRef(), status: createRef(), err: false, frac: 0, text: '', committed: false, low: { f: 0, text: '' }, shape: new ShapeBox(),
      // the slider left the DOM: stop its throttle and timers and forget the state (Lit calls a ref callback with undefined then)
      gone: (el) => {
        if (el) return;
        st.live?.stop();
        st.livePair?.stop();
        st.drag = undefined;
        clearTimeout(st.errTimer);
        clearTimeout(st.lingerTimer);
        st.errTimer = st.lingerTimer = undefined;
        st.err = false;
        if (states.get(id) === st) states.delete(id);
      },
    };
    states.set(id, (s = st));
  }
  return s;
};

/** Tests: how many slider states are alive. */
export const __sliderStateCountForTests = (): number => states.size;

const px = (n: number) => `${+n.toFixed(2)}px`;

/** var(--x, #hex) reads as its fallback for the contrast maths; the CSS value itself stays. */
const readColour = (c: string): RGB | undefined => parseColour(c) ?? parseColour(/^var\([^,]+,\s*([^)]+)\)$/.exec(c.trim())?.[1]);

/** A colour with an alpha below 1 (8-digit hex, rgba() or `/ a`): the contrast lift would make it opaque, so it is left as written. */
const translucent = (c: string): boolean => alphaOf(c) < 1;

const alertIcon = () => html`<svg viewBox="0 0 24 24" aria-hidden="true">${svg`<path d=${ALERT}></path>`}</svg>`;

function renderPreview(config: CardModule, hass?: HomeAssistant): TemplateResult {
  const c = config as SliderModuleConfig;
  const look = resolveLook(c);
  const vertical = c.direction === 'vertical';
  const design = (c.design || {}) as DesignConfig;
  const stateObj = c.entity && hass ? hass.states[c.entity] : undefined;
  const ctrl = stateObj ? numericControl(hass, stateObj, c.attribute, { min: c.min, max: c.max, step: c.step }) : undefined;
  const pair = c.range === true ? pairControl(hass, c) : undefined;
  const keys = pair?.ids.map((id, i) => controlKey(id, pair.attributes[i], i ? 'range-high' : 'range')) as [string, string] | undefined;
  const key = keys?.[0] ?? controlKey(c.entity, c.attribute, 'slider');
  const ctx = currentRenderContext();
  const st = stateFor(`${ctx?.instance ?? ''}|${key}|${c.id}`);
  st.update = ctx?.requestUpdate;

  const min = pair?.min ?? ctrl?.min ?? c.min ?? 0;
  const max = pair?.max ?? ctrl?.max ?? c.max ?? 100;
  const step = pair?.step ?? ctrl?.step ?? c.step ?? 1;
  const range = max - min;
  const gap = Math.max(0, Math.min(Number(c.range_gap) || 0, range));
  const values = pair?.value?.map((v, i) => pendingValue(keys![i], v) ?? v) as Pair | undefined;
  const value = pair ? values?.[1] : ctrl ? pendingValue(key, ctrl.value) ?? ctrl.value : undefined;
  const fmt = (v: number) => (pair ? pair.format(v, 1) : ctrl ? formatControlValue(hass, ctrl, v, c) : String(v));
  const fraction = (v: number | undefined) => (v === undefined || range <= 0 ? 0 : Math.max(0, Math.min(1, (v - min) / range)));
  const lowText = values ? pair!.format(values[0], 0) : '';
  const valueText = pair ? (values ? fmt(values[1]) : stateObj ? t('card.view.unavailable') : '') : ctrl && value !== undefined
    ? fmt(value)
    : stateObj
      ? formatEntityValue(hass, stateObj, undefined, c).text
      : '';
  const name = (stateObj ? entityDisplayName(hass, stateObj) : t('card.view.slider')).slice(0, MAX_NAME);
  const frac = fraction(value);
  st.low = { f: fraction(values?.[0]), text: lowText };
  st.frac = frac;
  st.text = valueText;

  // ── stops, snapping and the spoken value
  const stops = stopsIn(look, min, max, c.entity);
  const snapping = look.snap && stops.length > 0;
  const onStop = pair || value === undefined ? undefined : stops.find((s) => Math.abs(s.value - value) < 1e-9);
  const spoken = onStop?.label ? `${onStop.label}, ${valueText}` : valueText;

  // ── colours: the fill's start colour, the fill shape, the thumb
  const dark = !!(hass?.themes as { darkMode?: boolean } | undefined)?.darkMode;
  const surface = dark ? SURFACE_DARK : SURFACE_LIGHT;
  let fill = safeColor(c.slider_color) ?? safeColor(design.color) ?? DEFAULT_FILL;
  if (look.entityColour && stateObj?.entity_id.startsWith('light.')) {
    // the light's own colour (lifted to 3:1 on the empty track); no colour reported keeps slider_color
    const own = parseColour(entityStateColor(stateObj));
    if (own) fill = css(lift(own, surface, 3));
  }
  // colour ranges beat the colour of the slider and of the light
  const inRange = rangeFill(c.severity, value);
  if (inRange) fill = inRange;
  // a light card: the fill reaches 3:1 on the card (a colour we can read is lifted, the theme primary gets a black shade)
  const own3 = dark || translucent(fill) ? undefined : parseColour(fill);
  const lifted = own3 && lift(own3, LIGHT_CARD, 3);
  if (lifted && lifted !== own3) fill = css(lifted);
  const dir = vertical ? 'to top' : 'to right';
  const attr = c.attribute;
  const light = stateObj?.entity_id.startsWith('light.');
  let grad: string | undefined;
  let sampleMode: 'solid' | 'gradient' | 'brightness' | 'kelvin' = look.fillMode === 'gradient' ? 'gradient' : 'solid';
  const along = c.range_style && c.range_style !== 'solid' ? rangeGradient(c.severity, min, max, c.range_style, dir) : undefined;
  if (along) grad = along;
  else if (inRange) sampleMode = 'solid';
  else if (look.fillMode === 'gradient') grad = `linear-gradient(${dir}, ${fill}, ${look.fillTo ?? fill})`;
  else if (look.fillMode === 'auto' && light) {
    if (!attr || attr === 'brightness' || attr === 'brightness_pct') {
      // dark to bright: a black ramp over the colour, no colour maths needed
      grad = `linear-gradient(${dir}, rgba(0,0,0,0.75), rgba(0,0,0,0)), linear-gradient(${fill}, ${fill})`;
      sampleMode = 'brightness';
    } else if (attr === 'color_temp_kelvin' || attr === 'color_temp') {
      grad = `linear-gradient(${dir}, #ffa94d, #bfe0ff)`;
      sampleMode = 'kelvin';
    }
  }
  const shade = `rgba(0,0,0,${PRIMARY_SHADE})`;
  if (!dark && !grad && fill === DEFAULT_FILL) grad = `linear-gradient(${shade},${shade}), linear-gradient(${fill}, ${fill})`;
  const fillRgb = readColour(fill);
  const th = fillRgb ? thumbColours(fillRgb, surface) : undefined;
  const face = th ? css(th.face) : 'var(--text-primary-color, #fff)';
  const ring = th ? css(th.ring) : fill;
  const iconColour = th ? css(th.icon) : 'var(--primary-text-color, #212121)';
  const bf = look.style === 'big-fill';
  const bfc = bf ? bigFillColours(fillSamples(fillRgb, sampleMode, readColour(look.fillTo ?? ''))) : undefined;
  const shape = trackShape(c, st.update);
  st.shape.set(shape);

  // ── geometry
  const own = ownParts(look.drawings, vertical, st);
  const hasThumb = !own?.handle && (look.thumb === 'circle' || look.thumb === 'pill' || look.thumb === 'square');
  const long = look.thumbSize;
  const short = look.thumb === 'pill' ? Math.round(long * 0.57) : long;
  const tw = vertical && look.thumb === 'pill' ? short : long;
  const thh = vertical && look.thumb === 'pill' ? long : short;
  const across = hasThumb ? (vertical ? tw : thh) : own?.across ?? 0;
  const style = own?.fill && look.style === 'segmented' ? 'standard' : look.style;
  const radius = own?.track || (shape && style !== 'segmented')
    ? '0px'
    : look.radius === 'var(--mc-slider-radius)'
    ? ['tl', 'tr', 'br', 'bl'].map((k) => `var(--mc-design-radius-${k}, var(--mc-slider-radius))`).join(' ')
    : look.radius;
  const segs = style === 'segmented' ? segmentCount(look, min, max, step) : 0;

  const animated = sliderAnimationEntries(c.slider_animations).length > 0;
  // white on the fill, black only where white would be lost (contrast under 2); a see-through fill counts with the card behind it
  const overCard = (s = ''): RGB | undefined => {
    const rgb = readColour(s);
    return rgb && mix(surface, rgb, alphaOf(s) * (style === 'glass' ? 0.7 : 1));
  };
  const onFill = (read = overCard) =>
    css(fillSamples(read(fill), sampleMode, read(look.fillTo)).some((sample) => ratio(SURFACE_LIGHT, sample) < 2) ? [0, 0, 0] : SURFACE_LIGHT);
  // a variable or a named colour: only the page knows it, so the layer asks there once the render is done
  const tune = [fill, look.fillTo].every((s) => !s || parseColour(s)) ? undefined : (el?: Element) => el && queueMicrotask(() => {
    const layer = (el as HTMLElement).style;
    layer.setProperty('--mc-anim-color', onFill((s) => {
      if (s) layer.color = s;
      return s ? overCard(getComputedStyle(el).color) : undefined;
    }));
    layer.color = '';
  });
  const fx = animated ? sliderFx(c.slider_animations, hass, c.entity, fill, onFill(), tune, value) : {};
  /** The place of the fill layer's clip among the segments. */
  const shift = (f: number) => segmentShift(f, segs, look.gap);

  const trackColour = safeColor(c.track_color) ?? safeColor(design.background);
  const vars = [
    `--mc-slider-color: ${fill}`,
    trackColour ? `--mc-slider-background: ${trackColour}` : '',
    grad ? `--sl-grad: ${grad}` : '',
    `--sl-t: ${px(look.thickness)}`,
    `--sl-hit: ${px(Math.max(HIT_PX, look.thickness))}`,
    `--sl-r: ${radius}`,
    `--sl-gap: ${px(look.gap)}`,
    `--sl-face: ${face}`,
    `--sl-ring: ${ring}`,
    `--sl-icon: ${iconColour}`,
    `--sl-bo: ${px(Math.max(across, look.thickness) / 2 + 10)}`,
    animated && segs ? `--sl-cut: ${segmentCut(segs, look.gap, radius, vertical)}` : '',
    bfc ? `--bf-text: ${bfc.text}; --bf-out: ${bfc.outline}` : '',
    hasThumb ? `--tw: ${px(tw)}; --th: ${px(thh)}; --tr: ${look.thumb === 'square' ? '4px' : look.thumb === 'circle' ? '50%' : '999px'}` : '',
    hasThumb ? `--sl-tb: ${px(look.thumbBorder)}; --sl-tbc: ${look.thumbBorderColour}; --sl-glow: ${px(look.thumbGlow)}` : '',
  ].filter(Boolean);

  // ── ticks and labels (under the track; beside it when vertical)
  const at = (v: number) => (range > 0 ? Math.max(0, Math.min(1, (v - min) / range)) : 0);
  const ticks = new Map<number, boolean>();
  const r6 = (v: number) => +v.toFixed(6);
  if (look.ticks) {
    for (const v of tickValues(look, min, max)) ticks.set(r6(v), false);
    ticks.set(r6(min), true);
    ticks.set(r6(max), true);
  }
  for (const s of stops) ticks.set(r6(s.value), true);
  const labels: Array<{ f: number; text: string; on: boolean }> = [];
  for (const s of stops) if (s.short) labels.push({ f: at(s.value), text: s.short, on: s === onStop });
  if (look.limits && range > 0) {
    if (!stops.some((s) => s.short && s.value === min)) labels.unshift({ f: 0, text: fmt(min), on: false });
    if (!stops.some((s) => s.short && s.value === max)) labels.push({ f: 1, text: fmt(max), on: false });
  }
  const tickParts = [...ticks].map(([v, longTick]) => html`<i class="mc-sl-k ${longTick ? 'mc-sl-k--l' : ''}" style="--k: ${at(v)}"></i>`);
  const labelParts = labels.map(
    (l) => html`<span class="mc-sl-l" style="--k: ${l.f}" data-edge=${l.f <= 0.001 ? '0' : l.f >= 0.999 ? '1' : nothing} ?data-on=${l.on}>${l.text}</span>`,
  );
  if (labels.length) vars.push(`--nl: ${labels.length}`);

  // ── the failed call: snap back, show the hint, say it
  const couldnt = () => t("card.view.couldn-t-set-name", { name });
  const message = st.err ? couldnt() : '';
  const trackEl = () => st.wrap.value?.closest('.mc-tile-slider');
  /** The failed-call text: spoken (the status line) and shown for the same few seconds (under the track). */
  const setMessage = (text: string) => {
    if (st.status.value) st.status.value.textContent = text;
    const m = st.wrap.value?.querySelector('.mc-sl-m');
    if (m) m.textContent = text;
  };
  const fail = () => {
    (keys ?? [key]).forEach(clearPendingValue);
    st.err = true;
    if (st.errTimer) clearTimeout(st.errTimer);
    st.wrap.value?.setAttribute('data-error', '');
    trackEl()?.setAttribute('aria-invalid', 'true');
    setMessage(couldnt());
    st.update?.();
    st.errTimer = setTimeout(heal, ERROR_MS);
  };
  /** The window ended or the next set went through: the hint, the mark and aria-invalid go. */
  const heal = () => {
    if (!st.err) return;
    clearTimeout(st.errTimer);
    st.err = false;
    st.wrap.value?.removeAttribute('data-error');
    trackEl()?.removeAttribute('aria-invalid');
    setMessage('');
    st.update?.();
  };

  st.send = ctrl?.call && hass ? (v) => runServiceCall(hass, ctrl.call!(v), fail, heal) : undefined;

  // ── two handles: what a drag shows and sends
  const sendOne = (call: Parameters<typeof runServiceCall>[1]) => hass && runServiceCall(hass, call, fail, heal);
  st.sendPair = pair && !pair.readOnly ? (text) => {
    const next = text.split(' ').map(Number) as Pair;
    const last = st.sent ?? values!;
    st.sent = next;
    if (pair.both) sendOne(pair.both(next));
    else for (const end of [0, 1] as const) if (next[end] !== last[end]) sendOne(pair.call(end, next[end]));
  } : undefined;
  const onPairInput = (next: Pair) => {
    st.committed = false;
    st.drag = { f: fraction(next[1]), text: fmt(next[1]), f0: fraction(next[0]), text0: pair!.format(next[0], 0) };
    show(st.drag.f, st.drag.text, st.drag.f0, st.drag.text0);
    keyEls().forEach((k, i) => {
      k.setAttribute('aria-valuenow', String(next[i]));
      k.setAttribute('aria-valuetext', pair!.format(next[i], i ? 1 : 0));
    });
    if (look.live) (st.livePair ??= createLive<string>((s) => st.sendPair?.(s))).input(next.join(' '));
  };
  const onPairCommit = (next: Pair, changed: [boolean, boolean]) => {
    st.committed = true;
    st.livePair?.end();
    const delay = look.live ? 0 : 300;
    const redraw = () => ctx?.requestUpdate();
    for (const end of [0, 1] as const) {
      // a thermostat takes both in one call, sent with the upper one
      if (!pair!.both && !changed[end]) continue;
      const send = pair!.both ? (end ? () => sendOne(pair!.both!(next)) : () => {}) : (v: number) => sendOne(pair!.call(end, v));
      setPendingValue(keys![end], next[end], pair!.value![end], send, redraw, delay);
    }
  };
  const keyEls = () => st.wrap.value?.querySelectorAll<HTMLElement>('.mc-sl-key') ?? ([] as unknown as NodeListOf<HTMLElement>);

  // ── drag hooks: no render while dragging, the parts follow --v
  const texts = (name = 'val') => st.wrap.value?.closest('.mc-slider-container')?.querySelectorAll<HTMLElement>(`[data-${name}]`) ?? [];
  const show = (f: number, text: string, f0?: number, text0?: string) => {
    if (pair) {
      st.wrap.value?.style.setProperty('--w', String(f));
      st.wrap.value?.style.setProperty('--v', String(f0));
      for (const n of texts('val-hi')) n.textContent = text;
      for (const n of texts()) n.textContent = text0!;
    } else {
      st.wrap.value?.style.setProperty('--v', String(f));
      for (const n of texts()) n.textContent = text;
    }
    if (animated && segs) st.wrap.value?.style.setProperty('--sl-o', shift(f));
    st.wrap.value?.toggleAttribute('data-vl', f > HIGH);
    const ranged = c.severity && rangeFill(c.severity, min + f * range);
    if (ranged) st.wrap.value?.style.setProperty('--mc-slider-color', ranged);
  };
  const onInput = (v: number) => {
    st.committed = false;
    const f = range > 0 ? (v - min) / range : 0;
    st.drag = { f, text: fmt(v), f0: 0, text0: '' };
    show(f, st.drag.text);
    // live: the throttle sends the value; the final one goes out on release (onCommit)
    if (look.live) (st.live ??= createLive((n) => st.send?.(n))).input(v);
  };
  const onRelease = () => {
    st.live?.end();
    st.livePair?.end();
    st.sent = undefined;
    st.drag = undefined;
    if (!st.committed) show(st.frac, st.text, st.low.f, st.low.text);
    st.committed = false;
    const wrap = st.wrap.value;
    if (wrap && look.position === 'bubble') {
      wrap.setAttribute('data-linger', '');
      if (st.lingerTimer) clearTimeout(st.lingerTimer);
      st.lingerTimer = setTimeout(() => wrap.removeAttribute('data-linger'), LINGER_MS);
    }
  };

  // ── the parts inside the track
  const outline = (style === 'standard' || style === 'thin' || style === 'pill' || style === 'glass') && !shape && !own?.track;
  const fillBox = own?.fill ?? (segs
    ? html`<div class="mc-sl-segs">${Array.from({ length: segs }, (_, i) => {
        const p = segs > 1 ? (vertical ? (segs - 1 - i) / (segs - 1) : i / (segs - 1)) * 100 : 0;
        return html`<i class="mc-sl-s" style="--i: ${i}; --n: ${segs}; --p: ${p}%"><b></b></i>`;
      })}</div>`
    : html`<div class="mc-sl-f"></div>`);
  const trackPart = own?.track ?? html`<div class="mc-sl-t"></div>`;
  const thumb = own?.handle ?? (hasThumb
    ? html`<div class="mc-sl-th">${look.thumbIcon ? html`<ha-icon icon=${look.thumbIcon}></ha-icon>` : nothing}</div>`
    : nothing);
  const lowNow = st.drag?.text0 ?? lowText;
  const highNow = st.drag?.text ?? valueText;
  const valueBox = (cls: string) => html`<div class=${cls} data-val aria-hidden="true" .textContent=${pair ? lowNow : highNow}></div>`;
  const hi = (body: unknown) => html`<div class="mc-sl-hi">${body}</div>`;
  const bothValues = (cls: string) => html`<span class=${cls} data-val .textContent=${lowNow}></span><span>–</span><span class="${cls} mc-sl-vh" data-val-hi .textContent=${highNow}></span>`;
  const showValue = !!stateObj && valueText !== '' && (!pair || !!values);
  const onTrack = look.position === 'track' && showValue;
  const bubble = look.position === 'bubble' && showValue;
  const mark = st.err && look.position !== 'beside' ? html`<div class="mc-sl-e">${alertIcon()}</div>` : nothing;

  const icon = bf && look.showIcon ? bigFillIcon(hass, c.entity, look.icon, vertical && look.iconPos === 'center') : nothing;
  const second = pair ? (st.drag?.f ?? frac) : undefined;
  const first = pair ? (st.drag?.f0 ?? st.low.f) : (st.drag?.f ?? frac);
  const grip = look.thumb === 'line' && !segs && !own?.handle ? html`<div class="mc-sl-g"></div>` : nothing;
  const slot = (end: 0 | 1) => html`<div class="mc-sl-key" data-end=${end} role="slider" tabindex=${pair!.readOnly ? -1 : 0}
    aria-label=${end ? t('card.view.name-upper-value', { name }) : t('card.view.name-lower-value', { name })} aria-disabled=${pair!.readOnly ? 'true' : 'false'}
    aria-orientation=${vertical ? 'vertical' : 'horizontal'} aria-valuemin=${end && values ? values[0] + gap : min} aria-valuemax=${!end && values ? values[1] - gap : max}
    aria-valuenow=${values?.[end] ?? nothing} aria-valuetext=${values ? pair!.format(values[end], end) : t('card.view.unavailable')}></div>`;
  const parts = html`<div class="mc-sl-p" ${ref(st.wrap)} ${ref(st.gone)} style="--v: ${first}${second === undefined ? '' : `; --w: ${second}`}${animated && segs ? `; --sl-o: ${shift(st.drag?.f ?? frac)}` : ''}" ?data-error=${st.err} ?data-vl=${(st.drag?.f ?? frac) > HIGH}>
    <div class="mc-sl-box" ${shape ? ref(st.shape.ref) : nothing}>
      ${animated ? html`${trackPart}${fx.track ?? nothing}${fillBox}${fx.fill ?? nothing}` : html`${trackPart}${fillBox}`}${shape && !own?.track ? html`<svg class="mc-sl-sh" aria-hidden="true"><path></path></svg>` : nothing}${outline ? html`<div class="mc-sl-o"></div>` : nothing}${grip}${pair ? hi(grip) : nothing}
    </div>${tickParts}${labelParts}${icon}${thumb}${bubble ? valueBox('mc-sl-b') : nothing}${pair
      ? html`${slot(0)}${hi(html`${thumb}${bubble ? html`<div class="mc-sl-b mc-sl-vh" data-val-hi aria-hidden="true" .textContent=${highNow}></div>` : nothing}${slot(1)}`)}`
      : nothing}${onTrack ? (pair ? html`<div class="mc-sl-v" aria-hidden="true">${bothValues('mc-sl-end')}</div>` : valueBox('mc-sl-v')) : nothing}${mark}<span class="mc-sl-m" aria-hidden="true" .textContent=${message}></span>
  </div>`;

  const classes = [
      'mc-sl',
      `mc-sl--${style}`,
      along ? 'mc-sl--ranges' : '',
      look.blur && look.style === 'glass' && !own?.track ? 'mc-sl--blur' : '',
      labels.length ? 'mc-sl--labels' : ticks.size ? 'mc-sl--ticks' : '',
      bubble ? 'mc-sl--bubble' : '',
    ].filter(Boolean).join(' ');
  const snap = snapping ? (v: number) => nearestStop(stops, v) : undefined;
  const nextValue = snapping ? (cur: number, k: string) => stopKey(stops, cur, k) : undefined;
  const track = pair ? renderRangeTrack({
    value: values, min, max, step, gap, vertical, disabled: pair.readOnly || !hass, label: name,
    style: `${vars.join('; ')};`, className: classes, parts, snap, nextValue,
    onInput: onPairInput, onRelease, onCommit: onPairCommit,
  }) : renderTrack({
    value,
    min,
    max,
    step,
    vertical,
    disabled: !ctrl || ctrl.readOnly || !hass,
    label: name,
    valueText: spoken,
    style: `${vars.join('; ')};`,
    className: classes,
    parts,
    onInput,
    onRelease,
    snap,
    nextValue,
    onCommit: (v) => {
      st.committed = true;
      if (!ctrl?.call || !hass) return;
      const call = ctrl.call;
      // live: the final value goes out at once (the drag's own calls were throttled)
      setPendingValue(key, v, ctrl.value, (sent) => runServiceCall(hass, call(sent), fail, heal), () => ctx?.requestUpdate(), look.live ? 0 : 300);
    },
  });

  const beside = look.position === 'beside' && stateObj
    ? st.err
      ? html`<span class="mc-slider-value mc-sl-ev">${alertIcon()}</span>`
      : pair
        ? values ? html`<span class="mc-slider-values">${bothValues('mc-slider-value')}</span>` : html`<span class="mc-slider-value">${valueText}</span>`
        : html`<span class="mc-slider-value" data-val .textContent=${highNow}></span>`
    : nothing;

  return html`<style>${(animated ? SLIDER_ANIMATED_CSS : SLIDER_LOOK_CSS) + (pair ? SLIDER_PAIR_CSS : '') + (along ? SLIDER_RANGES_CSS : '') + (own?.css ?? '')}</style>
    <div class="mc-module mc-slider mc-slider-container ${vertical ? 'mc-slider-container--vertical' : 'mc-slider-container--horizontal'} ${vertical && bf ? 'mc-slider-container--bigfill' : ''}" ${lookRtlSheet()}>
      ${track}${beside}
      <span class="mc-sl-sr" role="status" ${ref(st.status)} .textContent=${message}></span>
    </div>`;
}

export const sliderLookView: ModuleView = { renderPreview };
