import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { createElement, ensureId, isAttributeOn, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './combobox.css';

import type { Problem } from '../../lib/dev-report';

/** Fired on the host when the user opens or closes the list. */
export const OPEN_CHANGE_EVENT = 'artui-open-change';
/** Fired on the host when the value changes: an option is accepted, the text is committed or cleared. */
export const VALUE_CHANGE_EVENT = 'artui-value-change';
/** Fired on the host when the user changes the text, never in the middle of an IME composition. */
export const QUERY_CHANGE_EVENT = 'artui-query-change';
/** Where `results-message` puts the number of results. */
export const COUNT_TOKEN = '{count}';

export interface ValueChangeDetail {
  /** The accepted option's value, the typed text in `free-text` mode, or "". */
  value: string;
  /** The text in the field. */
  label: string;
}

export interface QueryChangeDetail {
  query: string;
}

const DEFAULT_RESULTS_MESSAGE = `${COUNT_TOKEN} results available.`;
const DEFAULT_ONE_RESULT_MESSAGE = '1 result available.';
const DEFAULT_NO_RESULTS_MESSAGE = 'No results.';
const DEFAULT_LOADING_MESSAGE = 'Loading…';
const DEFAULT_INVALID_MESSAGE = 'Choose one of the suggestions.';

// Long enough that a fast typist hears one count, not one per key.
const ANNOUNCE_DELAY_MS = 500;
const SELECT_ADVICE_LIMIT = 6;
const RELEASE_DELAY_MS = 400;
const HIGHLIGHT_NAME = 'artui-combobox-match';
const TEXT_TYPES = ['text', 'search', 'email', 'url', 'tel'];

const INPUT = ':scope > input';
const LISTBOX = ':scope > [role="listbox"]';
const OPTION = '[role="option"]';
const GROUP = '[role="group"]';

/** The value and the text of the option (or free text) the field holds. */
interface Committed {
  value: string;
  label: string;
}

// The Custom Highlight API, declared here because consumers type-check this
// file with TypeScript versions whose lib.dom may lack it.
interface MatchHighlight {
  add(range: AbstractRange): void;
  delete(range: AbstractRange): boolean;
}
interface HighlightGlobals {
  Highlight?: new () => MatchHighlight;
  CSS?: { highlights?: { get(name: string): MatchHighlight | undefined; set(name: string, highlight: MatchHighlight): void } };
}

/**
 * `<artui-combobox>` turns a labelled text `<input>` and a `role="listbox"`
 * after it into an editable combobox with list autocomplete (WAI-ARIA 1.2).
 * The input keeps its label, name and form; focus never leaves it, and the
 * active option is pointed at with `aria-activedescendant`.
 *
 *   <label for="city">City</label>
 *   <artui-combobox filter>
 *     <input id="city" name="city">
 *     <div role="listbox" aria-label="Cities" popover="manual">
 *       <div role="option" data-value="bru">Brussels</div>
 *     </div>
 *   </artui-combobox>
 *
 * The listbox is a manual popover anchored under the input. An option's
 * text is its name; `data-label` sets the text written to the input and
 * `data-value` the value submitted (both default to the text). A
 * `<datalist>` in the host stands in for the listbox: the input keeps its
 * native suggestions until the element upgrades, then the element draws
 * the options itself.
 *
 * Host attributes: `filter` (the element hides options that do not contain
 * the text), `free-text` (any text is a value; without it text that matches
 * no option is invalid), `loading`, `open`, `value` (a change sets the
 * field) and the strings `results-message` (with `{count}`),
 * `one-result-message`, `no-results-message`, `loading-message` and
 * `invalid-message`. An optional `<button>` after the input clears it.
 *
 * Events on the host: `artui-query-change` (`{ query }`) when the user
 * changes the text, `artui-value-change` (`{ value, label }`) when the value
 * changes, `artui-open-change` (`{ open }`). Accepting an option also fires
 * `input` and `change` on the input, as a native suggestion does. On submit
 * the form gets the option's value under the input's name.
 */
export class ArtuiComboboxElement extends ArtuiElement {
  readonly #root = attachSlottedShadow(this);
  readonly #liveRegion = createLiveRegion(this.#root);
  readonly #hiddenByFilter = new WeakSet<Element>();
  #active: HTMLElement | null = null;
  #scrolledTo: HTMLElement | null = null;
  #lastQuery: string | null = null;
  #committed: Committed | null = null;
  #reportedValue = '';
  #hostValue: string | null = null;
  #isFirstSync = true;
  #isPopupShown = false;
  #isWriting = false;
  #isPressingInside = false;
  #isMarkedInvalid = false;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;
  #announcedKey: string | null = null;
  #ranges: AbstractRange[] = [];
  #generatedListbox: HTMLElement | null = null;
  #datalistSignature = '';
  #removedList: { input: HTMLInputElement; id: string } | null = null;

  /** The accepted option's value, the text in `free-text` mode, or "". */
  get value(): string {
    const input = this.#getInput();
    if (!input) return '';
    if (this.#committed && input.value === this.#committed.label) return this.#committed.value;
    return this.#isFreeText() ? input.value : '';
  }

  // React and Vue set a property the element has instead of its attribute.
  set value(value: string | null | undefined) {
    if (value === null || value === undefined) this.removeAttribute('value');
    else this.setAttribute('value', value);
  }

  override connectedCallback(): void {
    this.#isFirstSync = true;
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    clearTimeout(this.#announceTimer);
    this.#setHighlights([]);
    this.#isPopupShown = false;
    if (this.#removedList) {
      this.#removedList.input.setAttribute('list', this.#removedList.id);
      this.#removedList = null;
    }
    super.disconnectedCallback();
  }

  protected sync(): void {
    const input = this.#getInput();
    const listbox = input ? this.#getListbox(input) : null;
    if (!input || !listbox) {
      this.#setHighlights([]);
      return;
    }

    this.#syncHostValue(input);
    this.#isFirstSync = false;

    const query = this.#getQuery(input);
    this.#syncOptions(listbox, query);
    const options = getVisibleOptions(listbox);
    if (this.#active && !options.includes(this.#active)) this.#active = null;

    const isLoading = isAttributeOn(this, 'loading');
    const isUsable = !input.disabled && !input.readOnly;
    const hasContent = options.length > 0 || isLoading || query !== '';
    const isShown = this.#isOpen() && isUsable && hasContent;

    setAttribute(input, 'role', 'combobox');
    setAttribute(input, 'aria-autocomplete', 'list');
    setAttribute(input, 'aria-controls', ensureId(listbox, 'artui-combobox-listbox'));
    setAttribute(input, 'aria-expanded', String(isShown));
    setAttribute(input, 'aria-activedescendant', isShown && this.#active ? ensureId(this.#active, 'artui-combobox-option') : null);
    for (const option of getOptions(listbox)) setAttribute(option, 'aria-selected', String(option === this.#active));
    if (isShown && this.#active && this.#active !== this.#scrolledTo) this.#active.scrollIntoView?.({ block: 'nearest' });
    this.#scrolledTo = isShown ? this.#active : null;

    setAttribute(listbox, 'popover', 'manual');
    setAttribute(listbox, 'aria-busy', isLoading ? 'true' : null);
    setAttribute(listbox, 'data-message', options.length > 0 ? null : this.#getMessage(isLoading));
    this.#showPopup(listbox, isShown);

    setAttribute(this, 'data-empty', input.value === '');
    const clear = this.#getClearButton();
    if (clear) {
      setAttribute(clear, 'type', 'button');
      setAttribute(clear, 'tabindex', '-1');
      setAttribute(clear, 'disabled', !isUsable);
    }

    this.#syncValidity(input, listbox);
    this.#setHighlights(query === '' ? [] : options.flatMap((option) => findMatchRange(option, query, this.#getCollator()) ?? []));
    this.#scheduleAnnouncement(isShown && !isLoading, query, options.length);
  }

  protected override validate(): Problem | null {
    reportWarning(this, getSelectAdvice(this));
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('input', (event) => this.#handleInput(event as InputEvent), { signal });
    this.addEventListener('compositionend', () => this.#handleTextChange(), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('mousedown', (event) => this.#handleMouseDown(event), { signal });
    this.addEventListener('pointerdown', () => (this.#isPressingInside = true), { signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event), { signal });
    // The popover can be hidden by something other than this element.
    this.addEventListener('toggle', (event) => this.#handleToggle(event), { capture: true, signal });
    document.addEventListener('pointerdown', (event) => this.#handleOutsidePointerDown(event), { capture: true, signal });
    document.addEventListener('pointerup', () => this.#releasePressSoon(), { signal });
    document.addEventListener('pointercancel', () => (this.#isPressingInside = false), { signal });
    // Captured on the document: the input can belong to a form elsewhere
    // through its form attribute.
    document.addEventListener('formdata', (event) => this.#handleFormData(event), { capture: true, signal });
    if (!supportsAnchorPositioning()) {
      const reposition = (): void => this.#placeWithoutAnchor();
      window.addEventListener('scroll', reposition, { capture: true, passive: true, signal });
      window.addEventListener('resize', reposition, { passive: true, signal });
    }
  }

  #getInput(): HTMLInputElement | null {
    return this.querySelector<HTMLInputElement>(INPUT);
  }

  #getClearButton(): HTMLButtonElement | null {
    return this.querySelector<HTMLButtonElement>(':scope > button');
  }

  #getListbox(input: HTMLInputElement): HTMLElement | null {
    const authored = this.querySelector<HTMLElement>(LISTBOX);
    if (authored && authored !== this.#generatedListbox) return authored;
    const datalist = this.querySelector<HTMLDataListElement>(':scope > datalist');
    if (!datalist) return null;
    return this.#syncGeneratedListbox(input, datalist);
  }

  // A <datalist> gives native suggestions before the element runs. Once it
  // does, the input drops its list attribute, so the browser's popup and
  // this one never show together, and the options are drawn as a listbox.
  #syncGeneratedListbox(input: HTMLInputElement, datalist: HTMLDataListElement): HTMLElement {
    const listId = input.getAttribute('list');
    if (listId !== null && listId === datalist.id) {
      input.removeAttribute('list');
      this.#removedList = { input, id: listId };
    }
    const listbox = (this.#generatedListbox ??= createElement('div', { role: 'listbox', popover: 'manual' }));
    if (!listbox.isConnected) this.append(listbox);
    setAttribute(listbox, 'aria-label', getAccessibleName(input, 'label') || null);

    // A datalist option without text shows its value, as the browser's own popup does.
    const entries = Array.from(datalist.options, (option) => ({ value: option.value, label: option.label || option.value }));
    const signature = JSON.stringify(entries);
    if (signature !== this.#datalistSignature) {
      this.#datalistSignature = signature;
      listbox.replaceChildren(
        ...entries.map(({ value, label }) => createElement('div', { role: 'option', 'data-value': value }, label)),
      );
    }
    return listbox;
  }

  #isOpen(): boolean {
    return isAttributeOn(this, 'open');
  }

  #isFreeText(): boolean {
    return isAttributeOn(this, 'free-text');
  }

  #setOpen(isOpen: boolean): void {
    if (this.#isOpen() !== isOpen) {
      setAttribute(this, 'open', isOpen);
      this.emit(OPEN_CHANGE_EVENT, { open: isOpen });
    }
    if (!isOpen) this.#active = null;
    this.update();
  }

  // The text the options are filtered and highlighted by. An accepted
  // option's text, not edited since, shows every option again.
  #getQuery(input: HTMLInputElement): string {
    return this.#committed && input.value === this.#committed.label ? '' : input.value.trim();
  }

  // A framework that controls the value writes `value` on the host. The
  // first one is already in the input the server rendered, unless it is empty.
  #syncHostValue(input: HTMLInputElement): void {
    const hostValue = this.getAttribute('value');
    if (hostValue === this.#hostValue && !this.#isFirstSync) return;
    this.#hostValue = hostValue;
    if (hostValue === null || (hostValue === this.value && !this.#isFirstSync)) return;

    const listbox = this.#getListbox(input);
    const option = listbox ? getOptions(listbox).find((candidate) => getOptionValue(candidate) === hostValue) : undefined;
    const shouldWrite = !this.#isFirstSync || input.value === '';
    if (option) {
      if (shouldWrite) input.value = getOptionLabel(option);
      this.#committed = { value: hostValue, label: getOptionLabel(option) };
    } else if (hostValue === '') {
      if (shouldWrite) input.value = '';
      this.#committed = null;
    } else {
      // A value whose option is not rendered (yet): the text in the input is its label.
      if (shouldWrite && this.#isFreeText()) input.value = hostValue;
      this.#committed = { value: hostValue, label: input.value };
    }
    this.#reportedValue = this.value;
  }

  #syncOptions(listbox: HTMLElement, query: string): void {
    const isFiltering = isAttributeOn(this, 'filter') || listbox === this.#generatedListbox;
    const collator = this.#getCollator();
    for (const option of getOptions(listbox)) {
      const shouldHide = isFiltering && query !== '' && findMatch(getOptionLabel(option), query, collator) === -1;
      if (shouldHide) {
        this.#hiddenByFilter.add(option);
        setAttribute(option, 'hidden', true);
      } else if (this.#hiddenByFilter.has(option)) {
        this.#hiddenByFilter.delete(option);
        setAttribute(option, 'hidden', false);
      }
    }
    for (const group of Array.from(listbox.querySelectorAll<HTMLElement>(GROUP))) {
      const isEmpty = group.querySelector(`${OPTION}:not([hidden])`) === null;
      if (isEmpty && isFiltering) {
        this.#hiddenByFilter.add(group);
        setAttribute(group, 'hidden', true);
      } else if (this.#hiddenByFilter.has(group)) {
        this.#hiddenByFilter.delete(group);
        setAttribute(group, 'hidden', false);
      }
    }
  }

  #getMessage(isLoading: boolean): string {
    if (isLoading) return this.getAttribute('loading-message') ?? DEFAULT_LOADING_MESSAGE;
    return this.getAttribute('no-results-message') ?? DEFAULT_NO_RESULTS_MESSAGE;
  }

  #showPopup(listbox: HTMLElement, isShown: boolean): void {
    if (isShown === this.#isPopupShown) {
      if (isShown) this.#placeWithoutAnchor();
      return;
    }
    this.#isPopupShown = isShown;
    if (isShown) {
      listbox.showPopover();
      this.#placeWithoutAnchor();
    } else {
      listbox.hidePopover();
    }
  }

  // Firefox before 147 has no anchor positioning; there the list is placed
  // under the input by script, so it never covers the text being typed.
  #placeWithoutAnchor(): void {
    const input = this.#getInput();
    const listbox = input ? this.#getListbox(input) : null;
    if (!input || !listbox || !this.#isPopupShown || supportsAnchorPositioning()) return;
    const box = input.getBoundingClientRect();
    Object.assign(listbox.style, {
      position: 'fixed',
      inset: 'auto',
      margin: '0',
      top: `${box.bottom}px`,
      left: `${box.left}px`,
      minWidth: `${box.width}px`,
    });
  }

  // In strict mode text that names no option keeps the form from submitting.
  // aria-invalid follows only once the text is committed, not on every key.
  #syncValidity(input: HTMLInputElement, listbox: HTMLElement): void {
    const isInvalid = !this.#isFreeText() && input.value.trim() !== '' && this.value === '' && !findOptionByLabel(listbox, input.value, this.#getCollator());
    input.setCustomValidity(isInvalid ? (this.getAttribute('invalid-message') ?? DEFAULT_INVALID_MESSAGE) : '');
    if (!isInvalid && this.#isMarkedInvalid) {
      this.#isMarkedInvalid = false;
      input.removeAttribute('aria-invalid');
    }
  }

  #scheduleAnnouncement(shouldAnnounce: boolean, query: string, count: number): void {
    if (!shouldAnnounce) {
      clearTimeout(this.#announceTimer);
      this.#announcedKey = null;
      return;
    }
    const key = `${query}\n${count}`;
    if (key === this.#announcedKey) return;
    this.#announcedKey = key;
    clearTimeout(this.#announceTimer);
    this.#announceTimer = setTimeout(() => this.#liveRegion.announce(this.#getCountMessage(count)), ANNOUNCE_DELAY_MS);
  }

  #getCountMessage(count: number): string {
    if (count === 0) return this.getAttribute('no-results-message') ?? DEFAULT_NO_RESULTS_MESSAGE;
    if (count === 1) return this.getAttribute('one-result-message') ?? DEFAULT_ONE_RESULT_MESSAGE;
    return (this.getAttribute('results-message') ?? DEFAULT_RESULTS_MESSAGE).replaceAll(COUNT_TOKEN, String(count));
  }

  #getCollator(): Intl.Collator {
    const lang = this.closest('[lang]')?.getAttribute('lang') ?? undefined;
    return getCollator(lang);
  }

  #setHighlights(ranges: AbstractRange[]): void {
    const highlight = getMatchHighlight();
    if (!highlight) return;
    for (const range of this.#ranges) highlight.delete(range);
    for (const range of ranges) highlight.add(range);
    this.#ranges = ranges;
  }

  #handleInput(event: InputEvent): void {
    if (this.#isWriting || event.target !== this.#getInput() || event.isComposing) return;
    this.#handleTextChange();
  }

  #handleTextChange(): void {
    const input = this.#getInput();
    if (!input) return;
    this.#emitQuery(input.value);
    this.#active = null;
    this.#setOpen(true);
  }

  // Safari ends a composition with compositionend and then an input event;
  // the app hears the new text once.
  #emitQuery(query: string): void {
    if (query === this.#lastQuery) return;
    this.#lastQuery = query;
    this.emit<QueryChangeDetail>(QUERY_CHANGE_EVENT, { query });
  }

  #handleKeyDown(event: KeyboardEvent): void {
    const input = this.#getInput();
    const listbox = input ? this.#getListbox(input) : null;
    // With an input method, Enter, Escape and the arrows act on the text
    // being composed. Safari reports keyCode 229 instead of isComposing.
    if (!input || !listbox || event.target !== input || event.isComposing || event.keyCode === 229) return;
    if (input.disabled || input.readOnly) return;

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        this.#handleArrow(event, input, listbox);
        break;
      case 'Enter':
        this.#handleEnter(event);
        break;
      case 'Escape':
        this.#handleEscape(event, input);
        break;
      case 'Home':
      case 'End':
      case 'ArrowLeft':
      case 'ArrowRight':
        // The caret moves in the text; the list stays, without an active option.
        if (this.#active) {
          this.#active = null;
          this.update();
        }
        break;
      case 'Tab':
        // Tab never accepts the active option: arrowing through the list to
        // hear it must not change the text. The text is committed on focusout.
        if (this.#isPopupShown) this.#setOpen(false);
        break;
    }
  }

  #handleArrow(event: KeyboardEvent, input: HTMLInputElement, listbox: HTMLElement): void {
    const isDown = event.key === 'ArrowDown';
    if (event.altKey) {
      this.#setOpen(isDown);
      return;
    }
    const options = getVisibleOptions(listbox).filter((option) => option.getAttribute('aria-disabled') !== 'true');
    if (!this.#isPopupShown) {
      const chosen = this.#committed && input.value === this.#committed.label ? options.find((option) => getOptionValue(option) === this.#committed?.value) : undefined;
      this.#active = chosen ?? (isDown ? options[0] : options.at(-1)) ?? null;
      this.#setOpen(true);
      return;
    }
    if (options.length === 0) return;
    const index = this.#active ? options.indexOf(this.#active) : -1;
    const next = index === -1 ? (isDown ? 0 : options.length - 1) : (index + (isDown ? 1 : -1) + options.length) % options.length;
    this.#active = options[next] ?? null;
    this.update();
  }

  #handleEnter(event: KeyboardEvent): void {
    if (this.#isPopupShown && this.#active) {
      event.preventDefault();
      this.#accept(this.#active);
      return;
    }
    // A closed list lets Enter submit the form, after the text is committed.
    if (this.#isPopupShown) event.preventDefault();
    this.#setOpen(false);
    this.#commit();
  }

  // The first Escape closes the list, the second clears the text. An empty,
  // closed field lets Escape through, so a dialog around it can close.
  #handleEscape(event: KeyboardEvent, input: HTMLInputElement): void {
    if (this.#isPopupShown) {
      event.preventDefault();
      this.#setOpen(false);
      return;
    }
    if (input.value === '') return;
    event.preventDefault();
    this.#clear(input);
  }

  #handleClick(event: Event): void {
    const input = this.#getInput();
    const listbox = input ? this.#getListbox(input) : null;
    const target = event.target instanceof Element ? event.target : null;
    if (!input || !listbox || !target) return;
    this.#isPressingInside = false;

    const option = target.closest<HTMLElement>(OPTION);
    if (option && listbox.contains(option)) {
      if (option.getAttribute('aria-disabled') === 'true') return;
      this.#accept(option);
      if (document.activeElement !== input) input.focus();
      return;
    }
    const clear = this.#getClearButton();
    if (clear && clear.contains(target)) {
      this.#clear(input);
      input.focus();
      return;
    }
    if (target === input && !this.#isPopupShown && !input.disabled && !input.readOnly) this.#setOpen(true);
  }

  // A mouse press on the list or the clear button would take focus, and
  // with it the caret, out of the field.
  #handleMouseDown(event: Event): void {
    const input = this.#getInput();
    const target = event.target instanceof Node ? event.target : null;
    if (!input || !target || input.contains(target)) return;
    event.preventDefault();
  }

  #handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (next && this.contains(next)) return;
    // A touch on an option can blur the field before its click lands.
    if (!next && this.#isPressingInside) return;
    if (next) this.#setOpen(false);
    this.#commit();
  }

  #handleOutsidePointerDown(event: Event): void {
    if (event.composedPath().includes(this)) return;
    this.#isPressingInside = false;
    if (!this.#isOpen()) return;
    this.#setOpen(false);
    this.#commit();
  }

  // A press that ends without a click (a scroll on the list, say) lets go
  // a moment later: on touch the click can come well after the release.
  #releasePressSoon(): void {
    if (!this.#isPressingInside) return;
    setTimeout(() => {
      this.#isPressingInside = false;
    }, RELEASE_DELAY_MS);
  }

  #handleToggle(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== this.#getListbox(input)) return;
    const isOpen = (event as Event & { newState?: string }).newState === 'open';
    if (isOpen || !this.#isPopupShown) return;
    this.#isPopupShown = false;
    this.#setOpen(false);
  }

  #handleFormData(event: Event): void {
    const input = this.#getInput();
    const { formData } = event as Event & { formData?: FormData };
    if (!input || !formData || input.name === '' || event.target !== input.form) return;
    const value = this.value;
    if (value === input.value) return;
    const entries = formData.getAll(input.name);
    const index = entries.indexOf(input.value);
    if (index === -1) return;
    entries[index] = value;
    formData.delete(input.name);
    for (const entry of entries) formData.append(input.name, entry);
  }

  #accept(option: HTMLElement): void {
    const input = this.#getInput();
    if (!input) return;
    const label = getOptionLabel(option);
    this.#committed = { value: getOptionValue(option), label };
    this.#writeText(input, label);
    this.#setOpen(false);
    this.#emitQuery(label);
    this.#reportValue(input);
  }

  #clear(input: HTMLInputElement): void {
    this.#committed = null;
    this.#writeText(input, '');
    this.#setOpen(false);
    this.#emitQuery('');
    this.#reportValue(input);
  }

  /** Settles what the typed text means: an option it names, free text, or nothing. */
  #commit(): void {
    const input = this.#getInput();
    const listbox = input ? this.#getListbox(input) : null;
    if (!input || !listbox) return;
    const text = input.value;
    if (!(this.#committed && text === this.#committed.label)) {
      const match = text.trim() === '' ? undefined : findOptionByLabel(listbox, text, this.#getCollator());
      if (match) {
        this.#committed = { value: getOptionValue(match), label: getOptionLabel(match) };
        if (text !== this.#committed.label) this.#writeText(input, this.#committed.label);
      } else {
        this.#committed = null;
      }
    }
    const isInvalid = !this.#isFreeText() && input.value.trim() !== '' && this.value === '';
    if (isInvalid && !this.#isMarkedInvalid) {
      this.#isMarkedInvalid = true;
      input.setAttribute('aria-invalid', 'true');
    }
    this.update();
    this.#reportValue(input);
  }

  // Sets the text as a picked native suggestion does: an input event, then change.
  #writeText(input: HTMLInputElement, text: string): void {
    input.value = text;
    this.#isWriting = true;
    try {
      input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } finally {
      this.#isWriting = false;
    }
  }

  #reportValue(input: HTMLInputElement): void {
    const value = this.value;
    if (value === this.#reportedValue) return;
    this.#reportedValue = value;
    this.emit<ValueChangeDetail>(VALUE_CHANGE_EVENT, { value, label: input.value });
  }
}

defineElement('artui-combobox', ArtuiComboboxElement);

/** The text an option writes to the input: `data-label`, else its accessible name. */
export function getOptionLabel(option: Element): string {
  return option.getAttribute('data-label') ?? getAccessibleName(option, 'text');
}

/** The value an option submits: `data-value`, else its label. */
export function getOptionValue(option: Element): string {
  return option.getAttribute('data-value') ?? getOptionLabel(option);
}

function getOptions(listbox: Element): HTMLElement[] {
  return Array.from(listbox.querySelectorAll<HTMLElement>(OPTION));
}

function getVisibleOptions(listbox: Element): HTMLElement[] {
  return getOptions(listbox).filter((option) => !option.hidden && !option.closest(`${GROUP}[hidden]`));
}

function findOptionByLabel(listbox: Element, text: string, collator: Intl.Collator): HTMLElement | undefined {
  const wanted = text.trim();
  return getOptions(listbox).find(
    (option) => option.getAttribute('aria-disabled') !== 'true' && collator.compare(getOptionLabel(option), wanted) === 0,
  );
}

const collators = new Map<string, Intl.Collator>();

function getCollator(lang: string | undefined): Intl.Collator {
  const key = lang ?? '';
  let collator = collators.get(key);
  if (!collator) {
    collator = new Intl.Collator(lang, { sensitivity: 'base', usage: 'search' });
    collators.set(key, collator);
  }
  return collator;
}

/** Where `query` starts in `text`, ignoring case and accents, or -1. */
export function findMatch(text: string, query: string, collator: Intl.Collator): number {
  const haystack = text.normalize('NFC');
  const needle = query.normalize('NFC');
  for (let index = 0; index + needle.length <= haystack.length; index += 1) {
    if (collator.compare(haystack.slice(index, index + needle.length), needle) === 0) return index;
  }
  return -1;
}

// A range over the first match in the option's text nodes. Painted with the
// Custom Highlight API, so the option's DOM and its accessible name stay as
// they are.
function findMatchRange(option: HTMLElement, query: string, collator: Intl.Collator): AbstractRange | null {
  const nodes: Text[] = [];
  const walker = option.ownerDocument.createTreeWalker(option, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  const text = nodes.map((node) => node.data).join('');
  const start = findMatch(text, query, collator);
  if (start === -1) return null;

  const range = option.ownerDocument.createRange();
  let offset = 0;
  for (const node of nodes) {
    const end = offset + node.data.length;
    if (start >= offset && start <= end) range.setStart(node, start - offset);
    if (start + query.length >= offset && start + query.length <= end) {
      range.setEnd(node, start + query.length - offset);
      return range;
    }
    offset = end;
  }
  return null;
}

let matchHighlight: MatchHighlight | null | undefined;

function getMatchHighlight(): MatchHighlight | null {
  if (matchHighlight !== undefined) return matchHighlight;
  const { Highlight, CSS: css } = globalThis as HighlightGlobals;
  if (!Highlight || !css?.highlights) {
    matchHighlight = null;
    return null;
  }
  matchHighlight = css.highlights.get(HIGHLIGHT_NAME) ?? new Highlight();
  css.highlights.set(HIGHLIGHT_NAME, matchHighlight);
  return matchHighlight;
}

function supportsAnchorPositioning(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('position-area: block-end');
}

function getMisuse(host: HTMLElement): Problem | null {
  const inputs = host.querySelectorAll<HTMLInputElement>(INPUT);
  const input = inputs[0];
  if (!input) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It needs an <input> inside it, its first child field.' };
  if (inputs.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It wraps one input. Give each <input> its own <artui-combobox>.',
    };
  }
  if (!TEXT_TYPES.includes(input.type)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The input has type="${input.getAttribute('type')}". A combobox edits text: use type="text", "search", "email", "url" or "tel".`,
    };
  }
  const nameProblem = getNameProblem(input, { subject: 'The input', source: 'label', shouldRejectConflicts: true });
  if (nameProblem) return nameProblem;
  if (Array.from(input.labels ?? []).some((label) => label.contains(host))) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        "A <label> wraps the whole combobox, so the input is named after every option too. Put the <label> before <artui-combobox> and point its for at the input's id.",
    };
  }
  return getListboxMisuse(host) ?? getClearButtonMisuse(host);
}

function getListboxMisuse(host: HTMLElement): Problem | null {
  const listboxes = host.querySelectorAll<HTMLElement>(LISTBOX);
  const hasDatalist = host.querySelector(':scope > datalist') !== null;
  if (listboxes.length === 0 && !hasDatalist) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It needs a <div role="listbox"> (or a <datalist>) after the input to hold the options.',
    };
  }
  if (listboxes.length > 1) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It holds one listbox. Put every option in the same role="listbox".' };
  }
  const listbox = listboxes[0];
  if (!listbox) return null;
  const nameProblem = getNameProblem(listbox, { subject: 'The listbox' });
  if (nameProblem) return nameProblem;

  const options = getOptions(listbox);
  const blank = options.find((option) => getOptionLabel(option).trim() === '');
  if (blank) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The option${blank.hasAttribute('data-value') ? ` with data-value="${blank.getAttribute('data-value')}"` : ''} has no text. Give it text people can read, or data-label for a picture-only option.`,
    };
  }
  const unnamedGroup = Array.from(listbox.querySelectorAll(GROUP)).find(
    (group) => getAccessibleName(group).trim() === '',
  );
  if (unnamedGroup) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'Every role="group" in the listbox needs aria-label or aria-labelledby that names the group.',
    };
  }
  const duplicate = findDuplicate(options.map(getOptionValue));
  if (duplicate !== undefined) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `More than one option has the value "${duplicate}". Give each option a unique data-value.`,
    };
  }
  return getResultsMessageMisuse(host);
}

