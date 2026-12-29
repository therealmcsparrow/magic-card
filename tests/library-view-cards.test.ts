import { describe, it, expect, beforeEach } from 'vitest';
import '../src/index';
import '../src/editor/custom/loaders';
import '../src/transfer/chunk';
import { GET_ANIMATIONS, animationLibrary } from '../src/anim-studio/animation-library';
import { resetLibrary } from '../src/editor/custom/library';
import { LIBRARY_OPEN_EVENT, LIBRARY_STATE_EVENT, TRANSFER_CONTRACT_VERSION } from '../src/contracts/preset-transfer';
import type { LibraryOpenDetail, LibraryStateDetail } from '../src/contracts/preset-transfer';
import type { LibraryView } from '../src/transfer/library-view';

const flush = async () => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};
const q = <T extends Element>(el: Element, sel: string) => el.shadowRoot!.querySelector<T>(sel);
const qa = <T extends Element>(el: Element, sel: string) => [...el.shadowRoot!.querySelectorAll<T>(sel)];
const ws = (m: Record<string, unknown>): unknown => {
  switch (m.type) {
    case GET_ANIMATIONS:
      return { animations: {} };
    case 'magic_card_utils/icons_list':
      return { icons: [{ id: 'lamp', name: 'Lamp', updated_at: 'x' }, { id: 'bulb', name: 'Bulb', updated_at: 'x' }] };
    case 'magic_card_utils/icons_get':
      return { icons: [{ id: (m.ids as string[])[0], name: 'x', svg: '<svg/>', path: 'M0 0L10 10', view_box: '0 0 24 24', updated_at: 'x' }] };
    case 'magic_card_utils/shapes_list':
      return { shapes: [{ id: 'ticket', name: 'Ticket', shape: { corner_type: 'bevel', corner: 12 }, updated_at: 'b' }] };
    default:
      return {};
  }
};

async function mount(props: Partial<LibraryView> = {}) {
  const el = document.createElement('mc-library-view') as LibraryView;
  Object.assign(el, { context: 'mcu-panel', hass: { user: { is_admin: true }, callWS: async (m: Record<string, unknown>) => ws(m), connection: { subscribeMessage: async () => () => {} } } }, props);
  document.body.append(el);
  await flush();
  await el.updateComplete;
  return el;
}

