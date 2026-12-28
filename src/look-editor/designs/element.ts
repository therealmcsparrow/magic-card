import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { DESIGN_LOOK_EDITOR_TAG, LOOK_UNDO_TOAST_MS, type DesignLookEditorElement } from '../../contracts/look-editor';
import { BUTTON_VALUE_KEYS, GAUGE_VALUE_KEYS, type SavedDesign } from '../../contracts/mcu-library';
import { editorSystem } from '../../css/editor-stack';
import { OWN_DESIGN } from '../../services/template-merge';
import type { ButtonModuleConfig, GaugeModuleConfig, HomeAssistant } from '../../types';
import { field } from '../../ui-kit/templates/field';
import { t } from '../i18n';
import { mySlidersStyles } from '../slider/my-sliders';
import { LibraryError, saveDesign } from './library';
import { MyDesigns } from './my-designs';
import { NAME_MAX_CHARS, applySavedDesign, toSavedDesign } from './saved';

// <mc-design-look-editor>: the saved designs for a button or gauge on a card, and saving the look of that module as one.

type Config = ButtonModuleConfig | GaugeModuleConfig;

/** A config as text, the same for any order of its settings. */
const print = (c: unknown): string =>
  JSON.stringify(c, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );

/** On a linked card the whole look is the card's own now: the template must not fill in what the design leaves out. The icon stayed as it was. */
function ownLook(c: Config): Config {
  const keys = (c.type === 'gauge' ? GAUGE_VALUE_KEYS : BUTTON_VALUE_KEYS).filter((k) => k !== 'icon' && k !== 'design');
  return { ...c, not_synced: [...new Set([...((c.not_synced ?? []) as string[]), ...keys, OWN_DESIGN])] };
}

function problemText(e: unknown): string {
  switch (e instanceof LibraryError ? e.problem : undefined) {
    case 'full':
      return t('look-editor.designs.library-full');
    case 'invalid':
      return t('look-editor.designs.not-accepted');
    case 'readonly':
      return t('look-editor.designs.only-an-administrator');
    case 'unsupported':
      return t('look-editor.designs.needs-newer-utils');
    default:
      return t('look-editor.designs.could-not-save');
  }
}

export class DesignLookEditor extends LitElement implements DesignLookEditorElement {
  static styles = [
    editorSystem,
    mySlidersStyles,
    css`
      :host {
        display: block;
        min-inline-size: 0;
      }
      .look {
        display: grid;
        gap: 12px;
        min-inline-size: 0;
      }
      .save {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .save input {
        flex: 1 1 10em;
        inline-size: auto;
        min-inline-size: 0;
      }
    `,
  ];

