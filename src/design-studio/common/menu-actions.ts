import { LAYERS_SVG_MAX_BYTES, MAX_LAYERS, PART_NAMES, type OwnLayer } from '../../contracts/parts';
import type { UiMenuEntry } from '../../contracts/ui-kit';
import { t as look } from '../../look-editor/i18n';
import { layerValues, partValues, type PartLeftOut } from '../../parts/values';
import { t } from '../i18n';
import type { Bag } from '../plugin';
import { copiedLayer, copiedStyle, copyLayerToClipboard, copyStyleToClipboard, styleOf } from './clipboard';
import { addCopy, canAdd, canCopy, drawingFits, moveLayer, patched } from './layer-panel';
import type { PartPanel } from './part-panel';
import { targetName, type PartTarget } from './selection';

// What the menu offers for a part, a layer or the empty ground, and what a pick does. The keyboard shortcuts go through
// the same entries, so both refuse the same things for the same reason.

/** An entry and what it does; `focus`: what takes the focus instead of where the menu was opened. */
export type Action = Omit<UiMenuEntry, 'items'> & { run?: () => string | void; items?: Action[] };

const entry = (id: string, label: string, run: () => string | void, o: Partial<Action> = {}): Action => ({ id, label, run, ...o });

/** Keys of `style` that a part or a layer draws and accepts. */
function fitting(panel: PartPanel, target: PartTarget, style: Bag): Bag {
  if (target.kind === 'part') {
    // of the effects, those the part takes
    const { effects, ...look } = style;
    const kept = effects === undefined ? undefined : partValues(panel.type, { [target.name]: { effects } })?.[target.name]?.effects;
    const groups = panel.groups(target.name);
    const takes = (k: string): boolean => {
      if (k === 'color' || k === 'opacity' || k === 'shadow') return true;
      if (k === 'background') return groups.includes('background');
      return groups.includes(k.startsWith('font') || k === 'letter_spacing' ? 'font' : 'frame');
    };
    const one = ([k, v]: [string, unknown]): boolean => takes(k) && !!partValues(panel.type, { [target.name]: { [k]: v } });
    return { ...Object.fromEntries(Object.entries(look).filter(one)), ...(kept ? { effects: kept } : {}) };
  }
  const layer = panel.layer(target.id)!;
  const one = ([k, v]: [string, unknown]): boolean => {
    const left: PartLeftOut[] = [];
    return !!layerValues([{ ...layer, [k]: v }], left) && !left.length;
  };
  return Object.fromEntries(Object.entries(style).filter(one));
}

function history(panel: PartPanel): Action[] {
  const { host } = panel;
  return [
    entry('undo', look('look-editor.mc-slider-look-editor.undo'), () => host.undo(), { keys: 'Control+Z', separatorBefore: true, reason: host.canUndo ? undefined : t('design-studio.menu.nothing-to-undo') }),
    entry('redo', t('design-studio.studio.redo'), () => host.redo(), { keys: 'Control+Shift+Z', reason: host.canRedo ? undefined : t('design-studio.menu.nothing-to-redo') }),
  ];
}

