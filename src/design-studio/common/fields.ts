import type { SavedDesignModule } from '../../contracts/mcu-library';
import { html, nothing, type TemplateResult } from 'lit';
import type { DesignConfig as ModuleDesign } from '../../types';
import { t as look } from '../../look-editor/i18n';
import { field } from '../../ui-kit/templates/field';
import { shownValue } from '../../ui-kit/templates/shown-value';
import { t } from '../i18n';
import { isContinuous, type Bag, type DesignConfig, type StudioHost } from '../plugin';

// Fields and sections that the parts for the button and the gauge share.

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const resetLabel = (label: string): string => look('look-editor.mc-slider-look-editor.reset-label', { label: label.toLowerCase() });

export function colourField(o: { id: string; label: string; value: string | undefined; entityColour?: string; plain?: boolean; write: (v: string | undefined) => void }): TemplateResult {
  return field({
    id: o.id,
    label: o.label,
    onReset: o.value === undefined || o.plain ? undefined : () => o.write(undefined),
    resetLabel: resetLabel(o.label),
    control: html`<mc-color-picker
      id=${o.id}
      .value=${o.value ?? ''}
      .label=${o.label}
      .allowEntity=${o.entityColour !== undefined}
      .entityColor=${o.entityColour ?? ''}
      @value-changed=${(e: CustomEvent<{ value: string }>) => o.write(e.detail.value || undefined)}
    ></mc-color-picker>`,
  });
}

export function iconField(o: { id: string; label: string; hass: unknown; value: string | undefined; write: (v: string | undefined) => void }): TemplateResult {
  return field({
    id: o.id,
    label: o.label,
    onReset: o.value === undefined ? undefined : () => o.write(undefined),
    resetLabel: resetLabel(o.label),
    control: html`<mc-icon-picker
      id=${o.id}
      .hass=${o.hass}
      .value=${o.value ?? ''}
      @value-changed=${(e: CustomEvent<{ value: string }>) => o.write(e.detail.value || undefined)}
    ></mc-icon-picker>`,
  });
}

export interface NumberFieldOptions {
  id: string;
  label: string;
  value: number | undefined;
  min: number;
  max: number;
  step?: number;
  /** What counts without a value. */
  standard?: number;
  help?: string;
  /** The field cannot be emptied: leaving it empty brings the old value back. */
  required?: boolean;
  write: (v: number | undefined) => void;
}

/** A number within its limits; an empty field removes the setting. */
export function numberField(o: NumberFieldOptions): TemplateResult {
  return field({
    id: o.id,
    label: o.label,
    help: o.help,
    onReset: o.value === undefined || o.required ? undefined : () => o.write(undefined),
    resetLabel: resetLabel(o.label),
    control: html`<input
      id=${o.id}
      class="input"
      type="number"
      min=${o.min}
      max=${o.max}
      step=${o.step ?? 1}
      placeholder=${o.standard ?? nothing}
      aria-describedby=${o.help ? `${o.id}-help` : nothing}
      .value=${shownValue(o.value === undefined ? '' : String(o.value))}
      @change=${(e: Event) => {
        const input = e.target as HTMLInputElement;
        const n = Number(input.value);
        if (input.value === '' || !Number.isFinite(n)) {
          input.value = o.required && o.value !== undefined ? String(o.value) : '';
          if (!o.required && o.value !== undefined) o.write(undefined);
          return;
        }
        const v = Math.max(o.min, Math.min(o.max, n));
        input.value = String(v);
        if (v !== o.value) o.write(v);
      }}
    />`,
  });
}

/** A look with a name of its own, for the row of presets. */
export interface PartPreset {
  id: string;
  label: string;
  description: string;
  /** Static SVG. */
  preview: string;
  values: Bag;
}

/** The config with only the look of a preset; `keep` are the settings a preset leaves alone. */
export function withPreset(c: DesignConfig, p: PartPreset, keys: readonly string[], keep: readonly string[]): DesignConfig {
  const next: Bag = { ...c };
  for (const k of keys) if (!keep.includes(k)) delete next[k];
  return { ...next, ...(JSON.parse(JSON.stringify(p.values)) as Bag) };
}

export interface SectionOptions {
  name: string;
  heading: string;
  body: () => TemplateResult;
}

/** The fold-out sections, presets and "Start empty" of a part. */
export class PartSections {
  private readonly _open: Set<string>;

