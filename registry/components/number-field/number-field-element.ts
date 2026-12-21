import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import {
  cloneTemplate,
  createElement,
  dispatchInputAndChange,
  ensureId,
  getTokenList,
  setAttribute,
  setText,
} from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import {
  WCAG_ERROR_IDENTIFICATION,
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_KEYBOARD,
  WCAG_MEANINGFUL_SEQUENCE,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';

import {
  formatNumber,
  getInputMode,
  getNearestSteps,
  getStepped,
  isOnStepGrid,
  isValidLocale,
  parseNumber,
  resolveLocale,
} from './number-field-format';
import './number-field.css';

import type { Problem } from '../../lib/dev-report';
import type { ParsedNumber, StepOptions } from './number-field-format';

/** Fired on the host when the number changes, by typing or stepping. */
export const NUMBER_FIELD_CHANGE_EVENT = 'artui-change';

/** `detail` of `artui-change`: the number, or null for an empty field or text that is not a number. */
export interface NumberFieldChangeDetail {
  value: number | null;
}

/** Validity flags an author can write a message for, with the host attribute that holds it. */
export const NUMBER_FIELD_MESSAGE_ATTRIBUTES = {
  valueMissing: 'value-missing-message',
  badInput: 'bad-input-message',
  rangeUnderflow: 'range-underflow-message',
  rangeOverflow: 'range-overflow-message',
  stepMismatch: 'step-mismatch-message',
} as const;

export type NumberFieldValidity = keyof typeof NUMBER_FIELD_MESSAGE_ATTRIBUTES;

/** The messages in English. {min}, {max}, {step}, {lower}, {upper} and {example} are filled in, written in the locale with the unit. */
export const DEFAULT_NUMBER_FIELD_MESSAGES: Record<NumberFieldValidity, string> = {
  valueMissing: 'Enter a number.',
  badInput: 'Enter a number, such as {example}.',
  rangeUnderflow: 'Enter {min} or more.',
  rangeOverflow: 'Enter {max} or less.',
  stepMismatch: 'Enter {lower} or {upper}.',
};

export const DEFAULT_DECREASE_LABEL = 'Decrease';
export const DEFAULT_INCREASE_LABEL = 'Increase';

/** The step buttons' icons; the React and Vue layers render the same two. */
export const MINUS_ICON =
  '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h10"/></svg>';
export const PLUS_ICON =
  '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h10M8 3v10"/></svg>';

const INPUT = ':scope > input';
const HINT = ':scope > [data-artui-hint]';
const ERROR_MESSAGE = ':scope > [data-artui-error-message]';
const UNIT = ':scope > [data-artui-unit]';
const DECREMENT = ':scope > button[data-artui-decrement]';
const INCREMENT = ':scope > button[data-artui-increment]';
const DEFAULT_STEP = 1;
const LARGE_STEP_FACTOR = 10;
// Long enough for a screen reader to finish announcing the field that gets
// focus next, so the error does not talk over it.
const ANNOUNCE_DELAY_MS = 500;
// Attributes of a number input that a text input ignores.
const NUMBER_INPUT_ATTRIBUTES = ['min', 'max', 'step'];

/**
 * `<artui-number-field>` turns one text input into a field for a number that
 * can be typed in the user's own format and stepped:
 *
 *   <artui-number-field min="0" max="10" step-buttons>
 *     <label for="qty">Quantity</label>
 *     <p id="qty-hint" data-artui-hint>Up to 10 per order.</p>
 *     <p data-artui-error-message></p>
 *     <input id="qty" name="quantity" value="1" aria-describedby="qty-hint">
 *     <span data-artui-unit>boxes</span>
 *   </artui-number-field>
 *
 * A text input, not `type="number"`: Safari in English reads "1,5" as 15,
 * Chrome and Safari read "1.234,5" as 1.2345, both without a word, Chrome
 * steps a focused number input on the scroll wheel, and Chrome and Safari
 * submit an empty value for text they cannot read. Without script it is a
 * plain labelled input that submits the text.
 *
 * Once defined, the input is a `spinbutton`: ArrowUp and ArrowDown step,
 * PageUp and PageDown take `large-step` (ten steps), Home and End go to min
 * and max when both are set. The number is read and written in `locale`
 * (the browser's language without it), stays within min and max on the
 * grid of `step` from min, and the form submits it as a plain number
 * ("1234.5"). `step-buttons` adds a decrease and an increase button, out of
 * the tab order, disabled at min and max. A `[data-artui-unit]` is read with
 * the value.
 *
 * Errors work as in `<artui-field>`: the `error` attribute or text the page
 * put in the error message wins; otherwise a failed check shows once the
 * user leaves an edited field or submits, cleared as soon as it is valid.
 * The `*-message` attributes word the checks. The host fires `artui-change`
 * with `detail.value`, and a changed `value` attribute sets the number.
 */
export class ArtuiNumberFieldElement extends ArtuiElement {
  readonly #root = attachSlottedShadow(this);
  readonly #liveRegion = createLiveRegion(this.#root);
  #addedButtons = new WeakSet<HTMLButtonElement>();
  #hostValue: string | null = null;
  #isFormatted = false;
  #lastValue: number | null | undefined = undefined;
  #isDirty = false;
  #isErrorShown = false;
  #isQuiet = false;
  /** Error text this element wrote, so text the page wrote is never overwritten. */
  #writtenError = '';
  /** The error on screen; null until the first sync, so an error the page loads with is not announced. */
  #shownError: string | null = null;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;

  /** The number, or null for an empty field or text that is not a number. */
  get value(): number | null {
    const input = this.#getInput();
    return input ? this.#parse(input).value : null;
  }

  /**
   * Writes the number in the locale, or empties the field for null. Fires no
   * event. Text that already reads as the number stays, so a framework that
   * hands back the number just typed does not reformat it under the caret;
   * text that is not a number reads as null, so null leaves it too.
   */
  set value(next: number | string | null) {
    const input = this.#getInput();
    if (!input) return;
    const value = typeof next === 'string' ? readPlainNumber(next) : Number.isFinite(next) ? next : null;
    const current = this.#parse(input);
    if (current.value !== value) this.#writeNumber(input, value);
    this.#lastValue = value;
    this.update();
  }

  // The value the host is connected with is already the input's; only later
  // changes are written.
  override connectedCallback(): void {
    this.#hostValue = this.getAttribute('value');
    super.connectedCallback();
  }

  protected sync(): void {
    const input = this.#getInput();
    if (!input) return;

    this.#formatAuthoredValue(input);
    this.#applyHostValue(input);
    const options = this.#getStepOptions();
    const parsed = this.#parse(input);
    if (this.#lastValue === undefined) this.#lastValue = parsed.value;

    setAttribute(input, 'role', 'spinbutton');
    setAttribute(input, 'inputmode', getInputMode(options.min, options.step) ?? null);
    setAttribute(input, 'spellcheck', 'false');
    setAttribute(input, 'autocorrect', 'off');
    // A history list would open on ArrowDown, the key that steps the number.
    if (!input.hasAttribute('autocomplete')) setAttribute(input, 'autocomplete', 'off');
    setAttribute(input, 'aria-valuemin', options.min === undefined ? null : String(options.min));
    setAttribute(input, 'aria-valuemax', options.max === undefined ? null : String(options.max));
    setAttribute(input, 'aria-valuenow', parsed.value === null ? null : String(parsed.value));
    setAttribute(input, 'aria-valuetext', parsed.value === null ? null : this.#withUnit(parsed.value));
    input.setCustomValidity(this.#getConstraintMessage(parsed, options));

    const unit = this.querySelector<HTMLElement>(UNIT);
    if (unit) setAttribute(unit, 'aria-hidden', 'true');
    this.#syncButtons(input, parsed, options);

    const hint = this.querySelector<HTMLElement>(HINT);
    const errorMessage = this.querySelector<HTMLElement>(ERROR_MESSAGE) ?? this.#addErrorMessage(input);
    const hintId = hint ? ensureId(hint, 'artui-number-field-hint') : null;
    const unitId = unit ? ensureId(unit, 'artui-number-field-unit') : null;
    const errorId = ensureId(errorMessage, 'artui-number-field-error');
    const error = this.#syncErrorText(errorMessage, input);

    // The unit is said with the value; an empty field says it in its description.
    const managed = [hintId, unitId, errorId];
    const ownIds = getTokenList(input, 'aria-describedby').filter((id) => !managed.includes(id));
    const ids = [...ownIds, hintId, parsed.value === null ? unitId : null, error === '' ? null : errorId].filter(
      (id) => id !== null,
    );
    setAttribute(input, 'aria-describedby', ids.length > 0 ? ids.join(' ') : null);
    setAttribute(input, 'aria-invalid', String(error !== ''));

    this.#announceChange(input, error);
  }

  protected override validate(): Problem | null {
    const input = this.#getInput();
    reportWarning(this, input ? getOrderWarning(input, this.querySelector(ERROR_MESSAGE)) : null);
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('input', (event) => this.#handleInput(event), { signal });
    this.addEventListener('change', (event) => this.#handleCommit(event, true), { signal });
    this.addEventListener('focusout', (event) => this.#handleCommit(event, this.#isDirty), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeydown(event), { signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('pointerdown', (event) => this.#handlePointerDown(event as PointerEvent), { signal });
    // `invalid` does not bubble; a capture listener on the host still sees it.
    this.addEventListener('invalid', (event) => this.#handleInvalid(event), { capture: true, signal });
    // Captured on the document: the input can belong to a form elsewhere
    // through its form attribute.
    document.addEventListener('formdata', (event) => this.#handleFormData(event as FormDataEvent), { capture: true, signal });
    document.addEventListener('reset', (event) => this.#handleReset(event), { capture: true, signal });
    document.addEventListener('focusin', (event) => this.#handleFocusIn(event), { capture: true, signal });
    signal.addEventListener('abort', () => clearTimeout(this.#announceTimer), { once: true });
  }

  #getInput(): HTMLInputElement | null {
    return this.querySelector(INPUT);
  }

  #getLocale(): string {
    return resolveLocale(this.getAttribute('locale'));
  }

  // Invalid attributes fall back to what an input would use; the misuse is
  // reported in development.
  #getStepOptions(): StepOptions {
    const min = readNumber(this, 'min');
    const max = readNumber(this, 'max');
    const step = readNumber(this, 'step') ?? DEFAULT_STEP;
    return { min, max: min !== undefined && max !== undefined && max < min ? undefined : max, step: step > 0 ? step : DEFAULT_STEP };
  }

  #getLargeStepCount(options: StepOptions): number {
    const largeStep = readNumber(this, 'large-step');
    if (largeStep === undefined || largeStep <= 0) return LARGE_STEP_FACTOR;
    return Math.max(1, Math.round(largeStep / options.step));
  }

  #parse(input: HTMLInputElement): ParsedNumber {
    return parseNumber(input.value, this.#getLocale());
  }

  #format(value: number): string {
    return formatNumber(value, this.#getLocale(), this.#getStepOptions().step);
  }

  #withUnit(value: number, text = this.#format(value)): string {
    const unit = (this.querySelector(UNIT)?.textContent ?? '').trim();
    return unit ? `${text} ${unit}` : text;
  }

  #writeNumber(input: HTMLInputElement, value: number | null): void {
    const text = value === null ? '' : this.#format(value);
    if (input.value !== text) input.value = text;
  }

  // The server writes the value as a plain number ("1234.5"), because it
  // does not know the user's language. Text the user typed before the
  // element ran is left alone.
  #formatAuthoredValue(input: HTMLInputElement): void {
    if (this.#isFormatted) return;
    this.#isFormatted = true;
    if (input.value !== input.defaultValue) return;
    const value = readPlainNumber(input.value);
    if (value !== null) this.#writeNumber(input, value);
  }

  // A changed `value` attribute on the host sets the number, for frameworks
  // that control it. Text that already reads as that number stays, so "1,"
  // is not cut back to "1" while the user types.
  #applyHostValue(input: HTMLInputElement): void {
    const hostValue = this.getAttribute('value');
    if (hostValue === null || hostValue === this.#hostValue) return;
    this.#hostValue = hostValue;
    const next = hostValue.trim() === '' ? null : readPlainNumber(hostValue);
    if (hostValue.trim() !== '' && next === null) return;
    const current = this.#parse(input);
    if (current.value === next) return;
    this.#writeNumber(input, next);
    this.#lastValue = next;
  }

  #getConstraintMessage(parsed: ParsedNumber, options: StepOptions): string {
    if (parsed.isBad) return this.#getMessage('badInput');
    const { value } = parsed;
    if (value === null) return '';
    if (options.min !== undefined && value < options.min) return this.#getMessage('rangeUnderflow');
    if (options.max !== undefined && value > options.max) return this.#getMessage('rangeOverflow');
    if (!isOnStepGrid(value, options)) return this.#getMessage('stepMismatch', getNearestSteps(value, options));
    return '';
  }

  #getMessage(flag: NumberFieldValidity, nearest: [number, number] = [0, 0]): string {
    const options = this.#getStepOptions();
    const template = this.getAttribute(NUMBER_FIELD_MESSAGE_ATTRIBUTES[flag]) ?? DEFAULT_NUMBER_FIELD_MESSAGES[flag];
    const example = Number.isInteger(options.step) ? 12 : 1.5;
    // Unpadded: "Enter 30 or less.", not "30.0", whatever the step.
    const say = (value: number): string => this.#withUnit(value, formatNumber(value, this.#getLocale()));
    const tokens: Record<string, string> = {
      '{min}': options.min === undefined ? '' : say(options.min),
      '{max}': options.max === undefined ? '' : say(options.max),
      '{step}': say(options.step),
      '{lower}': say(nearest[0]),
      '{upper}': say(nearest[1]),
      '{example}': formatNumber(example, this.#getLocale()),
    };
    return template.replace(/\{(min|max|step|lower|upper|example)\}/g, (token) => tokens[token] ?? token);
  }

  #syncButtons(input: HTMLInputElement, parsed: ParsedNumber, options: StepOptions): void {
    let decrement = this.querySelector<HTMLButtonElement>(DECREMENT);
    let increment = this.querySelector<HTMLButtonElement>(INCREMENT);
    if (this.hasAttribute('step-buttons')) {
      decrement ??= this.#addButton('data-artui-decrement', MINUS_ICON, (button) => input.before(button));
      increment ??= this.#addButton('data-artui-increment', PLUS_ICON, (button) =>
        (this.querySelector(UNIT) ?? input).after(button),
      );
    }

    const isLocked = input.disabled || input.readOnly || input.matches(':disabled');
    const { value } = parsed;
    const inputId = ensureId(input, 'artui-number-field-input');
    const name = getAccessibleName(input, 'label');
    for (const [button, label, isAtLimit] of [
      [decrement, this.getAttribute('decrease-label') ?? DEFAULT_DECREASE_LABEL, value !== null && options.min !== undefined && value <= options.min],
      [increment, this.getAttribute('increase-label') ?? DEFAULT_INCREASE_LABEL, value !== null && options.max !== undefined && value >= options.max],
    ] as const) {
      if (!button) continue;
      setAttribute(button, 'type', 'button');
      setAttribute(button, 'tabindex', '-1');
      setAttribute(button, 'aria-controls', inputId);
      setAttribute(button, 'disabled', isLocked || isAtLimit);
      if (this.#addedButtons.has(button)) setAttribute(button, 'aria-label', `${label} ${name}`.trim());
    }
  }

  #addButton(marker: string, icon: string, place: (button: HTMLButtonElement) => void): HTMLButtonElement {
    const button = createElement('button', { type: 'button', [marker]: '' });
    button.append(cloneTemplate(icon));
    this.#addedButtons.add(button);
    place(button);
    return button;
  }

  // Above the input, as it is read: label, hint, error, then the field.
  #addErrorMessage(input: HTMLInputElement): HTMLElement {
    const errorMessage = createElement('p', { 'data-artui-error-message': '' });
    const decrement = this.querySelector(DECREMENT);
    const first = decrement && isAfter(input, decrement) ? decrement : input;
    first.before(errorMessage);
    return errorMessage;
  }

  // The page's error wins: the `error` attribute first, then text the page
  // put in the error message. The element only replaces text it wrote.
  #syncErrorText(errorMessage: HTMLElement, input: HTMLInputElement): string {
    const attributeError = (this.getAttribute('error') ?? '').trim();
    const text = (errorMessage.textContent ?? '').trim();
    if (attributeError === '' && text !== '' && text !== this.#writtenError) return text;
    const error = attributeError || this.#getValidationError(input);
    if (error !== (errorMessage.textContent ?? '')) setText(errorMessage, error);
    this.#writtenError = error;
    return error;
  }

  #getValidationError(input: HTMLInputElement): string {
    if (!this.#isErrorShown || !input.willValidate || input.validity.valid) return '';
    if (input.validity.valueMissing) return this.#getMessage('valueMissing');
    return input.validationMessage;
  }

  #announceChange(input: HTMLInputElement, error: string): void {
    const previous = this.#shownError;
    this.#shownError = error;
    if (error === previous) return;

    clearTimeout(this.#announceTimer);
    this.#announceTimer = undefined;
    if (previous === null || error === '' || this.#isQuiet) return;

    const name = getAccessibleName(input, 'label');
    this.#announceTimer = setTimeout(() => {
      this.#announceTimer = undefined;
      this.#liveRegion.announce(name ? `${name}: ${error}` : error);
    }, ANNOUNCE_DELAY_MS);
  }

  #updateQuietly(): void {
    this.#isQuiet = true;
    try {
      this.update();
    } finally {
      this.#isQuiet = false;
    }
  }

  #emitChange(value: number | null): void {
    if (value === this.#lastValue) return;
    this.#lastValue = value;
    this.emit<NumberFieldChangeDetail>(NUMBER_FIELD_CHANGE_EVENT, { value });
  }

  // Reward early: a valid number clears the error at once. Punish late: an
  // invalid one shows nothing new until the user leaves the field.
  #handleInput(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input) return;
    this.#isDirty = true;
    const parsed = this.#parse(input);
    input.setCustomValidity(this.#getConstraintMessage(parsed, this.#getStepOptions()));
    if (input.validity.valid) this.#isErrorShown = false;
    this.#updateQuietly();
    this.#emitChange(parsed.value);
  }

  // Leaving the field writes the number in the locale, so the user sees how
  // it was read: "1234,5" becomes "1.234,5".
  #handleCommit(event: Event, hasCommitted: boolean): void {
    const input = this.#getInput();
    if (!input || event.target !== input || !hasCommitted) return;
    this.#isDirty = false;
    this.#isErrorShown = true;
    const parsed = this.#parse(input);
    if (!parsed.isBad && parsed.value !== null) this.#writeNumber(input, parsed.value);
    this.update();
  }

  #handleKeydown(event: KeyboardEvent): void {
    const input = this.#getInput();
    if (!input || event.target !== input || event.isComposing || input.readOnly || input.disabled) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const options = this.#getStepOptions();
    const large = this.#getLargeStepCount(options);
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: large, PageDown: -large };
    const hasBounds = options.min !== undefined && options.max !== undefined;
    if (event.key in steps) {
      event.preventDefault();
      this.#stepBy(input, steps[event.key] ?? 0);
    } else if (hasBounds && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      this.#setNumber(input, (event.key === 'Home' ? options.min : options.max) ?? null);
    }
  }

  #stepBy(input: HTMLInputElement, steps: number): void {
    const parsed = this.#parse(input);
    if (parsed.isBad) return;
    this.#setNumber(input, getStepped(parsed.value, steps, this.#getStepOptions()));
  }

  #setNumber(input: HTMLInputElement, value: number | null): void {
    const previous = input.value;
    this.#writeNumber(input, value);
    if (input.value !== previous) dispatchInputAndChange(input);
  }

  #handleClick(event: Event): void {
    const input = this.#getInput();
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!input || !button || button.parentElement !== this || button.disabled) return;
    const direction = button.hasAttribute('data-artui-increment') ? 1 : button.hasAttribute('data-artui-decrement') ? -1 : 0;
    if (direction === 0) return;

    const wasFocused = document.activeElement === button;
    this.#stepBy(input, direction);
    // A disabled button drops focus to the page; the field is where it belongs.
    if (wasFocused && button.disabled) input.focus();
    // A focused input says its new value; a button does not.
    const value = this.#parse(input).value;
    if (document.activeElement !== input && value !== null) this.#liveRegion.announce(this.#withUnit(value));
  }

  // A mouse press would move focus to the button and take the caret out of
  // the field. Touch is left alone: preventing it would block the click.
  #handlePointerDown(event: PointerEvent): void {
    const target = event.target instanceof Element ? event.target.closest('button') : null;
    if (event.pointerType === 'mouse' && target?.parentElement === this) event.preventDefault();
  }

  // Each field runs this on a failed submit; only the first invalid control
  // of the form takes focus, which reads its error, so nothing is announced.
  #handleInvalid(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input) return;
    event.preventDefault();
    this.#isErrorShown = true;
    this.#updateQuietly();
    const first = input.form ? [...input.form.elements].find((element) => !(element as HTMLInputElement).validity?.valid) : input;
    if (first === input && !hasErrorSummary(input.form)) input.focus();
  }

  // The form sends the number as a plain number, whatever the locale: the
  // entry of this input is swapped for it.
  #handleFormData(event: FormDataEvent): void {
    const input = this.#getInput();
    if (!input || !input.name || input.disabled || event.target !== input.form) return;
    const { value, isBad } = this.#parse(input);
    if (isBad || value === null) return;

    const entries = event.formData.getAll(input.name);
    const index = entries.indexOf(input.value);
    if (index === -1) return;
    event.formData.delete(input.name);
    entries.forEach((entry, position) => event.formData.append(input.name, position === index ? String(value) : entry));
  }

  // The form resets its controls after this event, to the plain number the
  // server wrote; it is written in the locale again.
  #handleReset(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input.form) return;
    setTimeout(() => {
      if (!this.isConnected) return;
      this.#isDirty = false;
      this.#isErrorShown = false;
      this.#isFormatted = false;
      this.#updateQuietly();
      this.#lastValue = this.#parse(input).value;
    });
  }

  // Focus moving to the field reads its error, so the announcement is dropped.
  #handleFocusIn(event: Event): void {
    if (this.#announceTimer === undefined || event.target !== this.#getInput()) return;
    clearTimeout(this.#announceTimer);
    this.#announceTimer = undefined;
  }
}

