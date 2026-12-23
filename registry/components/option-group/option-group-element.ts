import { getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { createElement, dispatchInputAndChange, ensureId, getTokenList, setAttribute, setText } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import {
  WCAG_ERROR_IDENTIFICATION,
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_KEYBOARD,
  WCAG_LABELS_OR_INSTRUCTIONS,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';

import './option-group.css';

import type { Problem } from '../../lib/dev-report';
import type { LiveRegion } from '../../lib/live-region';

/** Fired on the host after the user changes the choice. */
export const OPTION_GROUP_CHANGE_EVENT = 'artui-change';

/**
 * `detail` of `artui-change`: the value of the checked radio, or with
 * `multiple` the value of every checked box, in document order.
 */
export interface OptionGroupChangeDetail {
  value: string | string[];
}

/** What a required group without `multiple` says when it is submitted with nothing chosen. */
export const DEFAULT_OPTION_GROUP_REQUIRED_MESSAGE = 'Choose an option.';
export const DEFAULT_OPTION_GROUP_MIN_MESSAGE = 'Select at least {min}.';
export const DEFAULT_OPTION_GROUP_MAX_MESSAGE = 'Select no more than {max}.';

/** Past this many radios a `<select>` is easier to scan. */
const MAX_COMFORTABLE_OPTIONS = 7;

const RADIO = 'input[type="radio"]';
const CHECKBOX = 'input[type="checkbox"]';
const SELECT_ALL = '[data-artui-select-all]';
const HINT = '[data-artui-hint]';
const ERROR_MESSAGE = '[data-artui-error-message]';
const VALIDATION_MESSAGE = '[data-artui-validation-message]';
const DESCRIPTION = '[data-artui-description]';
// Interactive content a <label> may not hold besides its own control (HTML's
// content model for <label>).
const INTERACTIVE =
  'a[href], button, input:not([type="hidden"]), select, textarea, details, iframe, label, audio[controls], video[controls], [tabindex], [contenteditable]';
// Host attributes that only mean something in the other mode.
const MULTIPLE_ONLY_ATTRIBUTES = ['min', 'max', 'min-message', 'max-message'];

interface Mode {
  isMultiple: boolean;
  selector: string;
  one: string;
  many: string;
}

const SINGLE: Mode = { isMultiple: false, selector: RADIO, one: 'radio', many: 'radios' };
const MULTIPLE: Mode = { isMultiple: true, selector: CHECKBOX, one: 'checkbox', many: 'checkboxes' };

/**
 * `<artui-option-group>` around a `<fieldset>` with a `<legend>` and native
 * inputs, each with its own `<label>`: radios for one choice, checkboxes
 * with the `multiple` attribute.
 *
 *   <artui-option-group multiple max="2">
 *     <fieldset>
 *       <legend>Toppings</legend>
 *       <p data-artui-hint>Choose up to 2.</p>
 *       <label><input type="checkbox" name="toppings" value="ham"> Ham</label>
 *       …
 *     </fieldset>
 *   </artui-option-group>
 *
 * The inputs stay the form controls, so the group submits, takes the arrow
 * keys (radios) and works without script. The element adds what HTML cannot
 * say, in both modes:
 *
 * - aria-describedby from each input to its `[data-artui-description]`, and
 *   from the fieldset to `[data-artui-hint]` and every message that shows.
 * - Errors: the `error` attribute fills an empty `[data-artui-error-message]`;
 *   text there marks the group invalid. A failed constraint writes its
 *   message into `[data-artui-validation-message]` (added after the legend,
 *   hint and error when missing). While either shows, the host has
 *   `data-invalid` and the inputs `aria-invalid="true"`.
 * - A bubbling `artui-change` after the user's choice, with `detail.value`.
 *
 * Without `multiple`: `value` (attribute and property) mirrors the checked
 * radio and checks the radio it names. `required` goes on the radios; after
 * a failed submit the group shows `required-message` (default "Choose an
 * option."). Radios always carry `aria-invalid`, "false" while valid.
 *
 * With `multiple`: `required`, `min` and `max` on the host, enforced with a
 * custom validity message on the first enabled box and shown once the form
 * was checked, focus left the group after a change, or one box too many was
 * ticked; it is then announced. Boxes are never disabled at max. A
 * select-all checkbox inside `[data-artui-select-all]` is kept checked,
 * unchecked or mixed. `value` is a JSON list on the host: the boxes follow
 * it and return to it after each change until it is updated. The `value`
 * property reads and sets the checked values.
 *
 * `variant="cards"` and `orientation="horizontal"` only change the CSS. In
 * development the element reports markup that leaves the group or an option
 * unnamed, breaks the keys, hides an error or mixes the two modes.
 */
export class ArtuiOptionGroupElement extends ArtuiElement {
  // Made on the first sync with `multiple`, so a group of radios stays without a shadow root.
  #liveRegion: LiveRegion | null = null;
  /** The aria-describedby tokens this element added, per element, so authored ones stay. */
  #ownTokens = new WeakMap<Element, string[]>();
  #invalidMarked = new WeakSet<HTMLInputElement>();
  #validityTarget: HTMLInputElement | null = null;
  #isReported = false;
  #isEdited = false;
  #isSelectingAll = false;
  #writtenError = '';
  #timers = new Set<ReturnType<typeof setTimeout>>();
  // Without multiple: the value last written to the host; any other value there came from the page.
  #reflected: string | null = null;
  // With multiple, the host value and select-all state are written again only
  // when their input changed, or after a change event: React rewrites name
  // and type on a clicked box before its input and change events fire, and
  // the update that mutation causes must not undo the click.
  #appliedValue: string | null = null;
  #selectAllSynced: { box: HTMLInputElement; key: string } | null = null;

  /** The checked radio's value ("" for none), or with `multiple` the checked values in document order. */
  get value(): string | string[] {
    const checked = this.#getOptions()
      .filter((option) => option.checked)
      .map((option) => option.value);
    return this.#getMode().isMultiple ? checked : (checked[0] ?? '');
  }

  /**
   * Checks the radio with this value ("" checks none), or with `multiple`
   * exactly the boxes with these values. Fires no event.
   */
  set value(value: string | readonly string[]) {
    if (!this.#getMode().isMultiple) {
      this.setAttribute('value', typeof value === 'string' ? value : (value[0] ?? ''));
      return;
    }
    const values = typeof value === 'string' ? [value] : value;
    for (const option of this.#getOptions()) option.checked = values.includes(option.value);
    this.update();
  }

  protected sync(): void {
    const fieldset = this.#getFieldset();
    if (!fieldset) return;
    const mode = this.#getMode();
    const options = getOptions(fieldset, mode);

    if (mode.isMultiple) {
      this.#liveRegion ??= createLiveRegion(attachSlottedShadow(this));
      this.#applyHostValue(options);
      this.#syncSelectAll(getSelectAllBox(fieldset), options);
    } else {
      this.#reflectValue(options);
    }
    for (const option of options) {
      const description = getOptionContainer(option, fieldset, mode)?.querySelector(DESCRIPTION) ?? null;
      this.#setOwnedTokens(option, getIds([description], 'artui-option-group-description'));
    }

    const error = fieldset.querySelector(ERROR_MESSAGE);
    if (error) this.#syncErrorText(error);
    const message = this.#syncValidity(options, mode);
    const shownMessage = this.#isReported ? message : '';
    const validation = fieldset.querySelector(VALIDATION_MESSAGE) ?? (shownMessage ? addValidationMessage(fieldset) : null);
    if (validation) setText(validation, shownMessage);

    const messages = [error, validation].filter(hasText);
    this.#setOwnedTokens(fieldset, getIds([fieldset.querySelector(HINT), ...messages], 'artui-option-group-message'));
    const isInvalid = messages.length > 0;
    setAttribute(this, 'data-invalid', isInvalid);
    for (const option of options) {
      // "false", not absent: Firefox and Safari announce an untouched required radio as invalid.
      if (mode.isMultiple) this.#syncInvalid(option, isInvalid);
      else setAttribute(option, 'aria-invalid', String(isInvalid));
    }
  }

  protected override validate(): Problem | null {
    const fieldset = this.#getFieldset();
    const mode = this.#getMode();
    if (!fieldset) {
      reportWarning(this, null);
      return getFieldsetProblem(this, mode);
    }
    const options = getOptions(fieldset, mode);
    reportWarning(this, mode.isMultiple ? getMultipleWarning(this, fieldset, options) : getSizeWarning(options));
    return (
      getModeProblem(this, fieldset, mode) ??
      getLegendProblem(fieldset, mode) ??
      getOptionsProblem(fieldset, options, mode) ??
      (mode.isMultiple
        ? (getSelectAllProblem(this, fieldset) ?? getLimitProblem(this, options) ?? getHostValueProblem(this))
        : getSharedNameProblem(options)) ??
      getErrorProblem(this, fieldset)
    );
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('change', (event) => this.#handleChange(event), { signal });
    // `invalid` does not bubble, hence capture.
    this.addEventListener('invalid', (event) => this.#handleInvalid(event), { capture: true, signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event as FocusEvent), { signal });
    // Captured on the document: the inputs can belong to a form elsewhere
    // through their form attribute, and a reset handler may stop the event.
    document.addEventListener('reset', (event) => this.#handleReset(event), { capture: true, signal });
    signal.addEventListener('abort', () => this.#clearTimers(), { once: true });
  }

  #getMode(): Mode {
    return this.hasAttribute('multiple') ? MULTIPLE : SINGLE;
  }

  #getFieldset(): HTMLFieldSetElement | null {
    return this.querySelector(':scope > fieldset');
  }

  #getOptions(): HTMLInputElement[] {
    const fieldset = this.#getFieldset();
    return fieldset ? getOptions(fieldset, this.#getMode()) : [];
  }

  #reflectValue(options: HTMLInputElement[]): void {
    const requested = this.getAttribute('value');
    if (requested !== null && requested !== this.#reflected) {
      for (const option of options) option.checked = option.value === requested;
    }
    this.#reflected = options.find((option) => option.checked)?.value ?? '';
    setAttribute(this, 'value', this.#reflected);
  }

  #applyHostValue(options: HTMLInputElement[]): void {
    const raw = this.getAttribute('value');
    if (raw === this.#appliedValue) return;
    this.#appliedValue = raw;
    const values = raw === null ? null : parseValueList(raw);
    if (values === null) return;
    for (const option of options) {
      const shouldCheck = values.includes(option.value);
      if (option.checked !== shouldCheck) option.checked = shouldCheck;
    }
  }

  #syncSelectAll(box: HTMLInputElement | null, options: HTMLInputElement[]): void {
    const key = options.map((option) => `${Number(option.checked)}${Number(option.matches(':disabled'))}`).join('');
    if (!box || (this.#selectAllSynced?.box === box && this.#selectAllSynced.key === key)) return;
    this.#selectAllSynced = { box, key };
    syncSelectAll(box, options);
  }

  // The `error` attribute goes into an empty message, or one that holds what
  // the element wrote before; text the page wrote there is left alone.
  #syncErrorText(message: Element): void {
    const error = this.getAttribute('error')?.trim() ?? '';
    const current = (message.textContent ?? '').trim();
    if (current !== '' && current !== this.#writtenError) return;
    setText(message, error);
    this.#writtenError = error;
  }

  #syncValidity(options: HTMLInputElement[], mode: Mode): string {
    // Radios carry `required` themselves; the browser has its own message for them.
    if (!mode.isMultiple) return this.#getMessage(options, mode);
    // A disabled box is left out of form validation, so its message would never stop a submit.
    const target = options.find((option) => !option.matches(':disabled')) ?? null;
    if (this.#validityTarget && this.#validityTarget !== target) this.#validityTarget.setCustomValidity('');
    this.#validityTarget = target;
    const message = this.#getLimitMessage(options);
    target?.setCustomValidity(message);
    return message;
  }

  #getLimitMessage(options: HTMLInputElement[]): string {
    const { min, max } = getLimits(this);
    const count = options.filter((option) => option.checked).length;
    let template = '';
    if (count < min) template = this.getAttribute('min-message') ?? DEFAULT_OPTION_GROUP_MIN_MESSAGE;
    else if (count > max) template = this.getAttribute('max-message') ?? DEFAULT_OPTION_GROUP_MAX_MESSAGE;
    return template.replaceAll('{min}', String(min)).replaceAll('{max}', String(max));
  }

  #getMessage(options: HTMLInputElement[], mode: Mode): string {
    if (mode.isMultiple) return this.#getLimitMessage(options);
    return options.some((option) => option.validity.valueMissing)
      ? (this.getAttribute('required-message') ?? DEFAULT_OPTION_GROUP_REQUIRED_MESSAGE)
      : '';
  }

  #syncInvalid(option: HTMLInputElement, isInvalid: boolean): void {
    if (isInvalid && !option.hasAttribute('aria-invalid')) {
      option.setAttribute('aria-invalid', 'true');
      this.#invalidMarked.add(option);
    } else if (!isInvalid && this.#invalidMarked.has(option)) {
      option.removeAttribute('aria-invalid');
      this.#invalidMarked.delete(option);
    }
  }

  // Adds the wanted ids to aria-describedby and removes the ones this element
  // added earlier and no longer wants; ids the page wrote are never touched.
  #setOwnedTokens(element: Element, wanted: string[]): void {
    const owned = this.#ownTokens.get(element) ?? [];
    const current = getTokenList(element, 'aria-describedby');
    const kept = current.filter((token) => wanted.includes(token) || !owned.includes(token));
    const added = wanted.filter((token) => !kept.includes(token));
    const next = [...kept, ...added];
    setAttribute(element, 'aria-describedby', next.length > 0 ? next.join(' ') : null);
    this.#ownTokens.set(element, [...owned.filter((token) => wanted.includes(token)), ...added]);
  }

  #handleChange(event: Event): void {
    const fieldset = this.#getFieldset();
    if (this.#isSelectingAll || !fieldset) return;
    const mode = this.#getMode();
    const options = getOptions(fieldset, mode);
    const target = event.target as HTMLInputElement;

    if (!mode.isMultiple) {
      if (!options.includes(target) || !target.checked) return;
      this.#isEdited = true;
      this.emit<OptionGroupChangeDetail>(OPTION_GROUP_CHANGE_EVENT, { value: target.value });
      // After the whole event: a framework that controls the radios (React)
      // may put the old one back while the event is still being dispatched.
      this.#later(() => this.requestUpdate());
      return;
    }

    const selectAll = getSelectAllBox(fieldset);
    if (target === selectAll && selectAll) this.#selectAll(options, selectAll.checked);
    else if (!options.includes(target)) return;

    this.#isEdited = true;
    const message = this.#getLimitMessage(options);
    const wasShown = this.#isReported ? message : '';
    // Too many is said right away: the user has just gone past a limit they were told.
    if (options.filter((option) => option.checked).length > getLimits(this).max) this.#isReported = true;
    const isNewlyShown = this.#isReported && message !== '' && message !== wasShown;

    this.emit<OptionGroupChangeDetail>(OPTION_GROUP_CHANGE_EVENT, { value: this.value });
    // Listeners have seen the user's choice; a controlled group now returns
    // to its host value until they update it.
    this.#appliedValue = null;
    this.#selectAllSynced = null;
    this.update();
    if (isNewlyShown) this.#liveRegion?.announce(message);
  }

  #selectAll(options: HTMLInputElement[], shouldCheck: boolean): void {
    this.#isSelectingAll = true;
    try {
      for (const option of options) {
        if (option.matches(':disabled') || option.checked === shouldCheck) continue;
        option.checked = shouldCheck;
        dispatchInputAndChange(option);
      }
    } finally {
      this.#isSelectingAll = false;
    }
  }

  // The browser reports the message itself (focus and a bubble); the
  // element only shows it in the page as well.
  #handleInvalid(event: Event): void {
    if (!this.#getOptions().includes(event.target as HTMLInputElement)) return;
    this.#isReported = true;
    this.requestUpdate();
  }

  // Too few is said once the user leaves the group after changing it, not
  // while they are still choosing.
  #handleFocusOut(event: FocusEvent): void {
    const fieldset = this.#getFieldset();
    if (!fieldset || !this.#isEdited || this.#isReported) return;
    const next = event.relatedTarget;
    if (next instanceof Node && fieldset.contains(next)) return;

    const mode = this.#getMode();
    const message = this.#getMessage(getOptions(fieldset, mode), mode);
    if (message === '') return;
    this.#isReported = true;
    this.update();
    this.#liveRegion?.announce(message);
  }

  // The form resets the inputs after this event, without firing change.
  #handleReset(event: Event): void {
    const form = this.#getFieldset()?.form;
    if (!form || event.target !== form) return;
    this.#isReported = false;
    this.#isEdited = false;
    this.#later(() => {
      // Radios: the reset ones win over the host value, which sync then
      // follows. Boxes: a controlled group returns to its host value.
      this.#reflected = this.getAttribute('value');
      this.#appliedValue = null;
      this.#selectAllSynced = null;
      this.requestUpdate();
    });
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
}

