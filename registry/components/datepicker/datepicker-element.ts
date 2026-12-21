import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import {
  cloneTemplate,
  createElement,
  dispatchInputAndChange,
  getTokenList,
  setAttribute,
  setText,
} from '../../lib/dom';
import { reportWarning } from '../../lib/dev-report';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_ERROR_IDENTIFICATION, WCAG_MEANINGFUL_SEQUENCE } from '../../lib/wcag';

import { DatepickerCalendar } from './datepicker-calendar';
import {
  WEEKDAY_NAMES,
  formatDay,
  getWeekStartDay,
  isValidLocale,
  parseIsoDate,
  parseWeekStart,
  resolveLocale,
  toIsoDate,
} from './datepicker-dates';
import './datepicker.css';

import type { Problem } from '../../lib/dev-report';
import type { CalendarState } from './datepicker-calendar';
import type { Weekday } from './datepicker-dates';

/** Detail of `artui-month-change`: the first and last day on screen, as ISO dates. */
export interface MonthChangeDetail {
  start: string;
  end: string;
}

const INPUT_SELECTOR = 'input[type="date"]';
const ERROR_MESSAGE_SELECTOR = '[data-artui-error-message]';

// Long enough for a screen reader to finish announcing the field that gets
// focus next, so the error does not talk over it.
const ERROR_ANNOUNCE_DELAY_MS = 500;

// Set inline inside the shadow root, so the name is scoped to one element and
// two datepickers on a page never anchor to each other's button.
const ANCHOR_NAME = '--artui-datepicker-trigger';

const CALENDAR_ICON =
  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>';

/**
 * `<artui-datepicker>` wraps a labelled `<input type="date">`, so a working
 * date field that submits with its form is on the page before any script
 * runs. Once defined it adds a calendar button and a modal month grid in its
 * shadow root, writes the picked day to the input as `YYYY-MM-DD` and fires
 * the input's own `input` and `change` events.
 *
 * Attributes: `locale`, `week-start` (a lowercase English day name; without
 * it the week starts on the locale's first day), `value` (a change sets the
 * input, for frameworks that control the value) and `disabled-dates` (ISO
 * dates that can't be picked).
 * Before a month is drawn the host fires `artui-month-change` with the visible
 * range, so a listener can fill `disabled-dates` for it.
 *
 * An optional `[data-artui-error-message]` element before the input, which the
 * input lists in `aria-describedby`, shows the validation message once the user has changed
 * the date; text an author put there is left alone.
 */
