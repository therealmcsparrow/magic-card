import { LitElement, html, css, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { HomeAssistant, SliderModuleConfig } from '../../types';
import { SLIDER_LOOK_EDITOR_TAG } from '../../contracts/look-editor';
import { notice } from '../../ui-kit';
import { editorSystem } from '../../css/editor-stack';
import { loadLookEditor, lookEditorLoaded } from '../look-editor-loader';
import { t } from '../i18n';

// The Look block of the slider editor: the look editor once its chunk is in, a skeleton while loading, Try again on failure.

interface Session {
  open: Set<string>;
  undo?: SliderModuleConfig;
  /** The config before and after the change that can be undone. Any other config (say a new entity) ends the Undo, so it cannot overwrite it. */
  before?: string;
  after?: string;
  /** `after` has come back: until then the host still draws with the old config, from then on that config is another change. */
  arrived?: boolean;
}

/** A config as text, the same for any order of its settings: merging a template can change the order. */
const print = (c: SliderModuleConfig): string =>
  JSON.stringify(c, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );

/** Starts the Undo with `snap`, or ends it. */
const setUndo = (s: Session, snap?: SliderModuleConfig): void => {
  s.undo = snap;
  s.before = snap && print(snap);
  s.after = undefined;
  s.arrived = false;
};

/** Ends the Undo when `c` is neither the config it was made for nor, while that is on its way, the one before. */
const checkUndo = (s: Session, c: SliderModuleConfig): void => {
  if (!s.undo || s.after === undefined) return;
  const now = print(c);
  if (now === s.after) s.arrived = true;
  else if (s.arrived || now !== s.before) setUndo(s);
};
const sessions = new Map<string, Session>();
const SESSION_CAP = 64;

const sessionOf = (key: string): Session => {
  let s = sessions.get(key);
  if (!s) {
    if (sessions.size >= SESSION_CAP) sessions.delete(sessions.keys().next().value as string);
    s = { open: new Set() };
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

  connectedCallback(): void {
    super.connectedCallback();
    if (this._look === 'loading') this._load();
  }

  private _load(focus = false): void {
    this._look = 'loading';
    void loadLookEditor().then((ok) => {
      this._look = ok ? 'ready' : 'failed';
    });
    if (focus) void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.skeleton')?.focus());
  }

  private get _session(): Session {
    return sessionOf(`${this.template ?? ''}|${this.config?.id ?? ''}`);
  }

  protected render(): TemplateResult {
    const c = this.config;
    let body: TemplateResult | typeof nothing = nothing;
    if (!c) return html``;
    if (this._look === 'ready' && customElements.get(SLIDER_LOOK_EDITOR_TAG)) {
      const s = this._session;
      checkUndo(s, c);
      body = html`<mc-slider-look-editor
        .config=${c}
        .hass=${this.hass}
        .template=${this.template}
        .entity=${this.entity}
        .open=${new Set(s.open)}
        .onToggle=${(name: string) => {
          if (s.open.has(name)) s.open.delete(name);
          else s.open.add(name);
          this.requestUpdate();
        }}
        .undo=${s.undo}
        .onUndoChange=${(snap: SliderModuleConfig | undefined) => {
          setUndo(s, snap);
          this.requestUpdate();
        }}
        .onChange=${(next: SliderModuleConfig) => {
          this.onChange?.(next);
          // after the call: on a linked card it adds the not_synced marks to `next`
          if (s.undo) s.after = print(next);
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