defineElement('artui-number-field', ArtuiNumberFieldElement);

declare global {
  interface HTMLElementTagNameMap {
    'artui-number-field': ArtuiNumberFieldElement;
  }
}

function readNumber(host: HTMLElement, name: string): number | undefined {
  const raw = host.getAttribute(name);
  if (raw === null || raw.trim() === '') return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

// A value the page or the server wrote: a plain number such as "1234.5".
function readPlainNumber(text: string): number | null {
  if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(text)) return null;
  return Number(text);
}

function isAfter(element: Node, other: Node): boolean {
  return (other.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

// A warning, not a reported problem: the message still shows and is still
// read, but only after the field.
function getOrderWarning(input: HTMLInputElement, errorMessage: Element | null): Problem | null {
  if (!errorMessage || !isAfter(errorMessage, input)) return null;
  return {
    wcag: WCAG_MEANINGFUL_SEQUENCE,
    message:
      'The error message comes after the input, so a screen reader reaches it only after leaving the field. Put it between the label (and hint) and the input.',
  };
}

function getMisuse(host: HTMLElement): Problem | null {
  if (host.closest('artui-field')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'It sits inside <artui-field>, but it has its own label, hint and error. Take it out of the field and put the label, hint and error message inside <artui-number-field>.',
    };
  }
  const inputs = host.querySelectorAll<HTMLInputElement>(INPUT);
  const input = inputs[0];
  if (!input) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It needs an <input> inside it.' };
  if (inputs.length > 1) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It holds one input. Give each number its own <artui-number-field>.' };
  }
  return getInputMisuse(input) ?? getScaleMisuse(host) ?? getValueMisuse(host, input) ?? getButtonMisuse(host);
}

