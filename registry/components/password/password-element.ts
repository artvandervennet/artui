import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { cloneTemplate, createElement, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_IDENTIFY_INPUT_PURPOSE, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './password.css';

import type { Problem } from '../../lib/dev-report';

const DEFAULT_TOGGLE_LABEL = 'Show password';
const DEFAULT_SHOWN_MESSAGE = 'Password shown';
const DEFAULT_HIDDEN_MESSAGE = 'Password hidden';
const PASSWORD_FIELD_NAMES = ['current-password', 'new-password', 'one-time-code'];

/**
 * An open eye while the password is hidden, the same eye shut while it shows.
 * The React and Vue layers render the same two icons.
 */
const EYE_ICONS =
  '<svg data-artui-icon="eye" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12c2.2-4.2 5.6-6.5 9.5-6.5s7.3 2.3 9.5 6.5c-2.2 4.2-5.6 6.5-9.5 6.5S4.7 16.2 2.5 12z"/><circle cx="12" cy="12" r="3.2"/></svg>' +
  '<svg data-artui-icon="eye-off" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 10.5c2.2 3.4 5.6 5.3 9.5 5.3s7.3-1.9 9.5-5.3"/><path d="M5.4 13.8 3.8 16M9.5 15.5l-.7 2.6M14.5 15.5l.7 2.6M18.6 13.8l1.6 2.2"/></svg>';

/** Fired on the host each time the password starts or stops showing, for whatever reason. */
export const SHOWN_CHANGE_EVENT = 'artui-shown-change';

export interface ShownChangeDetail {
  shown: boolean;
}

/**
 * `<artui-password>` wraps one `<input type="password">`, which keeps its
 * label, name, autocomplete and form, and adds a show/hide button after it.
 *
 *   <label for="pw">Password</label>
 *   <artui-password><input id="pw" type="password" autocomplete="current-password"></artui-password>
 *
 * The button is light DOM, so it follows the field in the tab order and can
 * be styled like the input. The React and Vue layers render it, so it is in
 * the server HTML; in plain HTML the element adds it. A button already
 * inside the host is used as it is.
 *
 * Pressing it switches the input to `text` and sets `aria-pressed="true"`;
 * its name stays "Show password", as a toggle button's name should. A mouse
 * press leaves focus and the caret in the field; there the state change is
 * announced, because no focused button speaks it. The input goes back to
 * `password` when its form is submitted, when it is disabled and when the
 * element leaves the page, so password managers see a password field.
 *
 * Host attributes: `toggle-label` (name of the button the element adds),
 * `shown-message` and `hidden-message` (the announcements). The host fires
 * `artui-shown-change` with `detail.shown` whenever the state changes.
 */
export class ArtuiPasswordElement extends ArtuiElement {
  readonly #root = attachSlottedShadow(this);
  readonly #liveRegion = createLiveRegion(this.#root);
  // A <fieldset> around the host disables the input without a mutation
  // inside the host, where the base observer looks.
  readonly #fieldsetObserver = new MutationObserver(() => this.requestUpdate());
  #addedButton: HTMLButtonElement | null = null;
  /** The input this element switched to `text`, or null while the password is hidden. */
  #revealed: HTMLInputElement | null = null;

  /** Whether the password shows. */
  get shown(): boolean {
    return this.#revealed !== null;
  }

  /** Shows the password, hides it, or without an argument switches. */
  toggle(force = !this.shown): void {
    const input = this.#getInput();
    if (!input) return;
    const shouldShow = force && !input.matches(':disabled');
    if (shouldShow === this.shown) return;

    this.#setRevealed(shouldShow ? input : null);
    this.update();

    // A focused toggle button announces its own pressed state.
    if (document.activeElement === this.#getButton()) return;
    this.#liveRegion.announce(
      shouldShow
        ? (this.getAttribute('shown-message') ?? DEFAULT_SHOWN_MESSAGE)
        : (this.getAttribute('hidden-message') ?? DEFAULT_HIDDEN_MESSAGE),
    );
  }

  override disconnectedCallback(): void {
    this.#setRevealed(null);
    super.disconnectedCallback();
  }

  protected sync(): void {
    const input = this.#getInput();
    // Hidden again when the input was replaced or disabled, and followed
    // when other code (React re-rendering `type`, say) switched it back.
    const revealed = this.#revealed;
    if (revealed && (revealed !== input || revealed.type !== 'text' || revealed.matches(':disabled'))) {
      this.#setRevealed(null);
    }
    if (!input) return;

    const button = this.#getButton() ?? this.#addButton(input);
    if (button === this.#addedButton) {
      setAttribute(button, 'aria-label', this.getAttribute('toggle-label') ?? DEFAULT_TOGGLE_LABEL);
    }
    setAttribute(button, 'type', 'button');
    setAttribute(button, 'aria-pressed', String(this.shown));
    setAttribute(button, 'disabled', input.matches(':disabled'));
  }

  protected override validate(): Problem | null {
    const input = this.#getInput();
    reportWarning(this, input ? getAutocompleteWarning(input) : null);
    return getMisuse(this, this.#revealed);
  }

  protected override listen(signal: AbortSignal): void {
    for (let fieldset = this.closest('fieldset'); fieldset; fieldset = fieldset.parentElement?.closest('fieldset') ?? null) {
      this.#fieldsetObserver.observe(fieldset, { attributes: true, attributeFilter: ['disabled'] });
    }
    signal.addEventListener('abort', () => this.#fieldsetObserver.disconnect(), { once: true });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('pointerdown', (event) => this.#handlePointerDown(event as PointerEvent), { signal });
    // Captured on the document: the input can belong to a form elsewhere
    // through its form attribute, and a submit handler may stop the event.
    document.addEventListener('submit', (event) => this.#handleSubmit(event), { capture: true, signal });
  }

  #getInput(): HTMLInputElement | null {
    return this.querySelector(':scope > input');
  }

  #getButton(): HTMLButtonElement | null {
    return this.querySelector(':scope > button');
  }

  #addButton(input: HTMLInputElement): HTMLButtonElement {
    const button = createElement('button', { type: 'button' });
    button.append(cloneTemplate(EYE_ICONS));
    input.after(button);
    this.#addedButton = button;
    return button;
  }

  #setRevealed(input: HTMLInputElement | null): void {
    if (input === this.#revealed) return;
    if (this.#revealed?.type === 'text') this.#revealed.type = 'password';
    this.#revealed = input;
    if (input) input.type = 'text';
    this.emit<ShownChangeDetail>(SHOWN_CHANGE_EVENT, { shown: input !== null });
  }

  #isOnButton(target: EventTarget | null): boolean {
    const button = this.#getButton();
    return button !== null && target instanceof Node && button.contains(target);
  }

  #handleClick(event: Event): void {
    if (this.#isOnButton(event.target)) this.toggle();
  }

  // A mouse press would move focus to the button and take the caret out of
  // the field. Touch is left alone: preventing it would block the click.
  #handlePointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && this.#isOnButton(event.target)) event.preventDefault();
  }

  #handleSubmit(event: Event): void {
    if (!this.#revealed || event.target !== this.#revealed.form) return;
    this.#setRevealed(null);
    this.update();
  }
}

