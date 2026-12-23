import { getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { setAttribute } from '../../lib/dom';
import {
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_KEYBOARD,
  WCAG_LABEL_IN_NAME,
  WCAG_LABELS_OR_INSTRUCTIONS,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';
import {
  DEFAULT_SCHEME_ATTRIBUTE,
  DEFAULT_SCHEME_STORAGE_KEY,
  SCHEMES,
  getColorSchemeContent,
  isScheme,
} from './scheme-script';

import './scheme.css';

import type { Problem } from '../../lib/dev-report';
import type { SchemeValue } from './scheme-script';

export type { SchemeValue } from './scheme-script';

/** Detail of `artui-scheme-change`. */
export interface SchemeChangeDetail {
  scheme: SchemeValue;
}

/** Where `button-label` puts the current scheme's name. */
export const SCHEME_TOKEN = '{scheme}';
/** Where `button-label` puts the name of the scheme a press moves to. */
export const NEXT_SCHEME_TOKEN = '{next}';

export const DEFAULT_SCHEME_BUTTON_LABEL = 'Colour scheme: {scheme}. Switch to {next}.';
export const DEFAULT_SCHEME_NAMES: Readonly<Record<SchemeValue, string>> = { auto: 'System', light: 'Light', dark: 'Dark' };

const CHANGE_EVENT = 'artui-scheme-change';
// NOTE: not in lib/wcag.ts yet; an empty button leaves sighted users without a label.

/**
 * `<artui-scheme>` switches the page between the system's colour scheme
 * (`auto`), `light` and `dark`, in one of two shapes the author writes:
 *
 * - a `<button type="button">`: each press moves auto → light → dark → auto,
 *   and its `aria-label` says the current scheme and the next one;
 * - a `<fieldset>` with a `<legend>` and three radios (`value` auto, light,
 *   dark): the browser gives the keyboard behaviour, the element keeps the
 *   checked radio in step.
 *
 * The scheme lives in an attribute on `<html>` (`attribute`, default
 * `data-scheme`); the element also keeps `<meta name="color-scheme">` in step
 * and mirrors the scheme in `data-scheme` on the host. With `remember` it
 * saves the choice in localStorage (`storage-key`, default `artui-scheme`)
 * and follows choices made in other tabs. Every host fires
 * `artui-scheme-change` with `detail.scheme` when the scheme it shows
 * changes, whoever changed it.
 *
 * Inside the button, an element with `data-artui-when="dark"` shows only
 * while the scheme is dark (likewise auto and light), so the markup holds
 * every state and nothing is rewritten after the server renders it.
 */
export class ArtuiSchemeElement extends ArtuiElement {
  #shown: SchemeValue | null = null;
  #checkedScheme: SchemeValue | null = null;
  #rootObserver: MutationObserver | null = null;
  #observedAttribute: string | null = null;

  /** The scheme on `<html>`; a missing or unknown value counts as `auto`. */
  get scheme(): SchemeValue {
    const value = document.documentElement.getAttribute(this.#getAttributeName());
    return isScheme(value) ? value : 'auto';
  }

  set scheme(scheme: SchemeValue) {
    this.#apply(scheme);
    if (this.#isRemembering()) writeStorage(this.#getStorageKey(), scheme);
  }

  override connectedCallback(): void {
    // Before the first sync, so the restored scheme is shown, not announced as a change.
    if (this.#isRemembering()) {
      const saved = readStorage(this.#getStorageKey());
      if (isScheme(saved)) this.#apply(saved);
    }
    super.connectedCallback();
  }

  protected sync(): void {
    this.#observeRoot();
    const scheme = this.scheme;
    setAttribute(this, 'data-scheme', scheme);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) setAttribute(meta, 'content', getColorSchemeContent(scheme));

    const fieldset = this.#getFieldset();
    if (fieldset) {
      this.#checkRadios(getRadios(fieldset), scheme);
    } else {
      const button = this.#getButton();
      if (button) setAttribute(button, 'aria-label', this.#getButtonLabel(scheme));
    }

    const previous = this.#shown;
    this.#shown = scheme;
    if (previous !== null && previous !== scheme) this.emit<SchemeChangeDetail>(CHANGE_EVENT, { scheme });
  }

  protected override validate(): Problem | null {
    const fieldset = this.#getFieldset();
    if (fieldset) return getChoiceMisuse(fieldset);
    const button = this.#getButton();
    if (button) return this.#getButtonMisuse(button);
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'Put a <button type="button"> or a <fieldset> with a <legend> and three radios (auto, light, dark) inside <artui-scheme>.',
    };
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('change', (event) => this.#handleChange(event), { signal });
    window.addEventListener('storage', (event) => this.#handleStorage(event), { signal });

    // Other switches, other tabs and the page's own script all change <html>.
    this.#rootObserver = new MutationObserver(() => this.requestUpdate());
    this.#observedAttribute = null;
    this.#observeRoot();
    signal.addEventListener(
      'abort',
      () => {
        this.#rootObserver?.disconnect();
        this.#rootObserver = null;
      },
      { once: true },
    );
  }

  // Only the scheme attribute: pages change others on <html> all the time.
  #observeRoot(): void {
    const name = this.#getAttributeName();
    if (!this.#rootObserver || name === this.#observedAttribute) return;
    this.#observedAttribute = name;
    this.#rootObserver.observe(document.documentElement, { attributeFilter: [name] });
  }

  // A click checks its radio before `change` reports it. An update in
  // between, such as a re-render, must not put the old check back.
  #checkRadios(radios: HTMLInputElement[], scheme: SchemeValue): void {
    if (scheme === this.#checkedScheme && radios.some((radio) => radio.checked)) return;
    this.#checkedScheme = scheme;
    for (const radio of radios) radio.checked = radio.value === scheme;
  }

  #handleClick(event: Event): void {
    const button = this.#getButton();
    if (this.#getFieldset() || !button || !(event.target instanceof Node) || !button.contains(event.target)) return;
    this.scheme = getNext(this.scheme);
  }

  #handleChange(event: Event): void {
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || radio.type !== 'radio' || !isScheme(radio.value)) return;
    if (radio.checked) this.scheme = radio.value;
  }

  #handleStorage(event: StorageEvent): void {
    if (!this.#isRemembering() || event.key !== this.#getStorageKey() || !isScheme(event.newValue)) return;
    this.#apply(event.newValue);
  }

  #apply(scheme: SchemeValue): void {
    setAttribute(document.documentElement, this.#getAttributeName(), scheme);
    this.requestUpdate();
  }

  #getButtonMisuse(button: HTMLButtonElement): Problem | null {
    if (button.hasAttribute('aria-labelledby')) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message:
          'The button has aria-labelledby, which hides the name the element keeps up to date. Remove it, and set the wording with button-label.',
      };
    }
    if (button.textContent?.trim() === '' && button.children.length === 0) {
      return {
        wcag: WCAG_LABELS_OR_INSTRUCTIONS,
        message:
          'The button is empty, so nobody sees what it does. Put an icon, the scheme names (data-artui-when) or both inside it.',
      };
    }
    if (!this.#getButtonTemplate().includes(SCHEME_TOKEN)) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `button-label has no ${SCHEME_TOKEN}, so screen readers never hear which scheme is on. Add ${SCHEME_TOKEN} where the scheme's name goes.`,
      };
    }

    const visible = getVisibleText(button, this.scheme);
    const name = button.getAttribute('aria-label') ?? '';
    if (visible === '' || name.toLowerCase().includes(visible.toLowerCase())) return null;
    return {
      wcag: WCAG_LABEL_IN_NAME,
      message: `The button shows "${visible}", but its name is "${name}". Speech users say what they see: mark decorative text aria-hidden="true", or put the words in button-label.`,
    };
  }

  #getButtonLabel(scheme: SchemeValue): string {
    return this.#getButtonTemplate()
      .replaceAll(SCHEME_TOKEN, this.#getName(scheme))
      .replaceAll(NEXT_SCHEME_TOKEN, this.#getName(getNext(scheme)));
  }

  #getButtonTemplate(): string {
    return this.getAttribute('button-label') ?? DEFAULT_SCHEME_BUTTON_LABEL;
  }

  #getName(scheme: SchemeValue): string {
    const name = this.getAttribute(`${scheme}-label`);
    return name === null || isPlaceholderText(name) ? DEFAULT_SCHEME_NAMES[scheme] : name;
  }

  #getButton(): HTMLButtonElement | null {
    return this.querySelector('button');
  }

  #getFieldset(): HTMLFieldSetElement | null {
    return this.querySelector('fieldset');
  }

  #getAttributeName(): string {
    return this.getAttribute('attribute') || DEFAULT_SCHEME_ATTRIBUTE;
  }

  #getStorageKey(): string {
    return this.getAttribute('storage-key') || DEFAULT_SCHEME_STORAGE_KEY;
  }

  #isRemembering(): boolean {
    return this.hasAttribute('remember');
  }
}

