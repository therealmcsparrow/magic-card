import { UI_MENU_TAG, type UiMenuClose, type UiMenuElement, type UiMenuPick } from '../../contracts/ui-kit';
import { actions, actionsName, type Action } from './menu-actions';
import type { PartPanel } from './part-panel';
import { selectionOf, type PartTarget } from './selection';

// How the menu of parts and layers is opened: right-click, long press, the Menu key or Shift+F10, on a row of the list
// or on the preview while it is edited; and the shortcuts for what it offers.

const LONG_PRESS_MS = 500;
const MOVE_PX = 8;
const PREVIEW = /^mc-design-\w+-preview$/;
const CONTROL = 'button, a, input, select, textarea, [role=radio], [role=button]';
const TEXT_FIELD = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, select, [contenteditable]';

/** Where something was pressed: a row of the list, the preview, the empty stage around it, or the buttons that add a layer. */
interface Place {
  kind: 'row' | 'preview' | 'ground' | 'add';
  element: HTMLElement;
  /** The preview's frame of the selection, or one of its handles. */
  onFrame: boolean;
  onHandle: boolean;
}

const elements = (e: Event): HTMLElement[] => e.composedPath().filter((n): n is HTMLElement => n instanceof HTMLElement || n instanceof SVGElement);

export class PartMenu {
  private _menu?: UiMenuElement;
  private _timer = 0;
  private _from?: { x: number; y: number };
  /** A long press opened the menu: the click that ends it, and Android's own event, do nothing. */
  private _pressed = false;

  constructor(private readonly _panel: PartPanel) {}

