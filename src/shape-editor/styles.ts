import { css, type CSSResult } from 'lit';
import { editorTokens } from '../css/editor-system';
import { editorPrimitives, kitCss } from '../ui-kit';

// Styles of <mc-shape-studio>: the card editor tokens and the kit parts (ui-kit 1.0.0), then this layer own layout only.
// prettier-ignore
const layout: CSSResult = css`
:host{position:fixed;inset:0;z-index:1000;display:block;color:var(--mc-text);font:.875rem/1.4 var(--mc-font)}
*,::before,::after{box-sizing:border-box}
.skips{position:absolute;z-index:20;top:8px;left:8px;inset-inline:8px auto;display:flex;gap:4px}
.skips button:focus{background:var(--mc-surface);box-shadow:var(--mc-shadow-float)}
.sentinel{position:absolute}
.skips button:not(:focus){position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.layer{position:relative;display:flex;flex-direction:column;height:100%;background:var(--mc-ground)}
.layer:focus{outline:none}
h2,h3,h4,p,ul{margin:0}
.msg{display:grid;justify-items:center;gap:8px;padding:24px;text-align:center}
.layer>mc-ui-studio-frame{flex:1;min-block-size:0}
mc-ui-studio-frame,mc-ui-studio-frame *{--mc-ground:var(--bp-bg);--mc-surface:var(--bp-sheet);--mc-surface-2:var(--bp-surf2);--mc-text:var(--bp-ink);--mc-text-2:var(--bp-mute);--mc-divider:var(--bp-line);--mc-field-border:var(--bp-edge);--mc-accent:var(--bp-acc);--mc-accent-tint:var(--bp-acc-soft);--mc-radius:var(--bp-r-s);--mc-font:var(--bp-font-ui);--mc-mono:var(--bp-font-mono)}
mc-ui-studio-frame .switch{background:var(--bp-mute)}
mc-ui-studio-frame .switch::after{background:var(--bp-sheet)}
mc-ui-studio-frame .switch[aria-checked='true']{background:var(--bp-acc)}
mc-ui-studio-frame .switch[aria-checked='true']::after{background:var(--bp-acc-ink)}
.fr-bar{display:contents}
.fr-bar .topbar{flex:1 1 0;display:flex;align-items:center;flex-wrap:nowrap;gap:var(--bp-s-4,8px);min-inline-size:0;min-block-size:0;padding:0;border:0;background:none}
.fr-bar .topbar .title{flex:none}
.fr-bar .topbar .name{flex:0 1 180px;min-inline-size:96px;max-inline-size:40vw;position:relative}
.fr-bar .topbar .name .input{block-size:var(--bp-hit,32px)}
.fr-bar .topbar .name .help{position:absolute;inset-block-start:100%;z-index:2;white-space:nowrap}
.fr-bar .bar-btn.is-primary{background:var(--mc-accent-fill);color:var(--mc-on-accent)}
.fr-bar .bar-btn.is-primary:hover{box-shadow:inset 0 0 0 999px rgba(255,255,255,.1)}
[data-layout=compact] .topbar .title,[data-layout=stacked] .topbar .title{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.fr-start{position:relative;display:flex;flex-direction:column;flex:1;min-block-size:0;background:var(--bp-sheet)}
.fr-start[hidden]{display:none}
.left{display:flex;flex-direction:column;gap:12px;flex:1;min-height:0;overflow:auto;padding:12px;background:var(--mc-surface)}
.left>*{flex:none}
.insp{display:flex;flex-direction:column;gap:12px;min-inline-size:0;padding:12px}
.insp[hidden]{display:none}
.center{display:flex;flex-direction:column;inline-size:100%;min-inline-size:0;block-size:max(360px,calc(100dvh - var(--bp-bar-h) - var(--bp-ruler) - 120px))}
.stagewrap{flex:1;min-height:0;display:flex}
.zoom-pill{display:flex;align-items:center;gap:4px}
.zoom-pill output{min-inline-size:3.5em;text-align:center;font:.75rem var(--mc-mono)}
@media(max-width:799px){.stagewrap{flex-direction:column}}
.stage{position:relative;flex:1 1 auto;min-width:0;min-height:260px;overflow:hidden;background:none;border:0;border-radius:0}
[data-layout=stacked] .center{flex:none}
[data-layout=stacked] .stage{flex:none;min-height:max(320px,45vh)}
.stage{direction:ltr}
:host([dir=rtl]) .float,:host([dir=rtl]) .dock,:host([dir=rtl]) .scale,:host([dir=rtl]) .empty-stage{direction:rtl}
.stage>svg,.stage>mc-path-canvas{position:absolute;inset:52px 0 0;width:100%;height:calc(100% - 52px)}
.stage>.empty-stage{position:absolute;inset:52px 0 0;display:grid;place-items:center;padding:16px;text-align:center}
.float{position:absolute;z-index:3;top:10px;left:10px;right:10px;inset-inline:10px;pointer-events:none}
.float>*{pointer-events:auto}
.dock{position:absolute;z-index:3;left:12px;right:12px;inset-inline:12px;bottom:12px;display:grid;gap:8px;justify-items:start}
.dock>*{max-width:min(100%,520px)}
.mlist{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
.mrow{align-items:center;padding:4px;padding-inline-start:8px}
.mrow .ell{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pen{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;background:var(--mc-surface);border:1px solid var(--mc-divider);border-radius:var(--mc-radius-lg);box-shadow:var(--mc-shadow-float)}
.pen .why{flex:1 1 200px}
.scale{position:absolute;left:12px;inset-inline:12px auto;bottom:8px;z-index:1;font-size:.75rem;color:var(--mc-text-2)}
.stage text,.pv text{font:14px var(--mc-font);fill:var(--mc-text);pointer-events:none}
.pv text{font-size:12px}
.shape{fill:var(--mc-surface);stroke:var(--mc-text-2);stroke-width:1.5}
.shape.bare{fill:none}
.textarea{fill:none;stroke:var(--mc-accent);stroke-dasharray:4 3}
.handle{fill:var(--mc-surface);stroke:var(--mc-accent);stroke-width:2}
.handle.on{fill:var(--mc-accent)}
.hit{fill:transparent;cursor:nwse-resize;touch-action:none}
.sec{display:grid;gap:10px;min-width:0}
.sec+.sec{padding-top:12px;border-top:1px solid var(--mc-divider)}
.sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.acts.end{justify-content:flex-end}
.grid2,.grid4{display:grid;gap:8px;grid-template-columns:1fr 1fr}
.grid4{grid-template-columns:repeat(4,minmax(0,1fr))}
.bare-set{display:grid;gap:6px;border:0;padding:0;margin:0;min-width:0}
.bare-set legend{padding:0;font-size:.75rem;color:var(--mc-text-2)}
.fl{font-size:.8125rem;font-weight:500}
.sub-label{font-size:.75rem;font-weight:500;color:var(--mc-text-2)}
.pv-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.pv-head .grow,.grow{flex:1}
.pv-row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start}
.pv{display:flex;flex-direction:column;gap:2px;padding:4px;color:inherit;background:none;border:2px solid transparent;border-radius:10px;font:inherit;text-align:start;cursor:pointer}
.pv:hover{background:var(--mc-surface-2)}
.pv[aria-pressed=true]{border-color:var(--mc-accent)}
.pv.cut{outline:1px solid var(--mc-error-ink)}
.pv svg{display:block;min-width:96px;background:var(--mc-canvas);border-radius:6px}
.pv.card .shape{filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))}
.pop-body{display:grid;gap:8px;min-width:min(320px,70vw)}
.keys{display:grid;gap:6px;padding-inline-start:18px;font-size:.8125rem}
.ctiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.ctiles button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:56px;padding:4px;color:var(--mc-text);background:var(--mc-surface);border:1px solid var(--mc-field-border);border-radius:var(--mc-radius);font:inherit;font-size:.75rem;cursor:pointer;transition:border-color var(--mc-ease,.15s ease-out),background-color var(--mc-ease,.15s ease-out)}
.ctiles button:hover{border-color:var(--mc-accent)}
.ctiles [aria-checked=true]{color:var(--mc-accent-ink);background:var(--mc-accent-tint);border-color:var(--mc-accent)}
.glyph{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.5}
.cmini{align-self:flex-start;display:grid;grid-template:44px 44px/44px 44px;gap:2px;width:96px;padding:2px;border:1px solid var(--mc-field-border);border-radius:var(--mc-radius);background:var(--mc-surface-2)}
.cmini button{border:0;border-radius:6px;color:var(--mc-text);background:var(--mc-surface);cursor:pointer}
.cmini button:hover{background:var(--mc-accent-tint)}
.cmini [aria-checked=true]{color:var(--mc-accent-ink);background:var(--mc-accent-tint)}
.corner-form{display:flex;flex-wrap:wrap;gap:12px}
.corner-form>.cf{display:grid;gap:8px;flex:1 1 200px;min-width:0}
.thumb-li{display:flex;align-items:center;gap:8px;min-width:0;flex:1;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}
.thumb-li svg{flex:none;width:48px;height:32px;background:var(--mc-surface-2);border-radius:6px}
.thumb-li span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dlg{display:grid;gap:12px}
.foot{display:contents}
.pgroup{display:grid;gap:8px}
.pgroup-head{display:flex;align-items:center;gap:8px}
.pgroup-head h3{font-size:.875rem;font-weight:500}
.pk svg{width:40px;height:40px;fill:currentColor;fill-opacity:.15;stroke:currentColor}
.pk svg.glyph{fill:none;stroke-width:1.5}
.libhead{display:grid;gap:8px}
.notes{display:grid;gap:4px}
details>summary{min-height:32px;cursor:pointer;font-size:.8125rem}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
@media(forced-colors:active){.ctiles [aria-checked=true],.cmini [aria-checked=true],.pv[aria-pressed=true]{outline:2px solid Highlight}.handle{stroke:Highlight}}
`;

export const studioStyles: CSSResult[] = [editorTokens, editorPrimitives, ...kitCss, layout];
