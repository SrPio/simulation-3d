import { getLanguage, t } from '../../core/i18n.ts';
import { SHARE_CARDS, drawShareCard, shareText, shareUrl, type ShareCardId } from './shareCard.ts';

let openDialogs = 0;
/** Whether a share dialog is up (the laptop's desktop then leaves the keys to it). */
export function shareDialogOpen(): boolean {
  return openDialogs > 0;
}

/** The networks a card's text and address can go to straight away (the picture itself only travels by Share or Save). */
function networkLinks(id: ShareCardId): { name: string; href: string }[] {
  const url = encodeURIComponent(shareUrl(id));
  const text = encodeURIComponent(shareText(id));
  return [
    { name: 'X', href: `https://twitter.com/intent/tweet?text=${text}` },
    { name: 'WhatsApp', href: `https://wa.me/?text=${text}` },
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
  ];
}

const FOCUSABLE = 'button:not([hidden]):not([disabled]), a[href]';

/**
 * The window that shares a card (shareCard.ts): its preview, Share (the system's share sheet with the picture, where the
 * browser can share files), Save picture, Copy link and links to post the text and address on a few networks. Over the
 * page and the laptop's desktop, the rest of the page inert meanwhile; keys stay inside it (caught in the capture phase
 * like the desktop's), Escape, ○/B or a press outside close it and the focus goes back where it was. Hook `data-share`
 * on the host: none | preparing | ready | failed.
 */
export class ShareDialog {
  private readonly parent: HTMLElement;
  private readonly host: HTMLElement;
  private root?: HTMLElement;
  private returnTo?: HTMLElement | null;
  private inerted: HTMLElement[] = [];
  private abort?: AbortController;
  private objectUrl?: string;
  /** Painted cards by id and language, so opening one again is instant. */
  private readonly painted = new Map<string, Blob>();
  private readonly click?: () => void;

  constructor(parent: HTMLElement, host: HTMLElement, options: { click?: () => void } = {}) {
    this.parent = parent;
    this.host = host;
    this.click = options.click;
    host.dataset.share = 'none';
  }

  get isOpen(): boolean {
    return !!this.root;
  }

  open(id: ShareCardId): void {
    this.close();
    openDialogs += 1;
    this.returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const card = SHARE_CARDS[id];
    const root = document.createElement('div');
    root.className = 'share-dialog';
    root.innerHTML = `
      <div class="share-window" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <button type="button" class="share-close" data-share-action="close" aria-label="${t('share.close')}">×</button>
        <figure class="share-preview" aria-busy="true">
          <img alt="${t('share.preview')}" hidden>
          <figcaption class="share-status"><span class="share-spinner" aria-hidden="true"></span>${t('share.preparing')}</figcaption>
        </figure>
        <div class="share-side">
          <h2 id="share-title">${t('share.title')}</h2>
          <p class="share-lead">${t('share.lead')}</p>
          <div class="share-actions">
            <button type="button" class="share-button is-primary" data-share-action="native" hidden disabled>${icon('share')}<span>${t('share.native')}</span></button>
            <button type="button" class="share-button" data-share-action="save" disabled>${icon('save')}<span>${t('share.save')}</span></button>
            <button type="button" class="share-button" data-share-action="copy">${icon('link')}<span>${t('share.copy')}</span></button>
          </div>
          <ul class="share-networks">${networkLinks(id).map((link) => `<li><a href="${link.href}" target="_blank" rel="noopener noreferrer">${link.name}</a></li>`).join('')}</ul>
        </div>
      </div>`;
    this.root = root;
    this.parent.append(root);
    this.inerted = Array.from(this.parent.children).filter((child): child is HTMLElement => child !== root && child instanceof HTMLElement && !child.inert);
    for (const element of this.inerted) element.inert = true;
    const abort = (this.abort = new AbortController());
    const { signal } = abort;
    window.addEventListener('keydown', this.onKey, { capture: true, signal });
    window.addEventListener('keyup', this.stop, { capture: true, signal });
    root.addEventListener('pointerdown', (event) => {
      if (event.target === root) this.close();
    }, { signal });
    root.addEventListener('click', (event) => {
      const action = (event.target as Element).closest<HTMLElement>('[data-share-action]')?.dataset.shareAction;
      if (!action) return;
      this.click?.();
      if (action === 'close') this.close();
      else if (action === 'native') void this.shareNative(id);
      else if (action === 'save') this.save(id);
      else if (action === 'copy') void this.copy(id, (event.target as Element).closest('button')!);
    }, { signal });
    root.querySelector<HTMLButtonElement>('[data-share-action="copy"]')?.focus({ preventScroll: true });
    this.host.dataset.share = 'preparing';
    void this.paint(id, card.file, signal);
  }

