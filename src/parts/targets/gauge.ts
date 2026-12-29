import { html, nothing, svg } from 'lit';
import type { PartLook } from '../../contracts/parts';
import { ARCS, drawingHeight } from '../../modules/controls/gauge-arc';
import type { GaugeModuleConfig } from '../../types';
import { controlOf, numberOf, type Reading } from '../layers';
import { boxes, move, moved, own, target, type ModuleParts, type PartFx } from './shared';
import type { TemplateResult } from 'lit';

const DIAL = (name: string): string => `.mc-gauge svg [data-mc-look='${name}']`;
const ARC = "[data-mc-look='arc']";

const targets: ModuleParts['targets'] = {
  arc: [
    target('dial', DIAL('arc'), {
      paint: [
        [`path${ARC}:not([data-mc-part])`, 'stroke'],
        // the round end of the value arc is a disc of its colour
        [`circle${ARC}:not([data-mc-part])`, 'fill'],
        [`${ARC}[data-mc-part='background']`, 'background'],
      ],
    }),
  ],
  ranges: [target('dial', DIAL('ranges'), { paint: [["[data-mc-look='ranges'] path", 'stroke']] })],
  ticks: [target('dial', DIAL('ticks'), { color: own('stroke') })],
  needle: [
    target('dial', DIAL('needle'), {
      paint: [
        ["line[data-mc-look='needle']", 'stroke'],
        ["polygon[data-mc-look='needle']", 'fill'],
        ["circle[data-mc-look='needle']", 'fill'],
      ],
    }),
  ],
  limits: [target('dial', DIAL('limits'), { color: own('fill') })],
  value: [target('text', '.mc-gauge svg .mc-gauge-text', { color: own('fill') })],
  unit: [target('piece', '.mc-gauge svg .mc-gauge-unit', { color: own('fill') }), target('copy', '.mc-gauge svg .mc-gauge-unit-own', { color: () => [] })],
  name: boxes('.mc-gauge>.mc-gauge-name'),
};

/** A background cut to the value part of a gauge's arc, with a gap for the needle; nothing at the lowest value. */
function arcBox(look: PartLook, r: Reading, content: TemplateResult[]): TemplateResult | undefined {
  const c = r.mod as GaugeModuleConfig;
  const arc = ARCS[c.gauge_style && ARCS[c.gauge_style] ? c.gauge_style : 'half'];
  const path = arcPath(r);
  if (!path) return;
  const height = drawingHeight(c, path.value === undefined);
  const hole = c.needle === false ? '' : `<circle cx="${path.end[0]}" cy="${path.end[1]}" r="${path.width / 2 + 2}" fill="#000"/>`;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${height}" preserveAspectRatio="none"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="${height}"><path d="${path.d}" fill="none" stroke="#fff" stroke-width="${path.width}"${arc.round ? ' stroke-linecap="round"' : ''}/>${hole}</mask><rect width="100" height="${height}" mask="url(#m)"/></svg>`;
  const image = `url("data:image/svg+xml,${encodeURIComponent(mask)}") 0 0/100% 100% no-repeat`;
  const moved = move(look, { kind: 'box', sel: '' }, r.mod).join(';');
  return html`<div class="mc-parts-bg" style=${`-webkit-mask:${image};mask:${image};transform-origin:${arc.cx}% ${(arc.cy / height) * 100}%;${moved}`}>${content}</div>`;
}

/** The value part of a gauge's arc. */
function arcPath(r: Reading): { d: string; width: number; value: number | undefined; end: string[] } | undefined {
  const c = r.mod as GaugeModuleConfig;
  const arc = ARCS[c.gauge_style && ARCS[c.gauge_style] ? c.gauge_style : 'half'];
  const ctrl = controlOf(r);
  const bound = (v: unknown, or: number): number => (Number.isFinite(Number(v ?? or)) ? Number(v ?? or) : or);
  const min = ctrl?.min ?? bound(c.min, 0);
  const max = ctrl?.max ?? bound(c.max, 100);
  // no entity yet: the gauge shows the middle
  const value = c.entity ? numberOf(r) : (min + max) / 2;
  const share = value === undefined || max <= min ? 0 : Math.min(1, (value - min) / (max - min));
  if (!(share > 0)) return;
  const sweep = Math.min(share * arc.sweep, 359.99);
  const point = (deg: number): string[] => {
    const a = (deg * Math.PI) / 180;
    return [(arc.cx + arc.r * Math.cos(a)).toFixed(2), (arc.cy + arc.r * Math.sin(a)).toFixed(2)];
  };
  const end = point(arc.a0 + sweep);
  return {
    d: `M ${point(arc.a0).join(' ')} A ${arc.r} ${arc.r} 0 ${sweep > 180 ? 1 : 0} 1 ${end.join(' ')}`,
    width: Math.max(2, Math.min(20, Number(c.thickness) || 8)),
    value,
    end,
  };
}

function draw({ name, look, fills, backs, reading }: PartFx): ReturnType<NonNullable<ModuleParts['draw']>> {
  const path = fills.length ? arcPath(reading) : undefined;
  const drawn = path
    ? fills.map((f) => svg`<path data-mc-fill=${f.type} style=${f.style} d=${path.d} stroke-width=${path.width} pathLength=${f.type === 'shine' ? 100 : nothing} />`)
    : [];
  return {
    inside: drawn.length ? [{ sel: '.mc-gauge>svg', content: svg`${drawn}` as TemplateResult }] : [],
    over: name === 'arc' && backs.length ? arcBox(look, reading, backs) : undefined,
  };
}

export const gauge: ModuleParts = {
  box: '.mc-gauge > svg',
  targets,
  draw,
  paintIn: '.mc-gauge svg',
  needSize: (name, l) => (name === 'unit' && (l.scale !== undefined || l.rotate !== undefined)) || (name === 'name' && moved(l)),
};