function getResultsMessageMisuse(host: HTMLElement): Problem | null {
  const message = host.getAttribute('results-message');
  if (message === null || message.includes(COUNT_TOKEN)) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `results-message="${message}" has no ${COUNT_TOKEN}, so screen readers never hear how many results there are. Add ${COUNT_TOKEN} where the number goes.`,
  };
}

function getClearButtonMisuse(host: HTMLElement): Problem | null {
  const buttons = host.querySelectorAll(':scope > button');
  if (buttons.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It holds one button, the clear button. Put other buttons outside <artui-combobox>.',
    };
  }
  const button = buttons[0];
  return button ? getNameProblem(button, { subject: 'The clear button', source: 'text' }) : null;
}

// A short fixed list the user can only pick from is a <select>: every option
// shows at once, and no typing is needed.
function getSelectAdvice(host: HTMLElement): Problem | null {
  const listbox = host.querySelector(LISTBOX);
  const isFixedList = isAttributeOn(host, 'filter') || host.querySelector(':scope > datalist') !== null;
  if (!listbox || !isFixedList || isAttributeOn(host, 'free-text')) return null;
  const count = getOptions(listbox).length;
  if (count === 0 || count >= SELECT_ADVICE_LIMIT) return null;
  return {
    message: `It offers ${count} fixed ${count === 1 ? 'option' : 'options'} and accepts nothing else. Use <artui-select> (a native <select>): every option shows at once and no typing is needed.`,
  };
}

function findDuplicate(values: readonly string[]): string | undefined {
  const seen = new Set<string>();
  return values.find((value) => {
    if (seen.has(value)) return true;
    seen.add(value);
    return false;
  });
}
