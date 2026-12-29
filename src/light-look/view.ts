import { html, nothing, type TemplateResult } from 'lit';
import type { LIGHT_TEXTS } from '../contracts/light-look';
import type { HassEntity, HomeAssistant, LightModuleConfig } from '../types';
import {
  lightBrightnessPct,
  lightKelvin,
  lightKelvinRange,
  lightSupportsBrightness,
  lightSupportsColor,
  lightSupportsColorTemp,
  runServiceCall,
  toggleCall,
} from '../utils/entity-control';
import { entityStateColor } from '../utils/entity-color';
import { renderIcon } from '../icons/render-icon';
import { entityDisplayName, formatFixed } from '../utils/entity-value';
import { controlKey, pendingValue, setPendingValue } from '../utils/pending-value';
import { renderTrack, stopControlEvent } from '../utils/slider-track';
import { selectValue } from '../utils/select-value';
import { askForRelativeTime } from '../utils/relative-time';
import { currentRenderContext } from '../services/render-context';
import { supportsEffect } from '../modules/controls/light-effect';
import { lightHex } from '../modules/controls/light-view';
import { t } from './i18n';

type Tab = 'brightness' | 'temperature' | 'colour' | 'effect';

const TAB_ICONS: Record<Tab, string> = { brightness: 'mdi:brightness-6', temperature: 'mdi:thermometer', colour: 'mdi:palette', effect: 'mdi:creation' };

const tabName = (tab: Tab): string =>
  ({
    brightness: t('light-look.view.brightness'),
    temperature: t('light-look.view.temperature'),
    colour: t('light-look.view.colour'),
    effect: t('light-look.view.effect'),
  })[tab];

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Events of a control stay in it: the card's actions must not also run. */
const own = (fn: () => void) => (e: Event) => {
  e.stopPropagation();
  fn();
};

function effectLabel(hass: HomeAssistant | undefined, stateObj: HassEntity, effect: string): string {
  try {
    return hass?.formatEntityAttributeValue?.(stateObj, 'effect', effect) || effect;
  } catch {
    return effect;
  }
}

