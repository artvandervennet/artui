import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { ensureId, getTokenList, isAttributeOn, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './button.css';

import type { AccessibleText } from '../../lib/a11y-types';
import type { Problem } from '../../lib/dev-report';

/** Fired on the host when a press of a toggle button asks for a new state, before the element applies it. Cancelable. */
export const PRESSED_CHANGE_EVENT = 'artui-pressed-change';

export interface PressedChangeDetail {
  pressed: boolean;
}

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
const COUNT = '[data-artui-count]';
const DEFAULT_ROLLBACK_MESSAGE = 'Change not saved';
// React may render the state a custom event asked for in a later task, after
// a 0 ms timer has run, so a press lasts this long to see the count and
// pending follow.
const PRESS_WINDOW_MS = 1000;
// The last word of a name that says the state instead of the action.
const STATE_WORDS = [
  'on',
  'off',
  'pressed',
  'unpressed',
  'selected',
  'unselected',
  'checked',
  'unchecked',
  'active',
  'inactive',
  'enabled',
  'disabled',
];

/** What a press of a toggle button left to follow up: the state and name before it, and whether it was announced. */
interface Press {
  before: boolean;
  name: string;
  isAnnounced: boolean;
}

/**
 * `<artui-button>` around one `<button>`: a native button with the common
 * mistakes ruled out. The button keeps its own behaviour; the element adds
 * `type="button"` when the author left `type` out, hides the icons inside
 * from screen readers, and blocks every activation (click, Enter, Space, a
 * form's implicit submit) while the button has `aria-disabled="true"` or
 * the host is `pending`.
 *
 *   <artui-button><button type="button">Save</button></artui-button>
 *
 * `aria-pressed` on the button, or `pressed` on the host, makes it a toggle
 * button. The host's `pressed` attribute is then the state: the element
 * keeps `aria-pressed` in step and flips `pressed` on a press, unless the
 * press is cancelled or the host is `controlled`. Every press fires a
 * cancelable `artui-pressed-change`. A `[data-artui-count]` after the button
 * describes it, and a count the press changed is announced once.
 *
 *   <artui-button><button type="button" aria-pressed="false">Like</button><span data-artui-count>12</span></artui-button>
 *
 * `pending` keeps the button focusable and ignores presses. A plain button
 * says aria-disabled, shows a spinner and announces `pending-label` once. A
 * toggle button says aria-busy and keeps its look; when pending ends with
 * the state from before the press, the save failed and the element
 * announces `rollback-message`.
 */
export class ArtuiButtonElement extends ArtuiElement {
  readonly #liveRegion = createLiveRegion(attachSlottedShadow(this));
  /** Whether this element wrote the button's aria-disabled, so it may take it away. */
  #ownsAriaDisabled = false;
  /** null until the first sync, so a button pending on load is not announced. */
  #wasPending: boolean | null = null;
  #lastMessage = '';
  #press: Press | null = null;
  #pressTimer: ReturnType<typeof setTimeout> | undefined;
  #lastCount: string | null = null;
  /** The count id this element added to the button's aria-describedby. */
  #describedById: string | null = null;
  #nameChange: Problem | null = null;
  #isStateAdopted = false;

  /** Whether a toggle button is pressed: the host's `pressed` attribute. */
  get pressed(): boolean {
    return isAttributeOn(this, 'pressed');
  }

  // Boolean(): a framework may assign undefined, which toggleAttribute would
  // read as "flip".
  set pressed(value: boolean) {
    this.toggleAttribute('pressed', Boolean(value));
  }

  /** Whether the app is busy with the last press: the button ignores activation meanwhile. */
  get pending(): boolean {
    return isAttributeOn(this, 'pending');
  }

  set pending(value: boolean) {
    this.toggleAttribute('pending', Boolean(value));
  }

  override disconnectedCallback(): void {
    this.#endPress();
    super.disconnectedCallback();
  }

  protected sync(): void {
    const button = this.#getButton();
    if (!button) return;

    hideIcons(button);
    if (this.#isToggle(button)) {
      this.#syncToggle(button);
    } else {
      if (!button.hasAttribute('type')) button.setAttribute('type', 'button');
      this.#syncPending(button);
    }
  }

  protected override validate(): Problem | null {
    const button = this.#getButton();
    const isToggle = button !== null && this.#isToggle(button);
    reportWarning(this, isToggle ? getFormWarning(button) : null);
    return getMisuse(this, isToggle) ?? (isToggle ? this.#nameChange : null);
  }

  // Capture, so the block runs before any handler on the button, the
  // app's own included, and before a framework's root listener.
  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClickCapture(event), { capture: true, signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
  }

  #getButton(): HTMLButtonElement | null {
    return this.querySelector(':scope > button');
  }

  #isToggle(button: HTMLButtonElement): boolean {
    return this.hasAttribute('pressed') || button.hasAttribute('aria-pressed');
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

  // A toggle button stays pressed or released while it saves, so pending
  // says aria-busy, not aria-disabled, which would hide the state.
  #syncToggle(button: HTMLButtonElement): void {
    this.#adoptState(button);
    const pressed = this.pressed;
    const pending = this.pending;
    setAttribute(button, 'type', 'button');
    setAttribute(button, 'aria-pressed', String(pressed));
    setAttribute(button, 'aria-busy', pending ? 'true' : null);

    const count = this.querySelector(`:scope > ${COUNT}`);
    this.#describe(button, count);
    const countText = count ? getAccessibleName(count, 'text') : null;
    this.#followPress(button, pressed, pending, countText);
    this.#lastCount = countText;
    this.#wasPending = pending;
  }

  // Plain HTML may write the state on the button only; the host attribute
  // is the state from then on.
  #adoptState(button: HTMLButtonElement): void {
    if (this.#isStateAdopted) return;
    this.#isStateAdopted = true;
    if (!this.hasAttribute('pressed') && button.getAttribute('aria-pressed') === 'true') this.pressed = true;
  }

  #describe(button: HTMLButtonElement, count: Element | null): void {
    const id = count ? ensureId(count, 'artui-button-count') : null;
    let tokens = getTokenList(button, 'aria-describedby');
    if (this.#describedById !== null && this.#describedById !== id) {
      tokens = tokens.filter((token) => token !== this.#describedById);
    }
    if (id !== null && !tokens.includes(id)) tokens.push(id);
    this.#describedById = id;
    setAttribute(button, 'aria-describedby', tokens.length > 0 ? tokens.join(' ') : null);
  }

  // A press lasts PRESS_WINDOW_MS, and for as long as the app keeps it
  // pending: a name or count that changes then changed because of it.
  #followPress(button: HTMLButtonElement, pressed: boolean, pending: boolean, countText: string | null): void {
    const press = this.#press;
    if (!press) return;

    const name = getAccessibleName(button, 'text');
    if (name !== press.name) {
      this.#nameChange = {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `The button's name changed from "${press.name}" to "${name}" after a press. Keep one name and let aria-pressed say the state; change icons or styles, not words.`,
      };
    }

    const hasPendingEnded = this.#wasPending === true && !pending;
    if (hasPendingEnded && pressed === press.before) {
      press.isAnnounced = true;
      this.#announce(this.getAttribute('rollback-message') || DEFAULT_ROLLBACK_MESSAGE);
    } else if (countText && countText !== this.#lastCount && !press.isAnnounced) {
      press.isAnnounced = true;
      this.#announce(countText);
    }
    if (hasPendingEnded) this.#endPress();
  }

  // A press while pending or aria-disabled must not reach the app: no
  // click handler runs, a submit button does not submit, and a toggle
  // button keeps its state, so a second press cannot start a second save.
  #handleClickCapture(event: MouseEvent): void {
    const button = this.#getButton();
    if (!button || !(event.target instanceof Node) || !button.contains(event.target)) return;
    if (!this.pending && button.getAttribute('aria-disabled') !== 'true') return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  #handleClick(event: MouseEvent): void {
    const button = this.#getButton();
    if (event.defaultPrevented || !button || !(event.target instanceof Node) || !button.contains(event.target)) return;
    if (!this.#isToggle(button)) return;

    const before = this.pressed;
    const name = getAccessibleName(button, 'text');
    const request = new CustomEvent<PressedChangeDetail>(PRESSED_CHANGE_EVENT, {
      detail: { pressed: !before },
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (!this.dispatchEvent(request)) return;

    this.#endPress();
    this.#press = { before, name, isAnnounced: false };
    this.#pressTimer = setTimeout(() => {
      if (!this.pending) this.#endPress();
    }, PRESS_WINDOW_MS);
    if (!isAttributeOn(this, 'controlled')) this.pressed = !before;
  }

  #endPress(): void {
    clearTimeout(this.#pressTimer);
    this.#press = null;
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

// The icons are decoration: the button's name comes from its text,
// aria-label or aria-labelledby. Icons already inside a hidden element
// stay as they are, so the server HTML of the React and Vue layers matches.
function hideIcons(button: HTMLButtonElement): void {
  for (const icon of button.querySelectorAll('svg, [data-artui-icon]')) {
    if (!icon.parentElement?.closest('[aria-hidden="true"]')) setAttribute(icon, 'aria-hidden', 'true');
  }
}

function getMisuse(host: HTMLElement, isToggle: boolean): Problem | null {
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

  const button = buttons[0] as HTMLButtonElement;
  const count = host.querySelector(`:scope > ${COUNT}`);
  if (count && !isToggle) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'A count goes with a toggle button, such as the likes after a Like button. Add aria-pressed="false" to the <button>, or move the number out of <artui-button>.',
    };
  }
  if ([...host.children].some((child) => child !== button && child !== count)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        '<artui-button> wraps one <button>, and for a toggle button a [data-artui-count] after it, nothing else. Give each button its own <artui-button>.',
    };
  }
  if (button.querySelector(COUNT)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        "The count is inside the button, so the button's name changes with every count. Put the [data-artui-count] element after the button: the element describes the button with it.",
    };
  }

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
  const subject = isToggle ? 'The toggle button' : 'The button';
  return (
    getNameProblem(button, { subject, source: 'text', shouldRejectConflicts: true }) ??
    getPlaceholderProblem(button) ??
    (isToggle ? getStateWordProblem(button) : null)
  );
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

function getStateWordProblem(button: HTMLButtonElement): Problem | null {
  const name = getAccessibleName(button, 'text');
  const lastWord = name.toLowerCase().match(/\p{L}+/gu)?.at(-1);
  if (lastWord === undefined || !STATE_WORDS.includes(lastWord)) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The toggle button's name "${name}" ends in "${lastWord}", which says the state. aria-pressed already says it: name the button after what it does, such as "Mute", and keep that name in both states.`,
  };
}

// A warning, not a reported problem: the toggle button works, but a form
// never receives its state.
function getFormWarning(button: HTMLButtonElement): Problem | null {
  if (!button.form || !button.name) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The toggle button has name="${button.name}" inside a <form>, but a toggle button sends no value with the form. For a form value, use a checkbox, or a switch for a setting that applies at once.`,
  };
}
