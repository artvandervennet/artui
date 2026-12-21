import { getAccessibleName, getNameElements, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { dispatchInputAndChange, isAttributeOn, setAttribute } from '../../lib/dom';
import { getNavigationTarget } from '../../lib/roving-focus';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import { MultiSelectView, isOptionDisabled } from './select-view';
import './select.css';

import type { Problem } from '../../lib/dev-report';
import type { ViewTarget } from './select-view';

const DEFAULT_PLACEHOLDER = 'Select options';
const DEFAULT_REMOVE_LABEL = 'Remove {label}';
const DEFAULT_CLEAR_ALL_LABEL = 'Clear all selections';
/** Where `remove-label` puts the option label. */
export const LABEL_TOKEN = '{label}';
const OPEN_CHANGE_EVENT = 'artui-open-change';
const UNUSED_SLOT_NAME = 'artui-select-unused';
/** The slot a `<label>` child of the host goes to, above the select in both modes. */
export const LABEL_SLOT_NAME = 'label';

interface MultiSelectParts {
  select: HTMLSelectElement;
  view: MultiSelectView;
}

/**
 * `<artui-select>` wraps a native `<select>`, which stays the form control and
 * the only place the selection lives.
 *
 * Single: `<artui-select><select aria-label="Country">…</select></artui-select>`.
 * The select works on its own; the element only checks how it is used.
 *
 * Multiple: `<artui-select><select multiple aria-label="Countries">…</select></artui-select>`.
 *
 * A `<label for>` written as a child of the host goes to a slot of its own,
 * above the select in single mode and above the field in multiple mode, where
 * it names the trigger and a click on it focuses the trigger.
 * The native `<select multiple>` is what shows before any script runs. After
 * upgrade the element stops rendering it (it still submits with its form) and
 * draws a listbox with chips in its shadow root from the options, writing every
 * change back to them and firing `input` and `change` on the `<select>`.
 *
 * Host attributes, multiple only: `open`, `placeholder`, `show-clear-all`,
 * `clear-all-label` and `remove-label` (with `{label}` for the option label).
 * The host fires `artui-open-change` with `detail.open` when the user opens or
 * closes the listbox. Script that changes `option.selected` should dispatch
 * `change` on the `<select>` afterwards so the element redraws. An owner that
 * refuses a user's change puts the options back in its `change` listener or
 * in a microtask after it; the element announces only what still holds a task
 * later.
 */
export class ArtuiSelectElement extends ArtuiElement {
  readonly #root: ShadowRoot;
  readonly #slot: HTMLSlotElement;
  readonly #labelSlot = document.createElement('slot');
  // The name can come from a <label> or aria-labelledby target outside the
  // host, where the base observer doesn't look.
  readonly #nameObserver = new MutationObserver(() => this.requestUpdate());
  #view: MultiSelectView | null = null;
  #wasOpen = false;
  #shouldRestoreFocus = true;

  constructor() {
    super();
    this.#root = attachSlottedShadow(this);
    this.#slot = this.#root.querySelector('slot') as HTMLSlotElement;
    this.#labelSlot.name = LABEL_SLOT_NAME;
    this.#root.prepend(this.#labelSlot);
  }

  protected sync(): void {
    const select = this.#getSelect();
    const isMultiple = select?.multiple === true;
    // Renaming the only slot leaves the <select> unassigned: not rendered,
    // focusable or exposed to assistive technology, yet still submitted with
    // its form. Events from it still bubble through the host.
    setAttribute(this.#slot, 'name', isMultiple ? UNUSED_SLOT_NAME : null);
    // The React and Vue layers render the slot attribute themselves, so this
    // writes only to labels in hand-written markup and hydration still matches.
    for (const label of this.querySelectorAll<HTMLLabelElement>(':scope > label:not([slot])')) {
      label.slot = LABEL_SLOT_NAME;
    }

    if (!select || !isMultiple) {
      setAttribute(this, 'data-open', null);
      this.#nameObserver.disconnect();
      this.#view?.hide();
      this.#wasOpen = false;
      return;
    }

    const nameSources = getNameElements(select, 'label');
    this.#nameObserver.disconnect();
    for (const source of nameSources) {
      this.#nameObserver.observe(source, { childList: true, characterData: true, subtree: true });
    }

    const view = (this.#view ??= this.#createView());
    const isOpen = this.#isOpen();
    // Unlike `open`, which an owner may set on a single select too, this says
    // the listbox is on screen: a hook for styling the host around it.
    setAttribute(this, 'data-open', isOpen);
    view.render({
      select,
      name: getAccessibleName(select, 'label'),
      placeholder: this.getAttribute('placeholder') ?? DEFAULT_PLACEHOLDER,
      removeLabel: this.getAttribute('remove-label') ?? DEFAULT_REMOVE_LABEL,
      clearAllLabel: this.getAttribute('clear-all-label') ?? DEFAULT_CLEAR_ALL_LABEL,
      shouldShowClearAll: isAttributeOn(this, 'show-clear-all'),
      isOpen,
    });
    if (isOpen) view.position();
    this.#moveFocusOnToggle(view, isOpen);
  }

  protected override validate(): Problem | null {
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    signal.addEventListener('abort', () => this.#nameObserver.disconnect(), { once: true });
    // Script that sets option.selected can't be observed; its change event can.
    this.addEventListener('change', () => this.requestUpdate(), { signal });
    this.#root.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.#root.addEventListener('pointerdown', (event) => this.#handleFieldPointerDown(event), { signal });
    this.#root.addEventListener('keydown', (event) => this.#handleKeyDown(event as KeyboardEvent), { signal });
    document.addEventListener('pointerdown', (event) => this.#handleOutsidePointerDown(event), {
      capture: true,
      signal,
    });
    document.addEventListener('click', (event) => this.#handleLabelClick(event), { signal });

    const reposition = (): void => {
      if (this.#wasOpen) this.#view?.position();
    };
    window.addEventListener('scroll', reposition, { capture: true, passive: true, signal });
    window.addEventListener('resize', reposition, { passive: true, signal });
  }

  #getSelect(): HTMLSelectElement | null {
    return this.querySelector<HTMLSelectElement>(':scope > select');
  }

  #getParts(): MultiSelectParts | null {
    const select = this.#getSelect();
    return select?.multiple && this.#view ? { select, view: this.#view } : null;
  }

  #createView(): MultiSelectView {
    const view = new MultiSelectView(this.#root);
    // The view puts its field first; the label goes back above it.
    this.#root.prepend(this.#labelSlot);
    return view;
  }

  #isOpen(): boolean {
    return isAttributeOn(this, 'open');
  }

  #setOpen(isOpen: boolean, shouldRestoreFocus = true): void {
    if (this.#isOpen() === isOpen) return;
    this.#shouldRestoreFocus = shouldRestoreFocus;
    setAttribute(this, 'open', isOpen);
    this.emit(OPEN_CHANGE_EVENT, { open: isOpen });
    this.update();
  }

  #moveFocusOnToggle(view: MultiSelectView, isOpen: boolean): void {
    if (isOpen === this.#wasOpen) return;
    this.#wasOpen = isOpen;
    if (isOpen) {
      view.getEnabledOptions()[0]?.focus();
      return;
    }
    if (this.#shouldRestoreFocus && this.#isFocusOrphaned(view)) view.trigger.focus();
    this.#shouldRestoreFocus = true;
  }

  // Focus left in the closed listbox, or dropped on the body, goes back to
  // the trigger. Focus the user moved elsewhere stays where it is.
  #isFocusOrphaned(view: MultiSelectView): boolean {
    const active = this.#root.activeElement;
    if (active) return view.listbox.contains(active);
    return document.activeElement === null || document.activeElement === document.body;
  }

  #handleClick(event: Event): void {
    const parts = this.#getParts();
    const target = parts?.view.getTarget(event.target);
    if (!parts || !target) return;
    switch (target.kind) {
      case 'option':
        this.#toggleOption(parts, target.option);
        break;
      case 'remove':
        this.#removeOption(parts, target.option);
        break;
      case 'clear-all':
        this.#clearAll(parts);
        break;
      case 'trigger':
        this.#setOpen(!this.#isOpen());
        break;
    }
  }

  #handleFieldPointerDown(event: Event): void {
    const parts = this.#getParts();
    if (!parts || parts.select.disabled || parts.view.getTarget(event.target)?.kind !== 'field') return;
    // Clicking the bare field keeps focus on the trigger instead of the body.
    event.preventDefault();
    parts.view.trigger.focus();
    this.#setOpen(!this.#isOpen());
  }

  #handleOutsidePointerDown(event: Event): void {
    if (!this.#getParts() || !this.#isOpen() || event.composedPath().includes(this)) return;
    this.#setOpen(false, false);
  }

  // The <select> is not rendered, so its <label> would focus nothing. Clicks
  // on the field inside a <label> that wraps the element are the field's own.
  #handleLabelClick(event: Event): void {
    const parts = this.#getParts();
    const label = event.target instanceof Element ? event.target.closest('label') : null;
    if (!parts || !label || (label.contains(this) && event.composedPath().includes(this))) return;
    if (!Array.from(parts.select.labels).includes(label)) return;
    event.preventDefault();
    parts.view.trigger.focus();
  }

  #handleKeyDown(event: KeyboardEvent): void {
    const parts = this.#getParts();
    if (!parts) return;
    const target = parts.view.getTarget(event.target);
    if (target?.kind === 'trigger') this.#handleTriggerKey(event, parts);
    else if (event.target instanceof Node && parts.view.listbox.contains(event.target)) {
      this.#handleListboxKey(event, parts, target);
    }
  }

  #handleTriggerKey(event: KeyboardEvent, parts: MultiSelectParts): void {
    const { select, view } = parts;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.#setOpen(true);
      return;
    }
    // Enter and Space never close the listbox: they open it or move into it.
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (this.#isOpen()) view.getEnabledOptions()[0]?.focus();
      else this.#setOpen(true);
      return;
    }
    const lastSelected = select.selectedOptions[select.selectedOptions.length - 1];
    if (event.key === 'Backspace' && lastSelected) {
      event.preventDefault();
      this.#removeOption(parts, lastSelected);
    }
  }

  #handleListboxKey(event: KeyboardEvent, parts: MultiSelectParts, target: ViewTarget | null): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.#setOpen(false);
      return;
    }
    // Tab moves focus on by itself; closing must not pull it back.
    if (event.key === 'Tab') {
      this.#setOpen(false, false);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (target?.kind !== 'option') return;
      event.preventDefault();
      this.#toggleOption(parts, target.option);
      return;
    }
    const rows = parts.view.getEnabledOptions();
    const current = rows.find((row) => row === this.#root.activeElement) ?? null;
    const next = getNavigationTarget(rows, current, event, { shouldLoop: false });
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  #toggleOption({ select, view }: MultiSelectParts, option: HTMLOptionElement): void {
    if (select.disabled || isOptionDisabled(option)) return;
    const wasSelected = option.selected;
    this.#commit(
      { select, view },
      () => {
        option.selected = !wasSelected;
      },
      () => {
        if (option.selected === wasSelected) return null;
        const verb = option.selected ? 'added' : 'removed';
        return `${option.label} ${verb}, ${select.selectedOptions.length} selected`;
      },
    );
  }

  #removeOption({ select, view }: MultiSelectParts, option: HTMLOptionElement): void {
    if (select.disabled || !option.selected) return;
    this.#commit(
      { select, view },
      () => {
        option.selected = false;
      },
      () => (option.selected ? null : `${option.label} removed, ${select.selectedOptions.length} selected`),
    );
    if (option.selected) return;
    // The last chip is gone, so its button can't keep focus.
    if (select.selectedOptions.length === 0) view.trigger.focus();
  }

  #clearAll({ select, view }: MultiSelectParts): void {
    if (select.disabled) return;
    this.#commit(
      { select, view },
      () => {
        for (const option of Array.from(select.selectedOptions)) option.selected = false;
      },
      () => (select.selectedOptions.length > 0 ? null : 'All selections cleared'),
    );
    if (select.selectedOptions.length > 0) return;
    view.trigger.focus();
  }

  /**
   * Writes a change to the options and reports it the way a user change on
   * the native select would, then announces what `describe` says once the
   * owner has answered.
   */
  #commit({ select, view }: MultiSelectParts, change: () => void, describe: () => string | null): void {
    change();
    dispatchInputAndChange(select);
    // Draw what the select holds now: a controlled owner may have reverted it.
    this.update();
    // A controlled owner may also put the selection back after the change
    // event, in a microtask, as the Vue layer does. A task later it has
    // answered, so a refused change is not announced.
    setTimeout(() => {
      const message = describe();
      if (message !== null) view.announce(message);
    }, 0);
  }
}