defineElement('artui-password', ArtuiPasswordElement);

function getMisuse(host: HTMLElement, revealed: HTMLInputElement | null): Problem | null {
  const inputs = host.querySelectorAll<HTMLInputElement>(':scope > input');
  const input = inputs[0];
  if (!input) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It needs an <input type="password"> inside it.' };
  if (inputs.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It wraps one password input. Give each <input type="password"> its own <artui-password>.',
    };
  }
  if (input.type !== 'password' && input !== revealed) {
    return {
      message: `The input has type="${input.getAttribute('type') ?? 'text'}". Use type="password": the element switches it to text only while the password shows.`,
    };
  }

  const nameProblem = getNameProblem(input, {
    subject: 'The password input',
    source: 'label',
    shouldRejectConflicts: true,
  });
  if (nameProblem) return nameProblem;

  if (Array.from(input.labels ?? []).some((label) => label.contains(host))) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        "A <label> wraps the show-password button, so the input is named after the button too. Put the <label> before <artui-password> and point its for at the input's id.",
    };
  }

  const buttons = host.querySelectorAll(':scope > button');
  if (buttons.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It holds one button, the show-password toggle. Put other buttons outside <artui-password>.',
    };
  }
  const button = buttons[0];
  return button ? getNameProblem(button, { subject: 'The show-password button', source: 'text' }) : null;
}

// A warning, not a reported problem: a field without autocomplete still
// works, but password managers and autofill (WCAG 1.3.5) can't fill it.
function getAutocompleteWarning(input: HTMLInputElement): Problem | null {
  const autocomplete = input.getAttribute('autocomplete');
  const tokens = (autocomplete ?? '').toLowerCase().split(/\s+/);
  if (tokens.some((token) => PASSWORD_FIELD_NAMES.includes(token))) return null;

  const current = autocomplete === null ? 'no autocomplete' : `autocomplete="${autocomplete}"`;
  return {
    wcag: WCAG_IDENTIFY_INPUT_PURPOSE,
    message: `The password input has ${current}. Add autocomplete="current-password" to a sign-in form, "new-password" to a sign-up or change form, or "one-time-code" to a code field, so password managers fill it.`,
  };
}
