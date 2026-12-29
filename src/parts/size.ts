import { nothing, render, type TemplateResult } from 'lit';
import { AsyncDirective } from 'lit/async-directive.js';
import { directive, type ElementPart } from 'lit/directive.js';

/** The middle of a gauge's unit that is drawn as a text of its own, in the units of the drawing. */
function unitMiddle(wrapper: Element): string {
  const unit = wrapper.querySelector<SVGTSpanElement>('.mc-gauge-unit-own .mc-gauge-unit');
  if (!unit?.getNumberOfChars?.()) return '';
  const { x, y, height } = unit.getExtentOfChar(0);
  const n = (v: number): number => Math.round(v * 100) / 100;
  return `--mc-ux:${n(x + unit.getComputedTextLength() / 2)}px;--mc-uy:${n(y + height / 2)}px;`;
}

/** How many units of a clock's dial go in a px. */
function dialUnits(box: Element, zoom: number): string {
  const width = box.querySelector(':scope>.mc-clock-dial')?.getBoundingClientRect().width;
  return width ? `--mc-du:${Math.round((1e6 * zoom) / width) / 1e4};` : '';
}

/** What is drawn into elements of the control: the effects that need markup of their own there. */
export interface Inside {
  sel: string;
  content: TemplateResult;
}

/** The length of a row of days, and whether it fits its box. Moved days count where they were. */
function rowFit(box: Element): string {
  const days = [...box.querySelectorAll<HTMLElement>(':scope>.mc-forecast-item')];
  if (!days.length || !box.matches('.mc-forecast')) return '';
  const { paddingLeft, paddingRight } = getComputedStyle(box);
  const length = Math.max(...days.map((d) => d.offsetLeft + d.offsetWidth)) - Math.min(...days.map((d) => d.offsetLeft)) + (parseFloat(paddingLeft) || 0) + (parseFloat(paddingRight) || 0);
  return `--mc-row:${length}px;${length <= box.clientWidth + 1 ? '--mc-fit:visible;' : ''}`;
}

/** A box of at least `min` px each way, about the same middle. */
export function minBox<T extends { left: number; top: number; width: number; height: number }>(r: T, min = 0): { left: number; top: number; width: number; height: number } {
  const width = Math.max(r.width, min);
  const height = Math.max(r.height, min);
  return { left: r.left - (width - r.width) / 2, top: r.top - (height - r.height) / 2, width, height };
}

/**
 * `<style ${boxSize(at, selector)}>`: writes the size and place of the control under the wrapper into that style element,
 * as the custom properties its parts and layers are measured in. The one write after render: it goes into an element lit
 * does not fill, so a render never undoes it.
 */
class BoxSize extends AsyncDirective {
  private _style?: Element;
  private _at = '';
  private _selector = '';
  private _observer?: ResizeObserver;
  private _box?: Element;

  private _inside?: Inside[];
  private _min?: number;
  private _hosts = new Map<Element, Element>();

  render(_at: string, _selector: string, _inside?: Inside[], _min?: number): typeof nothing {
    return nothing;
  }

  update(part: ElementPart, [at, selector, inside, min]: [string, string, Inside[]?, number?]): typeof nothing {
    this._min = min;
    this._inside = inside;
    this._style = part.element;
    this._at = at;
    this._selector = selector;
    this._later();
    return nothing;
  }

  /** After the render: the element is in the document and the control has its new markup. */
  private _later(): void {
    queueMicrotask(() => this.isConnected && this._measure());
  }

  private _draw(wrapper: Element): void {
    const hosts = new Map<Element, TemplateResult[]>();
    for (const { sel, content } of this._inside ?? []) for (const host of wrapper.querySelectorAll(sel)) hosts.set(host, [...(hosts.get(host) ?? []), content]);
    for (const [host, el] of this._hosts) if (!hosts.has(host)) {
      el.remove();
      this._hosts.delete(host);
    }
    for (const [host, content] of hosts) {
      let el = this._hosts.get(host);
      if (!el) {
        const ns = host.namespaceURI!;
        el = document.createElementNS(ns, ns.endsWith('svg') ? 'g' : 'i');
        el.setAttribute('class', 'mc-parts-fx');
        el.setAttribute('aria-hidden', 'true');
        // in a gauge under the needle and the value
        host.insertBefore(el, host.querySelector(':scope>[data-mc-look=needle],:scope>.mc-gauge-text'));
        this._hosts.set(host, el);
      }
      render(content, el as HTMLElement);
    }
  }

  private _measure = (): void => {
    const style = this._style;
    const wrapper = style?.parentElement;
    if (wrapper) this._draw(wrapper);
    const box = wrapper?.querySelector(this._selector);
    if (!style || !wrapper || !box) return;
    if (box !== this._box && typeof ResizeObserver !== 'undefined') {
      this._observer?.disconnect();
      this._observer ??= new ResizeObserver(this._measure);
      this._observer.observe(wrapper);
      this._observer.observe(box);
      this._box = box;
    }
    const outer = wrapper.getBoundingClientRect();
    const measured = box.getBoundingClientRect();
    // a wrapper that is scaled by a design or an animation: back to its own pixels
    const zoom = wrapper.offsetWidth ? outer.width / wrapper.offsetWidth || 1 : 1;
    const inner = minBox(measured, (this._min ?? 0) * zoom);
    const px = (n: number): string => `${Math.round((n / zoom) * 100) / 100}px`;
    const text = `${this._at}{${unitMiddle(wrapper)}${rowFit(box)}${dialUnits(box, zoom)}--mc-pw:${px(inner.width)};--mc-ph:${px(inner.height)};--mc-px:${px(inner.left - outer.left - wrapper.clientLeft * zoom)};--mc-py:${px(inner.top - outer.top - wrapper.clientTop * zoom)}}`;
    if (style.textContent !== text) style.textContent = text;
  };

  protected disconnected(): void {
    this._observer?.disconnect();
    this._box = undefined;
    this._hosts.forEach((el) => el.remove());
    this._hosts.clear();
  }

  protected reconnected(): void {
    this._later();
  }
}

export const boxSize = directive(BoxSize);
