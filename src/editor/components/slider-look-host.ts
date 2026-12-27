import { LitElement, html, css, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { HomeAssistant, SliderModuleConfig } from '../../types';
import { SLIDER_LOOK_EDITOR_TAG } from '../../contracts/look-editor';
import { notice } from '../../ui-kit';
import { editorSystem } from '../../css/editor-stack';
import { loadLookEditor, lookEditorLoaded } from '../look-editor-loader';
import { t } from '../i18n';
import { cardStateOf } from '../custom/bridge';

// The Look block of the slider editor: the look editor once its chunk is in, a skeleton while loading, Try again on failure.

/** One change of the look editor that can be undone on its own. */
interface Step {
  /** The config before it. */
  snap: SliderModuleConfig;
  /** The config it made, as text; missing until the look editor has sent it. */
  after?: string;
}

interface Session {
  open: Set<string>;
  /** What Undo brings back, the latest change last. Any other config (say a new entity) ends them all, so no Undo can overwrite it. */
  steps: Step[];
  /** The config here and those sent after it, as text, in order. The host still draws with the first while the others are on their way. */
  way: string[];
  /** The last config sent, while it is on its way: a next change builds on it. */
  sent?: SliderModuleConfig;
}

const MAX_STEPS = 20;

/** A config as text, the same for any order of its settings: merging a template can change the order. */
const print = (c: SliderModuleConfig): string =>
  JSON.stringify(c, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );

const endUndo = (s: Session): void => {
  s.steps = [];
  s.way = [];
  s.sent = undefined;
};

/** Follows the configs that were sent, and ends the Undo on any other `c`. `opened`: what has not come back by now never will. */
const follow = (s: Session, c: SliderModuleConfig, opened: boolean): void => {
  if (!s.way.length) return;
  const now = print(c);
  if (opened) {
    while (s.steps.length && s.steps[s.steps.length - 1].after !== now) s.steps.pop();
    s.way = [now];
  }
  const at = s.way.indexOf(now);
  if (at < 0) return endUndo(s);
  s.way = s.way.slice(at);
  if (s.way.length === 1) s.sent = undefined;
};

/** The look editor sent `next`: a change of its own that `snap` can undo, the Undo of the last one, or an edit that ends the Undo. */
const track = (s: Session, here: SliderModuleConfig, next: SliderModuleConfig, send: () => void): void => {
  const top = s.steps[s.steps.length - 1];
  const made = !!top && top.after === undefined;
  const back = !made && top?.snap === next;
  const way = s.way.length ? s.way : [print(here)];
  send();
  // after sending: on a linked card that adds the not_synced marks to `next`
  const text = print(next);
  if (back) s.steps.pop();
  // any other edit is followed too, so the next one builds on it and not on the config from before a pick that is on its way
  else if (!made) s.steps = [];
  const last = s.steps[s.steps.length - 1];
  if (last) last.after = text;
  s.way = [...way, text];
  s.sent = next;
};

const sessions = new Map<string, Session>();
const SESSION_CAP = 64;

const sessionOf = (key: string): Session => {
  let s = sessions.get(key);
  if (!s) {
    if (sessions.size >= SESSION_CAP) sessions.delete(sessions.keys().next().value as string);
    s = { open: new Set(), steps: [], way: [] };
    sessions.set(key, s);
  }
  return s;
};

export class SliderLookHost extends LitElement {
  static styles = [
    editorSystem,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      .grp {
        display: grid;
        gap: 12px;
        min-width: 0;
      }
      .grp-h {
        margin: 0;
        font-size: 0.875rem;
        font-weight: 600;
      }
      .skeleton {
        display: grid;
        gap: 8px;
      }
      .skeleton .bar {
        height: 56px;
        border-radius: var(--mc-radius, 8px);
        background: var(--mc-surface-2);
      }
      .skeleton:focus {
        outline: none;
      }
    `,
  ];

  @property({ attribute: false }) config?: SliderModuleConfig;
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ attribute: false }) template?: string;
  /** The entity the slider controls (a source or template entity resolved by the module editor). */
  @property({ attribute: false }) entity?: string;
  @property({ attribute: false }) onChange?: (next: SliderModuleConfig) => void;

  @state() private _look: 'loading' | 'ready' | 'failed' = lookEditorLoaded() ? 'ready' : 'loading';

  /** The session drawn last; none after the editor opened. */
  private _shown?: string;

  connectedCallback(): void {
    super.connectedCallback();
    this._shown = undefined;
    if (this._look === 'loading') this._load();
  }

  private _load(focus = false): void {
    this._look = 'loading';
    void loadLookEditor().then((ok) => {
      this._look = ok ? 'ready' : 'failed';
    });
    if (focus) void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.skeleton')?.focus());
  }

  /**
   * This slider in the linked template, when the card merges the two: not inside a layout (it has no `template` here),
   * nor in a column whose whole module list is the card's own.
   */
  private _templateModule(): SliderModuleConfig | undefined {
    const id = this.config?.id;
    const card = this.template && id ? cardStateOf(this) : undefined;
    const own = card?.getConfig().rows?.some((r) => r.columns?.some((c) => c.not_synced?.includes('modules') && c.modules?.some((m) => m.id === id)));
    if (own) return undefined;
    for (const row of card?.getState().templateConfig?.rows ?? [])
      for (const col of row.columns ?? [])
        for (const m of col.modules ?? []) if (m.id === id && m.type === 'slider') return m as SliderModuleConfig;
    return undefined;
  }

  protected render(): TemplateResult {
    const c = this.config;
    let body: TemplateResult | typeof nothing = nothing;
    if (!c) return html``;
    if (this._look === 'ready' && customElements.get(SLIDER_LOOK_EDITOR_TAG)) {
      const key = `${this.template ?? ''}|${c.id ?? ''}`;
      const s = sessionOf(key);
      follow(s, c, key !== this._shown);
      this._shown = key;
      body = html`<mc-slider-look-editor
        .config=${s.sent ?? c}
        .hass=${this.hass}
        .template=${this.template}
        .templateModule=${this._templateModule()}
        .entity=${this.entity}
        .open=${new Set(s.open)}
        .onToggle=${(name: string) => {
          if (s.open.has(name)) s.open.delete(name);
          else s.open.add(name);
          this.requestUpdate();
        }}
        .undo=${s.steps[s.steps.length - 1]?.snap}
        .onUndoChange=${(snap: SliderModuleConfig | undefined) => {
          // the look editor can be a change behind when two follow each other at once; the end of an Undo shows in onChange
          if (snap) s.steps = [...s.steps, { snap: s.sent ?? snap }].slice(-MAX_STEPS);
        }}
        .onChange=${(next: SliderModuleConfig) => {
          track(s, c, next, () => this.onChange?.(next));
          this.requestUpdate();
        }}
      ></mc-slider-look-editor>`;
    } else if (this._look === 'failed') {
      body = notice({ tone: 'warn', text: t("card-editor.slider-look-host.couldn-t-load-the-slider-looks"), action: { label: t('card-editor.slider-look-host.try-again'), onClick: () => this._load(true) } });
    } else if (this._look === 'loading') {
      body = html`<div class="skeleton" role="status" aria-busy="true" tabindex="-1">
        <span>${t('card-editor.slider-look-host.loading-slider-looks')}</span>
        <div class="bar"></div>
      </div>`;
    }
    // chunk in but the element not defined (a stub build): nothing to show, the General fields are all there is
    return html`<section class="grp" aria-labelledby="look-h">
      <h4 class="grp-h" id="look-h">${t('card-editor.slider-look-host.look')}</h4>
      ${body}
    </section>`;
  }
}

// guarded: a second copy of the bundle (or a hot reload) must not throw on a double define
if (!customElements.get('mc-slider-look-host')) customElements.define('mc-slider-look-host', SliderLookHost);