export class ArtuiDatepickerElement extends ArtuiElement {
  readonly #root = attachSlottedShadow(this);
  readonly #trigger = createTrigger();
  readonly #calendar = new DatepickerCalendar({
    getState: () => this.#getCalendarState(),
    onMonthShown: (first, last) =>
      this.emit<MonthChangeDetail>('artui-month-change', { start: toIsoDate(first), end: toIsoDate(last) }),
    onPick: (date) => this.#pick(date),
  });
  readonly #errorRegion = createLiveRegion(this.#root);
  #hostValue: string | null = null;
  #writtenError = '';
  // Null until the first sync, so an error already in the page is not announced on load.
  #shownError: string | null = null;
  #isValidating = false;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.#calendar.dialog.style.setProperty('position-anchor', ANCHOR_NAME);
    this.#root.append(this.#trigger, this.#calendar.dialog);
  }

  // The value the host is connected with is already the input's (or the user
  // has typed over it before the element ran); only later changes are written.
  override connectedCallback(): void {
    this.#hostValue = this.getAttribute('value');
    super.connectedCallback();
  }

  protected sync(): void {
    const input = this.#getInput();
    if (!input) return;

    this.#syncValue(input);
    setAttribute(this.#trigger, 'disabled', input.disabled || input.readOnly);
    this.#syncError(input);
    reportWarning(this, getOrderWarning(input, this.querySelector(ERROR_MESSAGE_SELECTOR)));
    if (this.#calendar.isOpen) this.#calendar.refresh();
  }

  protected override validate(): Problem | null {
    const inputs = this.querySelectorAll<HTMLInputElement>(INPUT_SELECTOR);
    const input = inputs[0];
    if (!input) return { message: 'It needs an <input type="date"> inside it.' };
    if (inputs.length > 1) {
      return { message: 'It wraps one date input. Give each <input type="date"> its own <artui-datepicker>.' };
    }

    const nameProblem = getNameProblem(input, {
      subject: 'The date input',
      source: 'label',
      shouldRejectConflicts: true,
    });
    if (nameProblem) return nameProblem;

    const errorProblem = getErrorMessageProblem(input, this.querySelector(ERROR_MESSAGE_SELECTOR));
    if (errorProblem) return { wcag: WCAG_ERROR_IDENTIFICATION, message: errorProblem };

    const locale = this.getAttribute('locale');
    if (locale !== null && !isValidLocale(locale)) {
      return {
        message: `locale="${locale}" is not a valid BCP-47 language tag. Use a tag such as "nl-BE", or remove it to follow the browser language.`,
      };
    }

    const weekStart = this.getAttribute('week-start');
    if (weekStart !== null && parseWeekStart(weekStart) === null) {
      return {
        message: `week-start="${weekStart}" is not a day of the week. Use ${WEEKDAY_NAMES.slice(0, -1).join(', ')} or ${WEEKDAY_NAMES[WEEKDAY_NAMES.length - 1]}, in lowercase, or remove it to start the week on the first day of the locale.`,
      };
    }
    return null;
  }

  protected override listen(signal: AbortSignal): void {
    this.#trigger.addEventListener('click', () => this.#open(), { signal });
    this.#calendar.dialog.addEventListener('close', () => this.#handleClose(), { signal });
    this.#calendar.listen(signal);

    const handleFieldEvent = (event: Event): void => this.#handleFieldEvent(event);
    this.addEventListener('input', handleFieldEvent, { signal });
    this.addEventListener('change', handleFieldEvent, { signal });
    this.addEventListener('focusout', handleFieldEvent, { signal });
    // `invalid` does not bubble; a capture listener on the host still sees it.
    this.addEventListener('invalid', handleFieldEvent, { signal, capture: true });
    signal.addEventListener('abort', () => clearTimeout(this.#announceTimer));
  }

  #open(): void {
    const input = this.#getInput();
    if (!input) return;
    this.#calendar.open(parseIsoDate(input.value) ?? new Date());
    setAttribute(this.#trigger, 'aria-expanded', 'true');
  }

  // showModal() returns focus to whatever had it before, and clicking a button
  // does not focus it in Safari, so the trigger is focused explicitly.
  #handleClose(): void {
    setAttribute(this.#trigger, 'aria-expanded', 'false');
    this.#trigger.focus();
  }

  #pick(date: Date): void {
    const input = this.#getInput();
    if (!input) return;
    input.value = toIsoDate(date);
    dispatchInputAndChange(input);
    this.#calendar.close();
  }

  #handleFieldEvent(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input) return;
    if (event.type === 'change' || event.type === 'invalid') this.#isValidating = true;

    this.update();
    // After a failed submit the browser focuses the field, which reads the error.
    if (event.type === 'invalid') clearTimeout(this.#announceTimer);
  }

  // A changed `value` attribute on the host sets the input, so a framework can
  // control the value without owning the input's live value.
  #syncValue(input: HTMLInputElement): void {
    const value = this.getAttribute('value');
    if (value === null || value === this.#hostValue) return;
    this.#hostValue = value;
    if (input.value !== value) input.value = value;
  }

  #syncError(input: HTMLInputElement): void {
    const message = this.#isUserInvalid(input) ? getValidationMessage(input, this.#getLocale()) : '';
    const node = this.querySelector<HTMLElement>(ERROR_MESSAGE_SELECTOR);
    const text = (node?.textContent ?? '').trim();
    // Text the author or the React layer wrote (a server-side error) wins: the
    // element only replaces a message it wrote itself.
    if (node && (text === '' || text === this.#writtenError)) {
      setText(node, message);
      this.#writtenError = message;
    }
    const shown = this.#getShownError(input);
    setAttribute(input, 'aria-invalid', String(shown !== ''));
    if (this.#shownError !== null && shown !== '' && shown !== this.#shownError) this.#announceError(input, shown);
    this.#shownError = shown;
  }

  #isUserInvalid(input: HTMLInputElement): boolean {
    if (input.validity.valid) return false;
    // :user-invalid also covers a half-typed date the user left, which fires
    // no change event.
    return this.#isValidating || input.matches(':user-invalid');
  }

  #getShownError(input: HTMLInputElement): string {
    const node = this.querySelector(ERROR_MESSAGE_SELECTOR);
    if (node) return (node.textContent ?? '').trim();
    return this.#isUserInvalid(input) ? getValidationMessage(input, this.#getLocale()) : '';
  }

  #announceError(input: HTMLInputElement, message: string): void {
    const name = getAccessibleName(input, 'label');
    clearTimeout(this.#announceTimer);
    this.#announceTimer = setTimeout(
      () => this.#errorRegion.announce(name ? `${name}: ${message}` : message),
      ERROR_ANNOUNCE_DELAY_MS,
    );
  }

  #getCalendarState(): CalendarState {
    const input = this.#getInput();
    const min = parseIsoDate(input?.min);
    const max = parseIsoDate(input?.max);
    const disabledDates = new Set(getTokenList(this, 'disabled-dates'));
    const locale = this.#getLocale();
    return {
      locale,
      weekStart: this.#getWeekStart(locale),
      selected: parseIsoDate(input?.value),
      isDisabled: (date) =>
        (min !== null && date < min) || (max !== null && date > max) || disabledDates.has(toIsoDate(date)),
    };
  }

  #getLocale(): string {
    return resolveLocale(this.getAttribute('locale'));
  }

  #getWeekStart(locale: string): Weekday {
    return parseWeekStart(this.getAttribute('week-start')) ?? getWeekStartDay(locale);
  }

  #getInput(): HTMLInputElement | null {
    return this.querySelector<HTMLInputElement>(INPUT_SELECTOR);
  }
}

