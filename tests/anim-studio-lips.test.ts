import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studioStyles } from '../src/anim-studio/studio-styles';

const rigged = {
  id: 'rigged', name: 'Rigged bell', kind: 'keyframes', duration: 1.6,
  keyframes: [{ at: 0, opacity: 1 }, { at: 100, opacity: 1 }],
  tracks: [{ target: 'name', keyframes: [{ at: 0, opacity: 1 }, { at: 100, opacity: 0.5 }] }],
  rig: { icon: 'mdi:bell-ring', parts: [{ id: 'clapper', name: 'Clapper', from: [1] }], shapes: [{ id: 'halo', name: 'Halo', d: 'M2 2H22V22H2Z', fill: 'red', layer: 'under' }] },
};
const tick = async (n = 4) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0));
};
type Studio = HTMLElement & { library?: unknown; standalone: boolean; updateComplete: Promise<boolean>; _width: number };

async function open(width: number) {
  await import('../src/index');
  await import('../src/anim-studio/index');
  const el = document.createElement('magic-card-animation-studio') as Studio;
  el.standalone = true;
  el.library = { rigged };
  document.body.appendChild(el);
  await el.updateComplete;
  await tick();
  el._width = width;
  el.shadowRoot!.querySelector<HTMLButtonElement>('.lib-row[data-id="rigged"] .open')!.click();
  await tick();
  await el.updateComplete;
  const root = el.shadowRoot!;
  const settle = async () => {
    await tick();
    await el.updateComplete;
    await tick();
  };
  return { el, root, settle };
}
type Frame = HTMLElement & { drawerOpen: boolean; startOpen: boolean; strings: { drawer: string; startToggle?: string }; updateComplete: Promise<unknown> };
const frameOf = (root: ShadowRoot) => root.querySelector('mc-ui-studio-frame') as unknown as Frame;
/** The sidebar toggles live in the frame's shadow bar (no lips, no studio-owned toggles). */
const layersToggle = (root: ShadowRoot): HTMLButtonElement => frameOf(root).shadowRoot!.querySelector<HTMLButtonElement>('[data-bp="toggle-start"]')!;
const drawerToggle = (root: ShadowRoot): HTMLButtonElement => frameOf(root).shadowRoot!.querySelector<HTMLButtonElement>('[data-bp="toggle-drawer"]')!;
const startPanel = (root: ShadowRoot): HTMLElement => frameOf(root).shadowRoot!.querySelector<HTMLElement>('[data-bp="start"]')!;
const ctrlBackslash = (): KeyboardEvent => new KeyboardEvent('keydown', { key: '\\', code: 'Backslash', ctrlKey: true, bubbles: true, composed: true, cancelable: true });

