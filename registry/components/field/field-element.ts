import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { createElement, ensureId, getTokenList, isAttributeOn, setAttribute, setText } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import {
  WCAG_ERROR_IDENTIFICATION,
  WCAG_IDENTIFY_INPUT_PURPOSE,
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_LABEL_IN_NAME,
  WCAG_LABELS_OR_INSTRUCTIONS,
  WCAG_MEANINGFUL_SEQUENCE,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';

import './field.css';

import type { Problem } from '../../lib/dev-report';

const CONTROL =
  'input:not([type="hidden"], [type="submit"], [type="reset"], [type="button"], [type="image"]), select, textarea';
const HINT = ':scope > [data-artui-hint]';
// These check their control in script and hand the result to the field
// through its validity, so the field shows their errors without `validation`.
const SELF_CHECKING = 'artui-number-field, artui-file-upload';
const ERROR_MESSAGE = ':scope > [data-artui-error-message]';
const DEFAULT_COUNTER_TEXT = '{count}/{max}';
const DEFAULT_COUNTER_MESSAGE = '{remaining} characters left';
// The count is announced once when this share of maxlength is left, and once at the limit.
const COUNTER_THRESHOLD = 0.2;
// Long enough for a screen reader to finish announcing the field that gets
// focus next, so the error does not talk over it.
const ANNOUNCE_DELAY_MS = 500;

/** Labels that name no field: what is left when an author forgot to write one. */
const PLACEHOLDER_LABELS = ['label', 'field', 'input', 'placeholder', 'enter text', 'type here'];

/** Inputs that collect personal data, found by type or name, and the autocomplete value they need. */
const PERSONAL_DATA: ReadonlyArray<readonly [RegExp, string]> = [
  [/e-?mail/, 'email'],
  [/^(tel|phone|mobile)|[-_](tel|phone|mobile)$/, 'tel'],
  [/given-?name|first-?name/, 'given-name'],
  [/family-?name|last-?name|surname/, 'family-name'],
  [/^(full-?)?name$/, 'name'],
  [/street|address/, 'street-address'],
  [/postal|zip|post-?code/, 'postal-code'],
];

/**
 * Set by the React and Vue layers until they have hydrated, so the element
 * writes nothing to a control the framework is still comparing with its
 * server HTML.
 */
export const HYDRATING_ATTRIBUTE = 'data-artui-hydrating';

/**
 * Turns on the field's own validation messages. Not `validate`: React and Vue
 * would assign that to the element's `validate` method instead.
 */
export const VALIDATION_ATTRIBUTE = 'validation';

/** Validity flags an author can write a message for, with the host attribute that holds it. */
export const VALIDITY_MESSAGE_ATTRIBUTES = {
  valueMissing: 'value-missing-message',
  typeMismatch: 'type-mismatch-message',
  patternMismatch: 'pattern-mismatch-message',
  tooShort: 'too-short-message',
  tooLong: 'too-long-message',
  rangeUnderflow: 'range-underflow-message',
  rangeOverflow: 'range-overflow-message',
  stepMismatch: 'step-mismatch-message',
  badInput: 'bad-input-message',
} as const;

export type ValidityFlag = keyof typeof VALIDITY_MESSAGE_ATTRIBUTES;

/** The wording of the CSS marks, which the React and Vue layers set on the host. */
export interface FieldWording {
  requiredMark?: string;
  optionalText?: string;
  errorLabel?: string;
}

/**
 * The marks are CSS generated content, so their wording travels as CSS
 * strings in custom properties; this builds the host's style for a layer.
 */
export function getWordingStyle(wording: FieldWording): Record<string, string> | undefined {
  const entries = Object.entries({
    '--artui-field-required-mark': wording.requiredMark,
    '--artui-field-optional-text': wording.optionalText,
    '--artui-field-error-label': wording.errorLabel,
  }).filter((entry): entry is [string, string] => entry[1] !== undefined);
  if (entries.length === 0) return undefined;
  return Object.fromEntries(entries.map(([name, text]) => [name, toCssString(text)]));
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

interface FieldParts {
  label: HTMLLabelElement | null;
  hint: HTMLElement | null;
  controls: Control[];
}

/**
 * `<artui-field>` ties one `<label>`, an optional hint, one form control and
 * an error message together:
 *
 *   <artui-field validation>
 *     <label for="email">Email</label>
 *     <p data-artui-hint>We only use it for the receipt.</p>
 *     <p data-artui-error-message></p>
 *     <input id="email" type="email" autocomplete="email" required>
 *   </artui-field>
 *
 * The error message sits above the control, so it is read before the user
 * types; the element adds an empty one there when the page has none.
 * All of it is page markup that works without script. The element fills in
 * missing ids and `for`, lists the hint (and the error while one shows) in
 * the control's `aria-describedby` after the ids already there, and keeps
 * `aria-invalid` at "true" while an error shows and "false" otherwise.
 *
 * Errors come from the app (the `error` attribute, or text in the error
 * message the element did not write) or, with `validation`, from the control's
 * constraints: shown once the user leaves an edited field or submits, then
 * updated while they correct it and cleared as soon as it is valid. The
 * `*-message` attributes give a message per failed check; without one the
 * browser's own is used. `<artui-number-field>` and `<artui-file-upload>`
 * check their control in script and set its validity; their errors show this
 * way with or without `validation`. On a failed submit the first invalid
 * control in the form gets focus. An error that appears when the user leaves the field, or
 * that the app sets later, is announced once through a polite live region.
 *
 * With `counter`, a count against the control's `maxlength` shows in the
 * `counter` part and is announced near and at the limit.
 */
export class ArtuiFieldElement extends ArtuiElement {
  static observedAttributes = ['error'];

  readonly #root = attachSlottedShadow(this);
  readonly #counter = this.#root.appendChild(createElement('p', { part: 'counter', hidden: '' }));
  readonly #liveRegion = createLiveRegion(this.#root);
  /** Error text this element wrote, so text the app wrote is never overwritten. */
  #writtenError = '';
  /** The error on screen; null until the first sync, so an error the page loads with is not announced. */
  #shownError: string | null = null;
  #isDirty = false;
  #isNativeErrorShown = false;
  #isQuiet = false;
  #counterLevel = 0;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;
  #isAppAnnouncement = false;

  // A framework sets `error` and then reads `aria-invalid` (to focus the first
  // invalid control) before a mutation observer would have run.
  attributeChangedCallback(): void {
    if (this.isConnected && document.readyState !== 'loading') this.update();
  }

  protected sync(): void {
    const { label, hint, controls } = this.#getParts();
    const control = controls.length === 1 ? controls[0] : undefined;
    this.#syncCounter(control);
    if (!control || this.hasAttribute(HYDRATING_ATTRIBUTE)) return;

    if (label) linkLabel(label, control);
    const errorMessage = this.#getErrorMessage() ?? this.#addErrorMessage(label, hint, control);
    const hintId = hint ? ensureId(hint, 'artui-field-hint') : null;
    const errorId = ensureId(errorMessage, 'artui-field-error');
    const error = this.#syncErrorText(errorMessage, control);

    const ownIds = getTokenList(control, 'aria-describedby').filter((id) => id !== hintId && id !== errorId);
    const ids = [...ownIds, hintId, error === '' ? null : errorId].filter((id) => id !== null);
    setAttribute(control, 'aria-describedby', ids.length > 0 ? ids.join(' ') : null);
    // The datepicker writes aria-invalid itself; writing it too would make
    // the two elements overwrite each other forever.
    if (!isInDatepicker(control)) setAttribute(control, 'aria-invalid', String(error !== ''));

    this.#announceChange(control, error);
  }

  protected override validate(): Problem | null {
    if (this.hasAttribute(HYDRATING_ATTRIBUTE)) return null;
    const parts = this.#getParts();
    const control = parts.controls.length === 1 ? parts.controls[0] : undefined;
    reportWarning(this, control ? (this.#getOrderWarning(control) ?? getAutocompleteWarning(control)) : null);
    return getMisuse(this, parts);
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('input', (event) => this.#handleInput(event), { signal });
    this.addEventListener('change', (event) => this.#handleCommit(event, true), { signal });
    this.addEventListener('focusout', (event) => this.#handleCommit(event, this.#isDirty), { signal });
    // `invalid` does not bubble; a capture listener on the host still sees it.
    this.addEventListener('invalid', (event) => this.#handleInvalid(event), { capture: true, signal });
    // Captured on the document: the control can belong to a form elsewhere
    // through its form attribute, and the form's own handlers must not run
    // for a submit this element stops.
    document.addEventListener('submit', (event) => this.#handleSubmit(event as SubmitEvent), { capture: true, signal });
    document.addEventListener('reset', (event) => this.#handleReset(event), { capture: true, signal });
    document.addEventListener('focusin', (event) => this.#handleFocusIn(event), { capture: true, signal });
    signal.addEventListener('abort', () => clearTimeout(this.#announceTimer), { once: true });
  }

  #getParts(): FieldParts {
    return {
      label: this.querySelector(':scope > label'),
      hint: this.querySelector(HINT),
      controls: [...this.querySelectorAll<Control>(CONTROL)].filter((control) => control.closest('artui-field') === this),
    };
  }

  #getOrderWarning(control: Control): Problem | null {
    const errorMessage = this.#getErrorMessage();
    // A label that wraps the control leaves no place between them.
    if (!errorMessage || !isAfter(errorMessage, control) || control.closest('label')?.parentElement === this) return null;
    return {
      wcag: WCAG_MEANINGFUL_SEQUENCE,
      message:
        'The error message comes after the control, so a screen reader reaches it only after leaving the field. Put it between the label (and hint) and the control.',
    };
  }

  #getControl(): Control | undefined {
    const { controls } = this.#getParts();
    return controls.length === 1 ? controls[0] : undefined;
  }

  #getErrorMessage(): HTMLElement | null {
    return this.querySelector(ERROR_MESSAGE);
  }

  // Above the control, as it is read: label, hint, error, then the control
  // (and below a label that wraps the control).
  #addErrorMessage(label: HTMLLabelElement | null, hint: HTMLElement | null, control: Control): HTMLElement {
    const errorMessage = createElement('p', { 'data-artui-error-message': '' });
    const controlChild = getChildHolding(this, control);
    if (controlChild === label) (hint && isAfter(hint, label) ? hint : label).after(errorMessage);
    else this.insertBefore(errorMessage, controlChild);
    return errorMessage;
  }

  // The app's error wins: the `error` attribute first, then text the app put
  // in the error message. The element only replaces text it wrote itself.
  #syncErrorText(errorMessage: HTMLElement, control: Control): string {
    const attributeError = (this.getAttribute('error') ?? '').trim();
    const text = (errorMessage.textContent ?? '').trim();
    if (attributeError === '' && text !== '' && text !== this.#writtenError) {
      this.#isAppAnnouncement = true;
      return text;
    }
    this.#isAppAnnouncement = attributeError !== '';
    const error = attributeError || this.#getNativeError(control);
    if (error !== (errorMessage.textContent ?? '')) keepInView(document.activeElement, () => setText(errorMessage, error));
    this.#writtenError = error;
    return error;
  }

  #getNativeError(control: Control): string {
    const isShown = this.#isNativeErrorShown && isValidating(this, control) && !isInDatepicker(control);
    if (!isShown || !control.willValidate || control.validity.valid) return '';
    for (const [flag, attribute] of Object.entries(VALIDITY_MESSAGE_ATTRIBUTES)) {
      const message = this.getAttribute(attribute);
      if (control.validity[flag as ValidityFlag] && message) return message;
    }
    return control.validationMessage;
  }

  #announceChange(control: Control, error: string): void {
    const previous = this.#shownError;
    this.#shownError = error;
    if (error === previous) return;

    clearTimeout(this.#announceTimer);
    this.#announceTimer = undefined;
    if (previous === null || error === '' || this.#isQuiet) return;
    // <artui-file-upload> says each choice with what it refused, in one announcement.
    if (!this.#isAppAnnouncement && control.closest('artui-file-upload')) return;

    const name = getAccessibleName(control, 'label');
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

  #syncCounter(control: Control | undefined): void {
    const max = control && !(control instanceof HTMLSelectElement) ? control.maxLength : -1;
    const isShown = this.hasAttribute('counter') && max >= 0;
    setAttribute(this.#counter, 'hidden', !isShown);
    if (!isShown || !control) return;
    setText(this.#counter, this.#formatCount(this.getAttribute('counter-text') ?? DEFAULT_COUNTER_TEXT, control, max));
  }

  #formatCount(template: string, control: Control, max: number): string {
    const count = control.value.length;
    return template
      .replaceAll('{count}', String(count))
      .replaceAll('{max}', String(max))
      .replaceAll('{remaining}', String(Math.max(max - count, 0)));
  }

  // Announced once when the count nears the limit and once at it, never on
  // every keystroke.
  #announceCount(control: Control): void {
    if (!this.hasAttribute('counter') || control instanceof HTMLSelectElement || control.maxLength < 0) return;
    const max = control.maxLength;
    const remaining = max - control.value.length;
    const level = remaining <= 0 ? 2 : remaining <= Math.ceil(max * COUNTER_THRESHOLD) ? 1 : 0;
    if (level > this.#counterLevel) {
      this.#liveRegion.announce(this.#formatCount(this.getAttribute('counter-message') ?? DEFAULT_COUNTER_MESSAGE, control, max));
    }
    this.#counterLevel = level;
  }

  // Reward early: a valid value clears the error at once. Punish late: an
  // invalid value shows nothing new until the user leaves the field.
  #handleInput(event: Event): void {
    const control = this.#getControl();
    if (!control || event.target !== control) return;
    this.#isDirty = true;
    if (control.validity.valid) this.#isNativeErrorShown = false;
    this.#updateQuietly();
    this.#announceCount(control);
  }

  #handleCommit(event: Event, hasCommitted: boolean): void {
    const control = this.#getControl();
    if (!control || event.target !== control || !hasCommitted) return;
    this.#isDirty = false;
    this.#isNativeErrorShown = true;
    this.update();
  }

  // Focus moving to the field reads its error, so the announcement is dropped.
  // After a failed server submit the app focuses the first invalid control:
  // the errors of the other fields are not announced over it either.
  #handleFocusIn(event: Event): void {
    if (this.#announceTimer === undefined || !(event.target instanceof Element)) return;
    const isOwnControl = event.target === this.#getControl();
    const isOtherError = this.#isAppAnnouncement && event.target.getAttribute('aria-invalid') === 'true';
    if (!isOwnControl && !isOtherError) return;
    clearTimeout(this.#announceTimer);
    this.#announceTimer = undefined;
  }

  #handleInvalid(event: Event): void {
    const control = this.#getControl();
    if (!control || event.target !== control || !isValidating(this, control) || isInDatepicker(control)) return;
    event.preventDefault();
    this.#showErrorOnSubmit(control);
  }

  // A novalidate form submits without checking, so this element checks.
  #handleSubmit(event: SubmitEvent): void {
    const control = this.#getControl();
    const form = control?.form;
    if (!control || !form || event.target !== form || !form.noValidate) return;
    if (!isValidating(this, control) || isInDatepicker(control)) return;
    if (event.submitter?.hasAttribute('formnovalidate')) return;
    if (!control.willValidate || control.validity.valid) return;

    event.preventDefault();
    event.stopPropagation();
    this.#showErrorOnSubmit(control);
  }

  // Each field of the form runs this; only the first invalid one takes focus,
  // which reads its error, so nothing is announced.
  #showErrorOnSubmit(control: Control): void {
    this.#isNativeErrorShown = true;
    this.#updateQuietly();
    if (!hasErrorSummary(control.form) && getFirstInvalidControl(control) === control) control.focus();
  }

  // The form resets its controls after this event, without firing input.
  #handleReset(event: Event): void {
    const control = this.#getControl();
    if (!control || event.target !== control.form) return;
    this.#isDirty = false;
    this.#isNativeErrorShown = false;
    this.#counterLevel = 0;
    setTimeout(() => {
      if (this.isConnected) this.#updateQuietly();
    });
  }
}

defineElement('artui-field', ArtuiFieldElement);

function linkLabel(label: HTMLLabelElement, control: Control): void {
  const labelFor = label.getAttribute('for');
  if (!control.id && labelFor) control.id = labelFor;
  const controlId = ensureId(control, 'artui-field-control');
  if (label.contains(control)) return;
  // A component that renders its own input (Datepicker, Select) keeps that
  // input's id and takes the label through aria-labelledby, so the field's
  // guessed `for` misses it: point the label at the input it already names.
  if (labelFor === null || (labelFor !== controlId && isNamedBy(control, label))) label.setAttribute('for', controlId);
}

function isNamedBy(control: Control, label: HTMLLabelElement): boolean {
  return label.id !== '' && (control.getAttribute('aria-labelledby') ?? '').split(/\s+/).includes(label.id);
}

// The error sits above the control, so everything below it moves when it
// appears, changes or goes: keep the control the user is in on screen.
function keepInView(element: Element | null, change: () => void): void {
  const wasInView = element !== null && isInView(element);
  change();
  if (wasInView && element && !isInView(element)) element.scrollIntoView({ block: 'nearest' });
}

function isInView(element: Element): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return top >= 0 && bottom <= window.innerHeight;
}

/** The direct child of the field that is or contains the control. */
function getChildHolding(host: HTMLElement, control: Control): Element {
  let child: Element = control;
  while (child.parentElement !== host && child.parentElement) child = child.parentElement;
  return child;
}

function isAfter(element: Node, other: Node): boolean {
  return (other.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function isInDatepicker(control: Control): boolean {
  return control.closest('artui-datepicker') !== null;
}

function isValidating(field: Element, control: Element): boolean {
  return isAttributeOn(field, VALIDATION_ATTRIBUTE) || control.closest(SELF_CHECKING) !== null;
}

/** The first control of the form, in tree order, that a validating field shows as invalid. */
// <artui-error-summary> takes focus after a failed submit and links to each
// field; focusing the first field as well would pull focus away from it.
function hasErrorSummary(form: HTMLFormElement | null): boolean {
  if (!form) return false;
  if (form.querySelector('artui-error-summary:not([for])')) return true;
  return form.id !== '' && document.querySelector(`artui-error-summary[for="${CSS.escape(form.id)}"]`) !== null;
}

function getFirstInvalidControl(control: Control): Element | undefined {
  const candidates = control.form ? [...control.form.elements] : [control];
  return candidates.find(
    (element) =>
      element.matches(CONTROL) &&
      (element as Control).willValidate &&
      !(element as Control).validity.valid &&
      isValidating(element.closest('artui-field') ?? element, element),
  );
}

function getMisuse(host: HTMLElement, { label, hint, controls }: FieldParts): Problem | null {
  if (host.parentElement?.closest('artui-field')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'It sits inside another <artui-field>. Give each control its own field, side by side.',
    };
  }
  const control = controls[0];
  if (!control) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It needs one form control inside it: an <input>, <select> or <textarea>.',
    };
  }
  const checkboxes = controls.filter((element) => element.matches('[type="checkbox"]'));
  if (controls.some((element) => element.matches('[type="radio"]')) || checkboxes.length > 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'Radio buttons and a set of checkboxes are a group, not a field. Put them in a <fieldset> with a <legend> instead of <artui-field>.',
    };
  }
  if (controls.length > 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'It holds one control, so its label, hint and error belong to that one. Give each control its own <artui-field>.',
    };
  }
  return getLabelMisuse(label, control) ?? getIdMisuse(host, [label, hint, control]) ?? getDatepickerMisuse(host, control);
}

