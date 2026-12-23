/** Builds the DOM of one toast for the toaster's shadow root. */

import { cloneTemplate, createElement } from '../../lib/dom';

import type { ToastType } from './toast-types';

export const TOAST_ID_ATTRIBUTE = 'data-artui-toast-id';
export const TOAST_STATE_ATTRIBUTE = 'data-artui-toast-state';
export const ACTION_CLASS = 'artui-toast__action';
export const CLOSE_CLASS = 'artui-toast__close';

export interface ToastContent {
  id: string;
  type: ToastType;
  title: string;
  description: string;
  actionLabel: string | null;
}

const ICON_ATTRIBUTES =
  'width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';

const TYPE_ICONS: Record<ToastType, string> = {
  info: `<svg ${ICON_ATTRIBUTES}><circle cx="8" cy="8" r="6.5"/><line x1="8" y1="7.5" x2="8" y2="11.25"/><circle cx="8" cy="5" r="0.4" fill="currentColor" stroke="none"/></svg>`,
  success: `<svg ${ICON_ATTRIBUTES}><path d="M3 8.5 6.25 11.75 13 5"/></svg>`,
  warning: `<svg ${ICON_ATTRIBUTES}><path d="M8 2.25 14.5 13.25 1.5 13.25 Z"/><line x1="8" y1="6.25" x2="8" y2="9.5"/><circle cx="8" cy="11.4" r="0.4" fill="currentColor" stroke="none"/></svg>`,
  error: `<svg ${ICON_ATTRIBUTES}><circle cx="8" cy="8" r="6.5"/><line x1="5.5" y1="5.5" x2="10.5" y2="10.5"/><line x1="10.5" y1="5.5" x2="5.5" y2="10.5"/></svg>`,
};

const CLOSE_ICON =
  '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/></svg>';

// The colour and icon carry the type for sighted users; this prefix carries it in text (WCAG 1.4.1).
const TYPE_LABELS: Record<ToastType, string> = {
  info: 'Information: ',
  success: 'Success: ',
  warning: 'Warning: ',
  error: 'Error: ',
};

/**
 * Returns the `<li>` for one toast. Text from the caller only ever goes in
 * through `textContent`; markup is parsed from the constants above alone.
 */
export function createToastItem(content: ToastContent): HTMLLIElement {
  const item = createElement('li', {
    class: `artui-toast artui-toast--${content.type}`,
    part: 'toast',
    [TOAST_ID_ATTRIBUTE]: content.id,
    [TOAST_STATE_ATTRIBUTE]: 'visible',
  });

  const icon = createElement('span', { class: 'artui-toast__icon', part: 'icon', 'aria-hidden': 'true' });
  icon.append(cloneTemplate(TYPE_ICONS[content.type]));

  item.append(icon, createBody(content));
  if (content.actionLabel !== null) {
    item.append(createElement('button', { class: ACTION_CLASS, part: 'action', type: 'button' }, content.actionLabel));
  }
  item.append(createCloseButton());
  return item;
}

function createBody(content: ToastContent): HTMLElement {
  const body = createElement('div', { class: 'artui-toast__body' });
  const title = createElement('p', { class: 'artui-toast__title', part: 'title' });
  title.append(createElement('span', { class: 'artui-visually-hidden' }, TYPE_LABELS[content.type]), content.title);
  body.append(title);
  if (content.description !== '') {
    body.append(createElement('p', { class: 'artui-toast__description', part: 'description' }, content.description));
  }
  return body;
}

function createCloseButton(): HTMLButtonElement {
  const close = createElement('button', {
    class: CLOSE_CLASS,
    part: 'close',
    type: 'button',
    'aria-label': 'Dismiss notification',
  });
  close.append(cloneTemplate(CLOSE_ICON));
  return close;
}