defineElement('artui-option-group', ArtuiOptionGroupElement);

/** Reads a host `value` attribute with `multiple`: a JSON list of strings, or null when it is not one. */
export function parseValueList(raw: string): string[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed : null;
  } catch {
    return null;
  }
}

function getOptions(fieldset: HTMLFieldSetElement, mode: Mode): HTMLInputElement[] {
  return [...fieldset.querySelectorAll<HTMLInputElement>(mode.selector)].filter((input) => !input.closest(SELECT_ALL));
}

function getSelectAllBox(fieldset: HTMLFieldSetElement): HTMLInputElement | null {
  const marker = fieldset.querySelector(SELECT_ALL);
  if (!marker) return null;
  return marker.matches(CHECKBOX) ? (marker as HTMLInputElement) : marker.querySelector<HTMLInputElement>(CHECKBOX);
}

function syncSelectAll(selectAll: HTMLInputElement, options: HTMLInputElement[]): void {
  const enabled = options.filter((option) => !option.matches(':disabled'));
  const checkedCount = enabled.filter((option) => option.checked).length;
  const isAll = enabled.length > 0 && checkedCount === enabled.length;
  selectAll.checked = isAll;
  selectAll.indeterminate = checkedCount > 0 && !isAll;
}

// The widest element around the input that holds no other input of its
// kind: the option's row, card or list item, where its description lives.
function getOptionContainer(option: HTMLInputElement, fieldset: HTMLFieldSetElement, mode: Mode): Element | null {
  let container: Element | null = null;
  for (let node = option.parentElement; node && node !== fieldset; node = node.parentElement) {
    if (node.querySelectorAll(mode.selector).length !== 1) break;
    container = node;
  }
  return container;
}

