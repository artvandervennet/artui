import { getAccessibleName, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { createElement, ensureId, getTokenList } from '../../lib/dom';
import {
  WCAG_ERROR_IDENTIFICATION,
  WCAG_HEADINGS_AND_LABELS,
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_LINK_PURPOSE_IN_CONTEXT,
  WCAG_MEANINGFUL_SEQUENCE,
} from '../../lib/wcag';

import './error-summary.css';

import type { Problem } from '../../lib/dev-report';

/** Marks the items the element wrote, so it never touches the ones in the markup. */
export const GENERATED_ATTRIBUTE = 'data-artui-generated';

const CONTROL =
  'input:not([type="hidden"], [type="submit"], [type="reset"], [type="button"], [type="image"]), select, textarea';
const HEADING = 'h1, h2, h3, h4, h5, h6';
const MESSAGE = '[data-artui-error-message], [data-artui-validation-message]';
// What can take focus inside a composite element's shadow root, such as the
// trigger of <artui-select multiple>, whose native <select> is not rendered.
const SHADOW_FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

interface ErrorItem {
  /** The control a link moves focus to: the control, or a group's first option. */
  target: Control;
  text: string;
}

/**
 * `<artui-error-summary>` lists the errors of a form at its top, each a link
 * to the field it is about (WCAG 3.3.1):
 *
 *   <form id="signup" novalidate>
 *     <artui-error-summary>
 *       <h2>There is a problem</h2>
 *       <ul></ul>
 *     </artui-error-summary>
 *     <artui-field validation>…</artui-field>
 *   </form>
 *
 * Its form is the one it sits in, or the one its `for` attribute names. The
 * CSS hides it while the list is empty.
 *
 * After a failed submit it collects every invalid control of the form in
 * form order: controls with `aria-invalid="true"`, controls inside an artui
 * host with `data-invalid`, and controls the browser's own check rejected.
 * Each becomes `<li><a href="#id">message</a></li>`, with the message from
 * the `[data-artui-error-message]` or `[data-artui-validation-message]` the
 * control (or its fieldset) lists in `aria-describedby`, else its
 * `validationMessage`. A message that does not contain the field's name is
 * prefixed with it, so each link makes sense on its own. A group of radios
 * or checkboxes in a fieldset is one item, named by its legend, linked to
 * its first option. The summary then takes focus, as GOV.UK's does, so a
 * screen reader reads the heading and the list. The list stays as it is
 * while the user fixes fields, until the next submit or a reset.
 *
 * Items already in the markup, from a server that validated the form, are
 * left alone: the summary takes focus when new ones appear (also on
 * page load) and adds items only for controls they do not link to. A link
 * moves focus to its control, with the label or legend scrolled into view.
 *
 * GOV.UK also wraps the content in a `role="alert"` element. This summary
 * has none: a shadow root for that wrapper hides the slotted links from
 * Safari's Option+Tab, and focus already makes a screen reader read it.
 */
export class ArtuiErrorSummaryElement extends ArtuiElement {
  /** Controls that fired `invalid` in the current submit attempt. */
  #rejected = new Set<Control>();
  /** The current submit attempt: its listeners, and the timer that ends it. */
  #attempt: { listeners: AbortController; timer: ReturnType<typeof setTimeout> } | null = null;
  /** The authored items at the last sync, to see new errors from the server. */
  #authoredItems = new Set<string>();

  protected sync(): void {
    const items = new Set(
      this.#getAuthoredItems().map((item) => `${item.querySelector('a')?.getAttribute('href')} ${item.textContent}`),
    );
    // Only a new error takes focus: an app that drops the error of a field the
    // user just fixed must leave focus in that field.
    if ([...items].some((item) => !this.#authoredItems.has(item))) this.#takeFocus();
    this.#authoredItems = items;
  }

  protected override validate(): Problem | null {
    const form = this.#getForm();
    reportWarning(this, form ? getOrderWarning(this, form) : null);
    return getStructureProblem(this) ?? getFormProblem(this, form) ?? getItemsProblem(this.#getAuthoredItems());
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    // Captured on the window, before anything else: `invalid` does not
    // bubble, and <artui-field> stops a submit it rejects on the document.
    window.addEventListener('invalid', (event) => this.#handleInvalid(event), { capture: true, signal });
    window.addEventListener('submit', (event) => this.#handleSubmit(event), { capture: true, signal });
    document.addEventListener('reset', (event) => this.#handleReset(event), { capture: true, signal });
    signal.addEventListener('abort', () => this.#endAttempt(), { once: true });
  }

  #getForm(): HTMLFormElement | null {
    const id = this.getAttribute('for');
    if (id === null) return this.closest('form');
    const element = (this.getRootNode() as Document | ShadowRoot).getElementById(id);
    return element instanceof HTMLFormElement ? element : null;
  }

  #getList(): HTMLUListElement | null {
    return this.querySelector(':scope > ul');
  }

  #getAuthoredItems(): HTMLLIElement[] {
    return [...(this.#getList()?.querySelectorAll<HTMLLIElement>(`:scope > li:not([${GENERATED_ATTRIBUTE}])`) ?? [])];
  }

  // The browser shows its own bubble for each rejected control unless the
  // event is cancelled; the summary says the same, and takes focus anyway.
  // The browser fires `invalid` on each failing control in form order, so
  // the summary collects once the last one's own listeners have run.
  #handleInvalid(event: Event): void {
    const control = event.target;
    const form = this.#getForm();
    if (!form || !isControl(control) || control.form !== form) return;
    event.preventDefault();
    this.#rejected.add(control);
    if (this.#attempt) return;
    const signal = this.#startAttempt();
    const last = [...form.elements].filter(isFailing).at(-1) ?? control;
    last.addEventListener('invalid', () => this.#collect(), { once: true, signal });
  }

  // Added to the document while the event is still at the window, so it runs
  // after the fields' own submit listeners there, which show their errors and
  // focus the first invalid control.
  #handleSubmit(event: Event): void {
    if (event.target !== this.#getForm()) return;
    const signal = this.#attempt?.listeners.signal ?? this.#startAttempt();
    document.addEventListener('submit', () => this.#collect(), { capture: true, once: true, signal });
  }

  #handleReset(event: Event): void {
    if (event.target !== this.#getForm()) return;
    this.#endAttempt();
    this.#rejected.clear();
    this.#render([]);
  }

  // Collected twice: in the same task, right after the fields, so focus
  // moves before anything is drawn; and a task later, when a framework has
  // rendered the errors its own submit handler set, and an option group the
  // message it writes in a microtask.
  #startAttempt(): AbortSignal {
    const listeners = new AbortController();
    const timer = setTimeout(() => {
      this.#endAttempt();
      this.#collect();
      this.#rejected.clear();
    });
    this.#attempt = { listeners, timer };
    return listeners.signal;
  }

  #endAttempt(): void {
    if (!this.#attempt) return;
    this.#attempt.listeners.abort();
    clearTimeout(this.#attempt.timer);
    this.#attempt = null;
  }

  #collect(): void {
    const form = this.#getForm();
    if (!form) return;
    const items = getErrorItems(form, this.#rejected);
    this.#render(items);
    // NOTE: <artui-field> has focused the first invalid control by now. The
    // summary takes focus after it, as it replaces that on a form that has one.
    if (items.length > 0 && document.activeElement !== this) this.#takeFocus();
  }

  #render(items: ErrorItem[]): void {
    const list = this.#getList();
    if (!list) return;
    const linked = this.#getAuthoredItems().flatMap((item) => {
      const link = item.querySelector('a[href^="#"]');
      return link ? [getTarget(link)] : [];
    });
    const wanted = items
      .filter(({ target }) => !linked.some((element) => element !== null && (element === target || element.contains(target))))
      .map(({ target, text }) => ({ href: `#${ensureId(target, 'artui-error-summary-target')}`, text }));
    const current = [...list.querySelectorAll(`:scope > li[${GENERATED_ATTRIBUTE}]`)];
    // Rewriting the same items would move nothing, but would still drop a
    // screen reader's place in the list it is reading.
    const isSame =
      current.length === wanted.length &&
      current.every((item, index) => {
        const link = item.querySelector('a');
        return link?.getAttribute('href') === wanted[index]?.href && link?.textContent === wanted[index]?.text;
      });
    if (isSame) return;
    for (const item of current) item.remove();
    for (const { href, text } of wanted) {
      const item = createElement('li', { [GENERATED_ATTRIBUTE]: '' });
      item.append(createElement('a', { href }, text));
      list.append(item);
    }
    this.update();
  }

  // As GOV.UK's setFocus: focusable only for the move, so a later click inside
  // does not start Tab from the summary's edge.
  #takeFocus(): void {
    if (!this.hasAttribute('tabindex')) {
      this.setAttribute('tabindex', '-1');
      this.addEventListener('blur', () => this.removeAttribute('tabindex'), { once: true });
    }
    this.focus();
  }

  #handleClick(event: MouseEvent): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link || !this.contains(link)) return;
    const target = getTarget(link);
    const control = target && (isControl(target) ? target : target.querySelector<Control>(CONTROL));
    if (!control) return;
    event.preventDefault();
    focusControl(control);
  }
}

defineElement('artui-error-summary', ArtuiErrorSummaryElement);

declare global {
  interface HTMLElementTagNameMap {
    'artui-error-summary': ArtuiErrorSummaryElement;
  }
}

function isControl(target: EventTarget | null): target is Control {
  return target instanceof Element && target.matches(CONTROL);
}

function getErrorItems(form: HTMLFormElement, rejected: Set<Control>): ErrorItem[] {
  const items = new Map<Element, ErrorItem>();
  for (const element of form.elements) {
    if (!isControl(element) || element.matches(':disabled') || !isInvalid(element, rejected)) continue;
    const group = getGroup(element);
    const key = group ?? element;
    if (!items.has(key)) items.set(key, describeError(element, group));
  }
  return [...items.values()];
}

/** A control the browser's check rejects: it fires `invalid` on a submit. */
function isFailing(element: Element): boolean {
  const control = element as Partial<Control>;
  return control.willValidate === true && control.validity?.valid === false;
}

function isInvalid(control: Control, rejected: Set<Control>): boolean {
  if (control.getAttribute('aria-invalid') === 'true') return true;
  if (rejected.has(control) && !control.validity.valid) return true;
  const host = control.closest('[data-invalid]');
  return host !== null && host.localName.startsWith('artui-');
}

// Radios and checkboxes in a fieldset with more than one of them answer one
// question: the legend's.
function getGroup(control: Control): HTMLFieldSetElement | null {
  if (!(control instanceof HTMLInputElement) || (control.type !== 'radio' && control.type !== 'checkbox')) return null;
  const fieldset = control.closest('fieldset');
  if (!fieldset || fieldset.querySelectorAll(`input[type="${control.type}"]`).length < 2) return null;
  return fieldset;
}

function describeError(control: Control, group: HTMLFieldSetElement | null): ErrorItem {
  const target = group
    ? (group.querySelector<Control>(`input[type="${control.getAttribute('type')}"]:not(:disabled)`) ?? control)
    : control;
  const name = group ? getGroupName(group) : getAccessibleName(control, 'label');
  const message = getMessage(group ? [group, control] : [control]) || control.validationMessage.trim();
  return { target, text: withName(message, name) };
}

function getGroupName(fieldset: HTMLFieldSetElement): string {
  if (fieldset.hasAttribute('aria-labelledby') || fieldset.hasAttribute('aria-label')) return getAccessibleName(fieldset);
  return (fieldset.querySelector(':scope > legend')?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

// The visible message the control (or its fieldset) is described by.
function getMessage(elements: Element[]): string {
  for (const element of elements) {
    const root = element.getRootNode() as Document | ShadowRoot;
    for (const id of getTokenList(element, 'aria-describedby')) {
      const node = root.getElementById(id);
      const text = node?.matches(MESSAGE) ? (node.textContent ?? '').replace(/\s+/g, ' ').trim() : '';
      if (text) return text;
    }
  }
  return '';
}

// "Enter a value" says nothing out of context; "Enter your email address"
// does. A message that already holds the name is kept as it is.
function withName(message: string, label: string): string {
  const name = label.replace(/:$/, '');
  if (!message) return name;
  if (!name || containsWords(message, name)) return message;
  return `${name}: ${message}`;
}

// Whole words, so the name "Age" is not found in "Enter the page number".
function containsWords(text: string, words: string): boolean {
  const pattern = words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${pattern}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
}

function getTarget(link: Element): HTMLElement | null {
  const id = getTargetId(link);
  return id ? (link.getRootNode() as Document | ShadowRoot).getElementById(id) : null;
}

function getTargetId(link: Element): string {
  const raw = (link.getAttribute('href') ?? '').slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    // A malformed escape: the browser looks the raw id up too.
    return raw;
  }
}

// <artui-field> gives its control the id its label points at, and it updates
// after a summary that stands above it.
function isAwaitedByField(link: Element): boolean {
  const labels = (link.getRootNode() as Document | ShadowRoot).querySelectorAll('artui-field label[for]');
  return [...labels].some((label) => label.getAttribute('for') === getTargetId(link));
}

// As GOV.UK does: the label or legend comes into view with the control, so
// the user sees what the field asks, and the control takes focus.
function focusControl(control: Control): void {
  const focused = control.checkVisibility() ? control : (getDrawnControl(control) ?? control);
  focused.focus({ preventScroll: true });
  getContext(control, focused).scrollIntoView();
}

// A composite element can draw its own control in its shadow root and keep
// the native one unrendered (<artui-select multiple>): the drawn one takes
// focus instead. WebKit would focus the unrendered one, out of sight.
function getDrawnControl(control: Control): HTMLElement | null {
  for (let node = control.parentElement; node; node = node.parentElement) {
    const candidates = node.shadowRoot?.querySelectorAll<HTMLElement>(SHADOW_FOCUSABLE) ?? [];
    const drawn = [...candidates].find((candidate) => candidate.checkVisibility());
    if (drawn) return drawn;
  }
  return null;
}

// An option's own label says little; the legend asks the question.
function getContext(control: Control, focused: HTMLElement): Element {
  const legend = control.type === 'radio' || control.type === 'checkbox' ? control.closest('fieldset')?.querySelector(':scope > legend') : null;
  return legend ?? control.labels?.[0] ?? focused;
}

function getStructureProblem(host: HTMLElement): Problem | null {
  const heading = host.firstElementChild;
  if (!heading?.matches(HEADING)) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'Start <artui-error-summary> with a heading, such as <h2>There is a problem</h2>. Screen readers read it first when the summary takes focus.',
    };
  }
  if (isPlaceholderText(heading.textContent ?? '')) {
    return {
      wcag: WCAG_HEADINGS_AND_LABELS,
      message: 'The heading says nothing. Write what happened, such as "There is a problem".',
    };
  }
  if (!host.querySelector(':scope > ul')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'Put a <ul> after the heading. The summary writes a link to each field with an error into it.',
    };
  }
  return null;
}

function getFormProblem(host: HTMLElement, form: HTMLFormElement | null): Problem | null {
  if (form) return null;
  const id = host.getAttribute('for');
  return {
    wcag: WCAG_ERROR_IDENTIFICATION,
    message:
      id === null
        ? 'The summary finds no form. Put it at the top of the <form>, or give it for="…" with the id of the form.'
        : `The summary has for="${id}", but no <form> has that id. Use the id of the form whose errors it lists.`,
  };
}

function getItemsProblem(items: HTMLLIElement[]): Problem | null {
  for (const item of items) {
    const link = item.querySelector('a[href]');
    const href = link?.getAttribute('href') ?? '';
    if (!link || !href.startsWith('#') || (link.textContent ?? '').trim() === '') {
      return {
        wcag: WCAG_LINK_PURPOSE_IN_CONTEXT,
        message: `The item "${(item.textContent ?? '').trim()}" is not a link to the field it is about. Write <li><a href="#id-of-the-field">the error message</a></li>.`,
      };
    }
    if (!getTarget(link) && !isAwaitedByField(link)) {
      return {
        wcag: WCAG_ERROR_IDENTIFICATION,
        message: `The link "${(link.textContent ?? '').trim()}" points at ${href}, but no element has that id. Use the id of the field's control.`,
      };
    }
  }
  return null;
}

// A warning, not a reported problem: the summary works, but a screen reader
// reading the page reaches the fields before the list of what is wrong.
function getOrderWarning(host: HTMLElement, form: HTMLFormElement): Problem | null {
  const first = [...form.elements].find(isControl);
  if (!first || (first.compareDocumentPosition(host) & Node.DOCUMENT_POSITION_FOLLOWING) === 0) return null;
  return {
    wcag: WCAG_MEANINGFUL_SEQUENCE,
    message: 'The summary comes after the first field of its form. Put it before the fields, at the top of the form.',
  };
}