defineElement('artui-datepicker', ArtuiDatepickerElement);

function createTrigger(): HTMLButtonElement {
  const button = createElement('button', {
    type: 'button',
    part: 'trigger',
    'aria-label': 'Open date picker',
    'aria-haspopup': 'dialog',
    'aria-expanded': 'false',
  });
  button.style.setProperty('anchor-name', ANCHOR_NAME);
  button.append(cloneTemplate(CALENDAR_ICON));
  return button;
}

// A warning, not a reported problem: the message still shows and is still
// read, but only after the field.
function getOrderWarning(input: HTMLInputElement, errorMessage: Element | null): Problem | null {
  if (!errorMessage || (input.compareDocumentPosition(errorMessage) & Node.DOCUMENT_POSITION_FOLLOWING) === 0) return null;
  return {
    wcag: WCAG_MEANINGFUL_SEQUENCE,
    message:
      'The error message comes after the date input, so a screen reader reaches it only after leaving the field. Put it between the label and the input.',
  };
}

function getErrorMessageProblem(input: HTMLInputElement, errorMessage: Element | null): string | null {
  if (!errorMessage) return null;
  return errorMessage.id !== '' && getTokenList(input, 'aria-describedby').includes(errorMessage.id)
    ? null
    : 'The error message needs an id that the date input lists in aria-describedby.';
}

function getValidationMessage(input: HTMLInputElement, locale: string): string {
  const { validity } = input;
  const min = parseIsoDate(input.min);
  const max = parseIsoDate(input.max);
  if (validity.valueMissing) return 'Enter a date.';
  if (validity.badInput) return 'Enter a complete, valid date.';
  if (validity.rangeUnderflow && min) return `Enter a date on or after ${formatDay(min, locale)}.`;
  if (validity.rangeOverflow && max) return `Enter a date on or before ${formatDay(max, locale)}.`;
  return input.validationMessage;
}
