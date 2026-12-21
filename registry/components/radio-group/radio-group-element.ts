import { getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { ensureId, getTokenList, setAttribute, setText } from '../../lib/dom';
import {
  WCAG_ERROR_IDENTIFICATION,
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_KEYBOARD,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';

import './radio-group.css';

import type { Problem } from '../../lib/dev-report';

/** Detail of the `artui-change` event: the value of the radio the user checked. */
export interface RadioGroupChangeDetail {
  value: string;
}

/** What the error message says when a required group is submitted with nothing chosen. */
export const DEFAULT_RADIO_GROUP_REQUIRED_MESSAGE = 'Choose an option.';

/** Past this many options a `<select>` is easier to scan. */
const MAX_COMFORTABLE_OPTIONS = 7;

const ERROR_MESSAGE_SELECTOR = '[data-artui-error-message]';
const DESCRIPTION_SELECTOR = '[data-artui-description]';
// Interactive content a <label> may not hold besides its own control (HTML's
// content model for <label>).
const INTERACTIVE_SELECTOR =
  'a[href], button, input:not([type="hidden"]), select, textarea, details, iframe, label, audio[controls], video[controls], [tabindex], [contenteditable]';

/**
 * `<artui-radio-group>` wraps a `<fieldset>` with a `<legend>` and native
 * radios that share one `name`, each in its `<label>`. The radios already
 * give the arrow keys, form submission, `required` and the no-script
 * behaviour; the element adds the rest:
 *
 * - `value` (property and attribute) mirrors the checked radio, and setting
 *   it checks the radio with that value ("" checks none). A user's choice
 *   fires a bubbling `artui-change` with `detail.value`.
 * - Errors: the `error` attribute (an error the page knows, such as one from
 *   the server) or a submit while a required group has nothing chosen marks
 *   the group invalid: `data-invalid` on the host, `aria-invalid="true"` on
 *   the radios and the `[data-artui-error-message]` element listed in the
 *   fieldset's `aria-describedby`, only while it shows. An empty message
 *   element gets the `error` text, else `required-message` (default
 *   "Choose an option."); text the author wrote there is left alone.
 *
 * `variant="cards"` and `orientation="horizontal"` only change the CSS. In
 * development the element reports markup that leaves the group or a radio
 * unnamed, breaks the arrow keys or hides an error.
 */
export class ArtuiRadioGroupElement extends ArtuiElement {
  // The value last written to the host; any other value there came from the page.
  #reflected: string | null = null;
  #hasFailedSubmit = false;
  #writtenMessage = '';
  #timers = new Set<ReturnType<typeof setTimeout>>();

  /** The value of the checked radio, or "" when none is checked. */
  get value(): string {
    return this.#getRadios().find((radio) => radio.checked)?.value ?? '';
  }

  set value(value: string) {
    this.setAttribute('value', value);
  }

  protected sync(): void {
    const fieldset = this.#getFieldset();
    if (!fieldset) return;
    const radios = getRadios(fieldset);

    const requested = this.getAttribute('value');
    if (requested !== null && requested !== this.#reflected) {
      for (const radio of radios) radio.checked = radio.value === requested;
    }
    this.#reflected = this.value;
    setAttribute(this, 'value', this.#reflected);

    this.#syncError(fieldset, radios);
  }

  protected override validate(): Problem | null {
    const fieldset = this.#getFieldset();
    if (!fieldset) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: 'Put a <fieldset> with a <legend> and the radios, each in a <label>, inside <artui-radio-group>.',
      };
    }
    const radios = getRadios(fieldset);
    reportWarning(this, getSizeWarning(radios));
    return (
      getGroupNameMisuse(fieldset) ??
      getRadiosMisuse(radios) ??
      getErrorMisuse(this, this.querySelector(ERROR_MESSAGE_SELECTOR))
    );
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('change', (event) => this.#handleChange(event), { signal });
    // `invalid` does not bubble; a capture listener on the host still sees it.
    this.addEventListener('invalid', () => this.#handleInvalid(), { capture: true, signal });
    document.addEventListener('reset', (event) => this.#handleReset(event), { capture: true, signal });
    signal.addEventListener('abort', () => this.#clearTimers(), { once: true });
  }

  #handleChange(event: Event): void {
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || !this.#getRadios().includes(radio) || !radio.checked) return;
    this.emit<RadioGroupChangeDetail>('artui-change', { value: radio.value });
    // After the whole event: a framework that controls the radios (React)
    // may put the old one back while the event is still being dispatched.
    this.#later(() => this.requestUpdate());
  }

  #handleInvalid(): void {
    this.#hasFailedSubmit = true;
    this.requestUpdate();
  }

  // The form resets its controls after the `reset` event, so look afterwards.
  #handleReset(event: Event): void {
    if (!(event.target instanceof Node) || !event.target.contains(this)) return;
    this.#later(() => {
      this.#hasFailedSubmit = false;
      // The reset radios win over the value on the host, which `sync` then follows.
      this.#reflected = this.getAttribute('value');
      this.requestUpdate();
    });
  }

  #syncError(fieldset: HTMLFieldSetElement, radios: HTMLInputElement[]): void {
    const error = this.getAttribute('error')?.trim() ?? '';
    const isMissing = this.#hasFailedSubmit && radios.some((radio) => radio.validity.valueMissing);
    const isInvalid = error !== '' || isMissing;

    setAttribute(this, 'data-invalid', isInvalid);
    for (const radio of radios) setAttribute(radio, 'aria-invalid', String(isInvalid));

    const message = this.querySelector<HTMLElement>(ERROR_MESSAGE_SELECTOR);
    if (!message) return;
    const text = error || this.getAttribute('required-message') || DEFAULT_RADIO_GROUP_REQUIRED_MESSAGE;
    const current = (message.textContent ?? '').trim();
    if (current === '' || current === this.#writtenMessage) {
      setText(message, text);
      this.#writtenMessage = text;
    }

    // Listed only while it shows: a description is read out even when hidden.
    const messageId = ensureId(message, 'artui-radio-group-error');
    const ids = getTokenList(fieldset, 'aria-describedby').filter((id) => id !== messageId);
    if (isInvalid) ids.push(messageId);
    setAttribute(fieldset, 'aria-describedby', ids.length > 0 ? ids.join(' ') : null);
  }

  #later(callback: () => void): void {
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      callback();
    });
    this.#timers.add(timer);
  }

  #clearTimers(): void {
    for (const timer of this.#timers) clearTimeout(timer);
    this.#timers.clear();
  }

  #getFieldset(): HTMLFieldSetElement | null {
    return this.querySelector('fieldset');
  }

  #getRadios(): HTMLInputElement[] {
    const fieldset = this.#getFieldset();
    return fieldset ? getRadios(fieldset) : [];
  }
}

