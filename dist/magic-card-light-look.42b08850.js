"use strict";export const __webpack_esm_ids__=[2199];export const __webpack_esm_modules__={2786(e,t,i){i.r(t),i.d(t,{BUILD:()=>q,install:()=>j,lightLook:()=>w,styles:()=>x});var a=i(2618),r=i(2303),l=i(9793),o=i(3231),c=i(971),n=i(4697),s=i(8979),m=i(4480),d=i(4152),h=i(2531),u=i(1495),g=i(3499),p=i(4753);const{t:f,tx:b,m:v}=(0,p.my)("light-look",["Brightness|Colour|Effect|Light controls|Set {name} to {value}|Temperature|Toggle {name}|{name} brightness|{name} colour|{name} colour temperature|{name} effect|{name} hue|{name} power|{name} saturation","|Color|||||||{name} color|{name} color temperature||||","Helderheid|Kleur||Lampbediening|{name} op {value} zetten|Temperatuur|{name} schakelen|Helderheid van {name}|Kleur van {name}|Kleurtemperatuur van {name}|Effect van {name}|Tint van {name}|{name} aan of uit|Verzadiging van {name}"]),$={brightness:"mdi:brightness-6",temperature:"mdi:thermometer",colour:"mdi:palette",effect:"mdi:creation"},y=e=>({brightness:f(0),temperature:f(5),colour:f(1),effect:f(2)}[e]),k=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)),_=e=>t=>{t.stopPropagation(),e()};function w(e,t){const i=e.light_options??{},p=e.entity&&t?t.states[e.entity]:void 0,b=(0,h.VQ)(),v=()=>b?.requestUpdate(),w=!(p&&t&&"unavailable"!==p.state&&"unknown"!==p.state),x="on"===p?.state,q=p?(0,c.tX)(t,p):e.entity||"",j=(i,a="turn_on")=>(0,r.Bw)(t,{domain:"light",service:a,data:{entity_id:e.entity,...i}}),M=(t,i)=>{const a=(0,n.vh)(e.entity,t,"light");return{key:a,value:p?(0,n.jb)(a,i)??i:void 0}},T=p?(0,r.pR)(p):void 0,E=M("brightness",T),A=p&&x?(0,r.wu)(p):void 0,C=M("color_temp_kelvin",A),z=p?(0,r.Vb)(p):{min:2e3,max:6500},B=p?.attributes?.hs_color,K=M("hue",B?.[0]),H=M("saturation",B?.[1]),I=x?p.attributes.rgb_color:void 0,L=i.light_color&&Array.isArray(I)?`rgb(${I[0]}, ${I[1]}, ${I[2]})`:void 0,S=!p||(0,r.Aw)(p),V=!p||(0,r.eI)(p),O=!1!==e.show_brightness&&(!p||(0,r.c9)(p)),P=!!e.show_color_temp&&V,Q=!!e.show_color&&S,U=(i.swatches??[]).filter(e=>"number"==typeof e?V:S);let X=e.show_effect&&p&&(0,u.Q)(p)?p.attributes.effect_list.map(String):[];i.effects?.length&&(X=i.effects.filter(e=>X.includes(e)));const D=p?.attributes?.effect,N=e=>!1===i.show_values?a.s6:a.qy`<span class="mc-light-value">${e}</span>`,R=e=>!1===i.show_icons?a.s6:a.qy`<ha-icon .icon=${e}></ha-icon>`,F=e=>{switch(e){case"none":return;case"name":return q;case"brightness":return x&&G?`${(0,c.gn)(t,E.value??0,0)}%`:"";case"last_changed":case"last_updated":{const i=p?.[e];return i?((0,d.A)(),customElements.get("ha-relative-time")?a.qy`<ha-relative-time .hass=${t} .datetime=${i}></ha-relative-time>`:""):""}default:return p?t?.formatEntityState?.(p)??p.state:"Off"}},G=!!p&&(0,r.c9)(p),J=F(i.primary??"name"),W=F(i.secondary??(x&&G?"brightness":"state")),Y=()=>a.qy`
    <div class="mc-light-control mc-light-brightness">
      ${R($.brightness)}
      ${(0,s.ET)({value:E.value??0,min:0,max:100,step:1,disabled:w,label:f(7,{name:q}),valueText:`${E.value??0}%`,style:`--mc-slider-color: ${L??"var(--state-light-active-color, #fdd835)"};`,onCommit:e=>{w||(0,n.n_)(E.key,e,T,e=>e<=0?j({},"turn_off"):j({brightness_pct:Math.round(e)}),v,300)}})}
      ${N(`${E.value??0}%`)}
    </div>
  `,Z=e=>{const t="hue"===e,i=t?K:H,r=void 0===i.value?"":t?`${Math.round(i.value)}°`:`${Math.round(i.value)}%`;return a.qy`
      <div class="mc-light-control mc-light-color mc-light-${e}" style="--mc-light-hue: ${Math.round(K.value??0)};">
        ${R(t?$.colour:"mdi:invert-colors")}
        ${(0,s.ET)({value:i.value,min:0,max:t?360:100,step:1,disabled:w,label:f(t?11:13,{name:q}),valueText:r||void 0,onCommit:e=>{w||(0,n.n_)(i.key,e,t?B?.[0]:B?.[1],e=>j({hs_color:t?[Math.round(e),Math.round(H.value||100)]:[Math.round(K.value??0),Math.round(e)]}),v,300)}})}
        ${N(r)}
      </div>
    `},ee=[],te="inline"===i.controls;O&&!te&&ee.push(["brightness",Y]),P&&ee.push(["temperature",()=>{const e=void 0!==C.value?`${(0,c.gn)(t,C.value,0)} K`:"";return a.qy`
      <div class="mc-light-control mc-light-color-temp ${i.temperature_track?"mc-light-track-temperature":""}">
        ${R($.temperature)}
        ${(0,s.ET)({value:C.value,min:z.min,max:z.max,step:50,disabled:w,label:f(9,{name:q}),valueText:e||void 0,style:"--mc-slider-color: var(--mc-light-color-temp);",onCommit:e=>{w||(0,n.n_)(C.key,e,A,e=>j({color_temp_kelvin:Math.round(e)}),v,300)}})}
        ${N(e)}
      </div>
    `}]),(Q||U.length)&&ee.push(["colour",()=>{const e=i.color_control??"picker";return a.qy`
      ${Q?"picker"===e?a.qy`
    <div class="mc-light-control mc-light-color">
      ${R($.colour)}
      <input
        type="color"
        class="mc-light-color-input"
        aria-label=${f(8,{name:q})}
        .value=${(0,g.Q)(p)}
        ?disabled=${w}
        @change=${e=>{e.stopPropagation(),w||j({rgb_color:k(e.target.value)})}}
        @click=${s.ij}
        @pointerdown=${s.ij}
        @pointerup=${s.ij}
        @keydown=${s.ij}
      />
    </div>
  `:a.qy`${"saturation"!==e?Z("hue"):a.s6}${"hue"!==e?Z("saturation"):a.s6}`:a.s6}
      ${U.length?a.qy`
    <div class="mc-light-swatches">
      ${U.map(e=>{const t="number"==typeof e?Math.max(z.min,Math.min(z.max,e)):void 0,i="number"==typeof e?`${t} K`:e,r="number"==typeof e?t<3300?"#ffb45a":t<5e3?"#ffe4c4":"#dbe8ff":e;return a.qy`<button
          type="button"
          class="mc-light-swatch"
          style="background: ${r};"
          aria-label=${f(4,{name:q,value:i})}
          title=${i}
          ?disabled=${w}
          @click=${_(()=>{w||j("number"==typeof e?{color_temp_kelvin:t}:{rgb_color:k(e)})})}
          @pointerdown=${s.ij}
          @pointerup=${s.ij}
          @keydown=${s.ij}
        ></button>`})}
    </div>
  `:a.s6}
    `}]),X.length&&ee.push(["effect",()=>a.qy`
    <div class="mc-light-control mc-light-effect">
      ${R($.effect)}
      <select
        class="mc-light-effect-select"
        aria-label=${f(10,{name:q})}
        ?disabled=${w}
        @change=${e=>{e.stopPropagation();const t=e.target.value;!w&&X.includes(t)&&j({effect:t})}}
        @click=${s.ij}
        @pointerdown=${s.ij}
        @pointerup=${s.ij}
        @keydown=${s.ij}
      >
        ${D&&X.includes(D)?a.s6:a.qy`<option value="" selected disabled hidden>${f(2)}</option>`}
        ${X.map(e=>a.qy`<option value=${e} ?selected=${e===D}>${function(e,t,i){try{return e?.formatEntityAttributeValue?.(t,"effect",i)||i}catch{return i}}(t,p,e)}</option>`)}
        ${(0,m.m)(D&&X.includes(D)?D:"")}
      </select>
    </div>
  `]);const ie=!!i.collapse_off&&"off"===p?.state,ae="tabs"===i.controls&&ee.length>1,re=ae?b?.uiState?.(`light-tab:${e.entity}`):void 0,le=ee.find(([e])=>e===re?.get())?.[0]??ee[0]?.[0],oe=["mc-module mc-light mc-light--look",e.compact?"mc-light--compact":"","vertical"===i.layout?"mc-light--vertical":"","thick"===i.slider_style?"mc-light--thick":"",i.slider_height?"mc-light--sized":""].filter(Boolean).join(" ");return a.qy`
    <div class=${oe} style=${i.slider_height?`--mc-light-slider-height:${i.slider_height}px;`:""}>
      <div class="mc-light-header">
        <button
          type="button"
          class="mc-light-toggle ${i.icon_shape&&"none"!==i.icon_shape?`mc-light-toggle--${i.icon_shape}`:""}"
          style="color: ${L??`var(--mc-design-color, ${p&&(0,l.id)(p)||"var(--state-icon-color, #9e9e9e)"})`};"
          aria-label=${f(6,{name:q})}
          aria-pressed=${x?"true":"false"}
          ?disabled=${w}
          @click=${_(()=>{!w&&e.entity&&(0,r.Bw)(t,(0,r.H3)(t,e.entity))})}
          @pointerdown=${s.ij}
          @pointerup=${s.ij}
          @keydown=${s.ij}
        >${(0,o.s)({icon:e.icon&&"svg"!==e.icon?e.icon:"mdi:lightbulb",entity:e.entity,hass:t,useEntityIcon:!e.icon||"svg"===e.icon,className:"mc-anim-icon",part:"icon",fx:e.icon_fx,iconOn:e.icon_on,iconOff:e.icon_off,svg:e.svg})}</button>
        ${e.compact?void 0===J?a.s6:a.qy`<span class="mc-light-name--compact" data-mc-part="name">${J}</span>`:a.qy`<div class="mc-light-info">
              ${void 0===J?a.s6:a.qy`<div class="mc-light-name" data-mc-part="name">${J}</div>`}
              ${void 0===W?a.s6:a.qy`<div class="mc-light-secondary" data-mc-part="state">${W}</div>`}
            </div>`}
        ${te&&O&&!ie?Y():a.s6}
        ${i.power?a.qy`<button
              type="button"
              class="mc-light-power"
              aria-label=${f(12,{name:q})}
              aria-pressed=${x?"true":"false"}
              ?disabled=${w}
              @click=${_(()=>{w||j({},x?"turn_off":"turn_on")})}
              @pointerdown=${s.ij}
              @pointerup=${s.ij}
              @keydown=${s.ij}
            ><ha-icon .icon=${"mdi:power"}></ha-icon></button>`:a.s6}
      </div>
      ${ae&&!ie?a.qy`<div class="mc-light-tabs" role="group" aria-label=${f(3)}>
            ${ee.map(([e])=>a.qy`<button
              type="button"
              class="mc-light-tab"
              aria-label=${y(e)}
              title=${y(e)}
              aria-pressed=${e===le?"true":"false"}
              @click=${_(()=>{re?.set(e),v()})}
              @pointerdown=${s.ij}
              @pointerup=${s.ij}
              @keydown=${s.ij}
            ><ha-icon .icon=${$[e]}></ha-icon></button>`)}
          </div>`:a.s6}
      ${ie?a.s6:ee.filter(([e])=>!ae||e===le).map(([,e])=>e())}
    </div>
  `}const x=a.AH`
  .mc-light--look .mc-light-info {
    min-width: 0;
  }

  .mc-light--look .mc-light-header > .mc-light-control {
    flex: 1;
    min-width: 0;
  }

  .mc-light--vertical .mc-light-header {
    flex-direction: column;
    text-align: center;
  }

  .mc-light--vertical .mc-light-header > .mc-light-control {
    align-self: stretch;
    flex: none;
  }

  .mc-light-toggle--circle,
  .mc-light-toggle--rounded,
  .mc-light-toggle--square {
    width: 42px;
    height: 42px;
    margin: 0;
    flex: none;
    background: color-mix(in srgb, currentColor 20%, transparent);
  }

  .mc-light-toggle--rounded {
    border-radius: 12px;
  }

  .mc-light-toggle--square {
    border-radius: 0;
  }

  .mc-light-power,
  .mc-light-tab {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    min-width: 32px;
    min-height: 32px;
    padding: 0;
    border: 1px solid var(--mc-border);
    border-radius: var(--mc-radius-sm);
    background: none;
    color: inherit;
    cursor: pointer;
  }

  .mc-light-power[aria-pressed='true'],
  .mc-light-tab[aria-pressed='true'] {
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 20%, transparent);
    border-color: var(--primary-color, #03a9f4);
  }

  .mc-light-power:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .mc-light-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--mc-gap-sm);
  }

  .mc-light--look button:focus-visible,
  .mc-light--look select:focus-visible,
  .mc-light--look input:focus-visible,
  .mc-light--look .mc-tile-slider:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: 2px;
  }

  /* a transparent border keeps a low slider at least 24 px high to touch */
  .mc-light--sized .mc-tile-slider {
    height: var(--mc-light-slider-height);
    border-block: calc(max(0px, 24px - var(--mc-light-slider-height)) / 2) solid transparent;
  }

  .mc-light--thick .mc-tile-slider {
    --mc-slider-radius: 14px;
  }

  .mc-light--thick:not(.mc-light--sized) .mc-tile-slider {
    height: 48px;
  }

  .mc-light--thick .mc-tile-slider-bar::after {
    display: none;
  }

  .mc-light-track-temperature .mc-tile-slider-background,
  .mc-light-hue .mc-tile-slider-background,
  .mc-light-saturation .mc-tile-slider-background {
    opacity: 1;
  }

  .mc-light-track-temperature .mc-tile-slider-background {
    background: linear-gradient(to right, #ffa040, #fff3e0, #cfe2ff);
  }

  .mc-light-hue .mc-tile-slider-background {
    background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  }

  .mc-light-saturation .mc-tile-slider-background {
    background: linear-gradient(to right, #fff, hsl(var(--mc-light-hue, 0) 100% 50%));
  }

  .mc-light-track-temperature .mc-tile-slider[data-mc-rtl] .mc-tile-slider-background,
  .mc-light-hue .mc-tile-slider[data-mc-rtl] .mc-tile-slider-background,
  .mc-light-saturation .mc-tile-slider[data-mc-rtl] .mc-tile-slider-background {
    transform: scaleX(-1);
  }

  .mc-light-track-temperature .mc-tile-slider-bar,
  .mc-light-hue .mc-tile-slider-bar,
  .mc-light-saturation .mc-tile-slider-bar {
    background-color: transparent;
  }

  .mc-light-track-temperature .mc-tile-slider-bar::after,
  .mc-light-hue .mc-tile-slider-bar::after,
  .mc-light-saturation .mc-tile-slider-bar::after {
    display: block;
    background: #fff;
    box-shadow: 0 0 2px 1px rgb(0 0 0 / 60%);
  }

  .mc-light-swatches {
    display: flex;
    flex-wrap: wrap;
    gap: var(--mc-gap-sm);
  }

  .mc-light-swatch {
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid var(--mc-border);
    border-radius: 50%;
    cursor: pointer;
  }

  .mc-light-swatch:disabled {
    cursor: default;
    opacity: 0.5;
  }

  @media (prefers-reduced-motion: reduce) {
    .mc-light--look .mc-tile-slider-bar {
      transition: none;
    }
  }
`,q="2026.12.06-beta.3";function j(){}}};