describe('<mc-library-view> layout and toolbar (preset-transfer 2.2.0)', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    animationLibrary.reset();
    resetLibrary();
  });

  it('is contract 2.2.0', () => {
    expect(TRANSFER_CONTRACT_VERSION).toBe('2.2.0');
  });

  it('defaults to rows with the toolbar: no cards, the search, the tabs and the buttons', async () => {
    const el = await mount();
    expect(el.layout).toBe('rows');
    expect(el.toolbar).toBe(true);
    expect(q(el, '.cards')).toBeNull();
    expect(qa(el, '.rows .row').length).toBe(2);
    expect(q(el, '#q')).toBeTruthy();
    expect(q(el, '[aria-label=Kind]')).toBeTruthy();
    expect(q(el, '.bar')).toBeTruthy();
  });

  it('toolbar=false hides the search, the tabs and the button row but keeps the list and the notices', async () => {
    const el = await mount({ toolbar: false });
    expect(q(el, '#q')).toBeNull();
    expect(q(el, '[aria-label=Kind]')).toBeNull();
    expect(q(el, '.bar')).toBeNull();
    expect(q(el, '[role=status]')).toBeNull();
    expect(qa(el, '.rows .row').length).toBe(2);
    // a failing action still reports in the view
    (el as unknown as { _fail(e: unknown): void })._fail({ code: 'unauthorized' });
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain('Your account can use the library');
  });

  it('the toolbar attribute reads "false"', async () => {
    document.body.innerHTML = '<mc-library-view toolbar="false"></mc-library-view>';
    const el = document.body.firstElementChild as LibraryView;
    await el.updateComplete;
    expect(el.toolbar).toBe(false);
  });

  it('layout=cards draws a grid with a name, an id line, Edit and a more button, and a tick box per card', async () => {
    const el = await mount({ layout: 'cards' });
    expect(q(el, '.rows')).toBeNull();
    const cards = qa(el, '.cards [data-card]');
    expect(cards.map((c) => c.getAttribute('data-card')).sort()).toEqual(['bulb', 'lamp']);
    const lamp = q(el, '[data-card=lamp]')!;
    expect(lamp.getAttribute('role')).toBe('listitem');
    expect(lamp.getAttribute('aria-labelledby')).toBe('card-name-lamp');
    expect(lamp.hasAttribute('aria-current')).toBe(false);
    expect(lamp.querySelector('.card-name')!.textContent).toBe('Lamp');
    expect(lamp.querySelector('.card-sub')!.textContent).toBe('lamp');
    expect(lamp.querySelector<HTMLButtonElement>('[part~=card-primary]')!.textContent!.trim()).toBe('Edit');
    expect(lamp.querySelector<HTMLButtonElement>('.more')!.getAttribute('aria-label')).toBe('More actions for Lamp');
    expect(lamp.querySelector('input.check')).toBeTruthy();
  });

  it('a saved icon card draws its path once it is read', async () => {
    const el = await mount({ layout: 'cards' });
    await flush();
    expect(q(el, '[data-card=lamp] svg.glyph path')!.getAttribute('d')).toBe('M0 0L10 10');
  });

  it('click selects (mc-library-select), Enter and double click open (mc-library-open), Space selects', async () => {
    const el = await mount({ layout: 'cards' });
    const picked: string[] = [];
    const opened: LibraryOpenDetail[] = [];
    el.addEventListener('mc-library-select', (e) => picked.push((e as CustomEvent<{ id: string }>).detail.id));
    el.addEventListener(LIBRARY_OPEN_EVENT, (e) => opened.push((e as CustomEvent<LibraryOpenDetail>).detail));
    const lamp = q<HTMLElement>(el, '[data-card=lamp]')!;
    lamp.click();
    lamp.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    lamp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    lamp.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    q<HTMLButtonElement>(el, '[data-card=bulb] [part~=card-primary]')!.click();
    await flush();
    expect(picked).toEqual(['lamp', 'lamp']);
    expect(opened).toEqual([{ kind: 'icon', id: 'lamp' }, { kind: 'icon', id: 'lamp' }, { kind: 'icon', id: 'bulb' }]);
  });

  it('a card is marked selected with a check mark, not aria-current, and says so to a screen reader', async () => {
    const el = await mount({ layout: 'cards', selectedId: 'lamp' });
    const lamp = q(el, '[data-card=lamp]')!;
    expect(lamp.classList.contains('selected')).toBe(true);
    expect(lamp.querySelector('.mark svg')).toBeTruthy();
    expect(lamp.getAttribute('part')).toContain('card-selected');
    expect(lamp.getAttribute('aria-describedby')).toBe('card-sel-lamp');
    expect(lamp.querySelector('#card-sel-lamp')!.textContent).toBe('Selected');
    expect(q(el, '[data-card=bulb]')!.classList.contains('selected')).toBe(false);
  });

  it('the tick box adds to the bulk selection and the state event counts it', async () => {
    const el = await mount({ layout: 'cards' });
    const states: LibraryStateDetail[] = [];
    el.addEventListener(LIBRARY_STATE_EVENT, (e) => states.push((e as CustomEvent<LibraryStateDetail>).detail));
    const box = q<HTMLInputElement>(el, '[data-card=lamp] input.check')!;
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect(states.at(-1)!.selectedCount).toBe(1);
    expect(states.at(-1)!.can.exportSelected).toBe(true);
  });

  it('the more button opens the menu with every other action; arrows on the button open it too', async () => {
    const el = await mount({ layout: 'cards' });
    expect(q(el, 'mc-ui-menu')).toBeNull();
    const more = q<HTMLButtonElement>(el, '[data-card=lamp] .more')!;
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    more.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await flush();
    const menu = q<HTMLElement & { items: Array<{ id: string }>; label: string }>(el, 'mc-ui-menu')!;
    expect(menu.items.map((i) => i.id)).toEqual(['rename', 'export', 'delete']);
    expect(menu.label).toBe('More actions for Lamp');
    expect(q(el, '[data-card=lamp] .more')!.getAttribute('aria-expanded')).toBe('true');
    // Escape (the menu's own close) removes it
    menu.dispatchEvent(new CustomEvent('mc-menu-close', { detail: { reason: 'escape' }, bubbles: true, composed: true }));
    await flush();
    expect(q(el, 'mc-ui-menu')).toBeNull();
  });

  it('a menu pick runs the action: Delete asks, Export opens the export window', async () => {
    const el = await mount({ layout: 'cards' });
    const pick = async (card: string, id: string) => {
      q<HTMLButtonElement>(el, `[data-card=${card}] .more`)!.click();
      await flush();
      q(el, 'mc-ui-menu')!.dispatchEvent(new CustomEvent('mc-menu-pick', { detail: { id }, bubbles: true, composed: true }));
      await flush();
    };
    await pick('lamp', 'delete');
    expect(q(el, '[data-card=lamp] [role=alert]')).toBeTruthy();
    expect(q(el, 'mc-ui-menu')).toBeNull();
    await pick('bulb', 'export');
    expect(q(el, 'mc-transfer-panel')).toBeTruthy();
  });

  it('without edit rights the menu has Export only', async () => {
    const el = await mount({ layout: 'cards', hass: { user: { is_admin: false }, callWS: async (m: Record<string, unknown>) => ws(m), connection: { subscribeMessage: async () => () => {} } } as never });
    q<HTMLButtonElement>(el, '[data-card=lamp] .more')!.click();
    await flush();
    expect((q(el, 'mc-ui-menu') as unknown as { items: Array<{ id: string }> }).items.map((i) => i.id)).toEqual(['export']);
  });

  it('animations have no Edit (rows have none either): Enter picks the card instead', async () => {
    const el = await mount({ layout: 'cards', kinds: ['animation'] });
    expect(qa(el, '[part~=card-primary]').length).toBe(0);
  });

  it('the filter property narrows the list and the count in the state event', async () => {
    const el = await mount({ layout: 'cards', toolbar: false });
    const states: LibraryStateDetail[] = [];
    el.addEventListener(LIBRARY_STATE_EVENT, (e) => states.push((e as CustomEvent<LibraryStateDetail>).detail));
    el.filter = 'lam';
    await flush();
    expect(qa(el, '[data-card]').map((c) => c.getAttribute('data-card'))).toEqual(['lamp']);
    expect(states.at(-1)).toMatchObject({ count: 1, total: 2 });
  });

  it('mc-library-state reports kind, kinds, status, counts and what the toolbar may offer (bubbling, composed, once per change)', async () => {
    const states: Array<{ detail: LibraryStateDetail; composed: boolean; bubbles: boolean }> = [];
    document.body.addEventListener(LIBRARY_STATE_EVENT, (e) => states.push({ detail: (e as CustomEvent<LibraryStateDetail>).detail, composed: e.composed, bubbles: e.bubbles }));
    const el = await mount({ toolbar: false });
    const last = states.at(-1)!;
    expect(last.composed && last.bubbles).toBe(true);
    expect(last.detail).toEqual({
      kind: 'icon',
      kinds: ['icon', 'shape', 'image', 'animation', 'theme', 'slider', 'design'],
      source: 'mcu',
      status: 'ok',
      count: 2,
      total: 2,
      selectedCount: 0,
      can: { create: true, importFile: true, exportAll: true, exportSelected: false, source: false },
    });
    const n = states.length;
    await el.updateComplete;
    el.requestUpdate();
    await el.updateComplete;
    expect(states.length).toBe(n);
  });

  it('the methods drive the view: setKind, create, selectAll, clearSelection, importFile, exportAll, exportSelected', async () => {
    const el = await mount({ toolbar: false, layout: 'cards' });
    const states: LibraryStateDetail[] = [];
    const opened: LibraryOpenDetail[] = [];
    el.addEventListener(LIBRARY_STATE_EVENT, (e) => states.push((e as CustomEvent<LibraryStateDetail>).detail));
    el.addEventListener(LIBRARY_OPEN_EVENT, (e) => opened.push((e as CustomEvent<LibraryOpenDetail>).detail));

    expect(el.create()).toBe(true);
    expect(opened).toEqual([{ kind: 'icon' }]);

    el.selectAll();
    await flush();
    expect(states.at(-1)!.selectedCount).toBe(2);
    el.clearSelection();
    await flush();
    expect(states.at(-1)!.selectedCount).toBe(0);

    el.setKind('shape');
    await flush();
    expect(states.at(-1)).toMatchObject({ kind: 'shape', count: 1 });
    expect(qa(el, '[data-card]').map((c) => c.getAttribute('data-card'))).toEqual(['ticket']);

    el.setKind('animation');
    await flush();
    expect(el.create()).toBe(false);
    expect(states.at(-1)!.can.create).toBe(false);

    el.setKind('icon');
    await flush();
    const opener = document.createElement('button');
    document.body.append(opener);
    el.importFile(opener);
    await el.updateComplete;
    expect((q(el, 'mc-transfer-panel') as unknown as { mode: string }).mode).toBe('import');
    q<HTMLElement>(el, 'mc-ui-window')!.dispatchEvent(new CustomEvent('mc-window-close', { bubbles: true, composed: true }));
    await flush();
    expect(q(el, 'mc-transfer-panel')).toBeNull();

    el.exportSelected(opener);
    await flush();
    expect(q(el, 'mc-transfer-panel')).toBeNull();
    el.exportAll(opener);
    await flush();
    expect((q(el, 'mc-transfer-panel') as unknown as { mode: string; exportItems: { items: unknown[] } }).exportItems.items.length).toBe(2);
    q<HTMLElement>(el, 'mc-ui-window')!.dispatchEvent(new CustomEvent('mc-window-close', { bubbles: true, composed: true }));
    await flush();

    el.selectAll();
    await flush();
    el.exportSelected(opener);
    await flush();
    expect((q(el, 'mc-transfer-panel') as unknown as { exportItems: { items: unknown[] } }).exportItems.items.length).toBe(2);
  });

  it('setKind keeps the filter of a host that owns it, the built-in toolbar clears it', async () => {
    const host = await mount({ toolbar: false, filter: 'lam' });
    host.setKind('shape');
    await flush();
    expect(host.filter).toBe('lam');
    document.body.innerHTML = '';
    const own = await mount({ filter: 'lam' });
    own.setKind('shape');
    await flush();
    expect(own.filter).toBe('');
  });

  it('in the card editor the source switch is a method too', async () => {
    const el = await mount({ context: 'card-editor', layout: 'cards', toolbar: false, inline: true, kinds: ['icon'], config: { custom_icons: { mine: '<svg/>' } } });
    const states: LibraryStateDetail[] = [];
    el.addEventListener(LIBRARY_STATE_EVENT, (e) => states.push((e as CustomEvent<LibraryStateDetail>).detail));
    el.setSource('card');
    await flush();
    expect(states.at(-1)).toMatchObject({ source: 'card', can: { source: true } });
    expect(qa(el, '[data-card]').map((c) => c.getAttribute('data-card'))).toEqual(['mine']);
  });
});
