import type { AnimationConfig } from '../../../types';
import { validateAnimationDoc, type AnimationDoc } from '../../../anim-studio/model';
// v2 checking (rig, tracks) in validateAnimationDoc: a pick stores only what passes strictly
import '../../../anim-studio/model-v2';
import { CATALOGUE_DOC_PREFIX, catalogueDocId, catalogueLiveDocId, type CataloguePreset } from '../../../contracts/preset-catalogue';
import type { IconAnimatorHost } from './loader';
import { cardState, patchCard, type CardState } from './card-request';
import { catalogueGlowTheme, liveCatalogueDoc } from './live-catalogue';
import { inlineDocs, removeInlineDoc, storedDoc, upsertInlineDoc } from './quick-model';

/*
 * Catalogue presets picked in the Animations dropdown: the document is stored inline in `custom_animations` as `cat-<entry id>` (`cat-<entry id>-live` for Follows entity), one copy per entry per card.
 * Copies nothing plays any more are pruned.
 */

/**
 * `list` goes to `write` (its own undo step, template sync marks by the list's owner), then the entry's document (the live
 * one for Follows entity) is stored when the card has none, folded into that step. False outside the card editor or when
 * the document is not valid: nothing written.
 */
function store(
  h: IconAnimatorHost,
  from: EventTarget,
  entry: CataloguePreset,
  live: boolean,
  list: AnimationConfig[],
  write: (list: AnimationConfig[]) => void,
): boolean {
  const sm = cardState(from);
  const config = sm?.getConfig();
  if (!sm || !config) return false;
  const id = live ? catalogueLiveDocId(entry.id) : catalogueDocId(entry.id);
  let doc: AnimationDoc | undefined;
  if (!storedDoc(config, sm.getState().templateAnimations, id)) {
    const v = validateAnimationDoc({ ...(live ? liveCatalogueDoc(entry) : entry.build()), id }, { v2: 'strict' });
    if (!v.ok) return false;
    doc = v.doc;
  }
  write(list);
  const d = doc;
  if (d) patchCard(from, (c) => upsertInlineDoc(c, d, h.customIds(c)), true);
  return true;
}

/** `list` (the animation list with the entry already on `custom:cat-<entry id>`) goes to `write`, the document is stored inline. */
export const pickCatalogue = (
  h: IconAnimatorHost,
  from: EventTarget,
  entry: CataloguePreset,
  list: AnimationConfig[],
  write: (list: AnimationConfig[]) => void,
): boolean => store(h, from, entry, false, list, write);

/**
 * Follows entity (or Fixed again) for the catalogue preset of entry `index`: the entry plays `cat-<id>-live` (or `cat-<id>`)
 * and records `icon_follows` and the `glow_theme` pair; colour, trigger and the rest stay.
 */
export function followCatalogue(
  h: IconAnimatorHost,
  from: EventTarget,
  entry: CataloguePreset,
  list: AnimationConfig[],
  index: number,
  follows: 'entity' | undefined,
  write: (list: AnimationConfig[]) => void,
): boolean {
  const next = { ...list[index], preset: `custom:${follows ? catalogueLiveDocId(entry.id) : catalogueDocId(entry.id)}` } as AnimationConfig;
  delete next.icon_follows;
  delete next.glow_theme;
  if (follows) {
    next.icon_follows = 'entity';
    const theme = catalogueGlowTheme(entry);
    if (theme) next.glow_theme = theme;
  }
  return store(h, from, entry, !!follows, list.map((a, i) => (i === index ? next : a)), write);
}

/**
 * After an edit that played or stops playing a `custom:cat-*` document: inline `cat-*` copies no
 * entry references any more go (with any orphaned quick document), folded into that edit's step.
 */
export function pruneCatalogue(h: IconAnimatorHost, sm: CardState): void {
  if (sm.attached === false) return;
  const c = sm.getConfig();
  const refs = h.customIds(c);
  const orphan = inlineDocs(c)
    .map((d) => String(d.id))
    .find((id) => id.startsWith(CATALOGUE_DOC_PREFIX) && !refs.includes(id));
  if (orphan) sm.updateConfig(removeInlineDoc(c, orphan, refs), false);
}
