"use strict";export const __webpack_esm_ids__=[8767];export const __webpack_esm_modules__={2370(t,e,a){a.d(e,{D2:()=>y,EU:()=>o,HV:()=>f,LA:()=>M,Om:()=>n,RE:()=>s,V6:()=>i,XA:()=>p,Xs:()=>_,bl:()=>l,eY:()=>u,jP:()=>h,jn:()=>w,lG:()=>d,lq:()=>j});var r=a(603);const o=["text","icon","svg"],n=["pulse","spin","blink","float"],i=n,s=["stripes","shine","wave","glow"],c=r.Uw,l={slider:["fill"],gauge:["arc"],bar:["fill"],graphs:["line","area"],separator:["line"],light:["brightness_fill"]},m=["color","background","border_width","border_color","radius","shadow","opacity","effects"],d={x:[-100,100],y:[-100,100],scale:[.2,4],rotate:[-180,180],opacity:[0,1],font_size:[6,96],font_weight:[100,900],letter_spacing:[-5,20],border_width:[0,12],radius:[0,100],padding:[0,40],w:[20,400],h:[20,400],skew_x:[-60,60],skew_y:[-60,60],blur:[0,20],brightness:[0,3],saturate:[0,3],hue:[-180,180]},u=["top","right","bottom","left"],p=[2,6],h=["on","off","above","below","between","state"],f={angle:[0,360],at:[0,100],offset:[-50,50],shadow_blur:[0,50],spread:[-20,20],outline_width:[0,6],corner:[0,100],side_width:[0,12]},b={button:{icon:"icon",label:"box",state:"box",background:"background"},gauge:{arc:"shape",ranges:"shape",ticks:"shape",needle:"shape",value:"label",unit:"piece",name:"box",limits:"shape"},slider:{track:"surface",fill:"surface",handle:"surface",handle_high:"surface",value:"box",value_high:"box",icon:"icon",ticks:"box"},bar:{track:"surface",fill:"surface",value:"box"},graphs:{line:"shape",area:"shape",points:"shape",name:"box",meta:"box"},clock:{time:"box",date:"box",face:"shape",marks:"shape",hour:"shape",minute:"shape",second:"shape",background:"background"},weather:{icon:"icon",temperature:"box",condition:"box",forecast:"box",background:"background"},forecast:{day:"box",label:"box",icon:"icon",temperature:"box",low:"box",rain:"box",wind:"box",range:"box",background:"background"},separator:{line:"line"},light:{background:"background",icon:"icon",name:"box",state:"box",brightness:"surface",brightness_fill:"surface",temperature:"surface",color:"surface",effect:"box",value:"box"}},g=["w","h","skew_x","skew_y"],v=["shadows","blur","brightness","saturate","hue","looks"],$=["corners","border_style","borders"],x=["x","y","scale","rotate","hidden","opacity","color","font_size","font_weight","font_family","letter_spacing","background","border_width","border_color","radius","padding","shadow","effects"],k={box:[...g,...$,"gradient","text_outline",...v],icon:[...g,...$,...v],surface:[...g,...$,"gradient",...v],background:[...$,"gradient",...v],line:[...g,"corners","border_style","gradient",...v],shape:[...g,"gradient",...v],label:[...g,"gradient","text_outline",...v],piece:["text_outline","looks"]},y=["skew_x","skew_y","blur","brightness","saturate","hue"],w=["x","y","w","h","rotate","opacity","color","hidden","font_size","font_weight","font_family",...y,"gradient","shadows","text_outline"],_={x:[-100,200],y:[-100,200],w:[1,300],h:[1,300],rotate:[-180,180],opacity:[0,1],font_size:[6,96],font_weight:[100,900],duration:[.2,20]},M=/^[a-z0-9][a-z0-9_-]{0,39}$/;function j(t,e){const a=b[t][e];return a?[...x.filter(t=>"background"!==a||m.includes(t)),...k[a]]:[]}a.d(e,["m",0,b,"m$",0,{length:[5,100],dash:[1,60],gap:[1,60]},"ml",0,["solid","dashed","dotted","double"],"mx",0,["none","soft","strong","glow"],"n0",0,["text","value","name","state"],"oz",0,["always","on","above","below","change"],"qF",0,{button:["background"],gauge:["arc"],bar:["track","fill"],graphs:["area"],clock:["background"],weather:["background"],forecast:["background"],light:["background"]},"sO",0,c,"xn",0,["linear","radial","conic"],"yY",0,{x:35,y:35,w:30,h:30},"zK",0,{button:["icon","label","state","background"],gauge:["arc","ranges","ticks","needle","value","unit","name","limits"],slider:["track","fill","handle","handle_high","value","value_high","icon","ticks"],bar:["track","fill","value"],graphs:["line","area","points","name","meta"],clock:["time","date","face","marks","hour","minute","second","background"],weather:["icon","temperature","condition","forecast","background"],forecast:["day","label","icon","temperature","low","rain","wind","range","background"],separator:["line"],light:["background","icon","name","state","brightness","brightness_fill","temperature","color","effect","value"]}])},4703(t,e,a){a.d(e,["J",0,{min:8,max:96,default:32}])},603(t,e,a){a.d(e,["Uw",0,["aurora","lava-lamp","plasma-gradient","gradient-flow","color-cycle-bg","starfield","meteor-shower","bokeh","matrix-rain","smoke","clouds-drift","water-ripple","fireworks"]])},2791(t,e,a){a.r(e),a.d(e,{BUILD:()=>ce,api:()=>Xt,barLook:()=>ae,buttonLook:()=>ie,install:()=>me,styles:()=>le});var r=a(2231),o=a(2873),n=a(2618),i=a(2370),s=a(2531),c=a(679),l=a(9793);const m=t=>void 0!==t.x||void 0!==t.y,d=({at:t,backs:e},a)=>e.length?{css:`${t} ${a}{position:relative;isolation:isolate}`,inside:[{sel:a,content:n.qy`${e}`}]}:{},u=(t,e,{color:a,border_width:r,border_color:o,borders:n,gradient:i,shadows:s,effects:c})=>void 0===(a??r??o??n??i??s??c)?"":`${t} ${e}{padding:10px 14px;box-sizing:border-box}`,p=t=>e=>[`${t}:${e}`],h=t=>e=>[`${t}:${e}`,`background-color:${e}`],f=(t,e,a={})=>({kind:t,sel:e,...a}),b=(...t)=>t.map(t=>f("box",t)),g=t=>Math.round(1e4*t)/1e4,v=(t,e)=>void 0===t?void 0:/^\s*entity\b/.test(t)?(0,l.Wd)(t,e):t;function $(t,e,a){if(e.move)return e.move(t,a);const{x:r,y:o,rotate:n}=t;if("piece"===e.kind)return[];const i=[],s=void 0!==r||void 0!==o,l=g((r??0)/100),m=g((o??0)/100);s&&i.push("dial"===e.kind||"text"===e.kind||"copy"===e.kind?`translate:${g(r??0)}px calc(var(--mc-vbh,0px) * ${m})`:`translate:calc(var(--mc-pw,0px) * ${l}) calc(var(--mc-ph,0px) * ${m})`);const d=x(t);if(void 0!==d&&i.push(`scale:${d}`),void 0!==n&&i.push(`rotate:${n}deg`),i.push(...w(t)),!i.length&&!t.effects)return i;if("dial"===e.kind){const{arc:t}=(0,c.e1)(a);i.push("transform-box:view-box",`transform-origin:${t.cx}px ${t.cy}px`)}else"text"===e.kind?i.push("transform-box:fill-box","transform-origin:center"):"copy"===e.kind&&i.push("transform-box:view-box","transform-origin:var(--mc-ux,50px) var(--mc-uy,50px)");return i}function x({scale:t,w:e,h:a}){if(void 0===e&&void 0===a)return void 0===t?void 0:`${t}`;const r=(e=100)=>Math.round((t??1)*e*100)/1e4;return`${r(e)} ${r(a)}`}const k=({skew_x:t,skew_y:e})=>void 0!==t||void 0!==e,y="mc-parts-skew 1s both paused",w=t=>k(t)?[`--mc-skx:${t.skew_x??0}deg`,`--mc-sky:${t.skew_y??0}deg`,`animation:${y}`,"animation-composition:add"]:[],_=({blur:t,brightness:e,saturate:a,hue:r})=>[...void 0===t?[]:[`blur(${t}px)`],...void 0===e?[]:[`brightness(${e})`],...void 0===a?[]:[`saturate(${a})`],...void 0===r?[]:[`hue-rotate(${r}deg)`]],M=(t,e)=>v(t,e)??"currentColor",j={none:"none",soft:"drop-shadow(0 1px 3px rgba(0,0,0,.3))",strong:"drop-shadow(0 3px 8px rgba(0,0,0,.55))",glow:"drop-shadow(0 0 6px currentColor)"},z=(t,e)=>t.map(t=>`drop-shadow(${t.x}px ${t.y}px ${t.blur??0}px ${M(t.color,e)})`),O=(t,e)=>t.stops.map(({color:t,at:a})=>({color:M(t,e),at:a})).sort((t,e)=>t.at-e.at);function q(t,e){const a=O(t,e).map(t=>`${t.color} ${t.at}%`).join(",");return"radial"===t.type?`radial-gradient(circle,${a})`:"conic"===t.type?`conic-gradient(from ${t.angle??0}deg,${a})`:`linear-gradient(${t.angle??180}deg,${a})`}function A(t,e){const a=[...t.shadows?z(t.shadows,e):[],..._(t)],r=a.length?[`filter:${a.join(" ")}`]:[];return t.text_outline&&r.push(`-webkit-text-stroke:${t.text_outline.width}px ${M(t.text_outline.color,e)}`,"paint-order:stroke fill"),t.gradient&&"text"===t.kind&&r.push(`background-image:${q(t.gradient,e)}`,"-webkit-background-clip:text","background-clip:text","-webkit-text-fill-color:transparent"),r}const C=t=>`.mc-button-inner>${t}`,E={box:".mc-button-inner",targets:{icon:b(C(".mc-button-icon"),C(".mc-anim-icon")),label:b(C("[data-mc-part='name']")),state:b(C(".mc-button-state")),background:[f("surface",".mc-button-inner",{color:t=>[`background-color:${t}`]})]},draw:t=>d(t,".mc-button-inner")};var N=a(3231),S=a(5336),R=a(4185),U=a(2303),L=a(971),F=a(4697);function I({hass:t,mod:e,stateObj:a}){const{type:r,entity:o,attribute:n,min:i,max:s,step:c,interactive:l}=e;if(!a||"slider"!==r&&!0!==l)return;const m=(0,U.fR)(t,a,n||void 0,{min:i,max:s,step:c});return m.readOnly&&"slider"!==r?void 0:{...m,value:(0,F.jb)((0,F.vh)(o,n,r),m.value)??m.value}}function W(t){if(t.value)return(0,L.Pd)(t.stateObj)?void 0:t.value(t);const e=t.mod.attribute||void 0;return(0,L.Pd)(t.stateObj)?void 0:I(t)?.value??(0,L.f4)(t.stateObj,e)}function B(t,e,a){const r=t.filter(t=>function(t,e){const{stateObj:a}=e;if(t.hidden)return!1;const{states:r,above:o,below:n}=t.when??{};if(r&&(!a||!r.includes(a.state)))return!1;if(void 0===o&&void 0===n)return!0;const i=W(e);return void 0!==i&&(void 0===o||i>o)&&(void 0===n||i<n)}(t.layer,e)),o=(r,o)=>{if(!o.length)return n.s6;const s=o.map(r=>function(t,e,a,r){const o=t.layer,s=v(o.color,e.stateObj),{x:c=i.yY.x,y:l=i.yY.y,w:m=i.yY.w,h:d=i.yY.h}=o,u=[`left:${c}%`,`top:${l}%`,`width:${m}%`,`height:${d}%`,(void 0!==o.rotate||k(o))&&`transform:${[void 0!==o.rotate&&`rotate(${o.rotate}deg)`,k(o)&&`skew(${o.skew_x??0}deg,${o.skew_y??0}deg)`].filter(Boolean).join(" ")}`,...A(o,e.stateObj),void 0!==o.opacity&&`opacity:${o.opacity}`,!!s&&`color:${s}`,void 0!==o.font_size&&`font-size:${o.font_size}px`,void 0!==o.font_weight&&`font-weight:${o.font_weight}`,void 0!==o.font_family&&`font-family:${o.font_family}`,"icon"===o.kind&&`--mdc-icon-size:min(var(--mc-pw,0px) * ${m/100}, var(--mc-ph,0px) * ${d/100})`].filter(Boolean).join(";"),p="blink"===o.animate?Math.max(.5,o.duration??2):o.duration??2,h=o.animate&&a(o.play,r,p)?o.animate:void 0;return n.qy`<div class="mc-parts-layer" style=${u}>
    <div class="mc-parts-move" data-mc-move=${h??n.s6} style=${h?`animation-duration:${p}s`:n.s6}>${function(t,e,a){const r=t.layer;switch(r.kind){case"text":return n.qy`${function(t,e){const{hass:a,mod:r,stateObj:o}=e,n=t.show??"text";if("text"===n)return t.text??"";if(!o)return"";if("name"===n)return(0,L.tX)(a,o);if("state"===n)return a?.formatEntityState?.(o)||o.state;const i=I(e);return void 0!==i?.value?(0,U.C8)(a,i,i.value,r):(0,L.Ai)(a,o,r.attribute||void 0,r).text}(r,a)}`;case"icon":return r.icon?(0,N.s)({hass:a.hass,icon:r.icon,className:"mc-parts-icon"}):n.s6;default:{if(!t.url)return n.s6;const o=`url("${t.url}")`,i=e?`background-color:${e};-webkit-mask-image:${o};mask-image:${o}`:`background-image:${o}`,s=r.gradient?`background-image:${q(r.gradient,a.stateObj)};-webkit-mask-image:${o};mask-image:${o}`:i;return n.qy`<div class="mc-parts-svg" style=${s}></div>`}}}(t,s,e)}</div>
  </div>`}(r,e,a,`l${t.indexOf(r)}`));return o.some(t=>t.layer.animate)?n.qy`<div class=${r} aria-hidden="true" ${(0,S.Sv)()}>${s}</div>`:n.qy`<div class=${r} aria-hidden="true">${s}</div>`};return n.qy`${o("mc-parts-box mc-parts-behind",r.filter(t=>t.layer.behind))}${o("mc-parts-box",r.filter(t=>!t.layer.behind))}`}const P=t=>`.mc-gauge svg [data-mc-look='${t}']`,J="[data-mc-look='arc']";function T(t,e,a){const r=e.mod,{arc:o}=(0,c.e1)(r),i=Y(e);if(!i)return;const s=(0,c.ar)(r,void 0===i.value),l=!1===r.needle?"":`<circle cx="${i.end[0]}" cy="${i.end[1]}" r="${i.width/2+2}" fill="#000"/>`,m=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${s}" preserveAspectRatio="none"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="${s}"><path d="${i.d}" fill="none" stroke="#fff" stroke-width="${i.width}"${o.round?' stroke-linecap="round"':""}/>${l}</mask><rect width="100" height="${s}" mask="url(#m)"/></svg>`,d=`url("data:image/svg+xml,${encodeURIComponent(m)}") 0 0/100% 100% no-repeat`,u=$(t,{kind:"box",sel:""},e.mod).join(";");return n.qy`<div class="mc-parts-bg" style=${`-webkit-mask:${d};mask:${d};transform-origin:${o.cx}% ${o.cy/s*100}%;${u}`}>${a}</div>`}function Y(t){const e=t.mod,{arc:a}=(0,c.e1)(e),r=I(t),o=(t,e)=>Number.isFinite(Number(t??e))?Number(t??e):e,n=r?.min??o(e.min,0),i=r?.max??o(e.max,100),s=e.entity?W(t):(n+i)/2,l=void 0===s||i<=n?0:Math.min(1,(s-n)/(i-n));if(!(l>0))return;const m=Math.min(l*a.sweep,359.99),d=t=>{const e=t*Math.PI/180;return[(a.cx+a.r*Math.cos(e)).toFixed(2),(a.cy+a.r*Math.sin(e)).toFixed(2)]},u=d(a.a0+m);return{d:`M ${d(a.a0).join(" ")} A ${a.r} ${a.r} 0 ${m>180?1:0} 1 ${u.join(" ")}`,width:Math.max(2,Math.min(20,Number(e.thickness)||8)),value:s,end:u}}const Z={box:".mc-gauge > svg",targets:{arc:[f("dial",P("arc"),{paint:[[`path${J}:not([data-mc-part])`,"stroke"],[`circle${J}:not([data-mc-part])`,"fill"],[`${J}[data-mc-part='background']`,"background"]]})],ranges:[f("dial",P("ranges"),{paint:[["[data-mc-look='ranges'] path","stroke"]]})],ticks:[f("dial",P("ticks"),{color:p("stroke")})],needle:[f("dial",P("needle"),{paint:[["line[data-mc-look='needle']","stroke"],["polygon[data-mc-look='needle']","fill"],["circle[data-mc-look='needle']","fill"]]})],limits:[f("dial",P("limits"),{color:p("fill")})],value:[f("text",".mc-gauge svg .mc-gauge-text",{color:p("fill")})],unit:[f("piece",".mc-gauge svg .mc-gauge-unit",{color:p("fill")}),f("copy",".mc-gauge svg .mc-gauge-unit-own",{color:()=>[]})],name:b(".mc-gauge>.mc-gauge-name")},draw:function({name:t,look:e,fills:a,backs:r,reading:o}){const i=a.length?Y(o):void 0,s=i?a.map(t=>n.JW`<path data-mc-fill=${t.type} style=${t.style} d=${i.d} stroke-width=${i.width} pathLength=${"shine"===t.type?100:n.s6} />`):[];return{inside:s.length?[{sel:".mc-gauge>svg",content:n.JW`${s}`}]:[],over:"arc"===t&&r.length?T(e,o,r):void 0}},paintIn:".mc-gauge svg",needSize:(t,e)=>"unit"===t&&(void 0!==e.scale||void 0!==e.rotate)||"name"===t&&m(e)},G=t=>`.mc-slider-container ${t}`,X=(t,...e)=>e.map(e=>f("surface",G(e),{color:t})),V={track:X(h("--mc-slider-background"),".mc-tile-slider-background",".mc-sl-t",".mc-sl-dt"),fill:X(t=>[`--mc-slider-color:${t}`,`--sl-grad:linear-gradient(${t},${t})`,`background-color:${t}`],".mc-tile-slider-bar",".mc-sl-f",".mc-sl-segs",".mc-sl-df"),handle:X(h("--sl-face"),".mc-sl-th",".mc-sl-g",".mc-sl-dh"),handle_high:X(h("--sl-face"),".mc-sl-hi .mc-sl-th",".mc-sl-hi .mc-sl-g",".mc-sl-hi .mc-sl-dh"),value_high:[...b(G(".mc-slider-value.mc-sl-vh"),G(".mc-sl-end.mc-sl-vh")),f("box",G(".mc-sl-b.mc-sl-vh"),{faded:!0})],value:[...b(G(".mc-slider-value"),G(".mc-sl-v")),f("box",G(".mc-sl-b"),{faded:!0})],icon:b(G(".mc-sl-i")),ticks:b(G(".mc-sl-k"),G(".mc-sl-l"))},H="calc(50% - 50% / var(--sc,1))",D={fill:[[[".mc-tile-slider-bar"],"calc(var(--slider-value,0) * 50%) 50%","50% calc(100% - var(--slider-value,0) * 50%)","calc(100% - var(--slider-value,0) * 50%) 50%"]],handle:[[[".mc-sl-th",".mc-sl-dh"],`${H} ${H}`,`${H} ${H}`,`calc(50% + 50% / var(--sc,1)) ${H}`]],handle_high:[[[".mc-sl-hi .mc-sl-th",".mc-sl-hi .mc-sl-dh"],`${H} ${H}`,`${H} ${H}`,`calc(50% + 50% / var(--sc,1)) ${H}`]],value:[[[".mc-sl-v"],"50% 0","0 50%","50% 0"],[[".mc-sl-b"],"0 50%","50% 0","100% 50%"]]},Q={box:".mc-tile-slider",targets:V,draw:({fills:t})=>({inside:t.length?[{sel:".mc-tile-slider-bar,.mc-sl-f,.mc-sl-s b,.mc-sl-df",content:n.qy`${t.map(t=>n.qy`<i data-mc-fill=${t.type} style=${t.style}></i>`)}`}]:[]}),extra:(t,e,a,r)=>void 0===(a.scale??a.w??a.h??a.skew_x??a.skew_y??a.rotate??a.effects)?"":"ticks"===e?function(t,e){const a="vertical"===e.direction,r=(e,r)=>{const o=`calc(var(--sl-t,0px) / -2 - ${r}px)`;return a?`${t} ${G(e)}{transform-origin:${o} calc(var(--mc-ph,0px) * (var(--k,0) - .5))!important}`:`${t} ${G(e)}{transform-origin:calc(var(--mc-pw,0px) * (.5 - var(--k,0))) ${o}!important}${t} .mc-tile-slider[data-mc-rtl] ${e}{transform-origin:calc(var(--mc-pw,0px) * (var(--k,0) - .5)) ${o}!important}`};return r(".mc-sl-k",3)+r(".mc-sl-l",a?14:12)}(t,r):function(t,e){const a=(e,a,r)=>`${a.map(a=>`${t} ${e} ${a}`).join(",")}{transform-origin:${r}!important}`;return(D[e]??[]).map(([t,e,r,o])=>a(".mc-tile-slider",t,e)+a(".mc-tile-slider--vertical",t,r)+a(".mc-tile-slider[data-mc-rtl]",t,o)).join("")}(t,e),needSize:(t,e)=>m(e)||"ticks"===t&&(void 0!==e.scale||void 0!==e.rotate)},K=".mc-bar-track",tt=".mc-bar-fill",et=".mc-bar-cast>",at={box:".mc-bar",targets:{track:[`.mc-bar>${K}`,`${et}${K}`].map(t=>f("surface",t,{color:p("background")})),fill:[`${K}>${tt}`,`${et}${tt}`].map(t=>f("surface",t,{color:p("background")})),value:b(".mc-bar>.mc-bar-value")},draw:function({name:t,fills:e,backs:a,at:r}){const o=n.qy`${a}${e.map(t=>n.qy`<i data-mc-fill=${t.type} style=${t.style}></i>`)}`;return"track"===t?{css:`${r} ${K}{position:relative;isolation:isolate}${r} ${K}>.mc-parts-fx{z-index:-1}`,inside:[{sel:K,content:o}]}:{css:`${r} .mc-bar-horizontal ${tt}{position:relative}${r} ${tt}{overflow:hidden;isolation:isolate}`,inside:[{sel:tt,content:o}]}},extra:(t,e,a,r,o)=>{const n=r.bar_options?.shape;return n&&"line"!==n?function(t,e,a,r){if("track"!==e&&"fill"!==e)return"";const{border_width:o,border_color:n,border_style:i,radius:s,corners:c,borders:l,shadow:m,shadows:d}=a;let u="";if(void 0!==(o??n??i??s??c??l??m??d)&&(u+=`${t} ${et}.mc-bar-${e}{border:0!important;border-radius:0!important;box-shadow:none!important}`),void 0!==(o??n)){const a="dashed"===i?"stroke-dasharray:6 4!important;":"dotted"===i?"stroke-dasharray:2 3!important;":"";u+=`${t} .mc-bar-${e} .mc-bar-edge{stroke:${v(n,r)??"currentColor"}!important;stroke-width:${2*(o??1)}px!important;${a}}`}const p=d?z(d,r).join(" "):m&&j[m];return p&&(u+=`${t} .mc-bar-cast[data-of=${e}]{filter:${p}!important}`),u}(t,e,a,o):"fill"===e&&void 0!==(a.x??a.y??a.scale??a.w??a.h??a.skew_x??a.skew_y??a.rotate)?`${t} .mc-bar>${K}{overflow:visible}`:""}};var rt=a(7804);const ot=".mc-graphs>svg",nt=`${ot}>.mc-graphs-line`,it=`${ot}>.mc-graphs-fill`;function st(t){const{x:e,y:a,rotate:r,effects:o}=t,n=[];void 0===e&&void 0===a||n.push(`translate:${g(2*(e??0))}px ${g(.6*(a??0))}px`);const i=x(t);return void 0!==i&&n.push(`scale:${i}`),void 0!==r&&n.push(`rotate:${r}deg`),n.push(...w(t)),(n.length||o)&&n.push("transform-box:fill-box","transform-origin:center"),n}const ct=(t,e)=>f("box",t,{move:st,...e});class lt extends rt.WL{render(t){return n.s6}update(t,[e]){const a=t.element;return queueMicrotask(()=>{const t=a.closest("[data-mc-parts]")?.querySelector(e)?.getAttribute("d")??"";if("path"===a.tagName)return a.setAttribute("d",t);const r=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60" preserveAspectRatio="none"><path d="${t}"/></svg>`;a.style.setProperty("--mc-graph-mask",t?`url("data:image/svg+xml,${encodeURIComponent(r)}")`:"linear-gradient(#0000,#0000)")}),n.s6}}const mt=(0,rt.u$)(lt),dt="var(--mc-graph-mask) 0 0/100% 100% no-repeat",ut={box:".mc-graphs>:is(svg,.mc-graphs-empty)",targets:{line:[ct(nt,{color:t=>[`stroke:${t}`,`color:${t}`]})],area:[ct(it,{color:p("fill")})],points:[ct(`${ot}>circle`,{color:p("fill")})],name:b(".mc-graphs-label>.mc-graphs-name"),meta:b(".mc-graphs-label>.mc-graphs-meta")},draw:function({name:t,look:e,fills:a,backs:r,reading:o}){const i=$(e,{kind:"box",sel:""},o.mod).join(";");if("area"===t){const t=a.map(t=>n.qy`<i data-mc-fill=${t.type} style=${t.style}></i>`);return{over:n.qy`<div class="mc-parts-bg" data-mc-area style=${`-webkit-mask:${dt};mask:${dt};${i}`} ${mt(it)}>
        ${r}<i class="mc-parts-fx">${t}</i>
      </div>`}}const s=Number(o.mod.line_width)||2,c=a.map(t=>n.JW`<path data-mc-fill=${t.type} style=${t.style} stroke-width=${s} stroke-linejoin="round" vector-effect="non-scaling-stroke"
      pathLength=${"shine"===t.type?100:n.s6} ${mt(nt)} />`);return{over:n.qy`<div class="mc-parts-bg" style=${i}><svg viewBox="0 0 200 60" preserveAspectRatio="none" width="100%" height="100%">${c}</svg></div>`}},extra:(t,e,a)=>"line"!==e&&"area"!==e&&"points"!==e||void 0===(a.x??a.y??a.scale??a.w??a.h??a.skew_x??a.skew_y??a.rotate??a.effects)?"":`${t} ${ot}{overflow:visible}`},pt=".mc-clock>.mc-clock-dial";function ht({x:t,y:e}){if(void 0===t&&void 0===e)return[];const a=(t,e=0)=>`calc(var(${t},0px)*var(--mc-du,1)*${g(e/100)})`;return[`translate:${a("--mc-pw",t)} ${a("--mc-ph",e)}`]}function ft(t){const{rotate:e,effects:a}=t,r=[],o=x(t);return void 0!==o&&r.push(`scale:${o}`),void 0!==e&&r.push(`rotate:${e}deg`),r.push(...w(t)),(r.length||a)&&r.push("transform-box:view-box","transform-origin:50px 50px"),r}const bt=(t,e)=>[f("box",t,{move:t=>[...ht(t),...ft(t)],paint:e})],gt=t=>[f("box",`${pt} .mc-clock-${t}`,{move:ft,paint:[[`${pt} .mc-clock-${t}`,"stroke"]]}),f("carrier",`${pt}>[data-hand='${t}']`,{move:ht,paint:[]})],vt={box:".mc-clock",targets:{time:b(".mc-clock-time"),date:b(".mc-clock-date"),face:bt(`${pt}>.mc-clock-face`,[[`${pt}>.mc-clock-face`,"fill"]]),marks:bt(`${pt}>.mc-clock-scale`,[[`${pt} .mc-clock-marks`,"stroke"],[`${pt} .mc-clock-numerals`,"fill"]]),hour:gt("hour"),minute:gt("minute"),second:gt("second"),background:[f("surface",".mc-clock",{color:t=>[`background-color:${t}`]})]},draw:t=>d(t,".mc-clock"),extra:(t,e,a)=>"background"===e?u(t,".mc-clock",a):"",needSize:(t,e)=>m(e)},$t={box:".mc-weather",targets:{icon:b(".mc-weather-now>.mc-anim-icon"),temperature:b(".mc-weather-temp"),condition:b(".mc-weather-condition"),forecast:b(".mc-weather>.mc-forecast"),background:[f("surface",".mc-weather",{color:t=>[`background-color:${t}`]})]},draw:t=>d(t,".mc-weather"),extra:(t,e,a)=>"background"===e?u(t,".mc-weather",a):"",value:t=>(0,L.f4)(t.stateObj,"temperature")},xt=t=>`.mc-forecast-item>${t}`,kt={box:".mc-forecast",each:".mc-forecast-item",targets:{day:b(".mc-forecast-item"),label:b(xt(".mc-forecast-label:not(.mc-forecast-precip):not(.mc-forecast-wind)")),icon:b(xt(":not(span)")),temperature:b(xt(".mc-forecast-temp")),low:b(xt(".mc-forecast-templow")),rain:b(xt(".mc-forecast-precip")),wind:b(xt(".mc-forecast-wind")),range:b(xt(".mc-forecast-range")),background:[f("surface",".mc-forecast",{color:t=>[`background-color:${t}`]})]},draw:t=>{const{css:e,inside:a}=d(t,".mc-forecast");return e?{css:`${e}${t.at} .mc-forecast>.mc-parts-fx{right:auto;left:auto;inset-inline-start:0;width:max(100%,var(--mc-row,0px))}`,inside:a}:{}},extra:(t,e,a)=>"background"===e?u(t,".mc-forecast",a):`${t} .mc-forecast{overflow:var(--mc-fit,auto)}`,needSize:(t,e)=>"background"!==t||m(e),value:t=>(0,L.f4)(t.stateObj,"temperature")},yt=(t,[e,a])=>"number"==typeof t&&t>=e&&t<=a?t:void 0;function wt(t){const e=t.line_shape;if("object"!=typeof e||!e)return;const a={length:yt(e.length,i.m$.length),align:["start","center","end"].find(t=>t===e.align),dash:yt(e.dash,i.m$.dash),gap:yt(e.gap,i.m$.gap),round:!0===e.round||void 0,double:!0===e.double||void 0};return Object.values(a).some(t=>void 0!==t)?a:void 0}const _t={box:":is(.mc-separator,.mc-separator-vertical)",min:24,targets:{line:[f("box",":is(.mc-separator,.mc-separator-vertical)",{color:t=>[`border-color:${t}`,`color:${t}`]})]},draw:function({look:t,fills:e,reading:a}){if(!e.length)return{};const{direction:r,separator_width:o}=a.mod,i=Math.max(2,(parseFloat(o??"")||1)*(wt(a.mod)?.double?3:1)),s=`calc(50% - ${i/2}px)`,c="vertical"===r?`top:0;bottom:0;left:${s};width:${i}px`:`left:0;right:0;top:${s};height:${i}px`,l=$(t,{kind:"box",sel:""},a.mod).join(";");return{over:n.qy`<div data-mc-line style=${`position:absolute;overflow:hidden;${c};${l}`}>
      <i class="mc-parts-fx">${e.map(t=>n.qy`<i data-mc-fill=${t.type} style=${t.style}></i>`)}</i>
    </div>`}}},Mt=t=>`.mc-light-${t}>.mc-tile-slider`,jt=".mc-light-brightness .mc-tile-slider-bar",zt={button:E,gauge:Z,slider:Q,bar:at,graphs:ut,clock:vt,weather:$t,forecast:kt,separator:_t,light:{box:".mc-light",targets:{background:[f("surface",".mc-light",{color:t=>[`background-color:${t}`]})],icon:b(".mc-light-toggle"),name:b(".mc-light-name",".mc-light-name--compact"),state:b(".mc-light-secondary"),brightness:[f("surface",Mt("brightness"),{color:h("--mc-slider-background")})],brightness_fill:[f("surface",jt,{color:t=>[`background-color:${t}!important`]})],temperature:[f("surface",Mt("color-temp"),{color:h("--mc-slider-background")})],color:[f("surface",".mc-light-color-input",{color:p("background")}),f("surface",".mc-light-color>.mc-tile-slider",{color:h("--mc-slider-background")})],effect:b(".mc-light-effect-select"),value:b(".mc-light-value")},draw:function(t){if("background"===t.name)return d(t,".mc-light");const e=n.qy`${t.fills.map(t=>n.qy`<i data-mc-fill=${t.type} style=${t.style}></i>`)}`;return{css:`${t.at} ${jt}{overflow:hidden;isolation:isolate}`,inside:[{sel:jt,content:e}]}},extra:(t,e,a)=>"background"===e?u(t,".mc-light",a):"",value:t=>t.stateObj?(0,U.pR)(t.stateObj):void 0}},Ot=Object.fromEntries(Object.entries(zt).map(([t,e])=>[t,e.targets]));function qt(t,e,a,r,o){const n=$(t,e,a);if("carrier"===e.kind)return n;const{hidden:s,opacity:c,font_size:l,font_weight:m,font_family:d,letter_spacing:u,border_width:p,border_color:h,radius:f,padding:b,shadow:g}=t,x=[],{widthOf:k,cornersOf:y,sideOf:w}=function({w:t=100,h:e=100}){const a=100===t&&100===e,r=(t,e)=>Math.round(1e4*t/e)/100+"px";return{widthOf:o=>a?`${o}px`:`${r(o,e)} ${r(o,t)}`,cornersOf:o=>{const n=o.map(e=>a?`${e}px`:r(e,t)).join(" ");return a?n:`${n}/${o.map(t=>r(t,e)).join(" ")}`},sideOf:(o,n)=>a?`${o}px`:r(o,"top"===n||"bottom"===n?e:t)}}(t),{corners:O,border_style:q,borders:A,shadows:C,text_outline:E}=t,N=!!C&&("surface"===e.kind||"background"===r),S=C&&!N?z(C,o):[];if("copy"===e.kind){const t=C?S:g&&"none"!==g?[j[g]]:[];return t.length?[...n,`filter:${t.join(" ")}`]:n}const R=s?0:c;void 0!==R&&("piece"===e.kind?n.push(`fill-opacity:${R}`,`stroke-opacity:${R}`):e.faded&&!s?x.push(`opacity(${R})`):n.push(`opacity:${R}`)),void 0!==l&&n.push(`font-size:${l}px`,`--mdc-icon-size:${l}px`),void 0!==m&&n.push(`font-weight:${m}`),void 0!==d&&n.push(`font-family:${d}`),void 0!==u&&n.push(`letter-spacing:${u}px`),"box"!==e.kind&&"surface"!==e.kind||(void 0===p&&void 0===h||n.push("border-style:solid","box-sizing:border-box"),void 0!==p&&n.push(`border-width:${k(p)}`),void 0!==f&&n.push(`border-radius:${y([f])}`),void 0!==b&&n.push(`padding:${b}px`,"box-sizing:border-box"));const U=!C&&"none"===g;if(C&&"piece"!==e.kind?(n.push(`box-shadow:${N?((t,e)=>t.map(t=>`${t.inset?"inset ":""}${t.x}px ${t.y}px ${t.blur??0}px ${t.spread??0}px ${M(t.color,e)}`).join(",")||"none")(C,o):"none"}`,"text-shadow:none"),x.push(...S)):void 0!==g&&"piece"!==e.kind&&("none"===g&&n.push("box-shadow:none","text-shadow:none"),"none"!==g&&x.push(j[g])),"piece"!==e.kind&&x.push(..._(t)),(x.length||U)&&n.push(`filter:${x.join(" ")||"none"}`),E){const t=v(E.color,o)??"currentColor";"box"===e.kind?n.push(`-webkit-text-stroke:${E.width}px ${t}`,"paint-order:stroke fill"):n.push(`stroke:${t}`,`stroke-width:${E.width}px`,"vector-effect:non-scaling-stroke","paint-order:stroke")}if("box"===e.kind||"surface"===e.kind){void 0!==h&&n.push(`border-color:${h}`),O&&n.push(`border-radius:${y(O)}`),q&&n.push(`border-style:${q}`);for(const t of i.eY){const e=A?.[t];e&&n.push(`border-${t}:${w(e.width??p??1,t)} ${e.style??q??"solid"} ${v(e.color??h,o)??"currentColor"}`,"box-sizing:border-box")}}return n}function At(t,e,a){if("shape"===t||"label"===t)return[];const r=q(e.gradient,a);return"line"===t?[`border-image:${r} 1`]:"box"===t?[`background-image:${r}`,"-webkit-background-clip:text","background-clip:text","-webkit-text-fill-color:transparent"]:[`background-image:${r}`]}function Ct(t,e,a,r,o){const n=`url(#${((t,e)=>`mcg-${/'(\w+)'/.exec(t)[1]}-${e}`)(a,e)})!important`;return r.flatMap(a=>{if(a.paint)return a.paint.map(([t,e])=>[`${o??""} ${t}`.trim(),["fill"===e?"fill":"stroke"]]);const r="gauge"===t&&"ticks"===e;return[[a.sel,r||"line"===e?["stroke"]:["fill"]]]}).map(([t,e])=>`${a} ${t}{${e.map(t=>`${t}:${n}`).join(";")}}`).join("")}let Et;function Nt(t,e){const a=Et;if(!a)return;const r=a.module();if(!r){const t=(0,s.VQ)();return a.load(),t?.metChunk?.("anim"),void(t&&a.whenReady(t.requestUpdate))}const o=r.resolveAnimations({animations:[{id:"",preset:t.type,color:v(t.color,e.stateObj),duration:t.duration?`${t.duration}s`:void 0}]},e.stateObj,{states:e.hass?.states});return o&&n.qy`<div class="mc-parts-bg" data-mc-anim-fx style=${o.style}>${o.fx.map(t=>n.qy`<span class="mc-anim-fx" data-fx=${t.preset} style=${t.style}>${t.particles.map(t=>n.qy`<i style="--mc-anim-x: ${t.x}%; --mc-anim-phase: ${t.phase}; --mc-anim-k: ${t.k}"></i>`)}</span>`)}</div>`}const St=/^(slider|bar|light):(track|fill|brightness|brightness_fill|temperature)$/,Rt={spin:"linear",blink:"steps(1,end)"};var Ut=a(6811);function Lt(t,e){return t.looks?t.looks.reduce((t,a)=>function({mode:t,value:e,to:a,states:r},o,n){if(!o)return!1;if("on"===t)return(0,l.mu)(o);if("off"===t)return!(0,l.mu)(o);if("state"===t)return r.includes(o.state);const i=n();return void 0!==i&&("above"===t?i>e:"below"===t?i<e:i>=e&&i<=a)}(a.if,e.stateObj,()=>W(e))?{...t,...a.look}:t,t):t}var Ft=a(7921);class It extends Ft.Kq{constructor(){super(...arguments),this._at="",this._selector="",this._hosts=new Map,this._measure=()=>{const t=this._style,e=t?.parentElement;e&&this._draw(e);const a=e?.querySelector(this._selector);if(!t||!e||!a)return;a!==this._box&&"undefined"!=typeof ResizeObserver&&(this._observer?.disconnect(),this._observer??=new ResizeObserver(this._measure),this._observer.observe(e),this._observer.observe(a),this._box=a);const r=e.getBoundingClientRect(),o=a.getBoundingClientRect(),n=e.offsetWidth&&r.width/e.offsetWidth||1,i=function(t,e=0){const a=Math.max(t.width,e),r=Math.max(t.height,e);return{left:t.left-(a-t.width)/2,top:t.top-(r-t.height)/2,width:a,height:r}}(o,(this._min??0)*n),s=t=>Math.round(t/n*100)/100+"px",c=`${this._at}{${function(t){const e=t.querySelector(".mc-gauge-unit-own .mc-gauge-unit");if(!e?.getNumberOfChars?.())return"";const{x:a,y:r,height:o}=e.getExtentOfChar(0),n=t=>Math.round(100*t)/100;return`--mc-ux:${n(a+e.getComputedTextLength()/2)}px;--mc-uy:${n(r+o/2)}px;`}(e)}${function(t){const e=[...t.querySelectorAll(":scope>.mc-forecast-item")];if(!e.length||!t.matches(".mc-forecast"))return"";const{paddingLeft:a,paddingRight:r}=getComputedStyle(t),o=Math.max(...e.map(t=>t.offsetLeft+t.offsetWidth))-Math.min(...e.map(t=>t.offsetLeft))+(parseFloat(a)||0)+(parseFloat(r)||0);return`--mc-row:${o}px;${o<=t.clientWidth+1?"--mc-fit:visible;":""}`}(a)}${function(t,e){const a=t.querySelector(":scope>.mc-clock-dial")?.getBoundingClientRect().width;return a?`--mc-du:${Math.round(1e6*e/a)/1e4};`:""}(a,n)}--mc-pw:${s(i.width)};--mc-ph:${s(i.height)};--mc-px:${s(i.left-r.left-e.clientLeft*n)};--mc-py:${s(i.top-r.top-e.clientTop*n)}}`;t.textContent!==c&&(t.textContent=c)}}render(t,e,a,r){return n.s6}update(t,[e,a,r,o]){return this._min=o,this._inside=r,this._style=t.element,this._at=e,this._selector=a,this._later(),n.s6}_later(){queueMicrotask(()=>this.isConnected&&this._measure())}_draw(t){const e=new Map;for(const{sel:a,content:r}of this._inside??[])for(const o of t.querySelectorAll(a))e.set(o,[...e.get(o)??[],r]);for(const[t,a]of this._hosts)e.has(t)||(a.remove(),this._hosts.delete(t));for(const[t,a]of e){let e=this._hosts.get(t);if(!e){const a=t.namespaceURI;e=document.createElementNS(a,a.endsWith("svg")?"g":"i"),e.setAttribute("class","mc-parts-fx"),e.setAttribute("aria-hidden","true"),t.insertBefore(e,t.querySelector(":scope>[data-mc-look=needle],:scope>.mc-gauge-text")),this._hosts.set(t,e)}(0,n.XX)(a,e)}}disconnected(){this._observer?.disconnect(),this._box=void 0,this._hosts.forEach(t=>t.remove()),this._hosts.clear()}reconnected(){this._later()}}const Wt=(0,rt.u$)(It);var Bt=a(911);const Pt=n.AH`
  .mc-module-wrapper[data-mc-parts]:not([data-mc-placement]):not([data-mc-anchor]) {
    position: relative;
  }
  .mc-parts-box {
    position: absolute;
    left: var(--mc-px, 0px);
    top: var(--mc-py, 0px);
    width: var(--mc-pw, 0px);
    height: var(--mc-ph, 0px);
    z-index: 1;
    pointer-events: none;
  }
  .mc-parts-behind {
    z-index: -1;
  }
  /* a separator: layers lie on its line, above its effects, and the line does not run through their text */
  .mc-module-wrapper[data-mc-parts]:has(.mc-separator, .mc-separator-vertical) > .mc-parts-box:has(> .mc-parts-layer):not(.mc-parts-behind) {
    z-index: 2;
  }
  .mc-module-wrapper[data-mc-parts]:has(.mc-separator, .mc-separator-vertical) .mc-parts-move {
    --mc-halo: var(--ha-card-background, var(--card-background-color, #fff));
    text-shadow: 0 0 2px var(--mc-halo), 0 0 3px var(--mc-halo), 0 0 3px var(--mc-halo), 0 0 4px var(--mc-halo), 0 0 6px var(--mc-halo);
  }
  .mc-parts-layer,
  .mc-parts-move {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .mc-parts-layer {
    position: absolute;
    text-align: center;
    white-space: nowrap;
    line-height: 1.2;
  }
  .mc-parts-move,
  .mc-parts-svg {
    width: 100%;
    height: 100%;
  }
  .mc-parts-svg {
    background-position: center;
    background-repeat: no-repeat;
    background-size: contain;
    -webkit-mask-position: center;
    mask-position: center;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-size: contain;
    mask-size: contain;
  }
  @media (forced-colors: active) {
    .mc-parts-svg {
      forced-color-adjust: none;
    }
  }
  .mc-parts-fx {
    pointer-events: none;
  }
  /* colour cycle turns the hue, which white, black and grey do not have */
  .mc-parts-bg {
    --mca-color-cycle-bg-c: #f44;
    /* small shapes in the theme's accent would be lost on a surface of that same colour */
    --p: #fff;
    --mca-starfield-c: var(--p);
    --mca-meteor-shower-c: var(--p);
    --mca-bokeh-c: var(--p);
    --mca-matrix-rain-c: var(--p);
    --mca-smoke-c: var(--p);
    --mca-clouds-drift-c: var(--p);
    --mca-water-ripple-c: var(--p);
    --mca-fireworks-c: var(--p);
  }
  /* three bursts along a bar: a single one in the middle hides behind the fill */
  .mc-bar .mc-anim-fx[data-fx='fireworks'] > :nth-child(3n + 1) {
    left: 20%;
  }
  .mc-bar .mc-anim-fx[data-fx='fireworks'] > :nth-child(3n) {
    left: 80%;
  }
  :is(.mc-button-inner, .mc-clock, .mc-weather, .mc-forecast) > .mc-parts-fx > .mc-parts-bg,
  .mc-parts-bg[data-mc-area] > .mc-parts-bg {
    --p: currentColor;
    /* clouds are large and solid: the label has to stay readable in front of them */
    --mca-clouds-drift-c: color-mix(in srgb, currentColor 40%, transparent);
  }
  /* twice the class: the card's own rule for animated modules would put the box in the flow, without a height */
  i.mc-parts-fx,
  i.mc-parts-fx > i,
  .mc-parts-bg.mc-parts-bg,
  .mc-parts-bg > .mc-anim-fx {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    overflow: hidden;
    border-radius: inherit;
    pointer-events: none;
  }
  :is(.mc-button-inner, .mc-clock, .mc-weather, .mc-forecast) > .mc-parts-fx {
    z-index: -1;
  }
  /* these lie on the card itself, where white is not seen in a light theme */
  [data-mc-line],
  .mc-parts-box > .mc-parts-bg {
    --l: var(--primary-text-color, #fff);
  }
  @media (prefers-reduced-motion: no-preference) {
    i[data-mc-fill] {
      animation: 2s linear infinite;
    }
    i[data-mc-fill='stripes'] {
      background: linear-gradient(45deg, var(--c, var(--l, #fff)) 25%, #0000 0 50%, var(--c, var(--l, #fff)) 0 75%, #0000 0) 0 0 / 16px 16px;
      animation-name: mc-parts-stripes;
      opacity: 0.35;
    }
    i[data-mc-fill='shine'] {
      background: linear-gradient(105deg, #0000 40%, var(--c, var(--l, #fff)) 50%, #0000 60%) 0 0 / 300% 100%;
      animation-name: mc-parts-shine;
      opacity: 0.7;
    }
    i[data-mc-fill='wave'] {
      background: linear-gradient(90deg, #0000, var(--c, var(--l, #fff)), #0000) 0 0 / 60px 100%;
      animation-name: mc-parts-wave;
      opacity: 0.45;
    }
    i[data-mc-fill='glow'] {
      box-shadow: inset 0 0 8px 3px var(--c, var(--l, #fff));
      animation-name: mc-parts-glow;
      animation-timing-function: ease-in-out;
    }
    path[data-mc-fill] {
      fill: none;
      stroke: var(--c, var(--l, #fff));
      animation: mc-parts-dash 2s linear infinite;
    }
    path[data-mc-fill='stripes'] {
      stroke-dasharray: 3 3;
      --o: -6;
      opacity: 0.5;
    }
    path[data-mc-fill='wave'] {
      stroke-dasharray: 12 12;
      --o: -24;
      opacity: 0.45;
    }
    path[data-mc-fill='shine'] {
      stroke-dasharray: 15 115;
      --o: -130;
      opacity: 0.7;
    }
    path[data-mc-fill='glow'] {
      filter: drop-shadow(0 0 4px var(--c, var(--l, #fff)));
      animation: mc-parts-glow 2s ease-in-out infinite;
    }
    [data-mc-move='pulse'] {
      animation: mc-parts-pulse 2s ease-in-out infinite;
    }
    [data-mc-move='spin'] {
      animation: mc-parts-spin 2s linear infinite;
    }
    [data-mc-move='blink'] {
      animation: mc-parts-blink 2s steps(1, end) infinite;
    }
    [data-mc-move='float'] {
      animation: mc-parts-float 2s ease-in-out infinite;
    }
  }
  .mc-parts-box[offscreen] [data-mc-move] {
    animation-play-state: paused;
  }
  @keyframes mc-parts-skew {
    from,
    to {
      transform: skew(var(--mc-skx, 0deg), var(--mc-sky, 0deg));
    }
  }
  @keyframes mc-parts-pulse {
    50% {
      transform: scale(var(--mc-pulse, 1.15));
    }
  }
  @keyframes mc-parts-spin {
    to {
      transform: rotate(1turn);
    }
  }
  @keyframes mc-parts-blink {
    50% {
      clip-path: inset(50%);
    }
  }
  @keyframes mc-parts-stripes {
    to {
      background-position: 16px 0;
    }
  }
  @keyframes mc-parts-shine {
    from {
      background-position: 100% 0;
    }
  }
  @keyframes mc-parts-wave {
    to {
      background-position: 60px 0;
    }
  }
  @keyframes mc-parts-dash {
    to {
      stroke-dashoffset: var(--o);
    }
  }
  @keyframes mc-parts-glow {
    50% {
      opacity: 0.15;
    }
  }
  @keyframes mc-parts-float {
    50% {
      transform: translateY(-6%);
    }
  }
`,Jt=Object.fromEntries(Object.entries(zt).map(([t,e])=>[t,e.box])),Tt=new WeakMap,Yt=new WeakMap;function Zt(t,e,a){if("object"==typeof e&&e)return t.has(e)||t.set(e,a()),t.get(e)}class Gt{constructor(t){this._redraw=t,this._marks=new Map,this._memos=new Map}view(t,e,a){const r=t.type;if(!Jt[r])return;const o=t,l=Zt(Tt,o.parts,()=>(0,Bt.SR)(r,o.parts)),d=Zt(Yt,o.layers,()=>(t=>t.map(t=>({layer:t,url:t.svg?(0,R.cm)(t.svg,!1):""})))((0,Bt.C0)(o.layers)??[])),u="separator"===r&&!!wt(t);if(!l&&!d?.length&&!u)return;const p=`${e}|${t.id}`;let h=this._marks.get(p);h||this._marks.set(p,h=`p${this._marks.size}`);const f=`[data-mc-parts='${h}']`,b=t.entity?a?.states[t.entity]:void 0,g={hass:a,mod:t,stateObj:b,value:zt[r].value},$=l&&((t,e)=>Object.fromEntries(Object.entries(t).map(([t,a])=>[t,Lt(a,e)])))(l,g);let x=u?function(t,e){const a=wt(t);if(!a)return"";const{separator_width:r,separator_style:o,direction:n}=t,i="vertical"===n,s=`${e} ${i?".mc-separator-vertical":".mc-separator"}`,c=[],{length:l=100,align:m="center",dash:d=a.gap,gap:u=a.dash,round:p=!1,double:h=!1}=a;l<100&&(i?c.push(`height:${l}%`,"position:relative",`top:${{start:0,center:(100-l)/2,end:100-l}[m]}%`):c.push(`width:${l}%`,`margin-inline:${{start:"0 auto",center:"auto auto",end:"auto 0"}[m]}`));let f="";if(void 0!==d||p||h){const t=function(t){const e=/^(\d{1,4}(?:\.\d{1,2})?)(px|em|rem)?$/.exec(String(t??""));return e?Math.min(200,Number(e[1])*(e[2]?.endsWith("em")?16:1)):1}(r);if(c.push("border-width:0",`${i?"width":"height"}:${h?3*t:t}px`),100!==l&&i||c.push("position:relative"),"none"!==o){const e=i?"left":"top",a=i?"top:0;bottom:0;left:0;width:0;":"left:0;right:0;top:0;height:0;",r=void 0===d?`border-${e}-style:inherit;`:"",o=void 0===d?"":function(t,e,a,r,o){const n=t=>o?`width='${a}' height='${t}'`:`width='${t}' height='${a}'`,i=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' ${n(t+e)}%3E%3Crect ${n(t)}${r?` rx='${a/2}'`:""}/%3E%3C/svg%3E") 0 0/${o?`100% ${t+e}px repeat-y`:`${t+e}px 100% repeat-x`}`;return`-webkit-mask:${i};mask:${i};`}(d,u,t,p,i);f+=`${s}::before${h?`,${s}::after`:""}{content:'';position:absolute;${a}border-${e}:${t}px solid;${r}border-${e}-color:inherit;border-image:inherit;border-radius:${p?t/2+"px":"inherit"};${o}}`,h&&(f+=`${s}::after{${i?"left:auto;right:0":"top:auto;bottom:0"}}`)}}return`${c.length?`${s}{${c.map(t=>`${t}!important;`).join("")}}`:""}${f}`}(t,f):"";$&&(x+=function(t,e,a,r,o){const n=Ot[t],{paintIn:s,extra:c}=zt[t],l=i.m[t];let m="";const d=(t,e)=>{e.length&&(m+=`${t.map(t=>`${a} ${t}`).join(",")}{${e.map(t=>`${t}!important;`).join("")}}`)};for(const[i,u]of Object.entries(e)){const e=n[i]??[],p=v(u.color,o),h=v(u.background,o);for(const t of e){const e=qt(u,t,r,l[i],o);void 0===p||t.paint||e.push(...t.color?.(p)??[`color:${p}`,`-webkit-text-fill-color:${p}`]),void 0===h||"box"!==t.kind&&"surface"!==t.kind||e.push(`background-color:${h}`);const a=u.gradient&&"carrier"!==t.kind&&At(l[i],u,o);a&&e.push(...a),d([t.sel],e);for(const[e,a]of t.paint??[]){const t="background"===a?h:p;void 0!==t&&d([`${s??""} ${e}`.trim()],[`${"fill"===a?"fill":"stroke"}:${t}`])}}m+=c?.(a,i,u,r,o)??"",!u.gradient||"shape"!==l[i]&&"label"!==l[i]||(m+=Ct(t,i,a,e,s))}return m}(r,$,f,t,b));const w=d&&((t,e)=>t.map(t=>t.layer.looks?{...t,layer:Lt(t.layer,e)}:t))(d,g),_=(0,s.VQ)()?.requestUpdate??this._redraw,M=(t,e,a)=>(0,Ut.h)(t,b,()=>W(g),this._memos,`${p}|${e}`,a,_),j=function(t,e,a,r,o){let n="";const s=[],c=[];let l=!1;for(const[m,d]of Object.entries(e??{})){if(!d.effects)continue;if(l=!0,d.hidden)continue;const e=[],u=[];if(d.effects.forEach((s,c)=>{const l=i.V6.includes(s.type),p="blink"===s.type?Math.max(.5,s.duration??2):s.duration??2;if(o(s.play,`${m}${c}`,p))if(l){const e=(Ot[t][m]??[]).filter(t=>"carrier"!==t.kind).map(t=>`${a} ${t.sel}`).join(","),r=k(d)?`${y},`:"";n+=`@media (prefers-reduced-motion:no-preference){${e}{${"pulse"===s.type&&St.test(`${t}:${m}`)?"--mc-pulse:.88;":""}animation:${r}mc-parts-${s.type} ${p}s ${Rt[s.type]??"ease-in-out"} infinite!important;animation-composition:${r?"add,add":"add"}!important}}`}else if(i.RE.includes(s.type)){const t=v(s.color,r.stateObj);e.push({type:s.type,style:`${t?`--c:${t};`:""}${s.duration?`animation-duration:${p}s`:""}`})}else{const t=Nt(s,r);t&&u.push(t)}}),!e.length&&!u.length)continue;const p=zt[t].draw?.({name:m,look:d,fills:e,backs:u,reading:r,at:a});n+=p?.css??"",s.push(...p?.inside??[]),p?.over&&c.push(p.over)}if(l)return{css:`${n}${a}:has(>.mc-parts-box[offscreen]) *{animation-play-state:paused!important}`,inside:s,over:c}}(r,$,f,g,M);j&&(x+=j.css),w?.some(t=>t.layer.behind)&&(x+=`${f}{isolation:isolate}`);const z=$?function(t,e,a,r,o){const s=i.m[t],l=Object.entries(e).filter(([t,e])=>e.gradient&&("shape"===s[t]||"label"===s[t]));if(!l.length)return;const[m,d]="graphs"===t?[200,60]:[100,"clock"===t?100:(0,c.ar)(o,!1)],u=l.map(([t,e])=>function(t,e,a,r,o){const i=O(e,a).map(t=>n.JW`<stop offset=${`${t.at}%`} style=${`stop-color:${t.color}`}></stop>`),s=r/2,c=o/2;if("radial"===e.type)return n.JW`<radialGradient id=${t} gradientUnits="userSpaceOnUse" cx=${s} cy=${c} r=${Math.max(s,c)}>${i}</radialGradient>`;const l=(e.angle??180)*Math.PI/180,m=Math.abs(s*Math.sin(l))+Math.abs(c*Math.cos(l)),d=t=>Math.round(100*t)/100;return n.JW`<linearGradient id=${t} gradientUnits="userSpaceOnUse" x1=${d(s-m*Math.sin(l))} y1=${d(c+m*Math.cos(l))} x2=${d(s+m*Math.sin(l))} y2=${d(c-m*Math.cos(l))}>${i}</linearGradient>`}(`mcg-${a}-${t}`,e.gradient,r,m,d));return{sel:"graphs"===t?".mc-graphs>svg":"clock"===t?".mc-clock>svg":".mc-gauge>svg",content:n.JW`<defs>${u}</defs>`}}(r,$,h,b,t):void 0,q=[...j?.inside??[]];z&&q.push(z);const A=!!w?.length||!!j||!!z||((t,e)=>{const{needSize:a}=zt[t];return Object.entries(e??{}).some(([t,e])=>a?a(t,e):m(e))})(r,$);return{mark:h,content:n.qy`${x?n.qy`<style data-mc-parts-style .textContent=${x}></style>`:n.s6}${A?n.qy`<style data-mc-parts-size ${Wt(f,Jt[r],q,zt[r].min)}></style>`:n.s6}${w?.length?B(w,g,M):n.s6}${j?n.qy`<div class="mc-parts-box" aria-hidden="true" ${(0,S.Sv)()}>${j.over}</div>`:n.s6}`}}}const Xt={create:()=>new Gt};var Vt=a(7652);const Ht=(t,e,a,r)=>"number"==typeof t&&Number.isFinite(t)?Math.min(a,Math.max(e,t)):r,Dt=t=>Math.round(100*t)/100,Qt=180/Math.PI,Kt=(t,e,a,r)=>"number"==typeof t&&Number.isFinite(t)?Math.min(a,Math.max(e,t)):r,te=t=>Math.round(1e3*t)/1e3;function ee(t,e,a){const r=t=>te(Kt((t-e.min)/(e.max-e.min)*100,0,100,0)),o=(t.severity??[]).filter(t=>t&&"string"==typeof t.color&&t.color&&Number.isFinite(Number(t.from)));if(!o.length)return[];if(a)return[...o].sort((t,e)=>Number(t.from)-Number(e.from)).map(t=>[t.color,r(Number(t.from))]);const n=[...new Set([0,100,...o.flatMap(t=>[t.from,t.to].filter(t=>null!=t).map(t=>r(Number(t))))])].sort((t,e)=>t-e);return n.slice(1).map((a,r)=>{const i=n[r],s=e.min+(i+a)/200*(e.max-e.min);return[(0,Vt.r)(s,o)||t.bar_color||"var(--primary-color, #03a9f4)",i,a]})}function ae(t,e,a){const r=t.bar_options??{},o="vertical"===t.direction,i=(t=>{const e=t;return!!e?.translationMetadata?.translations?.[e.language??""]?.isRTL||"rtl"===document.documentElement.dir})(e),s=a.max-a.min,l=t=>s>0?te(Kt((t-a.min)/s*100,0,100,0)):0;if(r.shape&&"line"!==r.shape){const o="segments"===r.range_style||"gradient"===r.range_style?ee(t,a,"gradient"===r.range_style):[];return function(t,e,a,{rtl:r,pct:o,stops:i}){const s=t.bar_options??{},l=Ht(s.size,40,600,160),m=Ht(s.thickness,2,30,8),d="half"===s.shape,u=d?180:"three_quarter"===s.shape?270:360,p=360===u,h=d?180:Ht(s.start_angle,-180,180,p?0:-135)-90,f="flat"!==s.cap,b=49-m/2,g=f?m/2/b*Qt:0,v=!!s.show_min_max&&!p,$=Math.asin(Math.min(1,(m/2+7)/b))*Qt,x=v?[-$,u+$].map(t=>({x:Math.cos((h+t)/Qt)*b,y:Math.sin((h+t)/Qt)*b})):[],k=(0,c.gl)(h,u),y=Dt(Math.max(m/2+1-b*Math.min(0,...k),...x.map(t=>5-t.y))),w=Math.ceil(Math.max(y,y+b*Math.max(0,...k)+m/2+1,...x.map(t=>y+t.y+5))),_=(t,e)=>{const a=(h+e)/Qt,o=50+t*Math.cos(a);return[Dt(r?100-o:o),Dt(y+t*Math.sin(a))]},M=r?0:1,j=(t,e,a,r=M)=>`A${Dt(t)} ${Dt(t)} 0 ${a?1:0} ${r} ${_(t,e).join(" ")}`,z=(t,e)=>{if(!(e>t))return"";const a=b+m/2,r=b-m/2;if(e-t>=359.99){const e=e=>`M${_(e,t).join(" ")}${j(e,t+180,!1)}${j(e,t+360,!1)}Z`;return e(a)+e(r)}const o=e-t>180,n=(t,e)=>f?j(m/2,e,!1).replace(/[\d.-]+ [\d.-]+$/,_(t,e).join(" ")):`L${_(t,e).join(" ")}`;return`M${_(a,t).join(" ")}${j(a,e,o)}${n(r,e)}${j(r,t,o,1-M)}${n(a,t)}Z`},O=Math.round(Ht(s.segments,2,40,0));let q=[[0,u]];if(O){const t=100*Ht(s.segment_gap,0,20,2)/l/b*Qt,e=(u-(p?O:O-1)*t)/O;q=Array.from({length:O},(a,r)=>{const o=r*(e+t)+(p||r?g:0);return[o,Math.max(o+.01,r*(e+t)+e-(p||r<O-1?g:0))]})}const A="number"==typeof s.zero&&Number.isFinite(s.zero)?o(s.zero):void 0,C=void 0===a.num?void 0:o(a.num),E=void 0===C?0:Math.min(A??0,C)/100*u,N=void 0===C?0:Math.max(A??0,C)/100*u,S=q.map(([t,e])=>z(t,e)).join(""),R=N>E?q.map(([t,e])=>z(Math.max(t,E),Math.min(e,N))).join(""):"",U=(t,e)=>{if(!(e>t))return"";const a=[t,e];for(let r=t+(-(h+t)%90+90)%90;r<e;r+=90)a.push(r);const r=a.map(t=>_(b,t)),o=t=>{const e=r.map(e=>e[t]);return[Math.min(...e)-m/2,Math.max(...e)+m/2]},[n,i]=o(0),[s,c]=o(1);return[n/100,s/w,(i-n)/100,(c-s)/w].map(t=>Math.round(1e4*t)/1e4).join(" ")},L=`0 0 100 ${w}`,F=t=>{const e=`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${L}" preserveAspectRatio="none"><path d="${t}" fill-rule="evenodd"/></svg>`)}") 0 0/100% 100% no-repeat`;return`-webkit-mask:${e};mask:${e}`},I=t=>n.qy`<svg class="mc-bar-edge" viewBox=${L} preserveAspectRatio="none" aria-hidden="true">${n.JW`<path d=${t} />`}</svg>`;let W=a.barColor;if(i.length){const t=p?0:g,e=e=>`${Dt(t+(r?100-e:e)/100*u)}deg`,a=(r?[...i].reverse():i).map(([t,a,o])=>void 0===o?`${t} ${e(a)}`:`${t} ${e(r?o:a)} ${e(r?a:o)}`);W=`conic-gradient(from ${Dt((r?360-(h+90)-u:h+90)-t)}deg at 50% ${Dt(y/w*100)}%,${a.length>1?a.join(","):`${a[0]},${a[0]}`})`}const B=Math.round(Ht(s.ticks,0,40,0)),P=new Intl.NumberFormat(e?.language||void 0,{maximumFractionDigits:3}),J=(t,e,a,r)=>{const[o,i]=_(a,e),[s,c]=_(r,e);return n.JW`<line class=${t} x1=${o} y1=${i} x2=${s} y2=${c} />`},T=b-m/2,Y=[...void 0===A?[]:[J("mc-bar-zero",A/100*u,T,b+m/2)],...Array.from({length:B?B+(p?0:1):0},(t,e)=>J("mc-bar-tick",e/B*u,T-1.5,T-5)),...x.map((t,e)=>n.JW`<text class="mc-bar-limit" x=${Dt(Math.min(92,Math.max(8,50+(r?-t.x:t.x))))} y=${Dt(y+t.y+3)}>${P.format(e?a.max:a.min)}</text>`)],Z=!1===t.show_value?"hidden":s.value_position??"inside";return n.qy`<div
    class="mc-module mc-bar mc-bar--opts mc-bar--round${d?" mc-bar--half":""}${void 0===a.num&&t.entity?" mc-bar--unavailable":""}"
    style="--mc-bar-size:${l}px;--mc-bar-cy:${y}%"
    data-value=${Z}
    role="meter"
    aria-valuemin=${a.min}
    aria-valuemax=${a.max}
    aria-valuenow=${void 0===a.num?n.s6:Ht(a.num,a.min,a.max,a.min)}
    aria-valuetext=${a.valueText}
  >
    <div class="mc-bar-ring" style="aspect-ratio:100 / ${w}">
      <div class="mc-bar-cast" data-of="track">
        <div class="mc-bar-track" data-mc-part="background" data-arc=${U(0,u)} style="background:${a.barBg};${F(S)}">${I(S)}</div>
      </div>
      <div class="mc-bar-cast" data-of="fill">
        <div class="mc-bar-fill" data-arc=${U(E,N)} style="background:${W};${F(R)}">${I(R)}</div>
      </div>
      ${Y.length?n.qy`<svg class="mc-bar-dial" viewBox=${L} aria-hidden="true">${Y}</svg>`:n.s6}
    </div>
    ${"hidden"===Z?n.s6:n.qy`<span class="mc-bar-value" data-mc-part="state">${a.valueText}</span>`}
  </div>`}(t,e,a,{rtl:i,pct:l,stops:o})}const m="number"==typeof r.zero&&Number.isFinite(r.zero)?l(r.zero):void 0,d=void 0===a.num?void 0:l(a.num),u=void 0===d?0:Math.min(m??0,d),p=void 0===d?0:te(Math.max(m??0,d)-u);let h=`background: ${a.barColor}`;const f=r.range_style;if(("segments"===f||"gradient"===f)&&p>0){const e=function(t,e){const a=t.map(([t,e,a])=>`${t} ${e}%${void 0===a?"":` ${a}%`}`);return a.length?`linear-gradient(${e},${a.length>1||void 0!==t[0][2]?a.join(","):`${a[0]},${a[0]}`})`:""}(ee(t,a,"gradient"===f),o?"to top":i?"to left":"to right");if(e){const t=te(1e4/p),a=p>=100?0:te((o||i?100-u-p:u)/(100-p)*100);h=`background: ${e}; background-size:${o?`100% ${t}%`:`${t}% 100%`}; background-position:${o?`0 ${a}%`:`${a}% 0`}; background-repeat:no-repeat`}}const b=o?`bottom:${u}%;height:${p}%`:void 0===m?`width:${p}%`:`margin-inline-start:${u}%;width:${p}%`,g=Math.round(Kt(r.segments,2,40,0)),v=g?`;--mc-bar-segments:${g};--mc-bar-gap:${Kt(r.segment_gap,0,20,2)}px`:"",$=`${o?`width: ${a.barHeight}; height: 100%`:`height: ${a.barHeight}`}; background: ${a.barBg}${v}`,x=!1===t.show_value?"hidden":r.value_position??(o?"above":"end"),k=Math.round(Kt(r.ticks,0,40,0)),y=new Intl.NumberFormat(e?.language||void 0,{maximumFractionDigits:3}),w=o?"bottom":"inset-inline-start";return n.qy`<div
    class="mc-module mc-bar mc-bar--opts ${o?"mc-bar-vertical":"mc-bar-horizontal"}${void 0===a.num&&t.entity?" mc-bar--unavailable":""}${g?" mc-bar--segments":""}"
    data-value=${x}
    ?data-limits=${!!r.show_min_max}
    role="meter"
    aria-valuemin=${a.min}
    aria-valuemax=${a.max}
    aria-valuenow=${void 0===a.num?n.s6:Kt(a.num,a.min,a.max,a.min)}
    aria-valuetext=${a.valueText}
  >
    <div class="mc-bar-track" data-mc-part="background" style=${$}>
      <div class="mc-bar-fill" style="${b}; ${h};"></div>
      ${void 0===m?n.s6:n.qy`<i class="mc-bar-zero" style="${w}:${m}%"></i>`}
    </div>
    ${"hidden"===x?n.s6:n.qy`<span class="mc-bar-value" data-mc-part="state">${a.valueText}</span>`}
    ${k||r.show_min_max?n.qy`<div class="mc-bar-scale" aria-hidden="true">
          ${Array.from({length:k?k+1:0},(t,e)=>n.qy`<i class="mc-bar-tick" style="${w}:${te(e/k*100)}%"></i>`)}
          ${r.show_min_max?n.qy`<span class="mc-bar-limit">${y.format(a.min)}</span><span class="mc-bar-limit">${y.format(a.max)}</span>`:n.s6}
        </div>`:n.s6}
  </div>`}const re=n.AH`
  .mc-bar.mc-bar--opts {
    display: grid;
    align-items: center;
    column-gap: var(--mc-gap-sm);
  }
  .mc-bar--opts > .mc-bar-track {
    grid-area: track;
  }
  .mc-bar--opts > .mc-bar-value {
    grid-area: value;
  }
  .mc-bar--opts > .mc-bar-scale {
    grid-area: scale;
  }
  .mc-bar--opts.mc-bar-horizontal {
    grid-template: 'track' 'scale' / minmax(0, 1fr);
  }
  .mc-bar--opts.mc-bar-horizontal[data-value='end'] {
    grid-template: 'track value' 'scale .' / minmax(0, 1fr) auto;
  }
  .mc-bar--opts.mc-bar-horizontal[data-value='above'] {
    grid-template: 'value' 'track' 'scale' / minmax(0, 1fr);
  }
  .mc-bar--opts.mc-bar-vertical {
    height: 100%;
    justify-content: center;
    row-gap: var(--mc-gap-xs);
    grid-template: 'track scale' minmax(0, 1fr) / auto auto;
  }
  .mc-bar--opts.mc-bar-vertical[data-value='above'] {
    grid-template: 'value value' auto 'track scale' minmax(0, 1fr) / auto auto;
  }
  .mc-bar--opts.mc-bar-vertical[data-value='end'] {
    grid-template: 'track scale' minmax(0, 1fr) 'value value' auto / auto auto;
  }
  .mc-bar--opts.mc-bar-vertical > .mc-bar-track {
    height: 100%;
    justify-self: end;
  }
  .mc-bar--opts.mc-bar-vertical > .mc-bar-value,
  .mc-bar--opts[data-value='above'] > .mc-bar-value,
  .mc-bar--opts[data-value='inside'] > .mc-bar-value {
    justify-self: center;
    margin: 0;
  }
  .mc-bar--opts[data-value='inside'] > .mc-bar-value {
    grid-area: track;
    position: relative;
    z-index: 1;
    color: var(--mc-design-color, var(--primary-text-color, #212121));
    text-shadow: 0 0 3px var(--card-background-color, #fff), 0 0 3px var(--card-background-color, #fff);
    pointer-events: none;
  }
  .mc-bar--opts.mc-bar-horizontal[data-value='inside'] > .mc-bar-track {
    min-height: 1.5em;
  }
  .mc-bar--opts.mc-bar-vertical[data-value='inside'] > .mc-bar-track {
    min-width: 3.5em;
  }
  .mc-bar--opts > .mc-bar-track {
    position: relative;
  }
  .mc-bar--segments > .mc-bar-track {
    --mc-bar-block: calc((100% - (var(--mc-bar-segments) - 1) * var(--mc-bar-gap)) / var(--mc-bar-segments));
    -webkit-mask-image: repeating-linear-gradient(90deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
    mask-image: repeating-linear-gradient(90deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
  }
  .mc-bar--segments.mc-bar-vertical > .mc-bar-track {
    -webkit-mask-image: repeating-linear-gradient(0deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
    mask-image: repeating-linear-gradient(0deg, #000 0 var(--mc-bar-block), transparent 0 calc(var(--mc-bar-block) + var(--mc-bar-gap)));
  }
  .mc-bar-zero {
    position: absolute;
    inset-block: 0;
    width: 2px;
    margin-inline-start: -1px;
    background: var(--primary-text-color, #212121);
  }
  .mc-bar-vertical .mc-bar-zero {
    inset-block: auto;
    inset-inline: 0;
    width: auto;
    height: 2px;
    margin: 0 0 -1px;
  }
  .mc-bar-scale {
    position: relative;
    height: 6px;
    color: var(--mc-design-color, var(--mc-text-secondary));
    font-size: var(--mc-font-size-sm, 12px);
  }
  .mc-bar--opts.mc-bar-horizontal[data-limits] > .mc-bar-scale {
    height: 1.9em;
  }
  .mc-bar-tick {
    position: absolute;
    top: 0;
    width: 1px;
    height: 6px;
    background: currentColor;
    opacity: 0.6;
  }
  .mc-bar-limit {
    position: absolute;
    top: 6px;
    inset-inline-start: 0;
    line-height: 1.2;
    white-space: nowrap;
  }
  .mc-bar-limit + .mc-bar-limit {
    inset-inline: auto 0;
  }
  .mc-bar-vertical .mc-bar-scale {
    align-self: stretch;
    justify-self: start;
    width: 3em;
    height: auto;
  }
  .mc-bar-vertical .mc-bar-tick {
    top: auto;
    inset-inline-start: 0;
    width: 6px;
    height: 1px;
  }
  .mc-bar-vertical .mc-bar-limit {
    top: auto;
    bottom: 0;
    inset-inline-start: 9px;
  }
  .mc-bar-vertical .mc-bar-limit + .mc-bar-limit {
    top: 0;
    bottom: auto;
    inset-inline: 9px auto;
  }
  @media (prefers-reduced-motion: reduce) {
    .mc-bar--opts .mc-bar-fill {
      transition: none;
    }
  }
  ${(0,n.iz)("\n  .mc-bar.mc-bar--opts.mc-bar--round {\n    grid-template: 'ring' / minmax(0, var(--mc-bar-size));\n    height: auto;\n    background: none;\n    border-radius: 0;\n    overflow: visible;\n    justify-content: center;\n    row-gap: var(--mc-gap-xs);\n  }\n  .mc-bar.mc-bar--opts.mc-bar--round[data-value='above'] {\n    grid-template: 'value' 'ring' / minmax(0, var(--mc-bar-size));\n  }\n  .mc-bar.mc-bar--opts.mc-bar--round[data-value='end'] {\n    grid-template: 'ring' 'value' / minmax(0, var(--mc-bar-size));\n  }\n  .mc-bar--round > .mc-bar-ring {\n    grid-area: ring;\n    position: relative;\n    direction: ltr;\n  }\n  .mc-bar.mc-bar--opts.mc-bar--round > .mc-bar-value {\n    justify-self: center;\n    margin: 0;\n    line-height: 1.2;\n  }\n  .mc-bar.mc-bar--opts.mc-bar--round[data-value='inside'] > .mc-bar-value {\n    grid-area: ring;\n    align-self: start;\n    margin-top: calc(var(--mc-bar-cy) - 0.6em);\n    position: relative;\n    text-shadow: none;\n  }\n  .mc-bar.mc-bar--opts.mc-bar--half[data-value='inside'] > .mc-bar-value {\n    margin-top: calc(var(--mc-bar-cy) - 1.2em);\n  }\n  .mc-bar--round .mc-bar-cast,\n  .mc-bar--round .mc-bar-cast > .mc-bar-track,\n  .mc-bar--round .mc-bar-cast > .mc-bar-fill,\n  .mc-bar--round .mc-bar-edge,\n  .mc-bar--round .mc-bar-dial {\n    position: absolute;\n    inset: 0;\n    width: 100%;\n    height: 100%;\n    margin: 0;\n    border-radius: 0;\n    overflow: visible;\n  }\n  .mc-bar--round .mc-bar-edge,\n  .mc-bar--round .mc-bar-dial {\n    pointer-events: none;\n  }\n  .mc-bar-edge path {\n    fill: none;\n    vector-effect: non-scaling-stroke;\n  }\n  .mc-bar-dial line {\n    stroke: var(--mc-design-color, var(--mc-text-secondary, #727272));\n    stroke-width: 0.8;\n  }\n  .mc-bar-dial line.mc-bar-zero {\n    stroke: var(--primary-text-color, #212121);\n    stroke-width: 1.5;\n  }\n  .mc-bar-dial text {\n    fill: var(--mc-design-color, var(--mc-text-secondary, #727272));\n    font-size: 8px;\n    text-anchor: middle;\n  }\n  .mc-bar--round i[data-mc-fill='glow'] {\n    box-shadow: none;\n    background: color-mix(in srgb, var(--c, var(--l, #fff)) 55%, transparent);\n  }\n")}
`;var oe=a(2238);let ne=!1;function ie(t,e){const a=t.button_options??{},r=["shrink","sink","glow"].find(t=>t===a.press);if(r&&(ne||(ne=!0,window.addEventListener("keydown",t=>{if("Enter"!==t.key&&" "!==t.key)return;const e=t.composedPath()[0],a=e instanceof Element?e.querySelector(":scope > .mc-button"):null;if(!e||!a)return;a.setAttribute("data-key","");const r=()=>{a.removeAttribute("data-key"),e.removeEventListener("keyup",r),e.removeEventListener("blur",r)};e.addEventListener("keyup",r),e.addEventListener("blur",r)},!0))),!0!==a.second_line)return{press:r};const o=t.second_entity||t.entity,i=o&&e?e.states[o]:void 0,s=a.second_text?(0,oe.W)(a.second_text,o):i?(0,L.Ai)(e,i,a.second_attribute||void 0,t).text:"";return{press:r,line:s?n.qy`<span class="mc-button-second">${s}</span>`:void 0}}const se=n.AH`
  .mc-button-second {
    display: block;
    font-size: 0.8em;
    font-weight: normal;
    opacity: 0.75;
  }
  .mc-button-inner[data-press] {
    transition: transform 0.1s, box-shadow 0.1s, filter 0.1s;
  }
  .mc-button:is(:active, [data-key]) > [data-press='shrink'] {
    transform: scale(0.95);
  }
  .mc-button:is(:active, [data-key]) > [data-press='sink'] {
    transform: translateY(2px);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35);
  }
  .mc-button:is(:active, [data-key]) > [data-press='glow'] {
    box-shadow: 0 0 12px var(--primary-color, #03a9f4);
  }
  @media (prefers-reduced-motion: reduce) {
    .mc-button-inner[data-press] {
      transition: none;
    }
    .mc-button:is(:active, [data-key]) > [data-press='shrink'],
    .mc-button:is(:active, [data-key]) > [data-press='sink'] {
      transform: none;
      filter: brightness(0.85);
    }
  }
`,ce=r.Q,le=[Pt,re,se];function me(){var t;t=o.tQ.anim,Et=t}},6811(t,e,a){a.d(e,{h:()=>o});var r=a(9793);function o(t,e,a,o,n,i,s){const c=t?.mode;if(!c||"always"===c)return!0;if("on"===c)return(0,r.mu)(e);if("change"!==c){const e=a();return void 0!==e&&("above"===c?e>t.value:e<t.value)}if(!e)return!1;const l=a()??e.state,m=Date.now(),d=o.get(n);if(d){if(d.v!==l){const t=m<d.until,e=i*Math.ceil(1/i)*1e3;return o.set(n,{v:l,until:m+e}),s&&setTimeout(s,e+20),!t||(s&&setTimeout(s,50),!1)}return m<d.until}o.set(n,{v:l,until:0})}},911(t,e,a){a.d(e,{C0:()=>R,J3:()=>f,SR:()=>S});var r=a(6990),o=a(2370),n=a(4185),i=a(851);const s=(t,e)=>Object.prototype.hasOwnProperty.call(t,e),c=t=>"object"==typeof t&&null!==t&&!Array.isArray(t),l=t=>"number"==typeof t&&Number.isFinite(t),m=t=>"boolean"==typeof t,d=t=>e=>t.includes(e),u=t=>{if("string"!=typeof t||t.length>256||!/^[ -~]*$/.test(t))return!1;const e=r.z8.exec(t.trim());return e?void 0===e[1]:!/[a-z_]\w*\.[a-z0-9_]/i.test(t)&&void 0!==(0,i.f8)(t)},p=t=>e=>"string"==typeof e&&e.length<=t&&!/\{[{%#]|\p{Cs}/u.test(e),h=t=>"string"==typeof t&&t.length<=200&&/^(?:[A-Za-z0-9 _-]+|"[A-Za-z0-9 _-]+"|'[A-Za-z0-9 _-]+')(?:, *(?:[A-Za-z0-9 _-]+|"[A-Za-z0-9 _-]+"|'[A-Za-z0-9 _-]+')){0,3}$/.test(t),f=t=>c(t)&&d(o.oz)(t.mode)&&Object.entries(t).every(([t,e])=>"mode"===t||"value"===t&&l(e))&&(!/^(above|below)$/.test(t.mode)||l(t.value)),b=t=>Object.fromEntries(Object.entries(t).map(([t,[e,a]])=>[t,t=>l(t)&&t>=e&&t<=a])),g=([t,e])=>a=>l(a)&&a>=t&&a<=e,v=(t,e=[])=>a=>c(a)&&Object.entries(a).every(([e,a])=>s(t,e)&&t[e](a))&&e.every(t=>void 0!==a[t]),$=(t,e,a)=>r=>Array.isArray(r)&&r.length>=t&&r.length<=e&&r.every(a),x=o.HV,k=v({width:g(x.side_width),color:u,style:d(o.ml)}),y={gradient:v({type:d(o.xn),angle:g(x.angle),stops:$(o.XA[0],o.XA[1],v({color:u,at:g(x.at)},["color","at"]))},["type","stops"]),shadows:$(0,3,v({x:g(x.offset),y:g(x.offset),blur:g(x.shadow_blur),spread:g(x.spread),color:u,inset:m},["x","y","color"])),text_outline:v({width:g(x.outline_width),color:u},["width","color"])},w={...b(o.lG),...y,hidden:m,color:u,font_family:h,background:u,border_color:u,shadow:d(o.mx),corners:$(4,4,g(x.corner)),border_style:d(o.ml),borders:v(Object.fromEntries(o.eY.map(t=>[t,k])))},_=t=>{if(!v({mode:d(o.jP),value:l,to:l,states:$(1,10,p(64))},["mode"])(t))return!1;const{mode:e,value:a,to:r,states:n}=t;return"state"===e?void 0!==n:!/^(above|below|between)$/.test(e)||void 0!==a&&("between"!==e||void 0!==r)},{font_size:M,font_weight:j,...z}=b(o.Xs),O={...z,...Object.fromEntries(o.D2.map(t=>[t,w[t]])),...y,id:t=>"string"==typeof t&&o.LA.test(t),kind:d(o.EU),name:p(80),color:u,hidden:m,locked:m,behind:m,when:t=>c(t)&&Object.entries(t).every(([t,e])=>"states"===t?Array.isArray(e)&&e.length<=10&&e.every(p(64)):("above"===t||"below"===t)&&l(e)),animate:d(o.Om),play:f},q={text:{text:p(80),show:d(o.n0),font_size:M,font_weight:j,font_family:h},icon:{icon:t=>"string"==typeof t&&t.length<=128&&/^[a-z0-9_-]+:[a-z0-9_.-]+$/i.test(t)},svg:{svg:t=>"string"==typeof t&&t.length<=32768&&(new TextEncoder).encode(t).length<=32768&&!!(0,n.gY)({track:{svg:t}})}};function A(t,e,a,r){const o={};for(const[n,i]of Object.entries(t)){if(void 0===i)continue;const t=s(e,n);t&&e[n](i)?o[n]="object"==typeof i?JSON.parse(JSON.stringify(i)):i:r.push({path:`${a}${n}`,key:n,unknown:!t})}return o}const C={type:t=>"string"==typeof t,duration:t=>l(t)&&t>=.2&&t<=20,color:u,play:f};function E(t,e,a,r){const o=[],n=(t,e)=>{a.push({path:t,key:"looks",unknown:e})};return Array.isArray(t)?(t.forEach((t,a)=>{const i=`${e}.${a}`;if(o.length>=8||!v({if:_,look:c},["if","look"])(t))return n(i,!1);const s=t,l=[],m=r(s.look,`${i}.look.`,l);if(l.length||!Object.keys(m).length)return n(i,l.some(t=>t.unknown));o.push({if:JSON.parse(JSON.stringify(s.if)),look:m})}),o):(n(e,!1),o)}function N(t,e,a,r,n,i=!1){const{effects:l,looks:m,...d}=a,u=(0,o.lq)(t,e),p=A(d,Object.fromEntries(u.filter(t=>s(w,t)).map(t=>[t,w[t]])),r,n);if(void 0!==l){const a=function(t,e,a,r,n){const i=[],s=(t,e)=>{n.push({path:t,key:"effects",unknown:e})};if(!Array.isArray(a))return s(r,!1),i;const l=((t,e)=>[..."background"===e&&"button"!==t?[]:o.V6,...o.bl[t]?.includes(e)?o.RE:[],...o.qF[t]?.includes(e)?o.sO:[]])(t,e),m=o.V6,d=[...m,...o.RE,...o.sO];return a.forEach((t,e)=>{const a=`${r}.${e}`,o=[];if(!c(t)||"string"!=typeof t.type)return s(a,!1);if(!l.includes(t.type))return s(a,!d.includes(t.type));const n=A(t,C,`${a}.`,o);return o.length?s(a,o.some(t=>t.unknown)):i.length>=3||m.includes(n.type)&&i.some(t=>m.includes(t.type))?s(a,!1):void i.push(n)}),i}(t,e,l,`${r}effects`,n);i&&a.some(t=>t.play)?n.push({path:`${r}effects`,key:"effects",unknown:!1}):a.length&&(p.effects=a)}if(void 0!==m)if(i||!u.includes("looks"))n.push({path:`${r}looks`,key:"looks",unknown:!i});else{const a=E(m,`${r}looks`,n,(a,r,o)=>N(t,e,a,r,o,!0));a.length&&(p.looks=a)}return p}function S(t,e,a=[]){const r={};if(c(e)){for(const[n,i]of Object.entries(e)){if(void 0===i)continue;const e=`parts.${n}`,s=o.zK[t].includes(n);if(s&&c(i)){const o=N(t,n,i,`${e}.`,a);Object.keys(o).length&&(r[n]=o)}else a.push({path:e,key:n,unknown:!s})}return Object.keys(r).length?r:void 0}void 0!==e&&a.push({path:"parts",key:"parts",unknown:!1})}function R(t,e=[]){if(!Array.isArray(t))return void(void 0!==t&&e.push({path:"layers",key:"layers",unknown:!1}));const a=[];let r=0;return t.forEach((t,n)=>{const i=`layers.${n}`;if(a.length>=20||!c(t)||!O.kind(t.kind))return e.push({path:i,key:"layers",unknown:!1});const l={...O,...q[t.kind]};"text"!==t.kind&&delete l.text_outline;const{looks:m,...d}=t,u=A(d,l,`${i}.`,e);if(void 0!==m){const t=Object.fromEntries(o.jn.filter(t=>s(l,t)).map(t=>[t,l[t]])),a=E(m,`${i}.looks`,e,(e,a,r)=>A(e,t,a,r));a.length&&(u.looks=a)}if("string"==typeof u.svg){const t=(new TextEncoder).encode(u.svg).length;if(r+t>32768)return e.push({path:i,key:"layers",unknown:!1});r+=t}return a.push(u)}),a.length?a:void 0}},679(t,e,a){a.d(e,{An:()=>r,TO:()=>o,ar:()=>m,e1:()=>l,gl:()=>c});const r={half:{cx:50,cy:55,r:40,a0:180,sweep:180,round:!0,hand:40,font:14},full:{cx:50,cy:50,r:40,a0:-90,sweep:360,round:!1,hand:30,font:16},"three-quarter":{cx:50,cy:52,r:40,a0:135,sweep:270,round:!0,hand:30,font:16}};function o(t,e,a){const r=((180*Math.atan2(a-t.cy,e-t.cx)/Math.PI-t.a0)%360+360)%360;return r<=t.sweep?r/t.sweep:r-t.sweep<360-r?1:0}const n=t=>null!=t&&""!==t&&Number.isFinite(Number(t)),i=(t,e,a,r)=>n(t)?Math.max(e,Math.min(a,Number(t))):r,s=t=>Math.round(100*t)/100;function c(t,e){return[t,t+e,...[90,270].filter(a=>((a-t)%360+360)%360<=e)].map(t=>Math.sin(t*Math.PI/180))}function l(t,e=!1){const a=t.gauge_style&&r[t.gauge_style]?t.gauge_style:"half",o=r[a],l=n(t.start_angle)||n(t.end_angle);let{a0:m,sweep:d}=o;if(l){const e=i(t.start_angle,-360,360,o.a0+90),a=i(t.end_angle,-360,360,o.a0+90+o.sweep);d=Math.max(30,((a-e)%360+360)%360||360),m=e-90}const u="round"===t.cap||"flat"!==t.cap&&(l?d<360:o.round),p={...o,a0:m,sweep:d,round:u},h=i(t.value_size,6,40,o.font),f=e?Math.min(h,10):h,b=i(t.thickness,2,20,8),g="dot"===t.needle_style,v=!1!==t.needle&&!e&&!g,$=d<360&&(t.show_min_max??"half"===a),x=t.value_position;let k,y;if(l){const e=b/2+(g?3:1),a=c(m,d);p.cy=s(Math.max(e-p.r*Math.min(0,...a),.8*h+2));const r=!1!==t.needle&&!g;y=s(v?p.cy+h+6:p.cy+.355*f);let o=p.cy+p.r*Math.max(0,...a)+e;$&&(o=Math.max(o,p.cy+p.r*Math.max(Math.sin(m*Math.PI/180),Math.sin((m+d)*Math.PI/180))+b/2+11)),"below"!==x&&"above"!==x&&"hidden"!==x&&(o=Math.max(o,r&&"center"!==x?p.cy+1.25*h+7:p.cy+.6*h)),k=Math.ceil(o)}else{const r=!1!==t.needle&&!e&&!g;k="half"===a?(r?76:70)+Math.max(0,(b-8)/2):100,y=v?"half"===a?75:"full"===a?74:84:s("half"===a?p.cy+b/2:p.cy+.355*f)}if("center"===x)y=s(p.cy+.355*f);else if("below"===x)y=s(k+.8*f),k=Math.ceil(y+.25*f);else if("above"===x){const t=Math.ceil(h+2);p.cy+=t,k+=t,y=s(.85*f)}return{arc:p,height:k,ty:y,textSize:f,ends:$}}function m(t,e){return l(t,e).height}},4185(t,e,a){a.d(e,{cm:()=>z,gY:()=>j});var r=a(4703);const o="http://www.w3.org/2000/svg",n=new Set("svg g path circle ellipse rect line polyline polygon defs linearGradient radialGradient stop clipPath mask".split(" ")),i=new Set("d cx cy r rx ry x y x1 y1 x2 y2 fx fy fr width height points fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit opacity fill-opacity stroke-opacity transform viewBox id offset stop-color stop-opacity gradientUnits gradientTransform spreadMethod clip-path clipPathUnits mask maskUnits maskContentUnits fill-rule clip-rule paint-order vector-effect visibility preserveAspectRatio".split(" ")),s=/[ \t\r\n]*<(\/?)([A-Za-z]+)((?:[ \t\r\n]+[A-Za-z][\w-]*[ \t\r\n]*=[ \t\r\n]*(?:"[^"<]*"|'[^'<]*'))*)[ \t\r\n]*(\/?)>/y,c=/\s+([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g,l=/^[\w .,%/#()+\t\r\n-]*$/,m=/url\(#[A-Za-z][\w.-]*\)/gi,d=t=>l.test(t)&&!/url\(/i.test(t.replace(m,"")),u=/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i,p=(t="")=>{const e=t.trim().split(/\s+(?:,\s*)?|,\s*/).map(t=>u.test(t)?Math.fround(+t):NaN),[,,a,r]=e;return 4===e.length&&e.every(Number.isFinite)&&a>0&&r>0?[Math.min(a,r),Math.max(a,r)]:void 0},h=/[+-]?\d*\.?\d+(?:e[+-]?\d+)?/gi,f=t=>(t.match(h)??[]).map(Number),b=(t,e)=>Math.sqrt(t*t+e*e);function g(t=""){let e=1;const a=t.replace(/([a-z]{1,9})\s*\(([\d\s.,e+-]*)\)/gi,(t,a,r)=>{const o=f(r),[n,i,s,c]=o,l=Math.abs(n);return e*="matrix"===a&&6===o.length?(b(n+c,i-s)+b(n-c,i+s))/2:"scale"!==a||1!==o.length&&2!==o.length?"translate"===a||"rotate"===a?1:/^skew[XY]$/.test(a)&&l<90?90/(90-l):1/0:Math.max(l,Math.abs(i??n)),""});return/[^\s,]/.test(a)?1/0:e}const v=/^(?:d|points|[cr]?[xy]|[xy][12]|r|width|height|stroke-width)$/,$=/[a-df-z]|[+-]?\d*\.?\d+(?:e[+-]?\d+)?/gi,x={a:7,c:6,s:4,q:4,h:1,v:1},k=new Map([["px",1],["mm",96/25.4],["cm",96/2.54],["pt",96/72],["pc",16]]);function y(t,e,a){if("d"===t)return function(t){let[e,a,r,o,n,i]=[0,0,0,0,0,0],s="",c=[];$.lastIndex=0;for(let l;l=$.exec(t);){let[t]=l;if(/[a-z]$/i.test(t)){s=t,c=[],/z/i.test(t)&&([e,a]=[r,o]);continue}const m=s.toLowerCase();"a"!==m||3!==c.length&&4!==c.length||!/^[01]/.test(t)||([t]=t,$.lastIndex=l.index+1);const d=+t;if(n=Math.max(n,Math.abs(d)),i+=Math.abs(d),c.push(d)<(x[m]??2))continue;const[u,p]=[e,a],[h,f]=s===m?[e,a]:[0,0];if("v"!==m&&(e=h+("h"===m?d:c[c.length-2])),"h"!==m&&(a=f+d),"m"===m&&([r,o]=[e,a]),"a"===m){const[t,r]=[Math.abs(c[0]),Math.abs(c[1])].sort((t,e)=>t-e);t>0&&(n=Math.max(n,r*Math.max(1,b(e-u,a-p)/2/t)))}c=[]}return/[a-yT]/.test(t)?Math.max(n,300*i/6e3):n}(e);const r=Math.max(0,...f(e).map(Math.abs));if("points"===t)return r;const o=e.replace(h,"").trim().toLowerCase();return r*(/\(/.test(e)?1/0:/%/.test(e)?a/100:/[a-z]/.test(o)?k.get(o)??96:1)}function w(t){const e=new Map;for(const[,a,r]of t.matchAll(c)){const t=r.slice(1,-1);if(e.has(a)||!("xmlns"===a?t===o:i.has(a)&&d(t)))return;e.set(a,t)}return e}function _(t){const e=[];let a=0,r=0,o=0,i=!1;const c=[];let[l,m]=[0,0],d=0,u=0,h=0,f=0,b=1,$=1,x=1;do{const k=0===a;s.lastIndex=a;const _=s.exec(t);if(!_)return!1;a=s.lastIndex;const[,M,j,z,O]=_;if(M){if(z||O||e.pop()!==j)return!1;c.pop();continue}const q=n.has(j)?w(z):void 0;if(!q||k!==("svg"===j))return!1;if(k){const t=q.has("xmlns")&&p(q.get("viewBox"));if(!t)return!1;[l,m]=t}const A="mask"===j||"clipPath"===j,C=g(q.get("transform")),E=A?Math.max(1,C):C*(c[c.length-1]??1);let N=0;const S=/^(?:line|poly\w+)$/.test(j)||"rect"===j&&!q.has("rx")&&!q.has("ry");for(const[t,e]of q){if(/^(?:maskC|clipPathU)/.test(t)&&"o"===e[0])return!1;if(!v.test(t)||k&&/^[whxy]/.test(t)||/G/.test(j))continue;const a=y(t,e,m);if(S&&"stroke-width"!==t){if(!(a<1/0))return!1}else{if(!(a*E<=300*l))return!1;"stroke-width"===t?b=Math.max(b,a):N=Math.max(N,a*E)}}if(!(E<1/0))return!1;$=Math.max($,E);const R=e.includes("clipPath"),U=R||e.includes("mask");if(R&&i)return!1;i=R,U&&(o++,d=Math.max(d,N),f+=N),u++,h+=N;for(const t of["mask","clip-path"]){if(q.has(t)&&(++r>8||U||A))return!1;q.has(t)&&(x=Math.max(x,E))}if(!O){if(e.push(j)>65)return!1;c.push(E)}}while(e.length);const k=b*$;return!(Math.max(d,k)*x>300*l)&&!(h+(f*r+(u+o*r)*k)*x>4e4*l)&&r*o<=256&&/^[ \t\r\n]*$/.test(t.slice(a))}const M=t=>"object"==typeof t&&null!==t&&!Array.isArray(t);function j(t){if(!M(t))return;const e=[];let a=0;for(const r of["track","fill","handle"]){const o=t[r];M(o)&&"string"==typeof o.svg&&(a+=o.svg.length,e.push([r,o,o.svg]))}if(a>32768||(new TextEncoder).encode(e.map(t=>t[2]).join("")).length>32768)return;const o={};for(const[t,a,n]of e){if(!_(n))continue;const e={svg:n};if("slider"===a.colour&&(e.colour="slider"),"track"===t)o.track="repeat"===a.fit?{...e,fit:"repeat"}:e;else if("fill"===t)o.fill=e;else{o.handle=e;for(const t of["width","height"]){const e=a[t];"number"==typeof e&&Number.isFinite(e)&&(o.handle[t]=Math.min(r.J.max,Math.max(r.J.min,e)))}}}return o.track||o.fill||o.handle?o:void 0}function z(t,e,a){if(!/^\s*<svg/.test(t))return"";const r=e?' preserveAspectRatio="none"':"",[,,n,i]=a?/\sviewBox\s*=\s*["']\s*([^"']*)/.exec(t)?.[1].split(/[\s,]+/)??[]:[],s=t.replace(/<svg((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)/,(t,s)=>{const l=s.replace(c,(t,r)=>/^(?:width|height|x|y)$/.test(r)||(e||void 0!==a)&&"preserveAspectRatio"===r?"":t),m=`<svg${i?` width="${n}" height="${i}"`:""}${r}${l}`;return i?`<svg xmlns="${o}" viewBox="0 0 ${i} ${n}"${r}><g transform="translate(0 ${n}) rotate(-90)">${m}`:m})+(i?"</g></svg>":"");try{return`data:image/svg+xml;charset=utf-8,${encodeURIComponent(s).replace(/['()]/g,t=>`%${t.charCodeAt(0).toString(16)}`)}`}catch{return""}}}};