  constructor(
    private readonly _host: StudioHost,
    private readonly _empty: DesignConfig,
    /** The settings in each section, for Modified only. */
    private readonly _keys: Record<string, readonly string[]>,
    open: readonly string[],
  ) {
    this._open = new Set(open);
  }

  shows(name: string): boolean {
    return !this._host.modifiedOnly || this._keys[name].some((k) => this._host.config[k] !== undefined);
  }

  presets(list: readonly PartPreset[], keys: readonly string[], keep: readonly string[]): TemplateResult {
    const c = this._host.config;
    const current = list.find((p) => same(this._sorted(withPreset(c, p, keys, keep)), this._sorted(c)));
    return html`<div data-section="presets">
      <mc-ui-chip-group
        .label=${look('look-editor.mc-slider-look-editor.presets')}
        .items=${list.map(({ id, label, description, preview }) => ({ value: id, label, description, preview }))}
        .value=${current?.id}
        @mc-pick=${(e: CustomEvent<{ value: string }>) => {
          const p = list.find((x) => x.id === e.detail.value)!;
          const next = withPreset(c, p, keys, keep);
          const count = [...new Set([...Object.keys(c), ...Object.keys(next)])].filter((k) => !same(c[k], next[k])).length;
          if (!count) return this._host.say(look('look-editor.mc-slider-look-editor.name-look-is-already-applied', { name: p.label }));
          this._host.replace(next, look('look-editor.mc-slider-look-editor.name-look-applied-count', { name: p.label, count }));
        }}
      ></mc-ui-chip-group>
    </div>`;
  }

  private _sorted(c: DesignConfig): unknown {
    return Object.entries(c)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
  }

  startEmpty(): TemplateResult {
    const used = Object.keys(this._host.config).length > 1;
    return html`<div>
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        data-role="empty"
        aria-disabled=${used ? nothing : 'true'}
        @click=${() => used && this._host.replace(this._empty, t('design-studio.studio.all-settings-cleared'))}
      >
        ${t('design-studio.studio.start-empty')}
      </button>
    </div>`;
  }

  fold(o: SectionOptions): TemplateResult {
    return html`<mc-ui-disclosure
      data-section=${o.name}
      level="5"
      .heading=${o.heading}
      .open=${this._open.has(o.name)}
      @mc-toggle=${(e: CustomEvent<{ open: boolean }>) => {
        e.stopPropagation();
        if (e.detail.open) this._open.add(o.name);
        else this._open.delete(o.name);
        this._host.update();
      }}
    >
      <div class="body">${o.body()}</div>
    </mc-ui-disclosure>`;
  }

  noneModified(): TemplateResult {
    return html`<p class="help" role="status">${look('look-editor.element.none-modified')}</p>`;
  }
}

/** The Design settings every module has: background, border, shadow, text and the rest, as in the card editor. */
export function designFields(o: {
  hass: unknown;
  design: ModuleDesign | undefined;
  entity: string;
  moduleType: SavedDesignModule;
  variant?: string;
  /** Only what changes while the mouse is over it. */
  hoverOnly?: boolean;
  write: (design: ModuleDesign | undefined) => void;
}): TemplateResult {
  return html`<mc-design-panel
    .design=${o.design ?? {}}
    .hass=${o.hass}
    .target=${'module'}
    .moduleEntity=${o.entity}
    .moduleType=${o.moduleType}
    .moduleVariant=${o.variant ?? ''}
    .hoverOnly=${o.hoverOnly ?? false}
    .onChange=${(patch: Bag) => {
      const next = Object.fromEntries(Object.entries({ ...o.design, ...patch }).filter(([k, v]) => k !== '_markNotSynced' && v !== undefined && v !== ''));
      o.write(Object.keys(next).length ? (next as ModuleDesign) : undefined);
    }}
  ></mc-design-panel>`;
}

/** The one setting of the look that is being typed or dragged, as a name for the history. */
export function designField(before: unknown, after: unknown): string {
  const a = (before ?? {}) as Bag;
  const b = (after ?? {}) as Bag;
  const changed = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  const [key] = changed;
  return changed.length === 1 && (isContinuous(key, b[key]) || (typeof b[key] === 'string' && /\d/.test(b[key] as string))) ? `design.${key}` : '';
}