function getInputMisuse(input: HTMLInputElement): Problem | null {
  const type = input.getAttribute('type');
  if (type !== null && type !== 'text') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The input has type="${type}". Leave out type="number": a number input misreads "1,5" in some browsers and hides text that is not a number. The element makes the text input a spinbutton.`,
    };
  }
  const misplaced = NUMBER_INPUT_ATTRIBUTES.find((name) => input.hasAttribute(name));
  if (misplaced) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The input has ${misplaced}, which a text input ignores. Put ${misplaced} on <artui-number-field>.`,
    };
  }
  return getNameProblem(input, { subject: 'The input', source: 'label', shouldRejectConflicts: true });
}

function getScaleMisuse(host: HTMLElement): Problem | null {
  for (const name of ['min', 'max', 'step', 'large-step']) {
    const raw = host.getAttribute(name);
    if (raw !== null && readNumber(host, name) === undefined) {
      return { wcag: WCAG_NAME_ROLE_VALUE, message: `${name}="${raw}" is not a number. Write it as a plain number, such as 2.5.` };
    }
  }
  const min = readNumber(host, 'min');
  const max = readNumber(host, 'max');
  if (min !== undefined && max !== undefined && min > max) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: `min (${min}) is above max (${max}). Swap them.` };
  }
  const step = readNumber(host, 'step') ?? DEFAULT_STEP;
  if (step <= 0) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `step="${host.getAttribute('step')}" is not a number above 0. Use the amount one arrow key press adds, such as 1 or 0.01.`,
    };
  }
  const largeStep = readNumber(host, 'large-step');
  if (largeStep !== undefined && (largeStep <= 0 || !isOnStepGrid(largeStep, { step }))) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `large-step="${largeStep}" is not a whole number of steps of ${step}. Use a multiple of step, such as ${step * LARGE_STEP_FACTOR}.`,
    };
  }
  const locale = host.getAttribute('locale');
  if (locale !== null && !isValidLocale(locale)) {
    return {
      message: `locale="${locale}" is not a valid BCP-47 language tag. Use a tag such as "nl-BE", or remove it to follow the browser language.`,
    };
  }
  return null;
}

