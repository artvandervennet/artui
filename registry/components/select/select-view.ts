/**
 * The multi-select UI that `<artui-select>` draws in its shadow root: a field
 * with chips, a trigger and an optional clear-all button, and a listbox built
 * from the light `<option>` and `<optgroup>` children. The view only draws and
 * maps events to options; the element decides what happens.
 */

import { cloneTemplate, setAttribute, setText } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { adoptStyles } from '../../lib/shadow';

import { SELECT_STYLES } from './select-styles';

import type { LiveRegion } from '../../lib/live-region';

/** What the view shows. Selection and options are read from `select`. */
export interface MultiSelectState {
  select: HTMLSelectElement;
  /** The trigger's accessible name, copied from the `<select>`. */
  name: string;
  placeholder: string;
  /** Name of each remove button; `{label}` becomes the option's label. */
  removeLabel: string;
  clearAllLabel: string;
  shouldShowClearAll: boolean;
  isOpen: boolean;
}

/** The part of the UI an event landed on. */
export type ViewTarget =
  | { kind: 'option' | 'remove'; option: HTMLOptionElement }
  | { kind: 'clear-all' | 'trigger' | 'field' };

const CARET_ICON =
  '<svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4l4 4 4-4"/></svg>';
const CLEAR_ICON =
  '<svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6.25"/><path d="M10 6l-4 4M6 6l4 4"/></svg>';
const REMOVE_ICON =
  '<svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l8 8M10 2l-8 8"/></svg>';
const CHECK_ICON =
  '<svg focusable="false" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5l3 3 5-6"/></svg>';

// The trigger comes before the chips in the DOM so it is the first tab stop;
// CSS `order` paints the actions after the field.
const SKELETON_MARKUP = `
<div class="artui-select-control" part="control">
  <div class="artui-select-actions">
    <button type="button" class="artui-select-clear-all" part="clear-all" hidden>${CLEAR_ICON}</button>
    <button type="button" id="trigger" class="artui-select-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="listbox" aria-describedby="description"><span aria-hidden="true" class="artui-select-caret" part="caret">${CARET_ICON}</span></button>
  </div>
  <div class="artui-select-field"><span class="artui-select-placeholder"></span></div>
  <span id="description" class="artui-select-sr-only"></span>
</div>
<div id="listbox" role="listbox" aria-multiselectable="true" aria-labelledby="trigger" tabindex="-1" class="artui-select-content" part="listbox" hidden></div>`;

const ROW_MARKUP = `<div role="option" tabindex="-1" class="artui-select-option" part="option"><span class="artui-select-option-label"></span><span class="artui-select-option-check" aria-hidden="true">${CHECK_ICON}</span></div>`;

const CHIP_MARKUP = `<span class="artui-select-tag" part="tag"><span class="artui-select-tag-label"></span><button type="button" class="artui-select-tag-remove" part="tag-remove">${REMOVE_ICON}</button></span>`;

const GROUP_MARKUP = `<div role="group" class="artui-select-group"><div aria-hidden="true" class="artui-select-group-label" part="group-label"></div></div>`;

const ENABLED_OPTION = '[role="option"]:not([aria-disabled="true"]):not([hidden])';

export class MultiSelectView {
  readonly trigger: HTMLButtonElement;
  readonly listbox: HTMLElement;
  readonly #control: HTMLElement;
  readonly #field: HTMLElement;
  readonly #placeholder: HTMLElement;
  readonly #clearAll: HTMLButtonElement;
  readonly #description: HTMLElement;
  readonly #liveRegion: LiveRegion;
  readonly #rows = new WeakMap<HTMLOptionElement, HTMLElement>();
  readonly #chips = new WeakMap<HTMLOptionElement, HTMLElement>();
  readonly #groups = new WeakMap<HTMLOptGroupElement, HTMLElement>();
  readonly #optionByNode = new WeakMap<Element, HTMLOptionElement>();

