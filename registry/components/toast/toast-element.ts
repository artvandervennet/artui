/**
 * `<artui-toaster>` and the `toast` API.
 *
 * A toast exists only when script asks for one, so there is no fallback
 * markup. `toast.show()` (or a shortcut) hands the toast to the page's one
 * `<artui-toaster>`, creating it when the page has none. The toaster renders
 * the toast in its shadow root, announces it through a live region, runs its
 * timer and removes it again.
 */

import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { createElement, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { adoptStyles } from '../../lib/shadow';

import {
  ACTION_CLASS,
  CLOSE_CLASS,
  TOAST_ID_ATTRIBUTE,
  TOAST_STATE_ATTRIBUTE,
  createToastItem,
  updateTimerBar,
} from './toast-item';
import { TOASTER_TAG, getDefaultDuration, getMaxVisible, getToasterProblem, resolveToast } from './toast-rules';
import { TOAST_STYLES } from './toast-styles';
import { ToastTimers } from './toast-timers';
import './toast.css';

import type { Problem } from '../../lib/dev-report';
import type { LiveRegion } from '../../lib/live-region';
import type { ResolvedToast } from './toast-rules';
import type { ToastApi, ToastHandle, ToastOptions, ToastType } from './toast-types';

export type {
  ToastAction,
  ToastApi,
  ToastHandle,
  ToastOptions,
  ToastPosition,
  ToastShortcutOptions,
  ToastType,
} from './toast-types';

// Fallback for when no transitionend arrives: reduced motion, or the styles never loaded.
const REMOVE_AFTER_MS = 300;
// How long a toaster in a hidden tab, which draws no frames, waits before it announces.
const HIDDEN_PAGE_WAIT = 100;
const MISUSE_ATTRIBUTE = 'data-artui-misused';

/**
 * Shows toasts from any script. The page's `<artui-toaster>` renders them;
 * when there is none, the first call adds one to `<body>`. An empty or
 * placeholder title or action label is a compile error.
 */
export const toast: ToastApi = {
  show: (options) => getToaster().show(options),
  success: (title, options) => getToaster().show({ ...options, title, type: 'success' }),
  error: (title, options) => getToaster().show({ ...options, title, type: 'error' }),
  warning: (title, options) => getToaster().show({ ...options, title, type: 'warning' }),
  info: (title, options) => getToaster().show({ ...options, title, type: 'info' }),
};

interface ToastRecord {
  id: string;
  toast: ResolvedToast;
  item: HTMLLIElement;
  returnFocusTo: HTMLElement | null;
  removalTimer: ReturnType<typeof setTimeout> | null;
  isLeaving: boolean;
  resolveDone: () => void;
}

/**
 * `<artui-toaster position="bottom-right" max-visible="3" default-duration="10000">`,
 * one per page. Attributes: `position` (default: top, inline end),
 * `max-visible` (default: no limit; the oldest toast makes way) and
 * `default-duration` in milliseconds, or `"none"` to keep toasts until they
 * are dismissed (default 10000).
 *
 * Its shadow root holds a manual popover in the top layer with a polite
 * (`role="status"`) and an assertive (`role="alert"`) live region and the
 * list of toasts. Timers pause while a toast is hovered or holds focus,
 * while the page is hidden and when the user prefers reduced motion. Esc
 * dismisses the focused toast; Alt+T moves focus to the newest toast. A toast
 * that goes by itself shows the time it has left as a shrinking bar.
 */
export class ArtuiToasterElement extends ArtuiElement {
  readonly #root: ShadowRoot;
  readonly #container: HTMLDivElement;
  readonly #list: HTMLOListElement;
  readonly #politeRegion: LiveRegion;
  readonly #assertiveRegion: LiveRegion;
  readonly #records = new Map<string, ToastRecord>();
  readonly #timers = new ToastTimers<ToastRecord>(
    (record) => this.#dismiss(record),
    (record, state) => updateTimerBar(record.item, state),
  );
  #toastCount = 0;
  #isPopoverOpen = false;
  #isListening = false;
  #pendingAnnouncements: Array<() => void> = [];
  #cancelListening: (() => void) | null = null;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: 'open' });
    adoptStyles(this.#root, TOAST_STYLES);

    this.#container = createElement('div', {
      class: 'artui-toast-container',
      popover: 'manual',
      role: 'region',
      'aria-label': 'Notifications',
    });
    // Both regions exist before the first toast, so screen readers are already listening.
    this.#politeRegion = createLiveRegion(this.#container, 'polite');
    this.#assertiveRegion = createLiveRegion(this.#container, 'assertive');
    this.#list = createElement('ol', { class: 'artui-toast-region' });
    this.#container.append(this.#list);
    this.#root.append(this.#container);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Some screen readers miss a message in a live region that was added in
    // the same task: they hear a region only once a frame has drawn it. A
    // toaster that `toast()` adds, or one that upgrades as its module loads,
    // holds its first announcements until then.
    this.#isListening = false;
    this.#cancelListening = afterNextFrame(() => {
      this.#isListening = true;
      for (const announce of this.#pendingAnnouncements.splice(0)) announce();
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#cancelListening?.();
    this.#pendingAnnouncements = [];
    // Leaving the page hides the popover without a toggle event.
    this.#isPopoverOpen = false;
    for (const record of this.#records.values()) this.#remove(record);
  }

  /** Renders and announces a toast. `toast.show()` is the usual way in. */
  show<T extends string, L extends string>(options: ToastOptions<T, L>): ToastHandle {
    this.#toastCount += 1;
    const id = `artui-toast-${this.#toastCount}`;
    const resolved = resolveToast(options, getDefaultDuration(this));
    const item = createToastItem({
      id,
      type: resolved.type,
      title: resolved.title,
      description: resolved.description,
      actionLabel: resolved.action?.label ?? null,
      hasTimer: resolved.duration !== null,
    });
    setAttribute(item, MISUSE_ATTRIBUTE, resolved.problem !== null);

    let resolveDone = (): void => {};
    const done = new Promise<void>((resolve) => {
      resolveDone = resolve;
    });
    const record: ToastRecord = {
      id,
      toast: resolved,
      item,
      returnFocusTo: this.#getReturnFocusTarget(),
      removalTimer: null,
      isLeaving: false,
      resolveDone,
    };

    this.#records.set(id, record);
    this.#list.append(item);
    const region = isAssertive(resolved.type) ? this.#assertiveRegion : this.#politeRegion;
    const announce = (): void => region.announce(getAnnouncement(resolved));
    if (this.#isListening) announce();
    else this.#pendingAnnouncements.push(announce);
    this.#timers.start(record, resolved.duration);
    // Synchronous, so a misuse report's stack trace leads back to the caller.
    this.update();

    return { id, dismiss: () => this.#dismiss(record), done };
  }

  protected sync(): void {
    if (!this.#isPopoverOpen) {
      this.#container.showPopover();
      this.#isPopoverOpen = true;
    }
    this.#collapseOverflow();
  }

  protected override validate(): Problem | null {
    return getToasterProblem(this) ?? this.#getToastProblem();
  }

  protected override listen(signal: AbortSignal): void {
    const root = this.#root;
    root.addEventListener('click', (event) => this.#handleClick(event), { signal });
    root.addEventListener('keydown', (event) => this.#handleKeydown(event as KeyboardEvent), { signal });
    root.addEventListener('focusin', (event) => this.#handleFocus(event, true), { signal });
    root.addEventListener('focusout', (event) => this.#handleFocus(event, false), { signal });
    // pointerenter and pointerleave do not bubble, but their capture phase still passes the
    // container. Not the root: Chrome sends neither event when only a shadow root listens.
    const container = this.#container;
    container.addEventListener('pointerenter', (event) => this.#handleHover(event, true), { capture: true, signal });
    container.addEventListener('pointerleave', (event) => this.#handleHover(event, false), { capture: true, signal });
    container.addEventListener(
      'toggle',
      (event) => {
        this.#isPopoverOpen = (event as ToggleEvent).newState === 'open';
      },
      { signal },
    );

    window.addEventListener('keydown', (event) => this.#handleShortcut(event), { signal });
    this.#timers.listen(signal);
  }

  #handleClick(event: Event): void {
    const button = (event.target as Element).closest('button');
    const record = button ? this.#findRecord(button) : null;
    if (!button || !record) return;

    const action = record.toast.action;
    if (button.classList.contains(ACTION_CLASS) && typeof action?.onAction === 'function') {
      action.onAction();
    }
    this.#dismiss(record);
  }

  #handleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    const record = this.#findRecord(event.target as Element);
    if (!record) return;
    // Esc belongs to the toast here, not to a dialog or menu further up.
    event.stopPropagation();
    this.#dismiss(record);
  }

  #handleShortcut(event: KeyboardEvent): void {
    if (!isFocusShortcut(event)) return;
    const record = this.#getNewestRecord();
    if (!record) return;
    event.preventDefault();
    const target =
      record.item.querySelector<HTMLElement>(`.${ACTION_CLASS}`) ??
      record.item.querySelector<HTMLElement>(`.${CLOSE_CLASS}`);
    target?.focus();
  }

  #handleFocus(event: Event, isFocused: boolean): void {
    const record = this.#findRecord(event.target as Element);
    if (record) this.#timers.setPaused(record, 'focus', isFocused);
  }

  #handleHover(event: Event, isHovered: boolean): void {
    const target = event.target as Element;
    // pointerenter fires for every element entered; only the toast itself counts.
    if (!target.hasAttribute(TOAST_ID_ATTRIBUTE)) return;
    const record = this.#findRecord(target);
    if (record) this.#timers.setPaused(record, 'hover', isHovered);
  }

  #findRecord(node: Element): ToastRecord | null {
    const id = node.closest(`[${TOAST_ID_ATTRIBUTE}]`)?.getAttribute(TOAST_ID_ATTRIBUTE);
    return id ? (this.#records.get(id) ?? null) : null;
  }

  // Assertive toasts first: they are the ones a user most needs to act on.
  #getNewestRecord(): ToastRecord | null {
    const active = this.#getActiveRecords();
    const assertive = active.filter((record) => isAssertive(record.toast.type));
    return (assertive.length > 0 ? assertive : active).at(-1) ?? null;
  }

  #getActiveRecords(): ToastRecord[] {
    return [...this.#records.values()].filter((record) => !record.isLeaving);
  }

  #getReturnFocusTarget(): HTMLElement | null {
    const active = getDeepActiveElement();
    // Shown from inside another toast: that toast is about to go, so inherit where it returns to.
    const owner = active && this.#root.contains(active) ? this.#findRecord(active) : null;
    return owner ? owner.returnFocusTo : active;
  }

  #collapseOverflow(): void {
    const active = this.#getActiveRecords();
    const overflow = active.length - getMaxVisible(this);
    for (const record of active.slice(0, Math.max(0, overflow))) this.#dismiss(record);
  }

  #dismiss(record: ToastRecord): void {
    if (record.isLeaving) return;
    this.#timers.cancel(record);
    record.isLeaving = true;
    if (record.item.contains(this.#root.activeElement)) this.#moveFocusFrom(record);

    record.item.setAttribute(TOAST_STATE_ATTRIBUTE, 'leaving');
    record.item.addEventListener('transitionend', (event) => {
      if (event.target === record.item) this.#remove(record);
    });
    record.removalTimer = setTimeout(() => this.#remove(record), REMOVE_AFTER_MS);
  }

  // The focused toast is going away: keep focus in the stack, or send it back where it came from.
  #moveFocusFrom(record: ToastRecord): void {
    const neighbour = this.#getNeighbour(record);
    const target = neighbour?.item.querySelector<HTMLElement>(`.${CLOSE_CLASS}`) ?? record.returnFocusTo;
    target?.focus();
  }

  #getNeighbour(record: ToastRecord): ToastRecord | null {
    let previous: ToastRecord | null = null;
    let isAfterRecord = false;
    for (const other of this.#records.values()) {
      if (other === record) {
        isAfterRecord = true;
      } else if (!other.isLeaving) {
        if (isAfterRecord) return other;
        previous = other;
      }
    }
    return previous;
  }

  #remove(record: ToastRecord): void {
    if (!this.#records.delete(record.id)) return;
    this.#timers.cancel(record);
    if (record.removalTimer !== null) clearTimeout(record.removalTimer);
    record.item.remove();
    record.resolveDone();
    // A misused toast that is gone no longer needs reporting.
    this.requestUpdate();
  }

  #getToastProblem(): Problem | null {
    for (const record of this.#records.values()) {
      if (record.toast.problem) return record.toast.problem;
    }
    return null;
  }
}

