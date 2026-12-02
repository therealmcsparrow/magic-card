import { FRAME_BAR_SPEC } from '../../contracts/studio-frame';

// Development-only overlay: outlines every top bar item and flags one that is off FRAME_BAR_SPEC.

const TOL = 0.5;

function tokenPx(host: HTMLElement, token: string): number {
  const probe = document.createElement('div');
  probe.style.cssText = `position:absolute;visibility:hidden;inline-size:var(${token})`;
  host.append(probe);
  const w = probe.getBoundingClientRect().width;
  probe.remove();
  return w;
}

function barItems(frame: HTMLElement): HTMLElement[] {
  const own = Array.from(frame.shadowRoot?.querySelectorAll<HTMLElement>('[data-bp="bar"] button, .toggle') ?? []);
  const slotted = Array.from(frame.querySelectorAll<HTMLElement>('[slot="top"] .bar-btn, [slot="top"].bar-btn, [slot="top"] button'));
  return [...own, ...slotted];
}

/** Mounts the overlay; returns the function that removes it. */
export function mountRuler(frame: HTMLElement): () => void {
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
  document.body.append(layer);

  const draw = (): void => {
    layer.replaceChildren();
    const hit = tokenPx(frame, FRAME_BAR_SPEC.hit);
    const gap = tokenPx(frame, FRAME_BAR_SPEC.gap);
    const segGap = FRAME_BAR_SPEC.segGap;
    let prev: DOMRect | null = null;
    let prevParent: Element | null = null;
    for (const el of barItems(frame)) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const wrongSize = hit > 0 && (Math.abs(r.height - hit) > TOL || r.width < hit - TOL);
      const inSeg = !!el.parentElement?.classList.contains('bar-seg');
      const sameSeg = inSeg && prevParent === el.parentElement;
      const want = sameSeg ? segGap : gap;
      const wrongGap = prev !== null && Math.abs(r.top - prev.top) < r.height && r.left - prev.right > want + TOL;
      const bad = wrongSize || wrongGap;
      const box = document.createElement('div');
      box.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;box-sizing:border-box;outline:1px solid ${bad ? '#e5484d' : '#3e63dd'};background:${bad ? 'rgba(229,72,77,.18)' : 'transparent'}`;
      if (bad) box.title = `off spec: ${Math.round(r.width)}x${Math.round(r.height)}, want height ${hit}, gap ${gap}`;
      layer.append(box);
      prev = r;
      prevParent = el.parentElement;
    }
  };

  draw();
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(draw);
  ro?.observe(frame);
  window.addEventListener('resize', draw);
  const mo = new MutationObserver(draw);
  mo.observe(frame, { childList: true, subtree: true, attributes: true });
  return () => { ro?.disconnect(); mo.disconnect(); window.removeEventListener('resize', draw); layer.remove(); };
}
