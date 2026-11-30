import type { HassEntity } from '../types';
import { generateId } from '../utils/id-generator';

export type Card = Record<string, unknown>;

/** Which entities of the folder's domain get a look; every given test must pass. */
export interface When {
  device_class?: string | string[];
  /** numeric: the state is a number; text: it is not. */
  state?: 'numeric' | 'text';
  /** true: the attribute is set; false: it is not; a value or list: the attribute (or one of its items) is one of them. */
  attributes?: Record<string, unknown>;
}

/** One look for the card picker: a YAML file in a domain folder. */
export interface Template {
  domain: string;
  file: string;
  /** An i18n key for the built-in looks; a plain name or a map of language to name for a user's own. */
  label: unknown;
  when?: When;
  card: Card;
  /** A user file with this set hides the built-in look of the same domain and file name. */
  hide?: boolean;
}

export interface Accents {
  default: string;
  device_class?: Record<string, string>;
  domain?: Record<string, string>;
}

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);

export function matches(when: When | undefined, s: HassEntity): boolean {
  if (!when) return true;
  const a = s.attributes;
  if (when.device_class !== undefined && !list(when.device_class).includes(a.device_class)) return false;
  if (when.state && (when.state === 'numeric') !== (s.state !== '' && !Number.isNaN(Number(s.state)))) return false;
  for (const [name, want] of Object.entries(when.attributes ?? {})) {
    const have = a[name];
    if (want === true ? have === undefined : want === false ? have !== undefined : !list(have).some((h) => list(want).includes(h))) return false;
  }
  return true;
}

/** Arrays whose items carry an id in a card config, and the id prefix of their items. */
const ID_PREFIX: Partial<Record<string, (item: Card) => string>> = {
  rows: () => 'row',
  columns: () => 'col',
  modules: (m) => String(m.type ?? 'module'),
  conditional_appearance: () => 'appearance',
};

const isMap = (v: unknown): v is Card => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * A copy of a template's card with each ${name} replaced by vars(name) and fresh ids on rows, columns and modules.
 * A string that is a single ${name} takes the value as it is, so a number stays a number. Unknown names stay as written.
 */
export function fill(node: unknown, vars: (name: string) => unknown, key = ''): unknown {
  if (typeof node === 'string') {
    const whole = /^\$\{([^}]+)\}$/.exec(node);
    if (whole) return vars(whole[1]) ?? node;
    return node.replace(/\$\{([^}]+)\}/g, (m, name: string) => {
      const v = vars(name);
      return v === undefined ? m : String(v);
    });
  }
  if (Array.isArray(node)) {
    const prefix = ID_PREFIX[key];
    return node.map((item) => {
      const out = fill(item, vars);
      return prefix && isMap(out) && !out.id ? { id: generateId(prefix(out)), ...out } : out;
    });
  }
  if (isMap(node)) return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, fill(v, vars, k)]));
  return node;
}

/** A template from a user's YAML file: either a `card:` mapping, or the card config itself next to label and when. */
export function userTemplate(domain: string, file: string, doc: Card): Template | undefined {
  const { label, when, hide, card } = doc;
  const body = { ...(isMap(card) ? card : doc) };
  for (const k of ['type', 'entity', ...(isMap(card) ? [] : ['label', 'when', 'hide'])]) delete body[k];
  if (!hide && !Array.isArray(body.rows)) return undefined;
  return { domain, file, label: label ?? file.replace(/\.ya?ml$/, ''), when: isMap(when) ? (when as When) : undefined, card: body, hide: !!hide };
}
