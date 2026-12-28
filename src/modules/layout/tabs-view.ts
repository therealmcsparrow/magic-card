import { html, nothing, TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import type { ModuleView } from '../../contracts/lazy-module';
import { hasIconFx, renderIcon } from '../../icons/render-icon';
import { CardModule, DesignConfig, HomeAssistant, TabsModuleConfig } from '../../types';
import { layoutChildren, renderEmptySlot } from '../render-module';
import { currentRenderContext } from '../../services/render-context';
import { t } from '../i18n';
import { displayText } from '../../utils/display-text';
import { tabTypeStyle } from '../../utils/css-utils';
import { moduleEntityId } from '../../utils/entity-color';
import { tabAnims, tabIconFx } from './tabs-anim';
import { tabLook } from './tabs-look';
import { MAX_DISABLED_TABS, resolveTabsDesign } from './tabs-resolve';

// What the tab bar gives the buttons when the design sets none of these (the buttons inherit them from the bar).
const TYPE_DEFAULTS = 'font-size: var(--mc-font-size-sm); font-weight: normal; text-transform: none; letter-spacing: normal; text-align: center';

export class TabsView implements ModuleView {
  renderPreview(config: CardModule, hass?: HomeAssistant): TemplateResult {
    const c = config as TabsModuleConfig;
    const ctx = currentRenderContext();
    const tabs = c.tabs || [];
    // the tabs shown, by their index in `tabs`: a hidden tab is left out on the dashboard (the studio
    // shows it dimmed); active_tab and the stored tab keep counting every tab, like the editor
    const shown = tabs.flatMap((t, i) => (ctx?.editMode || !t?.hidden ? [i] : []));
    // the design with the matching rules applied; positions in tab_disabled_tabs count every tab, like active_tab
    const design = resolveTabsDesign(c.design, hass, c.entity);
    const off = new Set<number>(Array.isArray(design?.tab_disabled_tabs) ? design.tab_disabled_tabs.slice(0, MAX_DISABLED_TABS).filter((n): n is number => Number.isInteger(n)) : []);
    const enabled = shown.filter((i) => !off.has(i));
    // Per card and per module (keyed by its path), so two cards or two tabs modules never share it.
    const state = ctx?.uiState?.<number>('active-tab');
    // Studio canvas: the tab that holds the selected child is shown. A hidden or missing tab: the first shown.
    const want = Math.trunc(Number(ctx?.selectedChild?.()?.slot ?? state?.get() ?? c.active_tab ?? 0));
    // the studio's selected tab stays, so a disabled tab's content can still be edited
    const picked = ctx?.selectedChild?.()?.slot !== undefined;
    const activeIdx = shown.includes(want) && (picked || ctx?.editMode || !off.has(want) || !enabled.length) ? want : enabled[0] ?? shown[0] ?? 0;
    // every tab hidden: no content either
    const activeTab = shown.length ? tabs[activeIdx] : undefined;

    const laid = activeTab?.modules?.length ? layoutChildren(activeTab.modules, hass, activeIdx) : undefined;

    // counts the switches, so the animation name alternates on every one
    const flips = ctx?.uiState?.<number>('tab-flips');
    const select = (i: number) => (e: Event) => {
      e.stopPropagation();
      if (!state || !ctx || i === activeIdx || (off.has(i) && !ctx.editMode)) return;
      state.set(i);
      flips?.set((flips.get() ?? 0) + 1);
      ctx.requestUpdate();
    };
    // Switching a tab is not a tap on the tabs module itself (its own actions stay on the wrapper).
    const stop = (e: Event) => e.stopPropagation();
    const onKeydown = (e: KeyboardEvent) => {
      e.stopPropagation();
      // disabled tabs are skipped
      const n = enabled.length;
      const at = enabled.indexOf(activeIdx);
      const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: n - 1 }[e.key];
      if (next === undefined || !n) return;
      e.preventDefault();
      const target = enabled[(next + n) % n];
      select(target)(e);
      const header = (e.currentTarget as HTMLElement).parentElement;
      queueMicrotask(() => header?.querySelectorAll<HTMLElement>('[role="tab"]')[shown.indexOf(target)]?.focus());
    };

    const look = tabLook(design, flips?.get() ?? 0, c.tab_style, hass?.states[moduleEntityId(c) ?? '']);
    // animations of the tabs (undefined until the animation chunk is ready); the hover list rides on the tab bar element only, so the panels and nested tabs never inherit it
    const anims = tabAnims(design, hass, c.entity);
    const vars = look.vars;
    const typeStyle = tabTypeStyle(design);
    const tokens = [...look.tokens, ...(typeStyle || tabTypeStyle(design?.hover as Partial<DesignConfig>) ? ['type'] : []), ...(anims?.on ? ['tab-anim', ...(anims.hover?.tokens ?? [])] : [])];
    const barStyle = [tokens.includes('type') && TYPE_DEFAULTS, typeStyle, ...Object.entries(anims?.hover?.vars ?? {}).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join('; ');
    const header = html`
        <div class="mc-tabs-header" role="tablist" style=${barStyle || nothing}>
          ${shown.map((i) => {
            const tab = tabs[i];
            const active = i === activeIdx;
            const a = anims && (off.has(i) ? anims.disabled : active ? anims.active : anims.base);
            const ref = [active ? tab?.active_icon : undefined, tab?.icon].find((v): v is string => typeof v === 'string' && v !== '');
            const fx = tabIconFx(c.icon_fx, design, active, off.has(i));
            const text = displayText(tab?.label, c.entity);
            return html`
              <button type="button" role="tab" class="mc-tab-button ${i === activeIdx ? 'active' : ''}" data-mc-hidden=${tab?.hidden ? '' : nothing}
                data-mc-anim=${a?.targets ?? nothing} style=${a ? a.style : nothing}
                aria-selected=${i === activeIdx ? 'true' : 'false'}
                aria-disabled=${off.has(i) ? 'true' : nothing}
                tabindex=${i === activeIdx && !off.has(i) ? 0 : -1}
                @click=${select(i)} @pointerdown=${stop} @pointerup=${stop} @keydown=${onKeydown}>
                ${ref
                  ? hasIconFx(fx) || anims?.icon || ref.startsWith('mcu:')
                    ? renderIcon({ icon: ref, hass, fx, svg: c.svg, className: anims?.icon ? 'mc-anim-icon' : undefined })
                    : html`<ha-icon icon=${ref}></ha-icon>`
                  : nothing}
                ${anims?.label ? html`<span data-mc-part="name">${text}</span>` : text}
              </button>
            `;
          })}
        </div>`;
    const panel = html`
        <div class="mc-tabs-content" role="tabpanel" data-mc-layers=${laid?.layered ? '' : nothing}>
          ${laid ? laid.content : renderEmptySlot(t('modules-extra.tabs-view.empty-tab'))}
        </div>`;
    // a bottom bar comes after the panel, so the focus order follows the visual order
    return html`
      <div class="mc-module mc-tabs" data-style=${c.tab_style || 'default'} data-mc-tab=${tokens.length ? tokens.join(' ') : nothing}
        style=${tokens.length ? styleMap(vars) : nothing}>${tokens.includes('bottom') ? html`${panel}${header}` : html`${header}${panel}`}
      </div>
    `;
  }
}