defineElement(TOASTER_TAG, ArtuiToasterElement);

function getToaster(): ArtuiToasterElement {
  const existing = document.querySelector<ArtuiToasterElement>(TOASTER_TAG);
  if (existing) return existing;
  const created = document.createElement(TOASTER_TAG) as ArtuiToasterElement;
  document.body.append(created);
  return created;
}

/**
 * Runs `callback` in a task after the next frame is drawn, or after a short
 * wait where no frame is drawn, as in a hidden tab. Returns a cancel function.
 */
function afterNextFrame(callback: () => void): () => void {
  let timer = setTimeout(finish, HIDDEN_PAGE_WAIT);
  const frame = requestAnimationFrame(() => {
    clearTimeout(timer);
    // A frame callback runs before that frame is drawn.
    timer = setTimeout(finish, 0);
  });
  function finish(): void {
    cancelAnimationFrame(frame);
    callback();
  }
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}

function getAnnouncement(resolved: ResolvedToast): string {
  const parts = [resolved.title, resolved.description];
  // The announcement carries no control names, so it says there is something to act on.
  if (resolved.action) parts.push('Actions available');
  return parts
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .map((part) => (/[.!?]$/.test(part) ? part : `${part}.`))
    .join(' ');
}

function getDeepActiveElement(): HTMLElement | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active instanceof HTMLElement ? active : null;
}

function isFocusShortcut(event: KeyboardEvent): boolean {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  // On macOS Option+T types "†", so the physical key decides there.
  return event.code === 'KeyT' || event.key.toLowerCase() === 't';
}

function isAssertive(type: ToastType): boolean {
  return type === 'warning' || type === 'error';
}