defineElement('artui-scheme', ArtuiSchemeElement);

function getNext(scheme: SchemeValue): SchemeValue {
  return SCHEMES[(SCHEMES.indexOf(scheme) + 1) % SCHEMES.length] ?? 'auto';
}

function getRadios(fieldset: HTMLFieldSetElement): HTMLInputElement[] {
  return [...fieldset.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
}

// Private browsing and blocked site data make storage throw; the choice then lasts for this page.
function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, scheme: SchemeValue): void {
  try {
    localStorage.setItem(key, scheme);
  } catch {
    // Nothing to do: see readStorage.
  }
}

// The text a sighted user reads on the button: no aria-hidden text, and only
// the data-artui-when part of the current scheme.
function getVisibleText(button: HTMLButtonElement, scheme: SchemeValue): string {
  const copy = button.cloneNode(true) as HTMLButtonElement;
  const hidden = copy.querySelectorAll(`[aria-hidden="true"], [data-artui-when]:not([data-artui-when="${scheme}"])`);
  for (const element of hidden) element.remove();
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function getChoiceMisuse(fieldset: HTMLFieldSetElement): Problem | null {
  const radios = getRadios(fieldset);
  const stranger = radios.find((radio) => !isScheme(radio.value));
  if (stranger) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `A radio has value="${stranger.value}". Use one radio each for auto, light and dark.`,
    };
  }
  const missing = SCHEMES.find((scheme) => !radios.some((radio) => radio.value === scheme));
  if (missing) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `There is no radio for ${missing}. Use one radio each for auto, light and dark, so the system scheme can always be chosen again.`,
    };
  }

  const groupName = getGroupNameMisuse(fieldset);
  if (groupName) return groupName;

  const name = radios[0]?.name ?? '';
  if (name === '' || radios.some((radio) => radio.name !== name)) {
    return {
      wcag: WCAG_KEYBOARD,
      message:
        'Give the three radios the same name attribute. Arrow keys only move between radios that share one, and only then is a single one checked.',
    };
  }

  const problems = radios.map((radio) =>
    getNameProblem(radio, { subject: `The radio for "${radio.value}"`, source: 'label' }),
  );
  return problems.find((problem) => problem !== null) ?? null;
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
      'The radios have no group name, so screen readers say "Dark" without saying what it is for. Add a <legend> with text, such as "Colour scheme", as the first child of the <fieldset>.',
  };
}