  constructor(root: ShadowRoot) {
    adoptStyles(root, SELECT_STYLES);
    const skeleton = cloneTemplate(SKELETON_MARKUP);
    this.#control = query(skeleton, '.artui-select-control');
    this.#field = query(skeleton, '.artui-select-field');
    this.#placeholder = query(skeleton, '.artui-select-placeholder');
    this.#clearAll = query(skeleton, '.artui-select-clear-all');
    this.#description = query(skeleton, '#description');
    this.trigger = query(skeleton, '.artui-select-trigger');
    this.listbox = query(skeleton, '[role="listbox"]');
    root.prepend(skeleton);
    this.#liveRegion = createLiveRegion(root);
  }

  render(state: MultiSelectState): void {
    const selected = Array.from(state.select.selectedOptions);
    const isDisabled = state.select.disabled;

    setAttribute(this.#control, 'hidden', false);
    setAttribute(this.#control, 'data-disabled', isDisabled ? 'true' : null);
    setAttribute(this.#control, 'data-open', state.isOpen ? 'true' : null);
    setAttribute(this.trigger, 'aria-label', state.name === '' ? null : state.name);
    setAttribute(this.trigger, 'aria-expanded', String(state.isOpen));
    setAttribute(this.trigger, 'disabled', isDisabled);
    setAttribute(this.#clearAll, 'hidden', !state.shouldShowClearAll || selected.length === 0);
    setAttribute(this.#clearAll, 'aria-label', state.clearAllLabel);
    setAttribute(this.#clearAll, 'disabled', isDisabled);
    this.#renderField(selected, state, isDisabled);
    setText(this.#description, describeSelection(selected));
    reconcileChildren(this.listbox, this.#renderItems(state.select));
    setAttribute(this.listbox, 'hidden', !state.isOpen);
  }

  /** Hides the UI, for a `<select>` that is not (or no longer) multiple. */
  hide(): void {
    setAttribute(this.#control, 'hidden', true);
    setAttribute(this.listbox, 'hidden', true);
  }

  /** Pins the open listbox under the field, or above it when there is more room there. */
  position(): void {
    const field = this.#control.getBoundingClientRect();
    const height = this.listbox.offsetHeight;
    const spaceBelow = window.innerHeight - field.bottom;
    const shouldPlaceAbove = spaceBelow < height && field.top > spaceBelow;
    const top = shouldPlaceAbove ? Math.max(0, field.top - height) : field.bottom;
    Object.assign(this.listbox.style, {
      position: 'fixed',
      top: `${top}px`,
      left: `${field.left}px`,
      minWidth: `${field.width}px`,
    });
  }

  announce(message: string): void {
    this.#liveRegion.announce(message);
  }

  /** Option rows keyboard focus can land on, in listbox order. */
  getEnabledOptions(): HTMLElement[] {
    return Array.from(this.listbox.querySelectorAll<HTMLElement>(ENABLED_OPTION));
  }

  getTarget(node: EventTarget | null): ViewTarget | null {
    if (!(node instanceof Element)) return null;
    const row = node.closest('[role="option"]');
    const rowOption = row ? this.#optionByNode.get(row) : undefined;
    if (rowOption) return { kind: 'option', option: rowOption };
    const remove = node.closest('.artui-select-tag-remove');
    const removeOption = remove ? this.#optionByNode.get(remove) : undefined;
    if (removeOption) return { kind: 'remove', option: removeOption };
    if (node.closest('.artui-select-clear-all')) return { kind: 'clear-all' };
    if (node.closest('.artui-select-trigger')) return { kind: 'trigger' };
    if (node.closest('.artui-select-control')) return { kind: 'field' };
    return null;
  }

  #renderField(selected: readonly HTMLOptionElement[], state: MultiSelectState, isDisabled: boolean): void {
    const chips = selected.map((option) => this.#renderChip(option, state.removeLabel, isDisabled));
    setText(this.#placeholder, state.placeholder);
    reconcileChildren(this.#field, chips.length > 0 ? chips : [this.#placeholder]);
  }

  #renderChip(option: HTMLOptionElement, removeLabel: string, isDisabled: boolean): HTMLElement {
    let chip = this.#chips.get(option);
    if (!chip) {
      chip = query<HTMLElement>(cloneTemplate(CHIP_MARKUP), '.artui-select-tag');
      this.#chips.set(option, chip);
      this.#optionByNode.set(query(chip, '.artui-select-tag-remove'), option);
    }
    const remove = query<HTMLButtonElement>(chip, '.artui-select-tag-remove');
    setText(query(chip, '.artui-select-tag-label'), option.label);
    setAttribute(remove, 'aria-label', removeLabel.replaceAll('{label}', option.label));
    setAttribute(remove, 'disabled', isDisabled);
    return chip;
  }

  #renderItems(parent: HTMLSelectElement | HTMLOptGroupElement): HTMLElement[] {
    return Array.from(parent.children).flatMap((child) => {
      if (child instanceof HTMLOptionElement) return [this.#renderRow(child)];
      if (child instanceof HTMLOptGroupElement) return [this.#renderGroup(child)];
      return [];
    });
  }

  #renderGroup(optgroup: HTMLOptGroupElement): HTMLElement {
    let group = this.#groups.get(optgroup);
    if (!group) {
      group = query<HTMLElement>(cloneTemplate(GROUP_MARKUP), '[role="group"]');
      this.#groups.set(optgroup, group);
    }
    const header = query(group, '.artui-select-group-label');
    // The visible header is aria-hidden; the group is named by aria-label.
    setAttribute(group, 'aria-label', optgroup.label);
    setText(header, optgroup.label);
    reconcileChildren(group, [header, ...this.#renderItems(optgroup)]);
    return group;
  }

  #renderRow(option: HTMLOptionElement): HTMLElement {
    let row = this.#rows.get(option);
    if (!row) {
      row = query<HTMLElement>(cloneTemplate(ROW_MARKUP), '[role="option"]');
      this.#rows.set(option, row);
      this.#optionByNode.set(row, option);
    }
    const isSelected = option.selected;
    const isDisabled = isOptionDisabled(option);
    setAttribute(row, 'aria-selected', String(isSelected));
    setAttribute(row, 'aria-disabled', isDisabled ? 'true' : null);
    setAttribute(row, 'hidden', option.hidden);
    setAttribute(row, 'data-value', option.value);
    // ::part() can't be combined with an attribute selector, so the states
    // are part names too, as the datepicker does for its days.
    setAttribute(row, 'part', ['option', isSelected && 'selected', isDisabled && 'disabled'].filter(Boolean).join(' '));
    row.classList.toggle('artui-select-option--selected', isSelected);
    row.classList.toggle('artui-select-option--disabled', isDisabled);
    setText(query(row, '.artui-select-option-label'), option.label);
    return row;
  }
}

/** True for a disabled option and for every option in a disabled `<optgroup>`. */
export function isOptionDisabled(option: HTMLOptionElement): boolean {
  const parent = option.parentElement;
  return option.disabled || (parent instanceof HTMLOptGroupElement && parent.disabled);
}

function describeSelection(selected: readonly HTMLOptionElement[]): string {
  if (selected.length === 0) return 'None selected';
  return `${selected.length} selected: ${selected.map((option) => option.label).join(', ')}`;
}

function query<T extends Element = HTMLElement>(parent: ParentNode, selector: string): T {
  return parent.querySelector(selector) as T;
}

// Moves only the nodes that are out of place, so a focused node that stays
// put keeps its focus.
function reconcileChildren(parent: Element, nodes: readonly Element[]): void {
  const wanted = new Set(nodes);
  for (const child of Array.from(parent.children)) {
    if (!wanted.has(child)) child.remove();
  }
  nodes.forEach((node, index) => {
    const current = parent.children[index] ?? null;
    if (current !== node) parent.insertBefore(node, current);
  });
}