function getLimits(host: HTMLElement): { min: number; max: number } {
  const fallbackMin = host.hasAttribute('required') ? 1 : 0;
  return { min: readCount(host, 'min') ?? fallbackMin, max: readCount(host, 'max') ?? Number.POSITIVE_INFINITY };
}

/** A whole number of boxes from an attribute; null when absent or not one. */
function readCount(host: HTMLElement, name: string): number | null {
  const raw = host.getAttribute(name);
  if (raw === null || raw.trim() === '') return null;
  const count = Number(raw);
  return Number.isInteger(count) && count >= 0 ? count : null;
}

function getIds(elements: (Element | null)[], prefix: string): string[] {
  return elements.flatMap((element) => (element ? [ensureId(element, prefix)] : []));
}

function hasText(element: Element | null): element is Element {
  return element !== null && (element.textContent ?? '').trim() !== '';
}

// Plain HTML without a message element: it goes after the legend, hint and
// error, so it is read before the options.
function addValidationMessage(fieldset: HTMLFieldSetElement): Element {
  const message = createElement('p', { 'data-artui-validation-message': '' });
  const before = [...fieldset.querySelectorAll(`:scope > :is(legend, ${HINT}, ${ERROR_MESSAGE})`)].at(-1);
  if (before) before.after(message);
  else fieldset.prepend(message);
  return message;
}

