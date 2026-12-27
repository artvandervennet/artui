import { getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { ensureId, getTokenList, setAttribute } from '../../lib/dom';
import { emulateLightDismiss } from '../../lib/light-dismiss';
import { WCAG_FOCUS_ORDER, WCAG_INFO_AND_RELATIONSHIPS, WCAG_KEYBOARD, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './dialog.css';

import type { Problem } from '../../lib/dev-report';
import type { CommandEvent } from '../../lib/dom-types';

const HEADING = 'h1, h2, h3, h4, h5, h6, [role="heading"]';
const DESCRIPTION = '[data-artui-description]';
const CANCEL = '[data-artui-cancel]';
const CLOSE_BUTTON = 'button[command="close"], button[command="request-close"]';
const FORM_CLOSE_BUTTON = 'form[method="dialog"] button';
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
const CONTENT = `${FOCUSABLE}, img, svg, video, audio, canvas, iframe, object, picture`;

/**
 * `<artui-dialog><dialog id>…</dialog></artui-dialog>`, opened by any
 * `<button commandfor="<id>" command="show-modal">` on the page or by the
 * `open` attribute on the host.
 *
 * The `<dialog>` is ordinary page markup, so the triggers and the close
 * button work before any script runs. The element names the dialog after
 * its heading and description, closes it on a backdrop click, moves focus
 * to its content on open and back to the trigger on close, and keeps
 * `aria-expanded` on the triggers in step. Events are the native `close`
 * and `toggle` of the `<dialog>`.
 *
 * With `alert` on the host it is an alert dialog: role="alertdialog", no
 * backdrop dismiss, and focus on the button marked `data-artui-cancel`.
 *
 * With `drawer` it is a panel from the bottom edge on a narrow screen and
 * the same centred dialog on a wide one. dialog.css does all of that.
 */
export class ArtuiDialogElement extends ArtuiElement {
  /** Values this element wrote, so a value the page set itself is never overwritten. */
  #written = new Map<string, string | null>();
  #isHostOpen = false;
  #wasOpen = false;
  #returnTarget: HTMLElement | null = null;

  protected sync(): void {
    const dialog = this.#getDialog();
    if (!dialog) return;

    const isAlert = this.#isAlert();
    this.#applyHostOpen(dialog);
    this.#writeOwned(dialog, 'aria-labelledby', () =>
      getIdOf(dialog.querySelector(HEADING), 'artui-dialog-title'),
    );
    this.#writeOwned(dialog, 'aria-describedby', () =>
      getIdOf(dialog.querySelector(DESCRIPTION), 'artui-dialog-description'),
    );
    this.#writeOwned(dialog, 'role', () => (isAlert ? 'alertdialog' : null));
    // Escape still closes an alert dialog: it is the same answer as Cancel.
    this.#writeOwned(dialog, 'closedby', () =>
      isAlert || this.getAttribute('close-on-backdrop') === 'false' ? 'closerequest' : 'any',
    );

    for (const trigger of this.#getTriggers(dialog)) {
      setAttribute(trigger, 'aria-haspopup', 'dialog');
      setAttribute(trigger, 'aria-expanded', String(dialog.open));
    }

    if (dialog.open === this.#wasOpen) return;
    this.#wasOpen = dialog.open;
    if (dialog.open) focusInitial(dialog, isAlert);
    else this.#returnFocus(dialog);
  }

  protected override validate(): Problem | null {
    const dialog = this.#getDialog();
    if (!dialog) {
      return { wcag: WCAG_NAME_ROLE_VALUE, message: 'Put a <dialog> directly inside <artui-dialog>.' };
    }
    // An alert dialog's answers are its buttons and Escape, and its content
    // is the description, so the close button and content checks give way
    // to its own.
    const isAlert = this.#isAlert();
    return (
      getNameMisuse(dialog) ??
      getDescriptionMisuse(dialog) ??
      (isAlert ? getAlertMisuse(dialog) : getCloseButtonMisuse(dialog)) ??
      getTriggerMisuse(this.#getTriggers(dialog)) ??
      (dialog.open && !isAlert ? getContentMisuse(dialog) : null)
    );
  }

  protected override listen(signal: AbortSignal): void {
    // `command` doesn't bubble: catch it on the way down to the <dialog>.
    this.addEventListener('command', (event) => this.#handleCommand(event as CommandEvent), { capture: true, signal });
    emulateLightDismiss(this, signal);
  }

  #getDialog(): HTMLDialogElement | null {
    return this.querySelector(':scope > dialog');
  }

  #isAlert(): boolean {
    return this.hasAttribute('alert');
  }

  #getTriggers(dialog: HTMLDialogElement): HTMLButtonElement[] {
    if (!dialog.id) return [];
    const root = this.getRootNode() as Document | ShadowRoot;
    const buttons = root.querySelectorAll<HTMLButtonElement>('button[command="show-modal"][commandfor]');
    return [...buttons].filter((button) => button.getAttribute('commandfor') === dialog.id);
  }

  // Acts only when the host attribute changes: the dialog may have been
  // opened by a trigger or closed by the user without the host knowing.
  #applyHostOpen(dialog: HTMLDialogElement): void {
    const shouldOpen = this.hasAttribute('open');
    if (shouldOpen === this.#isHostOpen) return;
    this.#isHostOpen = shouldOpen;

    if (shouldOpen && !dialog.open) {
      this.#returnTarget = getFocusedOutside(dialog);
      dialog.showModal();
    } else if (!shouldOpen && dialog.open) {
      dialog.close();
    }
  }

  #writeOwned(dialog: HTMLDialogElement, attribute: string, getValue: () => string | null): void {
    const current = dialog.getAttribute(attribute);
    if (current !== null && current !== this.#written.get(attribute)) return;
    const value = getValue();
    setAttribute(dialog, attribute, value);
    this.#written.set(attribute, value);
  }

  // A framework click handler on the same button (Vue's @click="open = true",
  // React's onClick) can open or close the dialog through the host before
  // the command runs. Chrome warns about a command that would change nothing,
  // so it is cancelled. The trigger still becomes the focus return target,
  // because Safari does not focus a clicked button.
  #handleCommand(event: CommandEvent): void {
    const dialog = this.#getDialog();
    if (!dialog || event.target !== dialog) return;

    if (event.command === 'show-modal') {
      if (event.source instanceof HTMLElement) this.#returnTarget = event.source;
      if (dialog.open) event.preventDefault();
    }
    if ((event.command === 'close' || event.command === 'request-close') && !dialog.open) {
      event.preventDefault();
    }
  }

  // The browser returns focus on close, except where the trigger never got
  // focus (Safari does not focus a clicked button). Step in only then.
  #returnFocus(dialog: HTMLDialogElement): void {
    const target = this.#returnTarget;
    this.#returnTarget = null;
    if (!target?.isConnected) return;

    const active = document.activeElement;
    const isFocusLost = active === null || active === document.body || dialog.contains(active);
    if (isFocusLost) target.focus();
  }
}

