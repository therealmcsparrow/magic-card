"use strict";export const __webpack_esm_ids__=[1242];export const __webpack_esm_modules__={2908(t,e,s){s.r(e),s.d(e,{BUILD:()=>w,api:()=>g,install:()=>k,styles:()=>y});var n=s(2231),i=s(2238),o=s(4753);const{t:a,tx:r,m:c}=(0,o.my)("button-states",["Button|{name}: done|{name}: failed|{name}: working","|||","Knop|{name}: klaar|{name}: mislukt|{name}: bezig"]);var d=s(5705),h=s(5369);const l=["pressed","busy","done","failed"],u={busy:"mdi:loading",done:"mdi:check",failed:"mdi:alert-circle-outline"},_=(t,e)=>"busy"===e&&!t.states?.busy?.icon;function p(t,e,s){const n=t.states?.[e],i=n?.icon||u[e];if(!n&&!i)return t;const o={...t};if(n?.label&&(o.label=n.label),i){Object.assign(o,{icon:i,use_entity_icon:!1});for(const t of["icon_on","icon_off","svg","icon_fx"])delete o[t]}n?.icon_color&&Object.assign(o,{icon_color:n.icon_color,use_entity_color:!1});const a=n?.design;if(a&&"object"==typeof a&&!Array.isArray(a)){const n=(0,d.Rn)(t.design,s,t.entity),i={...n,...a};n?.hover&&!a.hover&&l.includes(e)&&(i.hover=Object.fromEntries(Object.entries(n.hover).filter(([t])=>!(t in a)))),o.design=i}return o}const m=(t,e,s,n)=>1e3*("number"==typeof t&&Number.isFinite(t)?Math.min(n,Math.max(s,t)):e),f=["off","closed","locked"];function b(t,e){return void 0!==e&&("toggle"===t||(["turn_on","open_cover","open_valve","unlock"].includes(t)?f.includes(e):!!["turn_off","close_cover","close_valve","lock"].includes(t)&&!f.includes(e)))}class v{constructor(t){this._host=t,this._buttons=new Map,this._pressed="",this._region();const e=t.renderRoot;e.addEventListener("pointerdown",t=>t.button||this._press(t)),e.addEventListener("keydown",t=>["Enter"," "].includes(t.key)&&this._press(t))}view(t,e){const s=`${e}|${t.id}`;let n=this._buttons.get(s);n||this._buttons.set(s,n={mark:`b${this._buttons.size}`,config:t}),n.config=t;const i=this._host.hass,o=this._host.buttonState??n.tap?.phase??(this._pressed===n.mark&&t.states?.pressed?"pressed":function(t,e){if(!e||!t)return"off";const s=t.states?.[e];return s&&"unavailable"!==s.state?(0,h.CU)(e.split(".")[0],s.state,s.attributes)?"on":"off":"unavailable"}(i,t.entity));return{mod:p(t,o,i),mark:`${n.mark} ${o}${_(t,o)?" spin":""}`,shadow:Object.values(t.states??{}).some(t=>t?.design?.box_shadow)?"none":void 0,hass:t.feedback?.enabled?this._watched(n,t.feedback):void 0}}_press(t){const e=t.target?.closest?.("[data-mc-button][tabindex]");if(!e)return;this._pressed=e.dataset.mcButton.split(" ")[0];const s=["pointerup","pointercancel","keyup","blur"],n=t=>{if("blur"!==t.type||!t.target.nodeType||t.composedPath()[0]===e){for(const t of s)window.removeEventListener(t,n,!0);this._pressed="",this._host.requestUpdate()}};for(const t of s)window.addEventListener(t,n,!0);this._host.requestUpdate()}_watched(t,e){return Object.create(this._host.hass,{callService:{value:(s,n,o,...r)=>{const c=this._host.hass;if(!c||"busy"===t.tap?.phase)return Promise.resolve();const d=[o?.entity_id??r[0]?.entity_id].flat(),h=d[0],l="string"==typeof h?c.states?.[h]:void 0,u={phase:"busy",until:Date.now()+m(e.wait,10,1,60),show:m(e.show,2,.5,10),name:(0,i.u)(t.config.label||a(0),t.config.entity),entity:l&&h,was:l,changes:b(n,l?.state),missing:d.every(t=>"string"==typeof t&&/^\w+\.\w+$/.test(t)&&!c.states?.[t])};let _;t.tap=u,this._say(a(3,{name:u.name})),this._timer??=window.setInterval(()=>this._tick(),100);try{_=Promise.resolve(c.callService(s,n,o,...r))}catch(t){_=Promise.reject(t)}return _.then(()=>{t.tap===u&&"busy"===u.phase&&(u.accepted=!0,u.missing?this._end(u,"failed"):u.entity?u.changes||(u.until=Math.min(u.until,Date.now()+2e3)):this._end(u,"done"))},()=>t.tap===u&&"busy"===u.phase&&this._end(u,"failed")),_}}})}_end(t,e){t.phase=e,t.until=Date.now()+t.show,this._say(a("done"===e?1:2,{name:t.name}))}_tick(){const t=this._host.isConnected;let e=!1;for(const s of this._buttons.values()){const n=s.tap;if(!n)continue;const i=Date.now()>=n.until;if(!t||i&&"busy"!==n.phase){s.tap=void 0,this._host.requestUpdate();continue}if(e=!0,"busy"!==n.phase)continue;const o=n.entity?this._host.hass?.states?.[n.entity]:void 0;n.was&&o&&(n.changes?o.state!==n.was.state||o.last_changed!==n.was.last_changed:o!==n.was)?this._end(n,"done"):i&&this._end(n,n.accepted&&!n.changes?"done":"failed")}e||(window.clearInterval(this._timer),this._timer=void 0)}_region(){return this._live?.isConnected||(this._live=Object.assign(document.createElement("div"),{className:"mc-button-live"}),this._live.setAttribute("role","status"),this._live.setAttribute("data-mc-button-live",""),this._host.renderRoot.append(this._live)),this._live}_say(t){this._region().textContent=t,this._host.requestUpdate()}}const y=s(2618).AH`
  .mc-button-live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: no-preference) {
    [data-mc-button~='spin'] .mc-anim-icon {
      animation: mc-button-spin 1s linear infinite;
    }
    [data-mc-button~='failed'] .mc-button-inner {
      animation: mc-button-shake 0.4s ease-in-out;
    }
  }
  @keyframes mc-button-spin {
    to {
      transform: rotate(1turn);
    }
  }
  @keyframes mc-button-shake {
    20%,
    60% {
      transform: translateX(-4px);
    }
    40%,
    80% {
      transform: translateX(4px);
    }
  }
`,w=n.Q,g={create:t=>new v(t)};function k(){}}};