function getFieldsetProblem(host: HTMLElement, mode: Mode): Problem {
  if (mode.isMultiple && host.querySelectorAll(CHECKBOX).length === 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'A single checkbox needs no <artui-option-group multiple>: write the <input type="checkbox"> with its <label>, and add required when it must be ticked.',
    };
  }
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `Put a <fieldset> directly inside <artui-option-group>, with a <legend> and the ${mode.many}, each with a <label>. The legend names the group.`,
  };
}

// The markup of one mode inside the other: checks the mode before anything
// that counts the options, so a missing `multiple` is named as such.
function getModeProblem(host: HTMLElement, fieldset: HTMLFieldSetElement, mode: Mode): Problem | null {
  if (mode.isMultiple) {
    if (host.hasAttribute('required-message')) {
      return {
        message: 'required-message only works without multiple. With multiple, required asks for one box: set min-message for its text.',
      };
    }
    if (fieldset.querySelector(RADIO)) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: 'The group has multiple but holds radios. Use checkboxes for several choices, or remove multiple for one.',
      };
    }
    return null;
  }
  if (fieldset.querySelector(SELECT_ALL)) {
    return { message: 'Select-all only works with multiple: radios allow one choice. Add multiple and use checkboxes, or remove it.' };
  }
  if (host.hasAttribute('required')) {
    return {
      message: 'required on <artui-option-group> only works with multiple. For one choice, put required on every radio.',
    };
  }
  const attribute = MULTIPLE_ONLY_ATTRIBUTES.find((name) => host.hasAttribute(name));
  if (attribute) return { message: `${attribute} only works with multiple: radios allow one choice.` };
  if (fieldset.querySelector(CHECKBOX)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'The group holds checkboxes: add multiple to <artui-option-group> for several choices, or use radios for one.',
    };
  }
  return null;
}

