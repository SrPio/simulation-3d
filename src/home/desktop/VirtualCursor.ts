import './virtualCursor.css';
import { CURSOR, PAD_POINTER, cursorStep, scrollStep, type Bounds, type Point } from './cursorMotion.ts';

export { PAD_POINTER, capturePointer } from './cursorMotion.ts';

/**
 * The gamepad's cursor on the DevOS desktop: the left stick moves it, ✕/A is the left button (click, double click,
 * hold to drag), △/Y the right button (context menu) and the right stick scrolls. It sends the same pointer, mouse,
 * click and wheel events a mouse would, so windows drag by their title bars, pages of the album turn by their edge and
 * pins are dragged onto its cover with it.
 */
type Button = 0 | 2;
const ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 2.2v17.6l4.6-4.3 3 6.6 3.3-1.5-3-6.5h6.4z"/></svg>`;
const HOVER_MARK = 'padHover';

/** The gamepad's cursor on the desktop: an arrow drawn over everything that sends mouse events where it points. */
export class VirtualCursor {
  readonly element: HTMLDivElement;
  private readonly scope: HTMLElement;
  private readonly abort = new AbortController();
  private at: Point = { x: 0, y: 0 };
  private shown = false;
  /** Elements under the cursor (the one it points at and its ancestors), marked with data-pad-hover. */
  private hovered: Element[] = [];
  /** The button held and where it went down: moves and the release go to that element, as with pointer capture. */
  private down?: { button: Button; target: Element };
  private lastClick?: { target: Element; time: number; at: Point; count: number };
  private scrollRest: Point = { x: 0, y: 0 };

  constructor(scope: HTMLElement) {
    this.scope = scope;
    this.element = document.createElement('div');
    this.element.className = 'pad-cursor';
    this.element.setAttribute('aria-hidden', 'true');
    this.element.hidden = true;
    this.element.innerHTML = ARROW;
    scope.append(this.element);
    // A real mouse moved or clicked: the gamepad's cursor steps aside until the pad is used again.
    const real = (event: PointerEvent) => {
      if (!event.isTrusted || !this.shown) return;
      if (event.type === 'pointermove' && Math.hypot(event.movementX, event.movementY) < 3) return;
      this.hide();
    };
    window.addEventListener('pointermove', real, { signal: this.abort.signal });
    window.addEventListener('pointerdown', real, { signal: this.abort.signal });
  }

  get visible(): boolean {
    return this.shown;
  }

  get position(): Point {
    return { ...this.at };
  }

  /** Show it (in the middle of the screen the first time, or where it was left). */
  show(): void {
    if (this.shown) return;
    if (this.at.x === 0 && this.at.y === 0) {
      const box = this.bounds();
      this.at = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
    }
    this.shown = true;
    this.element.hidden = false;
    this.place();
    this.hover();
  }

  /** Hide it, letting go of anything it held. */
  hide(): void {
    if (!this.shown) return;
    if (this.down) this.release(this.down.button);
    this.shown = false;
    this.element.hidden = true;
    this.setHovered([]);
  }

  /** Back to the middle next time (the desktop shut down). */
  reset(): void {
    this.hide();
    this.at = { x: 0, y: 0 };
    this.lastClick = undefined;
  }

  /** The left stick: move by it over `dt` seconds. */
  move(stick: Point, dt: number): void {
    if (stick.x === 0 && stick.y === 0) return;
    this.show();
    this.moveTo(cursorStep(this.at, stick, dt, this.bounds()));
  }

  /** Put it on a point (the cross pad's focus moves take it along). */
  moveTo(point: Point): void {
    const box = this.bounds();
    const x = Math.min(box.right - 1, Math.max(box.left, point.x));
    const y = Math.min(box.bottom - 1, Math.max(box.top, point.y));
    if (x === this.at.x && y === this.at.y) return;
    this.at = { x, y };
    if (!this.shown) return;
    this.place();
    const target = this.down?.target ?? this.under();
    const buttons = this.down ? (this.down.button === 0 ? 1 : 2) : 0;
    if (target) {
      this.fire(target, 'pointermove', -1, buttons);
      this.fire(target, 'mousemove', 0, buttons);
    }
    this.hover();
  }