defineElement('artui-select', ArtuiSelectElement);

function getMisuse(host: HTMLElement): Problem | null {
  const selects = host.querySelectorAll<HTMLSelectElement>(':scope > select');
  const select = selects[0];
  if (!select) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It needs a <select> inside it.' };
  if (selects.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It wraps one <select>. Give each <select> its own <artui-select>.',
    };
  }
  return (
    getNameProblem(select, { subject: 'The <select>', source: 'label', shouldRejectConflicts: true }) ??
    getOptionsMisuse(select) ??
    (select.multiple ? getRemoveLabelMisuse(host) : null)
  );
}

function getOptionsMisuse(select: HTMLSelectElement): Problem | null {
  const options = Array.from(select.options);
  if (options.length === 0) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'The <select> has no options. Add at least one <option>.',
    };
  }
  const isGroupUnnamed = Array.from(select.querySelectorAll('optgroup')).some(
    (group) => (group.getAttribute('label') ?? '').trim() === '',
  );
  if (isGroupUnnamed) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'Every <optgroup> needs a label attribute that names the group.',
    };
  }
  const blank = options.find((option) => option.label.trim() === '');
  if (blank) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The option with value="${blank.value}" has no text. Give it a label people can read.`,
    };
  }
  const duplicate = findDuplicate(options.map((option) => option.value));
  if (duplicate !== undefined) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `More than one option has value="${duplicate}". Give each option a unique value.`,
    };
  }
  return null;
}

function getRemoveLabelMisuse(host: HTMLElement): Problem | null {
  const removeLabel = host.getAttribute('remove-label');
  if (removeLabel !== null && !removeLabel.includes(LABEL_TOKEN)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `remove-label="${removeLabel}" has no ${LABEL_TOKEN}, so every remove button gets the same name. Add ${LABEL_TOKEN} where the option label goes.`,
    };
  }
  return null;
}

function findDuplicate(values: readonly string[]): string | undefined {
  const seen = new Set<string>();
  return values.find((value) => {
    if (seen.has(value)) return true;
    seen.add(value);
    return false;
  });
}
