import type { HassEntity, MagicCardConfig, PopupConfig } from '../types';
import { startSize } from '../card/start-size';
import { CARD_TAG } from '../utils/constants';
import { isPopupEnabled } from '../utils/popup';
import { ACCENTS, TEMPLATES, text } from './templates.gen';
import { fill, matches, userTemplate, type Card, type Template } from './template';

/** One card the card picker offers for an entity: a short look name and its config. */
export interface CardSuggestion {
  label: string;
  config: Record<string, unknown>;
}

/** The parts of Home Assistant's hass object the suggestions read. */
export interface SuggestionHass {
  states: Record<string, HassEntity>;
  language?: string;
  locale?: { language?: string };
  connection?: { sendMessagePromise<T>(message: Record<string, unknown>): Promise<T> };
}

interface UserList {
  templates?: { domain: string; file: string; template: Card }[];
  errors?: { path: string; error: string }[];
}

/** The user's own looks from Magic Card Utils (<config>/magic-card/card-suggestions/<domain>/*.yaml). */
let user: Template[] = [];
let fetchedAt = 0;

/** Asks Magic Card Utils for the user's looks, at most every 10 seconds; the next picker call sees the result. */
function refreshUser(hass: SuggestionHass | undefined): void {
  if (!hass?.connection || Date.now() - fetchedAt < 10_000) return;
  fetchedAt = Date.now();
  hass.connection.sendMessagePromise<UserList>({ type: 'magic_card_utils/card_suggestions/list' }).then(
    (r) => {
      user = (r.templates ?? []).flatMap(({ domain, file, template }) => userTemplate(domain, file, template) ?? []);
      for (const e of r.errors ?? []) console.warn(`Magic Card: card-suggestions/${e.path}: ${e.error}`);
    },
    () => (user = []),
  );
}

refreshUser((document.querySelector('home-assistant') as unknown as { hass?: SuggestionHass } | null)?.hass);

/** The looks for a domain: built-in ones, replaced or hidden by a user file of the same name, plus the user's own. */
function templatesFor(domain: string): Template[] {
  const byFile = new Map<string, Template>();
  for (const tpl of [...TEMPLATES, ...user]) if (tpl.domain === domain) byFile.set(tpl.file, tpl);
  return [...byFile.values()].filter((tpl) => !tpl.hide).sort((a, b) => a.file.localeCompare(b.file));
}

function labelOf(label: unknown, builtIn: boolean, language: string): string {
  if (typeof label === 'string') return (builtIn && text(label)) || label;
  if (label && typeof label === 'object') {
    const names = label as Record<string, unknown>;
    const name = names[language] ?? names[language.split('-')[0]] ?? names.en ?? Object.values(names)[0];
    return String(name ?? '');
  }
  return '';
}

export function suggestCards(hass: SuggestionHass, entityId: string): CardSuggestion[] {
  refreshUser(hass);
  const s = hass.states[entityId];
  if (!s) return [];
  const domain = entityId.split('.')[0];
  const accent = ACCENTS.device_class?.[String(s.attributes.device_class ?? '')] ?? ACCENTS.domain?.[domain] ?? ACCENTS.default;
  const language = hass.locale?.language ?? hass.language ?? 'en';
  const vars = (name: string): unknown => {
    if (name === 'entity') return entityId;
    if (name === 'domain') return domain;
    if (name === 'accent') return accent;
    if (name === 'name') return s.attributes.friendly_name ?? entityId;
    if (name.startsWith('t:')) return text(name.slice(2));
    const attr = /^attr\.([\w-]+)(?::(.*))?$/.exec(name);
    if (!attr) return undefined;
    const fallback = attr[2] === undefined || attr[2] === '' || Number.isNaN(Number(attr[2])) ? attr[2] : Number(attr[2]);
    return s.attributes[attr[1]] ?? fallback;
  };
  return templatesFor(domain)
    .filter((tpl) => matches(tpl.when, s))
    .map((tpl) => {
      const card = fill(tpl.card, vars) as Card;
      // a pop-up takes the full width by itself
      const sized = !card.layout_options && !isPopupEnabled(card.popup as PopupConfig | undefined);
      return {
        label: labelOf(tpl.label, TEMPLATES.includes(tpl), language),
        config: {
          type: `custom:${CARD_TAG}`,
          entity: entityId,
          ...card,
          // what the look's own file sets wins, key by key
          ...(sized && { grid_options: { ...startSize(card as unknown as MagicCardConfig), ...(card.grid_options as object | undefined) } }),
        },
      };
    });
}
