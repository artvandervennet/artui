import { getAccessibleName, getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { createElement, isAttributeOn, setAttribute, setText } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { adoptStyles, attachSlottedShadow } from '../../lib/shadow';
import { WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './share.css';

import type { Problem } from '../../lib/dev-report';
import type { LiveRegion } from '../../lib/live-region';

/** What the host's `data-state` says: what the button does next, or what it just did. */
export type ShareState = 'share' | 'copy' | 'copied' | 'manual';

/** How the link went out: the share sheet, the clipboard, or the field to copy by hand. */
export type ShareVia = 'sheet' | 'clipboard' | 'manual';

/** Detail of `artui-share`. */
export interface ShareDetail {
  via: ShareVia;
  url: string;
}

export const SHARE_EVENT = 'artui-share';

const WORDING = '[data-artui-wording]';
const WORDING_STATES = ['share', 'copy', 'copied'];
const COPIED_MS = 3000;
const DEFAULT_COPIED_LABEL = 'Link copied';
const DEFAULT_MANUAL_LABEL = 'Copy this link';
const NO_BREAK_SPACE = '\u00A0';
// A display rule on ::part(manual) from the page would beat the UA's [hidden]
// rule; an important rule inside the shadow root beats any page rule.
const SHADOW_STYLES = '[hidden] { display: none !important; }';

/**
 * `<artui-share url text share-title>` around a `<button>`: a press opens the
 * browser's share sheet with the link, or copies the link where there is no
 * sheet (or with `copy-only`), or, where the clipboard refuses, shows a
 * read-only field with the link selected to copy by hand.
 *
 * The host's `data-state` is `share`, `copy`, `copied` (for three seconds
 * after copying) or `manual`. Elements in the button marked
 * `data-artui-wording="share" | "copy" | "copied"` are its words for each
 * state; `share.css` shows the one for the current state. "Link copied" is
 * also said in a polite status message. Messages: `copied-label`,
 * `manual-label`. After the link went out the host fires `artui-share` with
 * `{ via, url }`. Parts: `manual`, `label`, `address`.
 */
export class ArtuiShareElement extends ArtuiElement {
  readonly #root = attachSlottedShadow(this);
  readonly #status: LiveRegion;
  readonly #manual = createElement('div', { part: 'manual', hidden: '' });
  readonly #label = createElement('label', { part: 'label', for: 'address' });
  readonly #address = createElement('input', { part: 'address', id: 'address', type: 'text', readonly: '' });
  #transientState: 'copied' | 'manual' | null = null;
  #lastMessage = '';
  #resetTimer: ReturnType<typeof setTimeout> | undefined;
  #isBusy = false;

  constructor() {
    super();
    adoptStyles(this.#root, SHADOW_STYLES);
    // Outside the button: a button's content is presentational, so a live
    // region inside it is not reliably announced.
    this.#status = createLiveRegion(this.#root);
    this.#manual.append(this.#label, this.#address);
    this.#root.append(this.#manual);
  }

  /**
   * Opens the share sheet. Resolves false where there is none or the browser
   * refused to open it, which it does outside a press; closing the sheet
   * without choosing an app counts as done. Never copies.
   */
  async share(): Promise<boolean> {
    const url = this.#getUrl();
    if (url === null || !this.#canShare()) return false;

    const data = this.#getShareData(url);
    if (navigator.canShare && !navigator.canShare(data)) return false;
    try {
      await navigator.share(data);
    } catch (error) {
      return (error as { name?: unknown } | null)?.name === 'AbortError';
    }
    this.#sent('sheet', url);
    return true;
  }

  /** Copies the link. Resolves false when it could only show the field to copy it by hand. */
  async copy(): Promise<boolean> {
    const url = this.#getUrl();
    if (url === null) return false;

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      this.#showManual(url);
      return false;
    }
    if (!this.isConnected) return true;
    this.#manual.hidden = true;
    this.#setTransient('copied');
    this.#announce(this.getAttribute('copied-label') || DEFAULT_COPIED_LABEL);
    this.#resetTimer = setTimeout(() => {
      this.#status.announce('');
      this.#setTransient(null);
    }, COPIED_MS);
    this.#sent('clipboard', url);
    return true;
  }

  protected sync(): void {
    setText(this.#label, this.getAttribute('manual-label') || DEFAULT_MANUAL_LABEL);
    setAttribute(this, 'data-state', this.#transientState ?? (this.#canShare() ? 'share' : 'copy'));
  }

  protected override validate(): Problem | null {
    const button = this.querySelector('button');
    if (!button) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: 'Put the <button> that shares inside <artui-share>, such as <button type="button">Share</button>.',
      };
    }
    return (
      getWordingProblem(button) ??
      getNameProblem(button, { subject: 'The share button', source: 'text', shouldRejectConflicts: true }) ??
      this.#getUrlProblem()
    );
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.#address.addEventListener('focus', () => this.#address.select(), { signal });
    signal.addEventListener('abort', () => {
      clearTimeout(this.#resetTimer);
      this.#transientState = null;
      this.#manual.hidden = true;
    });
  }

  #handleClick(event: MouseEvent): void {
    // Clicks in the shadow root (the field) reach the host retargeted; the path still starts there.
    const origin = event.composedPath()[0];
    const button = origin instanceof Element ? origin.closest('button') : null;
    if (event.defaultPrevented || !button || button !== this.querySelector('button')) return;
    if (button.getAttribute('aria-disabled') === 'true') return;
    void this.#press();
  }

  // A second press while the sheet is open would make navigator.share()
  // reject, which is not a cancel, and copy behind the open sheet.
  async #press(): Promise<void> {
    if (this.#isBusy) return;
    this.#isBusy = true;
    try {
      if (!(await this.share())) await this.copy();
    } finally {
      this.#isBusy = false;
    }
  }

  #canShare(): boolean {
    return !isAttributeOn(this, 'copy-only') && typeof navigator.share === 'function';
  }

  /** The address that goes out, or null when `url` is not a web address. */
  #getUrl(): string | null {
    const raw = this.getAttribute('url')?.trim();
    if (!raw) {
      return document.querySelector<HTMLLinkElement>('link[rel="canonical"][href]')?.href || location.href;
    }
    return toWebAddress(raw);
  }

  // With words, the link goes inside them, on a line of its own: given both
  // apart, the apps in the share sheet of a Mac or an iPhone (Messages, Mail,
  // WhatsApp) send the address and drop the words.
  #getShareData(url: string): ShareData {
    const text = this.getAttribute('text');
    const title = this.getAttribute('share-title');
    return { ...(text ? { text: `${text}\n${url}` } : { url }), ...(title ? { title } : {}) };
  }

  #getUrlProblem(): Problem | null {
    const raw = this.getAttribute('url')?.trim();
    if (!raw || toWebAddress(raw) !== null) return null;
    return {
      message: `url="${raw}" is not a web address. Use an http(s) address or a path such as "/lists/kerst", or leave url out to share this page.`,
    };
  }

  #showManual(url: string): void {
    if (!this.isConnected) return;
    this.#address.value = url;
    this.#manual.hidden = false;
    this.#setTransient('manual');
    // Focus says what happened: the user hears the field's label and the link.
    this.#address.focus();
    this.#address.select();
    this.#sent('manual', url);
  }

  #setTransient(state: 'copied' | 'manual' | null): void {
    clearTimeout(this.#resetTimer);
    this.#transientState = state;
    this.update();
  }

  // VoiceOver skips a message equal to the one before, even after the region
  // was emptied. A no-break space makes it differ without being read out.
  #announce(message: string): void {
    const text = message === this.#lastMessage ? `${message}${NO_BREAK_SPACE}` : message;
    this.#lastMessage = text;
    this.#status.announce(text);
  }

  #sent(via: ShareVia, url: string): void {
    if (this.isConnected) this.emit<ShareDetail>(SHARE_EVENT, { via, url });
  }
}

defineElement('artui-share', ArtuiShareElement);

function toWebAddress(raw: string): string | null {
  if (!URL.canParse(raw, document.baseURI)) return null;
  const url = new URL(raw, document.baseURI);
  return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
}

// share.css shows one wording per state and falls back to "copy", so a
// button without that wording, or with an empty one, is nameless in some state.
function getWordingProblem(button: HTMLButtonElement): Problem | null {
  const wordings = [...button.querySelectorAll(WORDING)];
  if (wordings.length === 0) return null;

  for (const wording of wordings) {
    const state = wording.getAttribute('data-artui-wording') ?? '';
    if (!WORDING_STATES.includes(state)) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `data-artui-wording="${state}" is not a state. Use "share", "copy" or "copied".`,
      };
    }
    if (isPlaceholderText(getAccessibleName(wording, 'text'))) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `The "${state}" wording has no text, so the button has no name while it shows. Write the words for it.`,
      };
    }
  }

  if (wordings.some((wording) => wording.getAttribute('data-artui-wording') === 'copy')) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message:
      'The button has wordings but no data-artui-wording="copy", which shows when nothing else fits. Add one, such as <span data-artui-wording="copy">Copy link</span>.',
  };
}
