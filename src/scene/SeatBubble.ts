import './seatBubble.css';
import { t } from '../core/i18n.ts';

/** Seconds the leave animation may take before the bubble is removed anyway (no animation with reduced motion). */
const LEAVE_FALLBACK = 260;

/** What the bubble offers: sitting down (E) near a seat, or taking out the laptop (L) once seated. */
export type BubbleHint = 'sit' | 'laptop';
const KEYS: Record<BubbleHint, string> = { sit: 'E', laptop: 'L' };

/**
 * Speech bubble over the character's head: near a seat the E key and "sit down", seated (with the laptop put away)
 * the L key and "take out the laptop". It lives in the page, not in the 3D scene, so it always faces the screen,
 * sharp at any camera angle or zoom. It pops in when a seat is in reach or the character has sat down and shrinks
 * away when the character sits down, takes out the laptop or walks off.
 */
export class SeatBubble {
  private readonly element: HTMLDivElement;
  private readonly text: HTMLSpanElement;
  private readonly key: HTMLSpanElement;
  private readonly host: HTMLElement;
  private shown = false;
  private hint: BubbleHint = 'sit';
  private timer?: number;

  constructor(host: HTMLElement) {
    this.host = host;
    this.element = document.createElement('div');
    this.element.className = 'seat-bubble';
    this.element.setAttribute('aria-hidden', 'true');
    this.element.hidden = true;
    const body = document.createElement('div');
    body.className = 'seat-bubble-body';
    this.key = document.createElement('span');
    this.key.className = 'seat-bubble-key';
    this.text = document.createElement('span');
    this.text.className = 'seat-bubble-text';
    body.append(this.key, this.text);
    this.element.append(body);
    this.element.addEventListener('animationend', this.onAnimationEnd);
    host.append(this.element);
    this.paint();
    host.dataset.bubble = 'hidden';
  }

  setLanguage(): void {
    this.paint();
  }

  private paint(): void {
    this.element.dataset.hint = this.hint;
    this.key.textContent = KEYS[this.hint];
    this.text.textContent = t(this.hint === 'sit' ? 'bubble.sit' : 'bubble.laptop');
  }

  /**
   * Show or hide it; `x`/`y` place the tip of its tail (CSS pixels in the host). A new hint while it shows pops it
   * in again with the new key and words.
   */
  update(visible: boolean, x = 0, y = 0, hint: BubbleHint = this.hint): void {
    if (visible) this.element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    if (visible && hint !== this.hint) {
      this.hint = hint;
      this.paint();
      if (this.shown) {
        // Restart the pop-in animation for the new hint.
        delete this.element.dataset.state;
        void this.element.offsetWidth;
        this.element.dataset.state = 'in';
        this.host.dataset.bubble = `shown-${hint}`;
        return;
      }
    }
    if (visible === this.shown) return;
    this.shown = visible;
    window.clearTimeout(this.timer);
    if (visible) {
      this.element.hidden = false;
      this.element.dataset.state = 'in';
    } else {
      this.element.dataset.state = 'out';
      this.timer = window.setTimeout(this.finishLeave, LEAVE_FALLBACK);
    }
    this.host.dataset.bubble = visible ? (hint === 'sit' ? 'shown' : `shown-${hint}`) : 'hidden';
  }

  private readonly onAnimationEnd = (): void => {
    if (!this.shown) this.finishLeave();
  };

  private readonly finishLeave = (): void => {
    window.clearTimeout(this.timer);
    if (!this.shown) this.element.hidden = true;
  };

  dispose(): void {
    window.clearTimeout(this.timer);
    this.element.removeEventListener('animationend', this.onAnimationEnd);
    this.element.remove();
  }
}