function getLabelMisuse(label: HTMLLabelElement | null, control: Control): Problem | null {
  if (!label) {
    const placeholder = control.getAttribute('placeholder');
    return {
      wcag: WCAG_LABELS_OR_INSTRUCTIONS,
      message: placeholder
        ? `The placeholder "${placeholder}" is the only label, and it disappears once the user types. Add a <label> as the first child of <artui-field>.`
        : 'It needs a <label> as its first child that says what to enter.',
    };
  }
  const labelFor = label.getAttribute('for');
  if (labelFor !== null && labelFor !== control.id && !label.contains(control)) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The <label> has for="${labelFor}", but the control's id is "${control.id}". Point for at the control, or leave it out and the field sets it.`,
    };
  }
  if ((control.labels?.length ?? 0) > 1) {
    return {
      wcag: WCAG_LABEL_IN_NAME,
      message:
        'The control has two labels, so it is named twice. Keep the field\'s <label> and drop the other one (a component\'s own label prop, say).',
    };
  }
  const nameProblem = getNameProblem(control, { subject: 'The control', source: 'label', shouldRejectConflicts: true });
  if (nameProblem) return nameProblem;
  if (PLACEHOLDER_LABELS.includes((label.textContent ?? '').trim().toLowerCase())) {
    return {
      wcag: WCAG_LABELS_OR_INSTRUCTIONS,
      message: `The label "${(label.textContent ?? '').trim()}" says nothing about what to enter. Write what the field is for.`,
    };
  }
  return null;
}

