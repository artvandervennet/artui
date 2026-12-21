import { getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { createElement, dispatchInputAndChange, ensureId, getTokenList, setAttribute, setText } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_LABELS_OR_INSTRUCTIONS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './checkbox-group.css';

import type { Problem } from '../../lib/dev-report';

/** Fired on the host after the user changes the checked boxes. */
export const CHECKBOX_GROUP_CHANGE_EVENT = 'artui-change';

/** `detail` of `artui-change`: the value of every checked box, in document order. */
export interface CheckboxGroupChangeDetail {
  value: string[];
}

export const DEFAULT_MIN_MESSAGE = 'Select at least {min}.';
export const DEFAULT_MAX_MESSAGE = 'Select no more than {max}.';

const CHECKBOX = 'input[type="checkbox"]';
const SELECT_ALL = '[data-artui-select-all]';
const HINT = '[data-artui-hint]';
const ERROR_MESSAGE = '[data-artui-error-message]';
const VALIDATION_MESSAGE = '[data-artui-validation-message]';
const DESCRIPTION = '[data-artui-description]';
const INTERACTIVE = 'a[href], button, input, select, textarea, details, iframe, [tabindex]';

/**
 * `<artui-checkbox-group>` around a `<fieldset>` with a `<legend>` and native
 * checkboxes, each with its own `<label>`:
 *
 *   <artui-checkbox-group max="2">
 *     <fieldset>
 *       <legend>Toppings</legend>
 *       <p data-artui-hint>Choose up to 2.</p>
 *       <div><input type="checkbox" id="t-ham" name="toppings" value="ham"><label for="t-ham">Ham</label></div>
 *       …
 *     </fieldset>
 *   </artui-checkbox-group>
 *
 * The checkboxes stay the form controls, so the group submits and works
 * without script. The element adds what HTML cannot say:
 *
 * - `min`, `max` and `required` (min 1) on the host. The first enabled box
 *   carries a custom validity message, so the browser blocks the submit and
 *   reports it. The same message shows in the fieldset once the form was
 *   checked, focus left the group after a change, or a box too many was
 *   ticked; it is then announced and added to the fieldset's
 *   aria-describedby. Boxes are never disabled at max: the user picks which
 *   one to drop.
 * - A select-all checkbox inside `[data-artui-select-all]`, kept checked,
 *   unchecked or mixed (the native `indeterminate`) to match the boxes.
 * - aria-describedby from each box to its `[data-artui-description]`, and
 *   from the fieldset to `[data-artui-hint]` and a non-empty
 *   `[data-artui-error-message]`; with an error showing, the boxes get
 *   aria-invalid and the host `data-invalid`.
 *
 * Host attributes: `required`, `min`, `max`, `min-message` and `max-message`
 * (`{min}` and `{max}` are filled in), `value` (a JSON list: the boxes follow
 * it and return to it after each change until it is updated), and
 * `variant="cards"` and `orientation="horizontal"` for the layout. The host
 * `value` property reads and sets the checked values. Events: the boxes' own
 * `input` and `change`, and a bubbling `artui-change` with `detail.value`.
 */
export class ArtuiCheckboxGroupElement extends ArtuiElement {
  readonly #liveRegion = createLiveRegion(attachSlottedShadow(this));
  /** The aria-describedby tokens this element added, per element, so authored ones stay. */
  #ownTokens = new WeakMap<Element, string[]>();
  #invalidMarked = new WeakSet<HTMLInputElement>();
  #validityTarget: HTMLInputElement | null = null;
  #isReported = false;
  #isEdited = false;
  #isSelectingAll = false;
  // The host value and select-all state are written again only when their
  // input changed, or after a change event: React rewrites name and type on a
  // clicked box before its input and change events fire, and the update that
  // mutation causes must not undo the click.
  #appliedValue: string | null = null;
  #selectAllSynced: { box: HTMLInputElement; key: string } | null = null;

  /** The values of the checked boxes, in document order. */
  get value(): string[] {
    return this.#getOptions().filter((option) => option.checked).map((option) => option.value);
  }

  /** Checks exactly the boxes with these values. Fires no event. */
  set value(values: readonly string[]) {
    for (const option of this.#getOptions()) option.checked = values.includes(option.value);
    this.update();
  }

  protected sync(): void {
    const fieldset = this.#getFieldset();
    if (!fieldset) return;
    const options = getOptions(fieldset);

    this.#applyHostValue(options);
    this.#syncSelectAll(getSelectAllBox(fieldset), options);
    for (const option of options) {
      const description = getOptionContainer(option, fieldset)?.querySelector(DESCRIPTION) ?? null;
      this.#setOwnedTokens(option, getIds([description], 'artui-checkbox-description'));
    }

    const message = this.#syncValidity(options);
    const shownMessage = this.#isReported ? message : '';
    const validation = fieldset.querySelector(VALIDATION_MESSAGE) ?? (shownMessage ? addValidationMessage(fieldset) : null);
    if (validation) setText(validation, shownMessage);

    const error = fieldset.querySelector(ERROR_MESSAGE);
    const messages = [error, validation].filter(hasText);
    this.#setOwnedTokens(fieldset, getIds([fieldset.querySelector(HINT), ...messages], 'artui-checkbox-group-message'));
    const isInvalid = messages.length > 0;
    setAttribute(this, 'data-invalid', isInvalid);
    for (const option of options) this.#syncInvalid(option, isInvalid);
  }

  protected override validate(): Problem | null {
    const fieldset = this.#getFieldset();
    if (!fieldset) {
      reportWarning(this, null);
      return getFieldsetProblem(this);
    }
    const options = getOptions(fieldset);
    reportWarning(this, getWarning(this, fieldset, options));
    return (
      getLegendProblem(fieldset) ??
      getOptionsProblem(fieldset, options) ??
      getSelectAllProblem(this, fieldset) ??
      getLimitProblem(this, options) ??
      getHostValueProblem(this)
    );
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('change', (event) => this.#handleChange(event), { signal });
    // `invalid` does not bubble, hence capture.
    this.addEventListener('invalid', (event) => this.#handleInvalid(event), { capture: true, signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event as FocusEvent), { signal });
    // Captured on the document: the boxes can belong to a form elsewhere
    // through their form attribute, and a reset handler may stop the event.
    document.addEventListener('reset', (event) => this.#handleReset(event), { capture: true, signal });
  }

  #getFieldset(): HTMLFieldSetElement | null {
    return this.querySelector(':scope > fieldset');
  }

  #getOptions(): HTMLInputElement[] {
    const fieldset = this.#getFieldset();
    return fieldset ? getOptions(fieldset) : [];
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

  #syncValidity(options: HTMLInputElement[]): string {
    // A disabled box is left out of form validation, so its message would never stop a submit.
    const target = options.find((option) => !option.matches(':disabled')) ?? null;
    if (this.#validityTarget && this.#validityTarget !== target) this.#validityTarget.setCustomValidity('');
    this.#validityTarget = target;
    const message = this.#getConstraintMessage(options);
    target?.setCustomValidity(message);
    return message;
  }

  #getConstraintMessage(options: HTMLInputElement[]): string {
    const { min, max } = getLimits(this);
    const count = options.filter((option) => option.checked).length;
    let template = '';
    if (count < min) template = this.getAttribute('min-message') ?? DEFAULT_MIN_MESSAGE;
    else if (count > max) template = this.getAttribute('max-message') ?? DEFAULT_MAX_MESSAGE;
    return template.replaceAll('{min}', String(min)).replaceAll('{max}', String(max));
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
    const options = getOptions(fieldset);
    const selectAll = getSelectAllBox(fieldset);
    const target = event.target;
    if (target === selectAll && selectAll) this.#selectAll(options, selectAll.checked);
    else if (!options.includes(target as HTMLInputElement)) return;

    this.#isEdited = true;
    const message = this.#getConstraintMessage(options);
    const wasShown = this.#isReported ? message : '';
    // Too many is said right away: the user has just gone past a limit they were told.
    if (options.filter((option) => option.checked).length > getLimits(this).max) this.#isReported = true;
    const isNewlyShown = this.#isReported && message !== '' && message !== wasShown;

    this.emit<CheckboxGroupChangeDetail>(CHECKBOX_GROUP_CHANGE_EVENT, { value: this.value });
    // Listeners have seen the user's choice; a controlled group now returns
    // to its host value until they update it.
    this.#appliedValue = null;
    this.#selectAllSynced = null;
    this.update();
    if (isNewlyShown) this.#liveRegion.announce(message);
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
    if (event.target !== this.#validityTarget) return;
    this.#isReported = true;
    this.update();
  }

  // Too few is said once the user leaves the group after changing it, not
  // while they are still choosing.
  #handleFocusOut(event: FocusEvent): void {
    const fieldset = this.#getFieldset();
    if (!fieldset || !this.#isEdited || this.#isReported) return;
    const next = event.relatedTarget;
    if (next instanceof Node && fieldset.contains(next)) return;

    const message = this.#getConstraintMessage(getOptions(fieldset));
    if (message === '') return;
    this.#isReported = true;
    this.update();
    this.#liveRegion.announce(message);
  }

  // The form resets the boxes after this event, without firing change.
  #handleReset(event: Event): void {
    const form = this.#getFieldset()?.form;
    if (!form || event.target !== form) return;
    this.#isReported = false;
    this.#isEdited = false;
    setTimeout(() => {
      this.#appliedValue = null;
      this.#selectAllSynced = null;
      this.requestUpdate();
    }, 0);
  }
}

defineElement('artui-checkbox-group', ArtuiCheckboxGroupElement);

/** Reads a host `value` attribute: a JSON list of strings, or null when it is not one. */
export function parseValueList(raw: string): string[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed : null;
  } catch {
    return null;
  }
}

function getOptions(fieldset: HTMLFieldSetElement): HTMLInputElement[] {
  return [...fieldset.querySelectorAll<HTMLInputElement>(CHECKBOX)].filter((box) => !box.closest(SELECT_ALL));
}

function getSelectAllBox(fieldset: HTMLFieldSetElement): HTMLInputElement | null {
  const marker = fieldset.querySelector(SELECT_ALL);
  if (!marker) return null;
  return marker.matches(CHECKBOX) ? (marker as HTMLInputElement) : marker.querySelector<HTMLInputElement>(CHECKBOX);
}

function syncSelectAll(selectAll: HTMLInputElement | null, options: HTMLInputElement[]): void {
  if (!selectAll) return;
  const enabled = options.filter((option) => !option.matches(':disabled'));
  const checkedCount = enabled.filter((option) => option.checked).length;
  const isAll = enabled.length > 0 && checkedCount === enabled.length;
  selectAll.checked = isAll;
  selectAll.indeterminate = checkedCount > 0 && !isAll;
}

// The widest element around the box that holds no other checkbox: the
// option's row, card or list item, where its description lives.
function getOptionContainer(option: HTMLInputElement, fieldset: HTMLFieldSetElement): Element | null {
  let container: Element | null = null;
  for (let node = option.parentElement; node && node !== fieldset; node = node.parentElement) {
    if (node.querySelectorAll(CHECKBOX).length !== 1) break;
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
// error, so it is read before the boxes.
function addValidationMessage(fieldset: HTMLFieldSetElement): Element {
  const message = createElement('p', { 'data-artui-validation-message': '' });
  const before = [...fieldset.querySelectorAll(`:scope > :is(legend, ${HINT}, ${ERROR_MESSAGE})`)].at(-1);
  if (before) before.after(message);
  else fieldset.prepend(message);
  return message;
}

function getFieldsetProblem(host: HTMLElement): Problem {
  if (host.querySelectorAll(CHECKBOX).length === 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'A single checkbox needs no <artui-checkbox-group>: write the <input type="checkbox"> with its <label>, and add required when it must be ticked.',
    };
  }
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: 'Put a <fieldset> with a <legend> directly inside <artui-checkbox-group>, around the checkboxes. The legend names the group.',
  };
}

function getLegendProblem(fieldset: HTMLFieldSetElement): Problem | null {
  const legend = fieldset.firstElementChild;
  if (legend?.localName !== 'legend') {
    // A heading outside the group can name it instead, as a legend would.
    if (fieldset.hasAttribute('aria-labelledby') || fieldset.hasAttribute('aria-label')) {
      return getNameProblem(fieldset, { subject: 'The <fieldset>' });
    }
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'The <fieldset> needs a <legend> as its first child, or aria-labelledby pointing at a heading: it names the group, and screen readers read it with each checkbox.',
    };
  }
  if (!isPlaceholderText(legend.textContent ?? '')) return null;
  return { wcag: WCAG_NAME_ROLE_VALUE, message: 'The <legend> says nothing. Write what the choices are about.' };
}

function getOptionsProblem(fieldset: HTMLFieldSetElement, options: HTMLInputElement[]): Problem | null {
  if (options.length === 0) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'The group has no checkboxes. Add an <input type="checkbox"> with a <label> for each choice.',
    };
  }
  const boxes = [...fieldset.querySelectorAll<HTMLInputElement>(CHECKBOX)];
  for (const box of boxes) {
    const subject = box.hasAttribute('value') ? `The checkbox with value="${box.value}"` : 'A checkbox';
    // aria-labelledby pointing into the box's own label narrows its name to
    // the title; anywhere else it hides the label.
    const shouldRejectConflicts = !isLabelledFromOwnLabel(box);
    const problem =
      getNameProblem(box, { subject, source: 'label', shouldRejectConflicts }) ?? getLabelContentProblem(box, subject);
    if (problem) return problem;
  }

  const seen = new Set<string>();
  for (const option of options) {
    if (!option.hasAttribute('value')) {
      return {
        message: `The checkbox "${getLabelText(option)}" has no value, so it submits "on". Give each checkbox a value of its own.`,
      };
    }
    if (seen.has(option.value)) {
      return {
        message: `Two checkboxes have value="${option.value}". Give each a value of its own, or the group's value can't tell them apart.`,
      };
    }
    seen.add(option.value);
  }
  return null;
}