  close(): void {
    const root = this.root;
    if (!root) return;
    this.root = undefined;
    openDialogs = Math.max(0, openDialogs - 1);
    this.abort?.abort();
    this.abort = undefined;
    for (const element of this.inerted) element.inert = false;
    this.inerted = [];
    root.remove();
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = undefined;
    this.host.dataset.share = 'none';
    if (this.returnTo?.isConnected) this.returnTo.focus({ preventScroll: true });
    this.returnTo = undefined;
  }

  /** The gamepad while it is up: the cross moves the focus, ✕ presses, ○ closes. Returns whether it took the button. */
  pad(button: string): boolean {
    if (!this.root) return false;
    if (button === 'circle') this.close();
    else if (button === 'cross') (document.activeElement as HTMLElement | null)?.click();
    else if (button === 'up' || button === 'left') this.moveFocus(-1);
    else if (button === 'down' || button === 'right') this.moveFocus(1);
    return true;
  }

  private async paint(id: ShareCardId, file: string, signal: AbortSignal): Promise<void> {
    const key = `${id}:${getLanguage()}`;
    let blob = this.painted.get(key);
    try {
      if (!blob) {
        blob = await drawShareCard(id);
        this.painted.set(key, blob);
      }
    } catch {
      if (signal.aborted || !this.root) return;
      this.root.querySelector('.share-status')!.textContent = t('share.failed');
      this.host.dataset.share = 'failed';
      return;
    }
    if (signal.aborted || !this.root) return;
    const root = this.root;
    this.objectUrl = URL.createObjectURL(blob);
    const image = root.querySelector<HTMLImageElement>('.share-preview img')!;
    image.src = this.objectUrl;
    image.hidden = false;
    root.querySelector('.share-status')?.remove();
    root.querySelector('.share-preview')!.removeAttribute('aria-busy');
    const save = root.querySelector<HTMLButtonElement>('[data-share-action="save"]')!;
    save.disabled = false;
    const native = root.querySelector<HTMLButtonElement>('[data-share-action="native"]')!;
    const picture = new File([blob], file, { type: 'image/png' });
    if (navigator.canShare?.({ files: [picture] })) {
      native.hidden = false;
      native.disabled = false;
      native.focus({ preventScroll: true });
    } else save.classList.add('is-primary');
    this.host.dataset.share = 'ready';
  }

  private async shareNative(id: ShareCardId): Promise<void> {
    const blob = this.painted.get(`${id}:${getLanguage()}`);
    if (!blob) return;
    const picture = new File([blob], SHARE_CARDS[id].file, { type: 'image/png' });
    try {
      await navigator.share({ files: [picture], text: shareText(id) });
    } catch {
      // Cancelled, or the system refused: nothing to do, Save is still there.
    }
  }

  private save(id: ShareCardId): void {
    if (!this.objectUrl) return;
    const link = document.createElement('a');
    link.href = this.objectUrl;
    link.download = SHARE_CARDS[id].file;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
  }

  private async copy(id: ShareCardId, button: HTMLButtonElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(shareUrl(id));
    } catch {
      return;
    }
    const label = button.querySelector('span')!;
    label.textContent = t('share.copied');
    button.classList.add('is-done');
    setTimeout(() => {
      label.textContent = t('share.copy');
      button.classList.remove('is-done');
    }, 2000);
  }

  private focusables(): HTMLElement[] {
    return this.root ? Array.from(this.root.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
  }

  private moveFocus(step: number): void {
    const list = this.focusables();
    if (!list.length) return;
    const at = list.indexOf(document.activeElement as HTMLElement);
    list[(at + step + list.length) % list.length].focus({ preventScroll: true });
  }

  private readonly stop = (event: KeyboardEvent): void => {
    event.stopPropagation();
  };

  /** Keys while it is up: nothing behind sees them; Escape closes, Tab keeps the focus inside, arrows move it. */
  private readonly onKey = (event: KeyboardEvent): void => {
    if (!this.root) return;
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      this.moveFocus(event.shiftKey ? -1 : 1);
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      this.moveFocus(event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1);
    } else if (!this.root.contains(event.target as Node)) {
      event.preventDefault();
    }
  };
}

/** Small line icons for the buttons. */
function icon(kind: 'share' | 'save' | 'link'): string {
  const paths = {
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    save: '<path d="M12 3v12M7 10l5 5 5-5M5 20h14"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[kind]}</svg>`;
}

/** The share icon alone (for a toast's button). */
export function shareIcon(): string {
  return icon('share');
}

/** The small «Share» button shown on what can be shared (the album's sticker and pin). */
export function shareButton(id: ShareCardId, className = ''): string {
  return `<button type="button" class="share-chip ${className}" data-share-card="${id}" aria-label="${t('share.open')}" title="${t('share.open')}">${icon('share')}<span>${t('share.open')}</span></button>`;
}