function getLegendProblem(fieldset: HTMLFieldSetElement, mode: Mode): Problem | null {
  const legend = fieldset.firstElementChild;
  if (legend?.localName !== 'legend') {
    // A heading outside the group can name it instead, as a legend would.
    if (fieldset.hasAttribute('aria-labelledby') || fieldset.hasAttribute('aria-label')) {
      return getNameProblem(fieldset, { subject: 'The <fieldset>' });
    }
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The <fieldset> needs a <legend> as its first child, or aria-labelledby pointing at a heading: it names the group, and screen readers read it with each ${mode.one}.`,
    };
  }
  if (!isPlaceholderText(legend.textContent ?? '')) return null;
  return { wcag: WCAG_NAME_ROLE_VALUE, message: 'The <legend> says nothing. Write the question the options answer.' };
}

function getOptionsProblem(fieldset: HTMLFieldSetElement, options: HTMLInputElement[], mode: Mode): Problem | null {
  if (options.length === 0) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The group has no ${mode.many}. Add an <input type="${mode.one}"> with a <label> for each option.`,
    };
  }
  for (const input of fieldset.querySelectorAll<HTMLInputElement>(mode.selector)) {
    const subject = input.hasAttribute('value') ? `The ${mode.one} with value="${input.value}"` : `A ${mode.one}`;
    // aria-labelledby pointing into the input's own label narrows its name
    // to the title; anywhere else it hides the label.
    const shouldRejectConflicts = !isLabelledFromOwnLabel(input);
    const problem =
      getNameProblem(input, { subject, source: 'label', shouldRejectConflicts }) ??
      getLabelContentProblem(input, subject, mode);
    if (problem) return problem;
  }

  const seen = new Set<string>();
  for (const option of options) {
    if (!option.hasAttribute('value')) {
      return {
        message: `The ${mode.one} "${getLabelText(option)}" has no value, so it submits "on". Give each ${mode.one} a value of its own.`,
      };
    }
    if (seen.has(option.value)) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `Two ${mode.many} have value="${option.value}", so the form cannot tell them apart. Give each a value of its own.`,
      };
    }
    seen.add(option.value);
  }
  return null;
}

