import { nothing } from 'lit';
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

  render(_at: string, _selector: string): typeof nothing {
    return nothing;
  }

  update(part: ElementPart, [at, selector]: [string, string]): typeof nothing {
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

  private _measure = (): void => {
    const style = this._style;
    const wrapper = style?.parentElement;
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
    const inner = box.getBoundingClientRect();
    // a wrapper that is scaled by a design or an animation: back to its own pixels
    const zoom = wrapper.offsetWidth ? outer.width / wrapper.offsetWidth || 1 : 1;
    const px = (n: number): string => `${Math.round((n / zoom) * 100) / 100}px`;
    const text = `${this._at}{${unitMiddle(wrapper)}--mc-pw:${px(inner.width)};--mc-ph:${px(inner.height)};--mc-px:${px(inner.left - outer.left - wrapper.clientLeft * zoom)};--mc-py:${px(inner.top - outer.top - wrapper.clientTop * zoom)}}`;
    if (style.textContent !== text) style.textContent = text;
  };

  protected disconnected(): void {
    this._observer?.disconnect();
    this._box = undefined;
  }

  protected reconnected(): void {
    this._later();
  }
}

export const boxSize = directive(BoxSize);
