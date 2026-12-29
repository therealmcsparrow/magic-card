import type { CSSResult, LitElement, TemplateResult, nothing } from 'lit';
import type { DesignStudioBackend, StudioInput, StudioItem } from '../contracts/design-studio';

// What the design studio and the part for one module know of each other. The studio has the bars, name, history, saving
// and messages; the part has the settings, the preview and the form in which the design is stored.

export type Bag = Record<string, unknown>;

/** The settings being designed, as a module of a card holds them. Never changed, only replaced. */
export type DesignConfig = Readonly<Bag>;

export interface StudioHost {
  readonly element: LitElement;
  readonly config: DesignConfig;
  readonly hass: unknown;
  readonly backend: DesignStudioBackend | undefined;
  /** The preview is dark. */
  readonly dark: boolean;
  readonly modifiedOnly: boolean;
  /** One step of the history. An undefined value removes the setting. */
  change(patch: Bag): void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  undo(): void;
  redo(): void;
  /** Replaces the whole look as one step, with Undo in the message. */
  replace(config: DesignConfig, text: string): void;
  /** Says it to a screen reader. */
  say(text: string): void;
  update(): void;
}

export interface StudioPart {
  /** The name of the module, in the language of the user. */
  readonly name: string;
  readonly empty: DesignConfig;
  /** The settings of a stored design; without one, those of an empty design. The paths of those that cannot be used go in `dropped`. */
  open(item: StudioItem | undefined, dropped: string[]): DesignConfig;
  /** After a save: what the library holds now. */
  stored(item: StudioItem): void;
  /** The stored form. The paths of the settings that cannot be stored go in `dropped`. */
  toInput(config: DesignConfig, name: string, dropped: string[]): StudioInput;
  /** The settings were replaced from elsewhere (Undo, a preset, another design): forget what belongs to the old ones. */
  reset(): void;
  /** Quick edits with the same name are one step back; '' is always a step of its own. */
  field(patch: Bag, config: DesignConfig): string;
  /** The words for a path of toInput's `dropped`. */
  settingName(path: string): string;
  notices(): TemplateResult | typeof nothing;
  /** The choices above the preview. */
  switches(): TemplateResult | typeof nothing;
  preview(): TemplateResult;
  /** One or two sentences under the preview. */
  readonly about: string;
  drawer(): TemplateResult;
  /** The menu on the list and the preview: the studio hands it what is pressed, clicked and typed. */
  readonly menu: { handle(e: Event): void; close(): void };
}

export interface StudioPartFile {
  create(host: StudioHost): StudioPart;
  /** Styles of the fields and the preview; the studio's own come after them. */
  styles: readonly CSSResult[];
}

/** The settings with a patch over them; an empty value removes the setting. */
export function withKeys(config: DesignConfig, patch: Bag): DesignConfig {
  const next: Bag = { ...config };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))) delete next[k];
    else next[k] = v;
  }
  return next;
}

/** A number, an icon, a colour of one's own and the opacity of the entity's colour are typed or dragged; every other value is one choice from a few. */
export const isContinuous = (key: string, v: unknown): boolean =>
  typeof v === 'number' || (typeof v === 'string' && /color|icon$/.test(key) && !/^entity(?:\.\w+)?$/.test(v));