  /** The right stick: scroll what is under the cursor. */
  scroll(stick: Point, dt: number): void {
    if (stick.x === 0 && stick.y === 0) {
      this.scrollRest = { x: 0, y: 0 };
      return;
    }
    this.show();
    const step = scrollStep(stick, dt);
    const dx = step.x + this.scrollRest.x;
    const dy = step.y + this.scrollRest.y;
    const whole = { x: Math.trunc(dx), y: Math.trunc(dy) };
    this.scrollRest = { x: dx - whole.x, y: dy - whole.y };
    if (!whole.x && !whole.y) return;
    const target = this.under();
    if (!target) return;
    const wheel = new WheelEvent('wheel', { ...this.init(0, 0), deltaX: whole.x, deltaY: whole.y, deltaMode: WheelEvent.DOM_DELTA_PIXEL });
    if (!target.dispatchEvent(wheel)) return;
    for (let node: Element | null = target; node && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      const canY = whole.y !== 0 && /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1;
      const canX = whole.x !== 0 && /(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1;
      if (canY || canX) {
        node.scrollBy({ left: canX ? whole.x : 0, top: canY ? whole.y : 0, behavior: 'instant' });
        return;
      }
    }
  }

  /** ✕/A (left) or △/Y (right) went down. */
  press(button: Button): void {
    this.show();
    if (this.down) this.release(this.down.button);
    const target = this.under();
    if (!target) return;
    this.down = { button, target };
    this.element.dataset.pressed = 'true';
    const buttons = button === 0 ? 1 : 2;
    const allowed = this.fire(target, 'pointerdown', button, buttons);
    if (allowed) {
      this.fire(target, 'mousedown', button, buttons);
      // A press moves the focus as a mouse does: onto the button or field under it, or off whatever had it.
      const focusable = target.closest<HTMLElement>('button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (focusable) focusable.focus({ preventScroll: true });
      else if (document.activeElement instanceof HTMLElement && this.scope.contains(document.activeElement)) document.activeElement.blur();
    }
  }

  /** The button came back up: pointerup where it went down, then the click (or context menu) as a mouse gives it. */
  release(button: Button): void {
    const down = this.down;
    if (!down || down.button !== button) return;
    this.down = undefined;
    delete this.element.dataset.pressed;
    this.fire(down.target, 'pointerup', button, 0);
    const under = this.under();
    if (under) this.fire(under, 'mouseup', button, 0);
    // The click goes to the nearest element holding both where it went down and where it came up.
    let target: Element | null = down.target;
    while (target && under && !target.contains(under)) target = target.parentElement;
    if (!target || !target.isConnected) return;
    if (button === 2) {
      this.fire(target, 'contextmenu', 2, 0);
      return;
    }
    const now = performance.now();
    const last = this.lastClick;
    const again = !!last && last.target === target && now - last.time < CURSOR.doubleTime && Math.hypot(this.at.x - last.at.x, this.at.y - last.at.y) < CURSOR.doubleSlop;
    const count = again ? last!.count + 1 : 1;
    this.lastClick = { target, time: now, at: { ...this.at }, count };
    this.fire(target, 'click', 0, 0, count);
    if (count === 2) this.fire(target, 'dblclick', 0, 0, 2);
  }

  dispose(): void {
    this.hide();
    this.abort.abort();
    this.element.remove();
  }

  private bounds(): Bounds {
    const box = this.scope.getBoundingClientRect();
    return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
  }

  private place(): void {
    this.element.style.transform = `translate3d(${this.at.x.toFixed(1)}px, ${this.at.y.toFixed(1)}px, 0)`;
  }

  /** What the cursor points at, inside the desktop. */
  private under(): Element | undefined {
    const element = document.elementFromPoint(this.at.x, this.at.y);
    return element && this.scope.contains(element) && element !== this.element ? element : undefined;
  }

  /** pointerover/out and the data-pad-hover marks (the desktop's CSS shows hover states by them, :hover cannot be set). */
  private hover(): void {
    const target = this.under();
    const previous = this.hovered[0];
    if (target === previous) return;
    if (previous?.isConnected) {
      this.fire(previous, 'pointerout', -1, 0);
      this.fire(previous, 'mouseout', 0, 0);
    }
    const chain: Element[] = [];
    for (let node: Element | null = target ?? null; node && node !== this.scope; node = node.parentElement) chain.push(node);
    this.setHovered(chain);
    if (target) {
      this.fire(target, 'pointerover', -1, 0);
      this.fire(target, 'mouseover', 0, 0);
    }
  }

  private setHovered(chain: Element[]): void {
    for (const element of this.hovered) if (!chain.includes(element)) delete (element as HTMLElement).dataset[HOVER_MARK];
    for (const element of chain) (element as HTMLElement).dataset[HOVER_MARK] = '';
    this.hovered = chain;
  }

  private init(button: number, buttons: number, detail = 0): MouseEventInit {
    return {
      bubbles: true, cancelable: true, composed: true, view: window, detail,
      clientX: this.at.x, clientY: this.at.y, screenX: this.at.x + window.screenX, screenY: this.at.y + window.screenY,
      button: Math.max(0, button), buttons,
    };
  }

  /** Send one event; false when a listener called preventDefault. */
  private fire(target: Element, type: string, button: number, buttons: number, detail = 0): boolean {
    const init = this.init(button, buttons, detail);
    const event = type.startsWith('pointer')
      ? new PointerEvent(type, { ...init, button, pointerId: PAD_POINTER, pointerType: 'mouse', isPrimary: true, width: 1, height: 1, pressure: buttons ? 0.5 : 0 })
      : new MouseEvent(type, init);
    return target.dispatchEvent(event);
  }
}
