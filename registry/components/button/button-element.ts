import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { isAttributeOn, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './button.css';

import type { AccessibleText } from '../../lib/a11y-types';
import type { Problem } from '../../lib/dev-report';

const NO_BREAK_SPACE = '\u00A0';
// NOTE: lib/a11y-types.ts's PLACEHOLDER_TEXTS lacks these; they belong there.
/** Button names that say nothing about what the button does, in lower case: compared case-blind. */
export const BUTTON_PLACEHOLDER_NAMES = ['button', 'click', 'click here', 'here', 'icon'] as const;

/** A name that says what the button does: not empty, not "icon", "button" or "click here", in any case. */
export type ButtonText<T extends string> =
  Lowercase<T> extends (typeof BUTTON_PLACEHOLDER_NAMES)[number] ? never : AccessibleText<T>;
// Content a <button> may not hold: a press on it would reach two controls.
const INTERACTIVE =
  'a[href], button, input, select, textarea, details, iframe, label, audio[controls], video[controls], [tabindex], [contenteditable]:not([contenteditable="false"]), [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="tab"]';

/**
 * `<artui-button>` around one `<button>`: a native button with the common
 * mistakes ruled out. The button keeps its own behaviour; the element adds
 * `type="button"` when the author left `type` out, hides the icons inside
 * from screen readers, and blocks every activation (click, Enter, Space, a
 * form's implicit submit) while the button has `aria-disabled="true"`.
 *
 *   <artui-button><button type="button">Save</button></artui-button>
 *
 * `pending` keeps the button focusable and its size, marks it
 * aria-disabled and ignores activation. Only with `pending-label` does it
 * say anything: that text, once, in a polite status message. In development it reports a button
 * without a usable name, a link or `role="button"` in its place, and
 * interactive content inside it, and warns about `aria-pressed`.
 */
export class ArtuiButtonElement extends ArtuiElement {
  readonly #liveRegion = createLiveRegion(attachSlottedShadow(this));
  /** Whether this element wrote the button's aria-disabled, so it may take it away. */
  #ownsAriaDisabled = false;
  /** null until the first sync, so a button pending on load is not announced. */
  #wasPending: boolean | null = null;
  #lastMessage = '';

  /** Whether the app is busy with the last press: the button ignores activation meanwhile. */
  get pending(): boolean {
    return isAttributeOn(this, 'pending');
  }

  // Boolean(): a framework may assign undefined, which toggleAttribute would
  // read as "flip".
  set pending(value: boolean) {
    this.toggleAttribute('pending', Boolean(value));
  }

  protected sync(): void {
    const button = this.#getButton();
    if (!button) return;

    if (!button.hasAttribute('type')) button.setAttribute('type', 'button');
    hideIcons(button);
    this.#syncPending(button);
  }

  protected override validate(): Problem | null {
    const button = this.#getButton();
    reportWarning(this, button?.hasAttribute('aria-pressed') ? PRESSED_WARNING : null);
    return getMisuse(this);
  }

  // Capture, so the block runs before any handler on the button, the
  // app's own included, and before a framework's root listener.
  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClickCapture(event), { capture: true, signal });
  }

  #getButton(): HTMLButtonElement | null {
    return this.querySelector(':scope > button');
  }

  #syncPending(button: HTMLButtonElement): void {
    const pending = this.pending;
    if (pending && button.getAttribute('aria-disabled') !== 'true') {
      button.setAttribute('aria-disabled', 'true');
      this.#ownsAriaDisabled = true;
    } else if (!pending && this.#ownsAriaDisabled) {
      button.removeAttribute('aria-disabled');
      this.#ownsAriaDisabled = false;
    }

    // Silent without pending-label: a bare "Loading" on every press is noise.
    // The author who writes one has a message worth saying.
    const label = this.getAttribute('pending-label')?.trim();
    if (pending && this.#wasPending === false && label) {
      this.#announce(label);
    } else if (!pending && this.#wasPending) {
      this.#liveRegion.announce('');
    }
    this.#wasPending = pending;
  }

  // A press while pending or aria-disabled must not reach the app: no
  // click handler runs, and a submit button does not submit.
  #handleClickCapture(event: MouseEvent): void {
    const button = this.#getButton();
    if (!button || !(event.target instanceof Node) || !button.contains(event.target)) return;
    if (!this.pending && button.getAttribute('aria-disabled') !== 'true') return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  // VoiceOver skips a message equal to the one before, even after the region
  // was emptied. A no-break space makes it differ without being read out.
  #announce(message: string): void {
    const text = message === this.#lastMessage ? `${message}${NO_BREAK_SPACE}` : message;
    this.#lastMessage = text;
    this.#liveRegion.announce(text);
  }
}