function getValueMisuse(host: HTMLElement, input: HTMLInputElement): Problem | null {
  const hostValue = host.getAttribute('value');
  const authored = hostValue ?? input.getAttribute('value');
  if (authored === null || authored.trim() === '') return null;
  const value = readPlainNumber(authored);
  if (value === null) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `value="${authored}" is not a number. Write it as a plain number, such as 1234.5: the element writes it in the user's language.`,
    };
  }
  const min = readNumber(host, 'min');
  const max = readNumber(host, 'max');
  if ((min !== undefined && value < min) || (max !== undefined && value > max)) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: `The value ${value} is outside min and max. Use a value from min to max.` };
  }
  const step = readNumber(host, 'step') ?? DEFAULT_STEP;
  if (step > 0 && !isOnStepGrid(value, { min, step })) {
    return {
      wcag: WCAG_ERROR_IDENTIFICATION,
      message: `The value ${value} is not a whole number of steps of ${step} from ${min ?? 0}, so the field starts with an error. Use a value on the steps, such as ${getNearestSteps(value, { min, step })[0]}.`,
    };
  }
  return null;
}

function getButtonMisuse(host: HTMLElement): Problem | null {
  for (const [selector, subject] of [
    [DECREMENT, 'The decrease button'],
    [INCREMENT, 'The increase button'],
  ] as const) {
    const button = host.querySelector(selector);
    const problem = button ? getNameProblem(button, { subject, source: 'text' }) : null;
    if (problem) return problem;
  }
  return null;
}

// <artui-error-summary> takes focus after a failed submit and links to each
// field; focusing the first field as well would pull focus away from it.
function hasErrorSummary(form: HTMLFormElement | null): boolean {
  if (!form) return false;
  if (form.querySelector('artui-error-summary:not([for])')) return true;
  return form.id !== '' && document.querySelector(`artui-error-summary[for="${CSS.escape(form.id)}"]`) !== null;
}