function getIdMisuse(host: HTMLElement, parts: ReadonlyArray<Element | null>): Problem | null {
  const root = host.getRootNode() as Document | ShadowRoot;
  for (const part of parts) {
    if (!part?.id) continue;
    const selector = `[id="${part.id.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"]`;
    if (root.querySelectorAll(selector).length > 1) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `More than one element has id="${part.id}", so the field may point at the wrong one. Give each an id of its own.`,
      };
    }
  }
  return null;
}

function getDatepickerMisuse(host: HTMLElement, control: Control): Problem | null {
  if (!isInDatepicker(control)) return null;
  if (!isAttributeOn(host, VALIDATION_ATTRIBUTE) && !host.hasAttribute('error')) return null;
  return {
    wcag: WCAG_ERROR_IDENTIFICATION,
    message:
      '<artui-datepicker> checks and shows its own errors. Remove validation and error from the field, and give the datepicker its error message instead.',
  };
}

// A warning, not a reported problem: the field works, but browsers and
// password managers can't fill it (WCAG 1.3.5).
function getAutocompleteWarning(control: Control): Problem | null {
  const type = control.getAttribute('type') ?? '';
  // A file input takes no autocomplete, whatever its name says.
  if (control.hasAttribute('autocomplete') || control instanceof HTMLSelectElement || type === 'file') return null;
  const name = (control.getAttribute('name') ?? control.id).toLowerCase();
  const purpose =
    type === 'email' ? 'email' : type === 'tel' ? 'tel' : PERSONAL_DATA.find(([pattern]) => pattern.test(name))?.[1];
  if (!purpose) return null;
  return {
    wcag: WCAG_IDENTIFY_INPUT_PURPOSE,
    message: `The control asks for personal data but has no autocomplete. Add autocomplete="${purpose}" so browsers can fill it in.`,
  };
}

function toCssString(text: string): string {
  return `"${text.replace(/["\\]/g, '\\$&').replace(/\s+/g, ' ')}"`;
}