defineElement('artui-button', ArtuiButtonElement);

const PRESSED_WARNING: Problem = {
  wcag: WCAG_NAME_ROLE_VALUE,
  message:
    'The button has aria-pressed, which makes it a toggle button. Use <artui-toggle>: it keeps aria-pressed in step with every press.',
};

// The icons are decoration: the button's name comes from its text,
// aria-label or aria-labelledby. Icons already inside a hidden element
// stay as they are, so the server HTML of the React and Vue layers matches.
function hideIcons(button: HTMLButtonElement): void {
  for (const icon of button.querySelectorAll('svg, [data-artui-icon]')) {
    if (!icon.parentElement?.closest('[aria-hidden="true"]')) setAttribute(icon, 'aria-hidden', 'true');
  }
}

function getMisuse(host: HTMLElement): Problem | null {
  const fake = host.querySelector('[role="button"]:not(button)');
  if (fake) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `A <${fake.localName}> has role="button". Use a real <button>: it takes focus, and Enter and Space press it, without a script.`,
    };
  }

  if (host.querySelector('artui-tooltip')) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'Put <artui-tooltip> around <artui-button>, not inside it: <artui-tooltip kind="label"><artui-button><button type="button">…</button></artui-button><span role="tooltip" popover="manual">Delete list</span></artui-tooltip>.',
    };
  }

  const buttons = host.querySelectorAll(':scope > button');
  const link = host.querySelector('a[href]');
  if (buttons.length === 0 && link) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'A link that looks like a button is a matter of styling: style the <a> yourself and leave <artui-button> out. <artui-button> wraps a <button>, which acts on the page instead of going somewhere.',
    };
  }
  if (buttons.length === 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: host.querySelector('button')
        ? 'Put the <button> directly inside <artui-button>, without an element around it.'
        : 'Put one <button> directly inside <artui-button>, such as <button type="button">Save</button>.',
    };
  }
  if (host.children.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: '<artui-button> wraps one <button> and nothing else. Give each button its own <artui-button>.',
    };
  }

  const button = buttons[0] as HTMLButtonElement;
  const nested = button.querySelector(INTERACTIVE);
  if (nested) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `A <${nested.localName}> is inside the button. A button cannot hold another control: a press would reach both. Put it next to the button.`,
    };
  }
  // A label tooltip names the button once its script has run. Until then the
  // name is missing only for now: checking here would fire before it runs.
  if (isInLabelTooltip(host) && !customElements.get('artui-tooltip')) return null;
  return getNameProblem(button, { subject: 'The button', source: 'text', shouldRejectConflicts: true }) ?? getPlaceholderProblem(button);
}

function isInLabelTooltip(host: HTMLElement): boolean {
  const parent = host.parentElement;
  return Boolean(parent?.matches('artui-tooltip[kind="label"]') && parent.querySelector(':scope > [role="tooltip"]'));
}

function getPlaceholderProblem(button: HTMLButtonElement): Problem | null {
  const name = getAccessibleName(button, 'text');
  if (!(BUTTON_PLACEHOLDER_NAMES as readonly string[]).includes(name.toLowerCase())) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The button is named "${name}", which says nothing. Name what it does, such as "Save" or "Delete list".`,
  };
}