defineElement('artui-dialog', ArtuiDialogElement);

function getIdOf(element: Element | null, prefix: string): string | null {
  return element ? ensureId(element, prefix) : null;
}

function getFocusedOutside(dialog: HTMLDialogElement): HTMLElement | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body || dialog.contains(active)) return null;
  return active;
}

/**
 * Content first: the close button gets focus only when nothing else can. In
 * an alert dialog the cancel button always does, so Enter never confirms by
 * accident.
 */
function focusInitial(dialog: HTMLDialogElement, isAlert: boolean): void {
  const cancel = isAlert ? dialog.querySelector<HTMLElement>(CANCEL) : null;
  if (cancel) {
    cancel.focus();
    return;
  }

  const active = document.activeElement;
  const isPlaced = active !== null && active !== dialog && dialog.contains(active) && !active.matches(CLOSE_BUTTON);
  if (isPlaced) return;

  const target =
    dialog.querySelector<HTMLElement>('[autofocus]') ??
    getContentFocusables(dialog)[0] ??
    dialog.querySelector<HTMLElement>(CLOSE_BUTTON);
  target?.focus();
}

function getContentFocusables(dialog: HTMLDialogElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => !element.matches(CLOSE_BUTTON));
}

// The title is the name: the element points aria-labelledby at the heading.
function getNameMisuse(dialog: HTMLDialogElement): Problem | null {
  if (!dialog.hasAttribute('aria-labelledby')) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'The dialog has no title. Add a heading inside the <dialog>, or point aria-labelledby at its title.',
    };
  }
  return getNameProblem(dialog, { subject: 'The dialog' });
}