  @property({ attribute: false }) config: Config = { type: 'button' } as Config;
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ attribute: false }) template?: string;
  @property({ attribute: false }) undo?: Config;
  @property({ attribute: false }) onUndoChange?: (snapshot: Config | undefined) => void;
  @property({ attribute: false }) onChange?: (next: Config) => void;

  @state() private _name = '';
  @state() private _error = '';
  @state() private _saving = false;
  private _mine?: MyDesigns;
  /** Undo was used and its button is gone: the focus goes to the next control. */
  private _undone = false;

  protected willUpdate(): void {
    // the list belongs to one kind of module, which the first config tells
    this._mine ??= new MyDesigns(this, this.config.type === 'gauge' ? 'gauge' : 'button', (d) => this._apply(d));
  }

  protected updated(changed: PropertyValues): void {
    if (!this._undone || !changed.has('undo')) return;
    this._undone = false;
    this.renderRoot.querySelector<HTMLElement>('[data-role=undo], .mine [tabindex="0"], #ds-name')?.focus();
  }

  private _toast(text: string, undoable = false): void {
    const el = this.renderRoot.querySelector('mc-ui-toast') as (HTMLElement & { show?: (o: unknown) => void }) | null;
    el?.show?.({ text, action: undoable ? { id: 'undo', label: t('look-editor.mc-slider-look-editor.undo') } : undefined, duration: LOOK_UNDO_TOAST_MS });
  }

  private _apply(design: SavedDesign): void {
    const prev = this.config;
    const next = this.template ? ownLook(applySavedDesign(prev, design)) : applySavedDesign(prev, design);
    const { name } = design;
    if (print(prev) === print(next)) return this._toast(t('look-editor.my-sliders.name-is-already-applied', { name }));
    this.onUndoChange?.(prev);
    this.onChange?.(next);
    this._toast(t('look-editor.my-sliders.name-applied', { name }), true);
  }

  private _undo(): void {
    const snap = this.undo;
    if (!snap) return;
    this._undone = true;
    this.onUndoChange?.(undefined);
    this.onChange?.(snap);
    this._toast(t('look-editor.mc-slider-look-editor.look-change-undone'));
  }

  private async _save(e: Event): Promise<void> {
    e.preventDefault();
    if (this._saving) return;
    const name = this._name.trim();
    this._error = !name ? t('look-editor.designs.type-a-name') : this._mine?.has(name) ? t('look-editor.designs.name-is-taken', { name }) : '';
    if (this._error) {
      this.renderRoot.querySelector<HTMLElement>('#ds-name')?.focus();
      return;
    }
    const dropped: string[] = [];
    this._saving = true;
    try {
      await saveDesign(this.hass, toSavedDesign(this.config.type === 'gauge' ? 'gauge' : 'button', this.config, name, dropped));
      this._name = '';
      this._mine?.load();
      this._toast(dropped.length ? t('look-editor.designs.name-saved-partly', { name }) : t('look-editor.designs.name-saved', { name }));
    } catch (err) {
      this._error = problemText(err);
    } finally {
      this._saving = false;
    }
  }

  private _form(): TemplateResult {
    return html`<form @submit=${(e: Event) => void this._save(e)}>
      ${field({
        id: 'ds-name',
        label: t('look-editor.designs.save-this-look'),
        help: t('look-editor.designs.save-help'),
        error: this._error || undefined,
        control: html`<div class="save">
          <input
            id="ds-name"
            class="input"
            type="text"
            dir="auto"
            autocomplete="off"
            maxlength=${NAME_MAX_CHARS}
            placeholder=${t('look-editor.designs.name')}
            aria-invalid=${this._error ? 'true' : nothing}
            aria-describedby=${this._error ? 'ds-name-error' : 'ds-name-help'}
            .value=${this._name}
            @input=${(e: Event) => {
              this._name = (e.target as HTMLInputElement).value;
              this._error = '';
            }}
          />
          <button type="submit" class="btn btn-secondary" data-role="save" aria-disabled=${this._saving ? 'true' : nothing}>${t('look-editor.designs.save')}</button>
        </div>`,
      })}
    </form>`;
  }

  protected render(): TemplateResult {
    const admin = (this.hass as { user?: { is_admin?: boolean } } | undefined)?.user?.is_admin !== false;
    const here = this._mine?.available;
    return html`<div class="look">
      ${this.undo
        ? html`<div><button type="button" class="btn btn-secondary btn-sm" data-role="undo" @click=${() => this._undo()}>${t('look-editor.mc-slider-look-editor.undo-look-change')}</button></div>`
        : nothing}
      ${this._mine?.render()} ${here && admin ? this._form() : nothing}
      ${here ? nothing : html`<p class="help" data-role="no-library">${t('look-editor.designs.with-magic-card-utils')}</p>`}
      <mc-ui-toast
        .offset=${88}
        .dismissLabel=${t('look-editor.mc-slider-look-editor.close')}
        @mc-toast-action=${(e: CustomEvent<{ id: string }>) => e.detail.id === 'undo' && this._undo()}
      ></mc-ui-toast>
    </div>`;
  }
}

/** Guarded define: called from install(), never at evaluation. */
export function defineDesignLookEditor(): void {
  if (!customElements.get(DESIGN_LOOK_EDITOR_TAG)) customElements.define(DESIGN_LOOK_EDITOR_TAG, DesignLookEditor);
}