/** Hide, copy style, paste style and reset: what parts and layers share. */
function shared(panel: PartPanel, target: PartTarget, name: string): Action[] {
  const part = target.kind === 'part';
  const own = (part ? panel.look(target.name) : panel.layer(target.id)) as Bag | undefined;
  const hidden = own?.hidden === true;
  const style = styleOf(own ?? {});
  const copied = copiedStyle();
  const fits = copied ? fitting(panel, target, copied) : {};
  const write = (patch: Bag): void => (part ? panel.writePart(target.name, patch) : void panel.writeLayer(target.id, patch));
  const hideable = !part || panel.takes(target.name, 'hidden');
  const restored = !part ? reset(own as unknown as OwnLayer) : undefined;
  const nothing = part ? !own : JSON.stringify(restored) === JSON.stringify(own);
  return [
    entry(
      'hide',
      hidden ? t('design-studio.menu.show') : t('design-studio.menu.hide'),
      () => {
        write({ hidden: !hidden });
        panel.host.say(hidden ? t('design-studio.menu.shown', { name }) : t('design-studio.menu.hidden', { name }));
      },
      { reason: hideable ? undefined : t('design-studio.menu.cannot-hide') },
    ),
    entry(
      'copy-style',
      t('design-studio.menu.copy-style'),
      () => {
        copyStyleToClipboard(style);
        panel.host.say(t('design-studio.menu.style-copied', { name }));
      },
      { keys: part ? 'Control+C' : undefined, reason: Object.keys(style).length ? undefined : t('design-studio.menu.no-style-set') },
    ),
    entry(
      'paste-style',
      t('design-studio.menu.paste-style'),
      () => {
        write(fits);
        panel.host.say(t('design-studio.menu.style-pasted', { name }));
      },
      { keys: part ? 'Control+V' : undefined, reason: !copied ? t('design-studio.menu.no-style-copied') : Object.keys(fits).length ? undefined : t('design-studio.menu.style-does-not-fit') },
    ),
    entry(
      'reset',
      t('design-studio.menu.reset'),
      () => {
        if (part) panel.resetPart(target.name);
        else panel.writeLayers(panel.layers.map((l) => (l.id === target.id ? restored! : l)));
        panel.host.say(t('design-studio.menu.was-reset', { name }));
      },
      { reason: nothing ? t('design-studio.menu.nothing-to-reset') : undefined },
    ),
  ];
}

/** A layer as it was added: what it shows stays, how it looks and where it is go back. */
function reset(layer: OwnLayer): OwnLayer {
  const cleared = Object.fromEntries(['color', 'font_size', 'font_weight', 'font_family', 'opacity', 'rotate', 'animate', 'duration', 'play'].map((k) => [k, undefined]));
  const next = patched(layer, cleared);
  for (const k of ['x', 'y', 'w', 'h'] as const) delete next[k];
  return next;
}

function order(panel: PartPanel, layer: OwnLayer): Action {
  const id = layer.id!;
  const side = panel.layers.filter((l) => !l.behind === !layer.behind);
  const there = t('design-studio.menu.already-there');
  const move = (next: OwnLayer[]): void => {
    panel.writeLayers(next);
    panel.host.say(t('design-studio.menu.order-changed', { name: panel.name(layer) }));
  };
  const step = (up: boolean): (() => void) => () => move(moveLayer(panel.layers, id, up)!);
  const others = panel.layers.filter((l) => l !== layer);
  return entry('order', t('design-studio.menu.order'), () => undefined, {
    items: [
      entry('front', t('design-studio.menu.front'), () => move([...others, layer]), { reason: side[side.length - 1] === layer ? there : undefined }),
      entry('forward', t('design-studio.menu.forward'), step(true), { reason: moveLayer(panel.layers, id, true) ? undefined : there }),
      entry('backward', t('design-studio.menu.backward'), step(false), { reason: moveLayer(panel.layers, id, false) ? undefined : there }),
      entry('back', t('design-studio.menu.back'), () => move([layer, ...others]), { reason: side[0] === layer ? there : undefined }),
      entry('behind', t('design-studio.parts.behind-control'), () => void panel.writeLayer(id, { behind: !layer.behind }), { checked: layer.behind === true, separatorBefore: true }),
    ],
  });
}

const room = (panel: PartPanel, layer: OwnLayer): string | undefined =>
  !canAdd(panel.layers)
    ? t('design-studio.parts.layers-full', { max: MAX_LAYERS })
    : drawingFits(panel.layers, layer)
      ? undefined
      : t('design-studio.parts.drawings-too-large', { max: LAYERS_SVG_MAX_BYTES / 1024 });

