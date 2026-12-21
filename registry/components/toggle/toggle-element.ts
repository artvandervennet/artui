import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { ensureId, getTokenList, isAttributeOn, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './toggle.css';

import type { Problem } from '../../lib/dev-report';

/** Fired on the host when a press asks for a new state, before the element applies it. Cancelable. */
export const PRESSED_CHANGE_EVENT = 'artui-pressed-change';

export interface PressedChangeDetail {
  pressed: boolean;
}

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
const NO_BREAK_SPACE = '\u00A0';

/** What a press left to follow up: the state and name before it, and whether it was announced. */
interface Press {
  before: boolean;
  name: string;
  isAnnounced: boolean;
}

/**
 * `<artui-toggle>` around one `<button type="button">`: a toggle button. The
 * host's `pressed` attribute is the state; the element keeps `aria-pressed`
 * on the button in step and flips `pressed` on a press, unless the press is
 * cancelled or the host is `controlled` (the app sets `pressed` itself).
 * Every press fires a cancelable `artui-pressed-change` with the state it
 * asks for.
 *
 *   <artui-toggle><button type="button">Like</button><span data-artui-count>12</span></artui-toggle>
 *
 * The name stays the same in both states; aria-pressed says the rest. A
 * `[data-artui-count]` after the button describes it. A count the press
 * changes is announced once; counts that change because other people acted
 * are not. `pending` marks the button aria-busy and ignores presses while
 * the app saves. When pending ends with the state from before the press,
 * the save failed and the element announces `rollback-message`.
 */
export class ArtuiToggleElement extends ArtuiElement {
  readonly #liveRegion = createLiveRegion(attachSlottedShadow(this));
  #press: Press | null = null;
  #pressTimer: ReturnType<typeof setTimeout> | undefined;
  #wasPending = false;
  #lastCount: string | null = null;
  /** The count id this element added to the button's aria-describedby. */
  #describedById: string | null = null;
  #nameChange: Problem | null = null;
  #isStateAdopted = false;
  #lastMessage = '';

  /** Whether the toggle is pressed: the host's `pressed` attribute. */
  get pressed(): boolean {
    return isAttributeOn(this, 'pressed');
  }

  // Boolean(): a framework may assign undefined, which toggleAttribute would
  // read as "flip".
  set pressed(value: boolean) {
    this.toggleAttribute('pressed', Boolean(value));
  }

  /** Whether the app is saving the last press: presses are ignored meanwhile. */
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
    const button = this.querySelector('button');
    if (!button) return;
    this.#adoptState(button);

    const pressed = this.pressed;
    const pending = this.pending;
    setAttribute(button, 'type', 'button');
    setAttribute(button, 'aria-pressed', String(pressed));
    setAttribute(button, 'aria-busy', pending ? 'true' : null);

    const count = this.querySelector(COUNT);
    const isCountOutside = count !== null && !button.contains(count);
    this.#describe(button, isCountOutside ? count : null);
    const countText = isCountOutside ? getAccessibleName(count, 'text') : null;
    this.#followPress(button, pressed, pending, countText);
    this.#lastCount = countText;
    this.#wasPending = pending;
  }

  protected override validate(): Problem | null {
    const button = this.querySelector('button');
    reportWarning(this, button ? getFormWarning(button) : null);
    return getMisuse(this) ?? this.#nameChange;
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClickCapture(event), { capture: true, signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
  }

  // Plain HTML may write the state on the button only; the host attribute
  // is the state from then on.
  #adoptState(button: HTMLButtonElement): void {
    if (this.#isStateAdopted) return;
    this.#isStateAdopted = true;
    if (!this.hasAttribute('pressed') && button.getAttribute('aria-pressed') === 'true') this.pressed = true;
  }

  #describe(button: HTMLButtonElement, count: Element | null): void {
    const id = count ? ensureId(count, 'artui-toggle-count') : null;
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

    const hasPendingEnded = this.#wasPending && !pending;
    if (hasPendingEnded && pressed === press.before) {
      press.isAnnounced = true;
      this.#announce(this.getAttribute('rollback-message') || DEFAULT_ROLLBACK_MESSAGE);
    } else if (countText && countText !== this.#lastCount && !press.isAnnounced) {
      press.isAnnounced = true;
      this.#announce(countText);
    }
    if (hasPendingEnded) this.#endPress();
  }

  // Capture, so a press while pending never reaches the app's own click
  // handler on the button, which would save a second time.
  #handleClickCapture(event: MouseEvent): void {
    if (!this.pending || !this.#isOnButton(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  #handleClick(event: MouseEvent): void {
    const button = this.querySelector('button');
    if (event.defaultPrevented || !button || !this.#isOnButton(event.target)) return;
    if (button.getAttribute('aria-disabled') === 'true') return;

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

  #isOnButton(target: EventTarget | null): boolean {
    const button = this.querySelector('button');
    return button !== null && target instanceof Node && button.contains(target);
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

defineElement('artui-toggle', ArtuiToggleElement);

function getMisuse(host: HTMLElement): Problem | null {
  const buttons = host.querySelectorAll('button');
  const button = buttons[0];
  if (!button) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'Put one <button type="button"> inside <artui-toggle>, such as <button type="button">Like</button>.',
    };
  }
  if (buttons.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It wraps one button. Give each toggle its own <artui-toggle>.',
    };
  }
  if (button.querySelector(COUNT)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        "The count is inside the button, so the button's name changes with every count. Put the [data-artui-count] element after the button: the element describes the button with it.",
    };
  }
  return (
    getNameProblem(button, { subject: 'The toggle button', source: 'text', shouldRejectConflicts: true }) ??
    getStateWordProblem(button)
  );
}

function getStateWordProblem(button: HTMLButtonElement): Problem | null {
  const name = getAccessibleName(button, 'text');
  const lastWord = name.toLowerCase().match(/\p{L}+/gu)?.at(-1);
  if (lastWord === undefined || !STATE_WORDS.includes(lastWord)) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The toggle button's name "${name}" ends in "${lastWord}", which says the state. aria-pressed already says it: name the toggle after what it does, such as "Mute", and keep that name in both states.`,
  };
}

// A warning, not a reported problem: the toggle works, but a form never
// receives its state.
function getFormWarning(button: HTMLButtonElement): Problem | null {
  if (!button.form || !button.name) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The toggle button has name="${button.name}" inside a <form>, but a toggle button sends no value with the form. For a form value, use a checkbox, or a switch for a setting that applies at once.`,
  };
}