defineElement('artui-radio-group', ArtuiRadioGroupElement);

function getRadios(fieldset: HTMLFieldSetElement): HTMLInputElement[] {
  return [...fieldset.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
}

function getGroupNameMisuse(fieldset: HTMLFieldSetElement): Problem | null {
  if (fieldset.hasAttribute('aria-label') || fieldset.hasAttribute('aria-labelledby')) {
    return getNameProblem(fieldset, { subject: 'The fieldset' });
  }
  const legend = fieldset.querySelector(':scope > legend');
  if (legend && !isPlaceholderText(legend.textContent ?? '')) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message:
      'The radios have no group name, so screen readers read "Express" without the question it answers. Add a <legend> with text as the first child of the <fieldset>.',
  };
}

function getRadiosMisuse(radios: HTMLInputElement[]): Problem | null {
  const [first] = radios;
  if (!first) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'The fieldset has no radios. Add an <input type="radio"> in a <label> for each option.',
    };
  }

  if (first.name === '' || radios.some((radio) => radio.name !== first.name)) {
    return {
      wcag: WCAG_KEYBOARD,
      message:
        'Give every radio the same name attribute. The arrow keys only move between radios that share one, and only then is a single one checked.',
    };
  }

  const values = radios.map((radio) => radio.value);
  const duplicate = values.find((value, index) => values.indexOf(value) !== index);
  if (duplicate !== undefined) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `Two radios have value="${duplicate}", so the form cannot tell them apart. Give each option its own value.`,
    };
  }

  for (const radio of radios) {
    const problem = getOptionMisuse(radio);
    if (problem) return problem;
  }
  return null;
}

function getOptionMisuse(radio: HTMLInputElement): Problem | null {
  const subject = `The radio for "${radio.value}"`;
  const nameProblem = getNameProblem(radio, { subject, source: 'label' });
  if (nameProblem) return nameProblem;

  for (const label of radio.labels ?? []) {
    const interactive = [...label.querySelectorAll(INTERACTIVE_SELECTOR)].find((element) => element !== radio);
    if (interactive) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `The label of the radio for "${radio.value}" holds interactive content (<${interactive.localName}>). A click on it also checks the radio, and its text becomes part of the radio's name. Move it out of the <label>.`,
      };
    }
    for (const description of label.querySelectorAll(DESCRIPTION_SELECTOR)) {
      if (isWired(radio, description)) continue;
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `The description of the radio for "${radio.value}" is read as part of its name. Give the description an id and list it in the radio's aria-describedby, and point the radio's aria-labelledby at the option's title.`,
      };
    }
  }
  return null;
}

function isWired(radio: HTMLInputElement, description: Element): boolean {
  const isDescribing = description.id !== '' && getTokenList(radio, 'aria-describedby').includes(description.id);
  const isNamedElsewhere = radio.hasAttribute('aria-labelledby') || radio.hasAttribute('aria-label');
  return isDescribing && isNamedElsewhere;
}

function getErrorMisuse(host: HTMLElement, message: Element | null): Problem | null {
  if (message || (host.getAttribute('error')?.trim() ?? '') === '') return null;
  return {
    wcag: WCAG_ERROR_IDENTIFICATION,
    message:
      'The group has an error but nowhere to show it. Add an element with data-artui-error-message inside the <fieldset>, after the <legend>.',
  };
}

function getSizeWarning(radios: HTMLInputElement[]): Problem | null {
  if (radios.length === 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'A group with one radio cannot be unchecked again. Use a checkbox for a single yes or no.',
    };
  }
  if (radios.length > MAX_COMFORTABLE_OPTIONS) {
    return {
      message: `${radios.length} options take a lot of room to scan. Consider a <select> for more than ${MAX_COMFORTABLE_OPTIONS}.`,
    };
  }
  return null;
}