function getDescriptionMisuse(dialog: HTMLDialogElement): Problem | null {
  const description = dialog.querySelector(DESCRIPTION);
  if (!description || !isPlaceholderText(description.textContent ?? '')) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: 'The description says nothing. Write it, or remove data-artui-description.',
  };
}

function getCloseButtonMisuse(dialog: HTMLDialogElement): Problem | null {
  const isCloseForDialog = (button: Element): boolean =>
    dialog.id !== '' && button.getAttribute('commandfor') === dialog.id;
  const hasCloseButton =
    [...dialog.querySelectorAll(CLOSE_BUTTON)].some(isCloseForDialog) ||
    dialog.querySelector(FORM_CLOSE_BUTTON) !== null;
  if (hasCloseButton) return null;

  const id = dialog.id || 'dialog-id';
  return {
    wcag: WCAG_KEYBOARD,
    message: `The dialog has no close button. Add <button type="button" commandfor="${id}" command="close" aria-label="Close"> inside it, with commandfor set to the dialog's id.`,
  };
}

function getAlertMisuse(dialog: HTMLDialogElement): Problem | null {
  const role = dialog.getAttribute('role');
  if (role !== 'alertdialog') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `role="${role}" hides the alert. Remove the role: alert sets role="alertdialog".`,
    };
  }
  if (dialog.getAttribute('closedby') === 'any') {
    return {
      message: 'An alert dialog waits for an answer, so a backdrop press must not close it. Remove closedby="any".',
    };
  }
  return getAlertDescriptionMisuse(dialog) ?? getCancelMisuse(dialog);
}

function getAlertDescriptionMisuse(dialog: HTMLDialogElement): Problem | null {
  const describedBy = dialog.getAttribute('aria-describedby');
  if (describedBy === null) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'An alert dialog needs a description. Add a <p data-artui-description> that says what will happen.',
    };
  }
  const root = dialog.getRootNode() as Document | ShadowRoot;
  const isResolved = getTokenList(dialog, 'aria-describedby').some((id) => root.getElementById(id) !== null);
  if (isResolved) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `The dialog has aria-describedby="${describedBy}", but no element has that id. Use the id of the element that says what will happen.`,
  };
}

function getCancelMisuse(dialog: HTMLDialogElement): Problem | null {
  const marked = dialog.querySelectorAll(CANCEL);
  const cancel = marked[0];
  if (!cancel) {
    return {
      wcag: WCAG_FOCUS_ORDER,
      message:
        'An alert dialog needs a cancel button. Put data-artui-cancel on the least destructive action, such as Cancel: focus starts there.',
    };
  }
  if (marked.length > 1) {
    return {
      wcag: WCAG_FOCUS_ORDER,
      message: 'More than one element has data-artui-cancel. Mark only the least destructive action.',
    };
  }
  if (cancel instanceof HTMLButtonElement && !cancel.disabled) return null;
  const what = cancel instanceof HTMLButtonElement ? 'a disabled <button>' : `a <${cancel.localName}>`;
  return {
    wcag: WCAG_FOCUS_ORDER,
    message: `data-artui-cancel is on ${what}. Put it on the enabled <button> that cancels.`,
  };
}

function getTriggerMisuse(triggers: HTMLButtonElement[]): Problem | null {
  const problems = triggers.map((trigger) =>
    getNameProblem(trigger, { subject: 'A button that opens the dialog', source: 'text' }),
  );
  return problems.find((problem) => problem !== null) ?? null;
}

// Checked only while open: content is often rendered when the dialog opens.
function getContentMisuse(dialog: HTMLDialogElement): Problem | null {
  const ownParts = new Set<Element | null>([
    dialog.querySelector(HEADING),
    dialog.querySelector(DESCRIPTION),
    dialog.querySelector(CLOSE_BUTTON),
  ]);
  const content = [...dialog.children].filter((child) => !ownParts.has(child));
  const hasContent = content.some(
    (child) => (child.textContent ?? '').trim() !== '' || child.matches(CONTENT) || child.querySelector(CONTENT) !== null,
  );
  if (!hasContent) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'The dialog has no content. Add what it is about after the close button.',
    };
  }
  if (getContentFocusables(dialog).length === 0) {
    return {
      wcag: WCAG_KEYBOARD,
      message: 'Only the close button can take focus. Add the control the dialog is for, such as a button.',
    };
  }
  return null;
}