export function paste(panel: PartPanel): Action {
  const copied = copiedLayer();
  const reason =
    copied === 'none' ? t('design-studio.menu.no-layer-copied') : copied === 'unusable' ? t('design-studio.menu.layer-unusable') : room(panel, copied);
  return entry(
    'paste',
    t('design-studio.menu.paste'),
    () => {
      if (typeof copied === 'string') return;
      const next = addCopy(panel.layers, copied);
      panel.editing = true;
      panel.writeLayers(next.layers);
      panel.select({ kind: 'layer', id: next.id });
      panel.host.say(t('design-studio.parts.added', { name: panel.name(panel.layer(next.id)!) }));
    },
    { keys: 'Control+V', reason },
  );
}

function layerActions(panel: PartPanel, layer: OwnLayer): Action[] {
  const id = layer.id!;
  const name = panel.name(layer);
  const [hide, ...style] = shared(panel, { kind: 'layer', id }, name);
  const locked = layer.locked === true;
  return [
    hide,
    entry('lock', locked ? t('design-studio.menu.unlock') : t('design-studio.menu.lock'), () => {
      panel.writeLayer(id, { locked: !locked });
      panel.host.say(locked ? t('design-studio.menu.unlocked', { name }) : t('design-studio.menu.locked', { name }));
    }),
    ...style,
    entry(
      'copy',
      t('design-studio.menu.copy'),
      () => {
        copyLayerToClipboard(layer);
        panel.host.say(t('design-studio.menu.layer-copied', { name }));
      },
      { keys: 'Control+C', separatorBefore: true },
    ),
    entry('duplicate', t('design-studio.menu.duplicate'), () => void panel.duplicate(layer), { keys: 'Control+D', reason: canCopy(panel.layers, layer) ? undefined : room(panel, layer) }),
    order(panel, layer),
    entry('rename', t('design-studio.menu.rename'), () => {
      panel.rename(layer);
      return '#pp-name';
    }),
    entry('delete', t('design-studio.menu.delete'), () => panel.remove(layer), { keys: 'Delete', danger: true }),
  ];
}

function groundActions(panel: PartPanel): Action[] {
  const full = canAdd(panel.layers) ? undefined : t('design-studio.parts.layers-full', { max: MAX_LAYERS });
  const add = (id: string, label: string, kind: OwnLayer['kind']): Action => entry(id, label, () => panel.add(kind), { reason: full });
  return [
    add('add-text', t('design-studio.parts.add-text'), 'text'),
    add('add-icon', t('design-studio.parts.add-icon'), 'icon'),
    add('add-drawing', t('design-studio.parts.add-drawing'), 'svg'),
    { ...paste(panel), separatorBefore: true },
  ];
}

/** The entries for what was opened on; without a target, those of the empty ground. */
export function actions(panel: PartPanel, target: PartTarget | undefined): Action[] {
  if (!target) {
    const all = entry('all', t('design-studio.parts.all-settings'), () => panel.select(undefined), {
      separatorBefore: true,
      reason: panel.selected ? undefined : t('design-studio.menu.all-shown'),
    });
    return [...groundActions(panel), ...history(panel), all];
  }
  if (target.kind === 'layer') {
    const layer = panel.layer(target.id);
    return layer ? [...layerActions(panel, layer), ...history(panel)] : [];
  }
  if (!(PART_NAMES[panel.type] as readonly string[]).includes(target.name)) return [];
  // the button's background is the whole surface, so it is also the empty ground
  const ground = target.name === 'background' ? groundActions(panel).map((a) => (a.id === 'paste' ? { ...a, keys: undefined } : a)) : [];
  if (ground.length) ground[0] = { ...ground[0], separatorBefore: true };
  return [...shared(panel, target, targetName(target)), ...ground, ...history(panel)];
}

/** What the menu is called. */
export function actionsName(panel: PartPanel, target: PartTarget | undefined): string {
  if (!target) return t('design-studio.menu.actions');
  const layer = target.kind === 'layer' ? panel.layer(target.id) : undefined;
  return t('design-studio.menu.actions-for', { name: layer ? panel.name(layer) : targetName(target) });
}