function isLabelledFromOwnLabel(input: HTMLInputElement): boolean {
  const ids = getTokenList(input, 'aria-labelledby');
  const labels = [...(input.labels ?? [])];
  const root = input.getRootNode() as Document | ShadowRoot;
  return (
    ids.length > 0 &&
    ids.every((id) => {
      const target = root.getElementById(id);
      return target !== null && labels.some((label) => label.contains(target));
    })
  );
}

function getLabelContentProblem(input: HTMLInputElement, subject: string, mode: Mode): Problem | null {
  for (const label of input.labels ?? []) {
    const nested = [...label.querySelectorAll(INTERACTIVE)].find((element) => element !== input);
    if (nested) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `${subject} has interactive content (<${nested.localName}>) inside its <label>: its text becomes part of the ${mode.one}'s name, and a press on it may also check the ${mode.one}. Move it out of the label, for example after the group.`,
      };
    }
    const isNamedElsewhere = input.hasAttribute('aria-labelledby') || input.hasAttribute('aria-label');
    if (label.querySelector(DESCRIPTION) && !isNamedElsewhere) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `The description of ${subject.charAt(0).toLowerCase()}${subject.slice(1)} is inside its <label>, so it is read as part of its name. Point the ${mode.one}'s aria-labelledby at the element that holds the title.`,
      };
    }
  }
  return null;
}