  handle(e: Event): void {
    switch (e.type) {
      case 'contextmenu':
        return this._context(e as MouseEvent);
      case 'keydown':
        return this._key(e as KeyboardEvent);
      case 'pointerdown':
        return this._down(e as PointerEvent);
      case 'pointermove': {
        const { clientX, clientY } = e as PointerEvent;
        if (this._from && Math.hypot(clientX - this._from.x, clientY - this._from.y) > MOVE_PX) this._release();
        return;
      }
      case 'click':
        if (this._pressed && !this._inMenu(e)) {
          this._pressed = false;
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      default:
        this._release();
    }
  }

  close(): void {
    this._release();
    this._menu?.close('outside');
  }

  private _release(): void {
    clearTimeout(this._timer);
    this._timer = 0;
    this._from = undefined;
  }

  private _inMenu(e: Event): boolean {
    return elements(e).some((n) => n.localName === UI_MENU_TAG);
  }

  private _place(e: Event): Place | undefined {
    const path = elements(e);
    if (path[0]?.matches(TEXT_FIELD)) return undefined;
    const onFrame = path.some((n) => n.classList.contains('sel-frame'));
    const onHandle = path.some((n) => n.classList.contains('sel-handle') || n.classList.contains('handle'));
    let onControl = false;
    for (const element of path) {
      const at = { element, onFrame, onHandle };
      if (element.dataset.row) return { kind: 'row', ...at };
      if (PREVIEW.test(element.localName)) return this._panel.editing && !element.inert && !element.hasAttribute('inert') ? { kind: 'preview', ...at } : undefined;
      if (element.classList.contains('pp-add')) return { kind: 'add', ...at };
      if (element.matches(CONTROL)) onControl = true;
      // a control on the stage keeps the browser's own menu
      if (element.classList.contains('stage') || element.dataset.bp === 'stage') return this._panel.editing && !onControl ? { kind: 'ground', ...at } : undefined;
    }
    return undefined;
  }

  private _row(row: HTMLElement): PartTarget {
    const [kind, ...rest] = row.dataset.row!.split(':');
    const value = rest.join(':');
    return kind === 'layer' ? { kind, id: value } : { kind: 'part', name: value as Extract<PartTarget, { kind: 'part' }>['name'] };
  }

  private _down(e: PointerEvent): void {
    this._pressed = false;
    this._release();
    if (e.pointerType !== 'touch') return;
    const place = this._place(e);
    if (!place || place.kind === 'add' || place.onHandle) return;
    const { clientX: x, clientY: y } = e;
    this._from = { x, y };
    this._timer = window.setTimeout(() => {
      this._release();
      this._pressed = true;
      void this._open(place, { clientX: x, clientY: y }, true);
    }, LONG_PRESS_MS);
  }

  private _context(e: MouseEvent): void {
    // the menu itself, and what Android sends for a long press that already opened it
    if (this._inMenu(e) || (this._pressed && this._menu)) return e.preventDefault();
    const place = this._place(e);
    if (!place || place.kind === 'add') return;
    e.preventDefault();
    // Android: its own event came first
    const touch = !!this._from;
    if (touch) this._pressed = true;
    this._release();
    void this._open(place, e, touch);
  }

  /** Selects what is under the pointer and opens its menu; `at` undefined: beside the element, for the keyboard. */
  private async _open(place: Place, at: Pick<MouseEvent, 'clientX' | 'clientY'> | undefined, touch: boolean): Promise<void> {
    const panel = this._panel;
    const root = panel.host.element.renderRoot as ShadowRoot;
    this._menu?.close('outside');
    let target: PartTarget | undefined;
    let opener: HTMLElement | undefined = (root.activeElement as HTMLElement | null) ?? undefined;
    if (place.kind === 'row') {
      target = this._row(place.element);
      opener = place.element.querySelector<HTMLElement>('[data-act="select"]') ?? opener;
    } else if (place.kind === 'preview') {
      const selection = selectionOf(place.element);
      selection?.cancel();
      target = at ? selection?.targetAt(at, place.onFrame) : panel.selected;
    }
    if (target && JSON.stringify(target) !== JSON.stringify(panel.selected)) panel.select(target);
    panel.host.update();
    await panel.host.element.updateComplete;
    if (place.kind === 'preview') {
      await (place.element as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;
      opener = place.element.shadowRoot?.querySelector<HTMLElement>('.sel-frame') ?? opener;
    }

    const list = actions(panel, target);
    if (!list.length) return;
    const menu = document.createElement(UI_MENU_TAG) as UiMenuElement;
    menu.items = list;
    menu.label = actionsName(panel, target);
    menu.touch = touch;
    menu.opener = opener;
    if (at) menu.at = [at.clientX, at.clientY];
    else menu.anchor = place.kind === 'row' ? (opener ?? place.element) : place.element;
    let picked = '';
    menu.addEventListener('mc-menu-pick', (ev) => {
      ev.stopPropagation();
      picked = (ev as CustomEvent<UiMenuPick>).detail.id;
    });
    menu.addEventListener('mc-menu-close', (ev) => {
      ev.stopPropagation();
      menu.remove();
      if (this._menu === menu) this._menu = undefined;
      // after the menu is gone: what it does may draw everything again
      if ((ev as CustomEvent<UiMenuClose>).detail.reason === 'pick') void this._run(list, picked, opener);
    });
    this._menu = menu;
    root.append(menu);
    menu.show();
  }

  private _find(list: Action[], id: string): Action | undefined {
    return list.flatMap((a) => [a, ...(a.items ?? [])]).find((a) => a.id === id);
  }

  /** Does the entry as one step, then puts the focus back. */
  private async _run(list: Action[], id: string, opener: HTMLElement | undefined): Promise<void> {
    const panel = this._panel;
    const done: { focus?: string | void } = {};
    panel.own(() => (done.focus = this._find(list, id)?.run?.()));
    panel.host.update();
    const element = panel.host.element;
    await element.updateComplete;
    for (const preview of element.renderRoot.querySelectorAll<HTMLElement & { updateComplete?: Promise<unknown> }>('.stage *')) {
      if (PREVIEW.test(preview.localName)) await preview.updateComplete;
    }
    const find = (s: string): HTMLElement | null => element.renderRoot.querySelector<HTMLElement>(s);
    const back = done.focus ? find(done.focus) : opener?.isConnected ? opener : null;
    const selected = panel.selected;
    const row = selected && (selected.kind === 'layer' ? `layer:${selected.id}` : `part:${selected.name}`);
    (back ?? (row ? find(`[data-row="${row}"] [data-act="select"]`) : null) ?? find('[data-add]'))?.focus({ preventScroll: true });
  }

  private _key(e: KeyboardEvent): void {
    if (e.defaultPrevented || this._inMenu(e)) return;
    const place = this._place(e);
    if (!place || place.kind === 'ground') return;
    const opens = e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey);
    if (opens) {
      e.preventDefault();
      e.stopPropagation();
      void this._open(place, undefined, false);
      return;
    }
    const command = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey ? e.key.toLowerCase() : '';
    const remove = e.key === 'Delete' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!remove && command !== 'c' && command !== 'v' && command !== 'd') return;
    // text that is marked is what the reader wants copied
    if (command === 'c' && window.getSelection()?.toString()) return;
    const panel = this._panel;
    const target = place.kind === 'row' ? this._row(place.element) : panel.selected;
    const part = target?.kind === 'part';
    const id = remove ? 'delete' : command === 'd' ? 'duplicate' : command === 'c' ? (part ? 'copy-style' : 'copy') : part ? 'paste-style' : 'paste';
    // a layer is pasted beside what is selected, not onto it
    const list = actions(panel, id === 'paste' ? undefined : target);
    const action = this._find(list, id);
    if (!action) return;
    e.preventDefault();
    if (action.reason) {
      panel.refuse(action.reason);
      panel.host.say(action.reason);
      return;
    }
    if (target && JSON.stringify(target) !== JSON.stringify(panel.selected)) panel.select(target);
    const opener = (panel.host.element.renderRoot as ShadowRoot).activeElement as HTMLElement | null;
    void this._run(list, id, opener ?? undefined);
  }
}
