import { LitElement, html, nothing, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { ButtonFeedback, ButtonModuleConfig, ButtonState, ButtonStateLook, DesignConfig, HomeAssistant } from '../../types';
import type { SyncContext } from '../../utils/sync-path';
import { renderColorField, renderIconField, renderNumberField, renderSelectField, renderTextField, renderToggleField } from '../../utils/form-utils';
import { entityOption } from '../entity-colour-field';
import { t } from '../i18n';
import './design-panel';

// The looks per state of a button, one state at a time, and what the button shows after a tap.

const STATES: readonly ButtonState[] = ['off', 'on', 'unavailable', 'pressed', 'busy', 'done', 'failed'];
const RESULTS: readonly ButtonState[] = ['busy', 'done', 'failed'];

function nameOf(s: ButtonState): string {
  switch (s) {
    case 'off':
      return t('card-editor.button-states.off');
    case 'on':
      return t('card-editor.button-states.on');
    case 'unavailable':
      return t('card-editor.button-states.unavailable');
    case 'pressed':
      return t('card-editor.button-states.pressed');
    case 'busy':
      return t('card-editor.button-states.busy');
    case 'done':
      return t('card-editor.button-states.done');
    default:
      return t('card-editor.button-states.failed');
  }
}

/** The object without empty values; undefined when nothing is left. */
function filled<T extends object>(o: T): T | undefined {
  const kept = Object.entries(o).filter(([, v]) => v !== undefined && v !== '');
  return kept.length ? (Object.fromEntries(kept) as T) : undefined;
}

export class ButtonStatesEditor extends LitElement {
  @property({ attribute: false }) config?: ButtonModuleConfig;
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ attribute: false }) entity?: string;
  @property({ attribute: false }) syncCtx?: SyncContext;
  @property({ attribute: false }) onChange?: (next: ButtonModuleConfig) => void;

  @state() private _state: ButtonState = 'on';
  /** Whether the section starts open; switching the results off must not close it under the focus. */
  private _feedbackOpen?: boolean;

  /** Drawn in the page of the editor, so its fields look like the ones around it. */
  protected createRenderRoot(): HTMLElement {
    return this;
  }

  private _write(patch: Partial<ButtonStateLook>): void {
    const c = this.config!;
    const s = this._state;
    this.onChange?.({ ...c, states: filled({ ...c.states, [s]: filled({ ...c.states?.[s], ...patch }) }) });
  }

  private _feedback(patch: Partial<ButtonFeedback>): void {
    const c = this.config!;
    this.onChange?.({ ...c, feedback: filled({ ...c.feedback, ...patch }) });
  }

  private _number(key: 'wait' | 'show', min: number, max: number): (v: number) => void {
    return (v) => this._feedback({ [key]: Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined });
  }

  protected render(): TemplateResult {
    const c = this.config;
    if (!c) return html``;
    const s = this._state;
    const look = c.states?.[s] ?? {};
    const f = c.feedback ?? {};
    const ctx = this.syncCtx;
    return html`
      <mc-ui-disclosure level="5" data-section="states" .heading=${t('card-editor.button-states.look-per-state')} .open=${false}>
        <div class="mc-tab-content">
          ${renderSelectField(
            t('card-editor.button-states.state'),
            s,
            STATES.map((value) => ({ value, label: c.states?.[value] ? t('card-editor.button-states.state-changed', { state: nameOf(value) }) : nameOf(value) })),
            (v) => (this._state = v as ButtonState),
            'states',
            ctx,
          )}
          ${RESULTS.includes(s) && !f.enabled ? html`<p class="help" data-role="results-off">${t('card-editor.button-states.results-are-off')}</p>` : nothing}
          ${c.button_style === 'icon-only'
            ? nothing
            : renderTextField(t('card-editor.button-states.text'), look.label, (label) => this._write({ label: label || undefined }), undefined, undefined, {
                help: t('card-editor.button-states.text-help'),
              })}
          ${renderIconField(t('card-editor.button-editor.icon'), look.icon, (icon) => this._write({ icon: icon || undefined }), this.hass)}
          ${renderColorField(t('card-editor.button-editor.icon-colour'), look.icon_color, (v) => this._write({ icon_color: v || undefined }), undefined, undefined, '', '', entityOption({ ...c, entity: this.entity } as ButtonModuleConfig, this.hass))}
          <mc-design-panel
            .design=${look.design ?? {}}
            .hass=${this.hass}
            .target=${'module'}
            .moduleEntity=${this.entity ?? ''}
            .moduleType=${'button'}
            .moduleVariant=${c.button_style ?? ''}
            .onChange=${(patch: Record<string, unknown>) => {
              // the mark is for the template link of the module itself, not for a setting
              this._write({ design: filled({ ...look.design, ...patch, _markNotSynced: undefined }) as DesignConfig | undefined });
            }}
          ></mc-design-panel>
          <div>
            <button type="button" class="btn btn-secondary btn-sm" data-role="reset-state" ?disabled=${!c.states?.[s]} @click=${() => this.onChange?.({ ...c, states: filled({ ...c.states, [s]: undefined }) })}>
              ${t('card-editor.button-states.reset-this-state')}
            </button>
          </div>
        </div>
      </mc-ui-disclosure>
      <mc-ui-disclosure level="5" data-section="feedback" .heading=${t('card-editor.button-states.after-a-tap')} .open=${(this._feedbackOpen ??= f.enabled === true)}>
        <div class="mc-tab-content">
          ${renderToggleField(
            t('card-editor.button-states.show-results'),
            f.enabled === true,
            (v) => this._feedback({ enabled: v || undefined }),
            'feedback',
            ctx,
            t('card-editor.button-states.show-results-help'),
          )}
          ${f.enabled
            ? html`<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: end;">
                ${renderNumberField(t('card-editor.button-states.wait'), f.wait, this._number('wait', 1, 60), { min: 1, max: 60, optional: true, placeholder: '10' })}
                ${renderNumberField(t('card-editor.button-states.show-for'), f.show, this._number('show', 0.5, 10), { min: 0.5, max: 10, step: 0.5, optional: true, placeholder: '2' })}
              </div>`
            : nothing}
        </div>
      </mc-ui-disclosure>
    `;
  }
}

if (!customElements.get('mc-button-states-editor')) customElements.define('mc-button-states-editor', ButtonStatesEditor);