/** A light drawn per its `light_options`, with the class names of the normal look (the parts are drawn on them). */
export function lightLook(c: LightModuleConfig, hass?: HomeAssistant): TemplateResult {
  const o = c.light_options ?? {};
  const stateObj = c.entity && hass ? hass.states[c.entity] : undefined;
  const ctx = currentRenderContext();
  const update = () => ctx?.requestUpdate();
  const live = !!stateObj && !!hass && stateObj.state !== 'unavailable' && stateObj.state !== 'unknown';
  const off = !live;
  const isOn = stateObj?.state === 'on';
  const name = stateObj ? entityDisplayName(hass, stateObj) : c.entity || '';
  const send = (data: Record<string, unknown>, service = 'turn_on') => runServiceCall(hass!, { domain: 'light', service, data: { entity_id: c.entity, ...data } });

  const pending = (kind: string, current: number | undefined) => {
    const key = controlKey(c.entity, kind, 'light');
    return { key, value: stateObj ? pendingValue(key, current) ?? current : undefined };
  };
  const ownBrightness = stateObj ? lightBrightnessPct(stateObj) : undefined;
  const bright = pending('brightness', ownBrightness);
  const ownKelvin = stateObj && isOn ? lightKelvin(stateObj) : undefined;
  const temp = pending('color_temp_kelvin', ownKelvin);
  const range = stateObj ? lightKelvinRange(stateObj) : { min: 2000, max: 6500 };
  const hs = stateObj?.attributes?.hs_color as number[] | undefined;
  const hue = pending('hue', hs?.[0]);
  const saturation = pending('saturation', hs?.[1]);
  const rgb = isOn ? (stateObj!.attributes.rgb_color as number[] | undefined) : undefined;
  const lightColour = o.light_color && Array.isArray(rgb) ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})` : undefined;
  const supportsColour = !stateObj || lightSupportsColor(stateObj);
  const supportsTemp = !stateObj || lightSupportsColorTemp(stateObj);

  const showBrightness = c.show_brightness !== false && (!stateObj || lightSupportsBrightness(stateObj));
  const showTemp = !!c.show_color_temp && supportsTemp;
  const showColour = !!c.show_color && supportsColour;
  const swatches = (o.swatches ?? []).filter((s) => (typeof s === 'number' ? supportsTemp : supportsColour));
  let effects = c.show_effect && stateObj && supportsEffect(stateObj) ? (stateObj.attributes.effect_list as unknown[]).map(String) : [];
  if (o.effects?.length) effects = o.effects.filter((ef) => effects.includes(ef));
  const effect = stateObj?.attributes?.effect as string | undefined;
  const value = (text: string) => (o.show_values === false ? nothing : html`<span class="mc-light-value">${text}</span>`);
  const icon = (mdi: string) => (o.show_icons === false ? nothing : html`<ha-icon .icon=${mdi}></ha-icon>`);

  const text = (kind: (typeof LIGHT_TEXTS)[number] | undefined): unknown => {
    switch (kind) {
      case 'none':
        return undefined;
      case 'name':
        return name;
      case 'brightness':
        return isOn && showBrightnessFigure ? `${formatFixed(hass, bright.value ?? 0, 0)}%` : '';
      case 'last_changed':
      case 'last_updated': {
        const at = stateObj?.[kind as 'last_changed' | 'last_updated'];
        if (!at) return '';
        askForRelativeTime();
        return customElements.get('ha-relative-time') ? html`<ha-relative-time .hass=${hass} .datetime=${at}></ha-relative-time>` : '';
      }
      default:
        return stateObj ? hass?.formatEntityState?.(stateObj) ?? stateObj.state : 'Off';
    }
  };
  const showBrightnessFigure = !!stateObj && lightSupportsBrightness(stateObj);
  const primary = text(o.primary ?? 'name');
  const secondary = text(o.secondary ?? (isOn && showBrightnessFigure ? 'brightness' : 'state'));

  const brightnessRow = () => html`
    <div class="mc-light-control mc-light-brightness">
      ${icon(TAB_ICONS.brightness)}
      ${renderTrack({
        value: bright.value ?? 0,
        min: 0,
        max: 100,
        step: 1,
        disabled: off,
        label: t('light-look.view.name-brightness', { name }),
        valueText: `${bright.value ?? 0}%`,
        style: `--mc-slider-color: ${lightColour ?? 'var(--state-light-active-color, #fdd835)'};`,
        onCommit: (v) => {
          if (off) return;
          setPendingValue(bright.key, v, ownBrightness, (sent) => (sent <= 0 ? send({}, 'turn_off') : send({ brightness_pct: Math.round(sent) })), update, 300);
        },
      })}
      ${value(`${bright.value ?? 0}%`)}
    </div>
  `;

  const tempRow = () => {
    const figure = temp.value !== undefined ? `${formatFixed(hass, temp.value, 0)} K` : '';
    return html`
      <div class="mc-light-control mc-light-color-temp ${o.temperature_track ? 'mc-light-track-temperature' : ''}">
        ${icon(TAB_ICONS.temperature)}
        ${renderTrack({
          value: temp.value,
          min: range.min,
          max: range.max,
          step: 50,
          disabled: off,
          label: t('light-look.view.name-temperature', { name }),
          valueText: figure || undefined,
          style: '--mc-slider-color: var(--mc-light-color-temp);',
          onCommit: (v) => {
            if (off) return;
            setPendingValue(temp.key, v, ownKelvin, (sent) => send({ color_temp_kelvin: Math.round(sent) }), update, 300);
          },
        })}
        ${value(figure)}
      </div>
    `;
  };

  const hsRow = (kind: 'hue' | 'saturation') => {
    const isHue = kind === 'hue';
    const at = isHue ? hue : saturation;
    const figure = at.value === undefined ? '' : isHue ? `${Math.round(at.value)}°` : `${Math.round(at.value)}%`;
    return html`
      <div class="mc-light-control mc-light-color mc-light-${kind}" style="--mc-light-hue: ${Math.round(hue.value ?? 0)};">
        ${icon(isHue ? TAB_ICONS.colour : 'mdi:invert-colors')}
        ${renderTrack({
          value: at.value,
          min: 0,
          max: isHue ? 360 : 100,
          step: 1,
          disabled: off,
          label: isHue ? t('light-look.view.name-hue', { name }) : t('light-look.view.name-saturation', { name }),
          valueText: figure || undefined,
          onCommit: (v) => {
            if (off) return;
            setPendingValue(at.key, v, isHue ? hs?.[0] : hs?.[1], (sent) => send({
              hs_color: isHue ? [Math.round(sent), Math.round(saturation.value || 100)] : [Math.round(hue.value ?? 0), Math.round(sent)],
            }), update, 300);
          },
        })}
        ${value(figure)}
      </div>
    `;
  };

  const pickerRow = () => html`
    <div class="mc-light-control mc-light-color">
      ${icon(TAB_ICONS.colour)}
      <input
        type="color"
        class="mc-light-color-input"
        aria-label=${t('light-look.view.name-colour', { name })}
        .value=${lightHex(stateObj)}
        ?disabled=${off}
        @change=${(e: Event) => {
          e.stopPropagation();
          if (!off) send({ rgb_color: rgbOf((e.target as HTMLInputElement).value) });
        }}
        @click=${stopControlEvent}
        @pointerdown=${stopControlEvent}
        @pointerup=${stopControlEvent}
        @keydown=${stopControlEvent}
      />
    </div>
  `;

  const swatchRow = () => html`
    <div class="mc-light-swatches">
      ${swatches.map((s) => {
        const kelvin = typeof s === 'number' ? Math.max(range.min, Math.min(range.max, s)) : undefined;
        const shown = typeof s === 'number' ? `${kelvin} K` : s;
        const fill = typeof s === 'number' ? (kelvin! < 3300 ? '#ffb45a' : kelvin! < 5000 ? '#ffe4c4' : '#dbe8ff') : s;
        return html`<button
          type="button"
          class="mc-light-swatch"
          style="background: ${fill};"
          aria-label=${t('light-look.view.name-swatch', { name, value: shown })}
          title=${shown}
          ?disabled=${off}
          @click=${own(() => {
            if (!off) send(typeof s === 'number' ? { color_temp_kelvin: kelvin } : { rgb_color: rgbOf(s) });
          })}
          @pointerdown=${stopControlEvent}
          @pointerup=${stopControlEvent}
          @keydown=${stopControlEvent}
        ></button>`;
      })}
    </div>
  `;

  const colourRows = () => {
    const kind = o.color_control ?? 'picker';
    return html`
      ${!showColour ? nothing : kind === 'picker' ? pickerRow() : html`${kind !== 'saturation' ? hsRow('hue') : nothing}${kind !== 'hue' ? hsRow('saturation') : nothing}`}
      ${swatches.length ? swatchRow() : nothing}
    `;
  };

  const effectRow = () => html`
    <div class="mc-light-control mc-light-effect">
      ${icon(TAB_ICONS.effect)}
      <select
        class="mc-light-effect-select"
        aria-label=${t('light-look.view.name-effect', { name })}
        ?disabled=${off}
        @change=${(e: Event) => {
          e.stopPropagation();
          const chosen = (e.target as HTMLSelectElement).value;
          if (!off && effects.includes(chosen)) send({ effect: chosen });
        }}
        @click=${stopControlEvent}
        @pointerdown=${stopControlEvent}
        @pointerup=${stopControlEvent}
        @keydown=${stopControlEvent}
      >
        ${!effect || !effects.includes(effect) ? html`<option value="" selected disabled hidden>${t('light-look.view.effect')}</option>` : nothing}
        ${effects.map((ef) => html`<option value=${ef} ?selected=${ef === effect}>${effectLabel(hass, stateObj!, ef)}</option>`)}
        ${selectValue(effect && effects.includes(effect) ? effect : '')}
      </select>
    </div>
  `;

  const rows: [Tab, () => TemplateResult][] = [];
  const inline = o.controls === 'inline';
  if (showBrightness && !inline) rows.push(['brightness', brightnessRow]);
  if (showTemp) rows.push(['temperature', tempRow]);
  if (showColour || swatches.length) rows.push(['colour', colourRows]);
  if (effects.length) rows.push(['effect', effectRow]);

  const hidden = !!o.collapse_off && stateObj?.state === 'off';
  const tabs = o.controls === 'tabs' && rows.length > 1;
  const chosen = tabs ? ctx?.uiState?.<Tab>(`light-tab:${c.entity}`) : undefined;
  const open = rows.find(([tab]) => tab === chosen?.get())?.[0] ?? rows[0]?.[0];

  const classes = [
    'mc-module mc-light mc-light--look',
    c.compact ? 'mc-light--compact' : '',
    o.layout === 'vertical' ? 'mc-light--vertical' : '',
    o.slider_style === 'thick' ? 'mc-light--thick' : '',
    o.slider_height ? 'mc-light--sized' : '',
  ].filter(Boolean).join(' ');

  return html`
    <div class=${classes} style=${o.slider_height ? `--mc-light-slider-height:${o.slider_height}px;` : ''}>
      <div class="mc-light-header">
        <button
          type="button"
          class="mc-light-toggle ${o.icon_shape && o.icon_shape !== 'none' ? `mc-light-toggle--${o.icon_shape}` : ''}"
          style="color: ${lightColour ?? `var(--mc-design-color, ${(stateObj && entityStateColor(stateObj)) || 'var(--state-icon-color, #9e9e9e)'})`};"
          aria-label=${t('light-look.view.name-toggle', { name })}
          aria-pressed=${isOn ? 'true' : 'false'}
          ?disabled=${off}
          @click=${own(() => {
            if (!off && c.entity) runServiceCall(hass!, toggleCall(hass, c.entity));
          })}
          @pointerdown=${stopControlEvent}
          @pointerup=${stopControlEvent}
          @keydown=${stopControlEvent}
        >${renderIcon({
          icon: c.icon && c.icon !== 'svg' ? c.icon : 'mdi:lightbulb',
          entity: c.entity,
          hass,
          useEntityIcon: !c.icon || c.icon === 'svg',
          className: 'mc-anim-icon',
          part: 'icon',
          fx: c.icon_fx,
          iconOn: c.icon_on,
          iconOff: c.icon_off,
          svg: c.svg,
        })}</button>
        ${c.compact
          ? primary === undefined ? nothing : html`<span class="mc-light-name--compact" data-mc-part="name">${primary}</span>`
          : html`<div class="mc-light-info">
              ${primary === undefined ? nothing : html`<div class="mc-light-name" data-mc-part="name">${primary}</div>`}
              ${secondary === undefined ? nothing : html`<div class="mc-light-secondary" data-mc-part="state">${secondary}</div>`}
            </div>`}
        ${inline && showBrightness && !hidden ? brightnessRow() : nothing}
        ${o.power
          ? html`<button
              type="button"
              class="mc-light-power"
              aria-label=${t('light-look.view.name-power', { name })}
              aria-pressed=${isOn ? 'true' : 'false'}
              ?disabled=${off}
              @click=${own(() => {
                if (!off) send({}, isOn ? 'turn_off' : 'turn_on');
              })}
              @pointerdown=${stopControlEvent}
              @pointerup=${stopControlEvent}
              @keydown=${stopControlEvent}
            ><ha-icon .icon=${'mdi:power'}></ha-icon></button>`
          : nothing}
      </div>
      ${tabs && !hidden
        ? html`<div class="mc-light-tabs" role="group" aria-label=${t('light-look.view.controls')}>
            ${rows.map(([tab]) => html`<button
              type="button"
              class="mc-light-tab"
              aria-label=${tabName(tab)}
              title=${tabName(tab)}
              aria-pressed=${tab === open ? 'true' : 'false'}
              @click=${own(() => {
                chosen?.set(tab);
                update();
              })}
              @pointerdown=${stopControlEvent}
              @pointerup=${stopControlEvent}
              @keydown=${stopControlEvent}
            ><ha-icon .icon=${TAB_ICONS[tab]}></ha-icon></button>`)}
          </div>`
        : nothing}
      ${hidden ? nothing : rows.filter(([tab]) => !tabs || tab === open).map(([, row]) => row())}
    </div>
  `;
}