function getSharedNameProblem(radios: HTMLInputElement[]): Problem | null {
  const [first] = radios;
  if (!first || (first.name !== '' && radios.every((radio) => radio.name === first.name))) return null;
  return {
    wcag: WCAG_KEYBOARD,
    message:
      'Give every radio the same name attribute. The arrow keys only move between radios that share one, and only then is a single one checked.',
  };
}

function getSelectAllProblem(host: HTMLElement, fieldset: HTMLFieldSetElement): Problem | null {
  const markers = fieldset.querySelectorAll(SELECT_ALL);
  if (markers.length === 0) return null;
  if (markers.length > 1) return { message: 'A group has one select-all checkbox. Remove the others.' };
  if (!getSelectAllBox(fieldset)) {
    return { message: 'Put the select-all <input type="checkbox"> and its <label> inside the [data-artui-select-all] element.' };
  }
  if (readCount(host, 'max') !== null) {
    return {
      message: 'A select-all checkbox would tick more boxes than max allows. Remove max or the select-all checkbox.',
    };
  }
  return null;
}

function getLimitProblem(host: HTMLElement, options: HTMLInputElement[]): Problem | null {
  for (const name of ['min', 'max']) {
    const raw = host.getAttribute(name);
    if (raw !== null && readCount(host, name) === null) {
      return { message: `${name}="${raw}" is not a number of boxes. Use a whole number of 0 or more.` };
    }
  }
  const { min, max } = getLimits(host);
  if (max < min) return { message: `max="${max}" is below min="${min}", so no choice is valid. Raise max or lower min.` };
  if (min > options.length) {
    return { message: `min="${min}" asks for more boxes than the ${options.length} there are. Lower min or add choices.` };
  }
  return null;
}

function getHostValueProblem(host: HTMLElement): Problem | null {
  const raw = host.getAttribute('value');
  if (raw === null || parseValueList(raw) !== null) return null;
  return { message: `value="${raw}" is not a JSON list of strings. Write it as value='["ham","cheese"]'.` };
}

function getErrorProblem(host: HTMLElement, fieldset: HTMLFieldSetElement): Problem | null {
  if (fieldset.querySelector(ERROR_MESSAGE) || (host.getAttribute('error')?.trim() ?? '') === '') return null;
  return {
    wcag: WCAG_ERROR_IDENTIFICATION,
    message:
      'The group has an error but nowhere to show it. Add an element with data-artui-error-message inside the <fieldset>, after the <legend>.',
  };
}

// Things that work but should be better: logged, not painted over.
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

function getMultipleWarning(host: HTMLElement, fieldset: HTMLFieldSetElement, options: HTMLInputElement[]): Problem | null {
  const requiredBox = options.length > 1 ? options.find((option) => option.required) : undefined;
  if (requiredBox) {
    return {
      message: `The checkbox "${getLabelText(requiredBox)}" has required, so the form can't be sent until that one box is ticked. To ask for at least one choice, put required on <artui-option-group multiple> instead.`,
    };
  }
  if (getSelectAllBox(fieldset)?.hasAttribute('name')) {
    return { message: 'The select-all checkbox has a name, so the form sends it too. Remove its name.' };
  }
  const { min, max } = getLimits(host);
  const hasLimit = min > 1 || max !== Number.POSITIVE_INFINITY;
  if (hasLimit && !fieldset.querySelector(HINT)) {
    return {
      wcag: WCAG_LABELS_OR_INSTRUCTIONS,
      message: 'Say how many to choose before the user starts: add a hint with data-artui-hint, such as "Choose up to 3."',
    };
  }
  return null;
}

function getLabelText(input: HTMLInputElement): string {
  return [...(input.labels ?? [])].map((label) => label.textContent ?? '').join(' ').trim() || input.value;
}