function isLabelledFromOwnLabel(box: HTMLInputElement): boolean {
  const ids = getTokenList(box, 'aria-labelledby');
  const labels = [...(box.labels ?? [])];
  const root = box.getRootNode() as Document | ShadowRoot;
  return (
    ids.length > 0 &&
    ids.every((id) => {
      const target = root.getElementById(id);
      return target !== null && labels.some((label) => label.contains(target));
    })
  );
}

function getLabelContentProblem(box: HTMLInputElement, subject: string): Problem | null {
  for (const label of box.labels ?? []) {
    const nested = [...label.querySelectorAll(INTERACTIVE)].find((element) => element !== box);
    if (nested) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `${subject} has an <${nested.localName}> inside its <label>, so its text becomes part of the checkbox's name and a press on it may tick the box. Move it out of the label, for example into the description.`,
      };
    }
  }
  return null;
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

// Things that work but should be better: logged, not painted over.
function getWarning(host: HTMLElement, fieldset: HTMLFieldSetElement, options: HTMLInputElement[]): Problem | null {
  const requiredBox = options.length > 1 ? options.find((option) => option.required) : undefined;
  if (requiredBox) {
    return {
      message: `The checkbox "${getLabelText(requiredBox)}" has required, so the form can't be sent until that one box is ticked. To ask for at least one choice, put required on <artui-checkbox-group> instead.`,
    };
  }
  const readTwice = options.find(
    (option) =>
      !option.hasAttribute('aria-labelledby') &&
      [...(option.labels ?? [])].some((label) => label.querySelector(DESCRIPTION) !== null),
  );
  if (readTwice) {
    return {
      message: `The description of "${readTwice.value}" is inside its <label>, so it is read as part of the name as well. Point the checkbox's aria-labelledby at the element that holds the title.`,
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

function getLabelText(box: HTMLInputElement): string {
  return [...(box.labels ?? [])].map((label) => label.textContent ?? '').join(' ').trim() || box.value;
}