describe('animation studio panels in the frame', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => vi.restoreAllMocks());

  it('keeps the Inspector name while a layer is selected', async () => {
    const t = await open(1440);
    (t.el as unknown as { _selection: unknown })._selection = { kind: 'target', target: 'part:clapper', targets: ['part:clapper'] };
    await t.settle();
    expect((t.el as unknown as { _selection: { kind: string } })._selection.kind).toBe('target');
    expect(frameOf(t.root).strings.drawer).toBe('Inspector');
    expect(drawerToggle(t.root).getAttribute('aria-label')).toBe('Inspector');
  });

  it('has a bar toggle for Layers and one for the Inspector, in tab order, and a status region from the first render', async () => {
    const t = await open(1440);
    expect(layersToggle(t.root).getAttribute('aria-label')).toBe('Layers');
    expect(layersToggle(t.root).getAttribute('aria-expanded')).toBe('true');
    expect(layersToggle(t.root).getAttribute('aria-controls')).toBe('bp-start');
    expect(drawerToggle(t.root).getAttribute('aria-controls')).toBe('bp-drawer');
    expect(t.root.getElementById('layers')!.getAttribute('aria-label')).toBe('Layers panel');
    expect(frameOf(t.root).shadowRoot!.querySelector('.live[aria-live="polite"]')).not.toBeNull(); // the frame's status region
    const buttons = [...frameOf(t.root).shadowRoot!.querySelectorAll<HTMLElement>('[data-bp="bar"] button')];
    expect(buttons.indexOf(layersToggle(t.root))).toBeLessThan(buttons.indexOf(drawerToggle(t.root)));
  });

  it('the icons-only rail and its Collapse layers button are gone', async () => {
    const t = await open(1100);
    expect(t.root.querySelector('.rail-toggle')).toBeNull();
    expect(t.root.querySelector('.layers.rail, .workspace')).toBeNull();
    expect(t.root.textContent).not.toContain('Collapse layers');
    expect(t.root.querySelector('.layers-head h2')!.textContent).toBe('Layers');
  });

  it('hiding Layers keeps the panel mounted but hidden and inert; the next opening shows it again', async () => {
    const t = await open(1440);
    expect(startPanel(t.root).hasAttribute('inert')).toBe(false);
    layersToggle(t.root).click();
    await t.settle();
    expect(frameOf(t.root).startOpen).toBe(false);
    expect(t.root.querySelector('#layers')).not.toBeNull(); // kept, so reopening is instant
    expect(startPanel(t.root).hasAttribute('inert')).toBe(true);
    expect(startPanel(t.root).hasAttribute('hidden')).toBe(true);
    expect(layersToggle(t.root).getAttribute('aria-expanded')).toBe('false');
    t.el.remove();

    const again = await open(1440);
    expect(startPanel(again.root).hasAttribute('inert')).toBe(false);
    expect(startPanel(again.root).hasAttribute('hidden')).toBe(false);
    expect(layersToggle(again.root).getAttribute('aria-expanded')).toBe('true');
  });

  it('the Inspector toggle closes and opens the drawer', async () => {
    const t = await open(1440);
    const f = frameOf(t.root);
    const was = f.drawerOpen;
    drawerToggle(t.root).click();
    await t.settle();
    expect(f.drawerOpen).toBe(!was);
    expect(drawerToggle(t.root).getAttribute('aria-expanded')).toBe(String(!was));
  });

  it('Ctrl+\\ toggles the drawer', async () => {
    const t = await open(1440);
    const f = frameOf(t.root);
    const was = f.drawerOpen;
    const ev = ctrlBackslash();
    t.root.querySelector('mcas-stage')!.dispatchEvent(ev);
    await t.settle();
    expect(ev.defaultPrevented).toBe(true);
    expect(f.drawerOpen).toBe(!was);
    t.root.querySelector('mcas-stage')!.dispatchEvent(ctrlBackslash());
    await t.settle();
    expect(f.drawerOpen).toBe(was);
  });

  it('below 1024 px Layers is a sheet behind its bar toggle and the Inspector opens from Settings', async () => {
    const t = await open(800);
    // jsdom measures no width: the frame learns it is narrow the way its resize observer would tell it
    (frameOf(t.root) as unknown as { _width: number })._width = 800;
    await frameOf(t.root).updateComplete;
    await t.settle();
    expect(layersToggle(t.root).getAttribute('aria-expanded')).toBe('false');
    expect(layersToggle(t.root).getAttribute('aria-haspopup')).toBe('dialog');
    expect(startPanel(t.root).hasAttribute('inert')).toBe(true);
    expect(startPanel(t.root).hasAttribute('hidden')).toBe(true);
    expect(drawerToggle(t.root).getAttribute('aria-haspopup')).toBe('dialog');
    layersToggle(t.root).click();
    await t.settle();
    expect(layersToggle(t.root).getAttribute('aria-expanded')).toBe('true');
    expect(startPanel(t.root).getAttribute('role')).toBe('dialog');
    expect(startPanel(t.root).hasAttribute('inert')).toBe(false);
    layersToggle(t.root).click();
    drawerToggle(t.root).click();
    await t.settle();
    expect(frameOf(t.root).drawerOpen).toBe(true);
  });

  it('a Layers choice left by the old lips is no longer remembered: both panels open shown', async () => {
    localStorage.setItem('mc-panels:anim-studio', 'drawer');
    const t = await open(1440);
    expect(startPanel(t.root).hasAttribute('inert')).toBe(false);
    expect(layersToggle(t.root).getAttribute('aria-expanded')).toBe('true');
    expect(drawerToggle(t.root).getAttribute('aria-expanded')).toBe('true');
  });

  it('wide: no lip, no pin and no hint; Layers and the Inspector are open and the frame keeps its drawer fixed', async () => {
    const t = await open(1440);
    await t.settle();
    expect(t.root.querySelectorAll('.lip, .lip-hint').length).toBe(0);
    const frame = t.root.querySelector('mc-ui-studio-frame')!;
    expect(frame.hasAttribute('fixed-drawer')).toBe(true);
    expect(frame.shadowRoot!.querySelector('[data-bp="pin"]')).toBeNull();
    expect(frameOf(t.root).drawerOpen).toBe(true);
    expect(drawerToggle(t.root).getAttribute('aria-expanded')).toBe('true');
    expect(layersToggle(t.root).getAttribute('aria-expanded')).toBe('true');
  });

  it('Ctrl+\ hides Layers and the Inspector together and shows both again', async () => {
    const t = await open(1440);
    t.root.querySelector('mcas-stage')!.dispatchEvent(ctrlBackslash());
    await t.settle();
    expect(frameOf(t.root).drawerOpen).toBe(false);
    expect(frameOf(t.root).startOpen).toBe(false);
    expect(startPanel(t.root).hasAttribute('inert')).toBe(true);
    t.root.querySelector('mcas-stage')!.dispatchEvent(ctrlBackslash());
    await t.settle();
    expect(frameOf(t.root).drawerOpen).toBe(true);
    expect(frameOf(t.root).startOpen).toBe(true);
    expect(startPanel(t.root).hasAttribute('inert')).toBe(false);
  });

  it('the stylesheet: no rail rules and no column tracks of the old layout', () => {
    const css = studioStyles.map((s) => s.cssText).join('\n');
    expect(css).not.toMatch(/\.rail\b/);
    expect(css).not.toMatch(/\.workspace|\.no-layers|\.no-inspector|\.insp-scrim/);
  });
});
