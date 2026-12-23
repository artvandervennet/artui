import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { getTokenList, setAttribute } from '../../lib/dom';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './accordion.css';

import type { Problem } from '../../lib/dev-report';
import type { CommandEvent } from '../../lib/dom-types';

export const ACCORDION_TYPES = ['single', 'multiple'] as const;

export type AccordionType = (typeof ACCORDION_TYPES)[number];

/** `detail` of the `artui-change` event: the data-value of every open panel, in document order. */
export interface AccordionChangeDetail {
  value: string[];
}

/** One item: a heading holding the trigger, and the panel right after it. */
interface AccordionItem {
  heading: HTMLHeadingElement;
  trigger: HTMLButtonElement | null;
  panel: HTMLElement | null;
}

const TOGGLE_COMMAND = '--toggle';
const HEADING_SELECTOR = 'h1, h2, h3, h4, h5, h6';

/**
 * `<artui-accordion type="single">` around items written as
 * `<h3><button type="button" commandfor="p" command="--toggle">Title</button></h3>`
 * followed by `<div id="p" data-value="a">Panel</div>`.
 *
 * Each title is a real heading, so screen reader users can move between
 * items by heading. A `<summary>` can't hold one: JAWS and TalkBack expose it
 * as a button and drop the heading inside it. The button runs the `--toggle`
 * command on its panel; the element answers by hiding the panel with
 * `hidden="until-found"`, so find-in-page still reaches closed content, and
 * keeps `aria-expanded` on the button in step. It keeps at most one item open
 * in single mode, ignores triggers with `aria-disabled="true"`, opens an item
 * whose panel find-in-page reveals and, in development, reports markup that
 * breaks the pattern. It leaves the arrow keys to the browser, which scrolls
 * the page with them.
 *
 * Which items start open: those `value` lists (space-separated data-values)
 * when the host has it, otherwise those whose button has
 * `aria-expanded="true"`. Every other item closes on upgrade, so a panel
 * written without `hidden` stays readable until the script runs.
 */
export class ArtuiAccordionElement extends ArtuiElement {
  #appliedValue: string | null = null;
  #seenPanels = new WeakSet<HTMLElement>();
  #openPanels = new Set<HTMLElement>();
  #markedOpenCount = 0;

  protected sync(): void {
    const items = getItems(this);
    this.#applyInitialAndValueState(items);
    if (this.#getType() === 'single') this.#keepOneOpen(items);

    for (const item of items) syncItem(item);
    this.#openPanels = new Set(getOpenPanels(items));
  }

  protected override validate(): Problem | null {
    return this.#getHostProblem() ?? getChildrenProblem(this) ?? this.#getItemsProblem(getItems(this));
  }

  protected override listen(signal: AbortSignal): void {
    // `command` does not bubble, hence capture.
    this.addEventListener('command', (event) => this.#handleCommand(event as CommandEvent), { capture: true, signal });
    this.addEventListener('beforematch', (event) => this.#handleBeforeMatch(event), { signal });
  }

  #getType(): AccordionType {
    return this.getAttribute('type') === 'multiple' ? 'multiple' : 'single';
  }

  // A panel is set up once, when the element first sees it, so a panel that
  // script or the browser opens later is not closed again. `value` is
  // applied to every panel only when the attribute changes, so a click the
  // page has not answered with a new `value` yet is not undone.
  #applyInitialAndValueState(items: AccordionItem[]): void {
    const value = this.getAttribute('value');
    const isValueChanged = value !== this.#appliedValue;
    this.#appliedValue = value;
    const listed = this.#getType() === 'single' ? getTokenList(this, 'value').slice(0, 1) : getTokenList(this, 'value');

    let markedOpenCount = 0;
    for (const item of items) {
      const { panel } = item;
      if (!panel) continue;
      const isNew = !this.#seenPanels.has(panel);
      this.#seenPanels.add(panel);

      if (value !== null && (isValueChanged || isNew)) {
        setItemOpen(item, listed.includes(panel.dataset.value ?? ''));
      } else if (isNew) {
        const isMarkedOpen = item.trigger?.getAttribute('aria-expanded') === 'true';
        if (isMarkedOpen) markedOpenCount += 1;
        setItemOpen(item, isMarkedOpen);
      }
    }
    if (markedOpenCount > 0) this.#markedOpenCount = markedOpenCount;
  }

  // Covers markup that marks two items open and script that opens a second
  // one: the item that opened last stays open.
  #keepOneOpen(items: AccordionItem[]): void {
    const open = items.filter(isOpen);
    const keep = open.find((item) => item.panel && !this.#openPanels.has(item.panel)) ?? open[0];
    for (const item of open) {
      if (item !== keep) setItemOpen(item, false);
    }
  }

  #handleCommand(event: CommandEvent): void {
    if (event.command !== TOGGLE_COMMAND) return;
    const items = getItems(this);
    const item = getItemOfPanel(items, event.target);
    // Browsers run commands from aria-disabled buttons too; only `disabled` stops them.
    if (!item || isDisabled(item)) return;

    this.#setOpenByUser(items, item, !isOpen(item));
  }

  // Find-in-page and fragment links reveal a closed panel themselves; the
  // element mirrors that into aria-expanded and, in single mode, closes the
  // other items. The browser removes `hidden` right after this event.
  #handleBeforeMatch(event: Event): void {
    const items = getItems(this);
    const item = getItemOfPanel(items, event.target);
    if (item) this.#setOpenByUser(items, item, true);
  }

  #setOpenByUser(items: AccordionItem[], item: AccordionItem, shouldOpen: boolean): void {
    if (shouldOpen && this.#getType() === 'single') {
      for (const other of items) {
        if (other !== item) setItemOpen(other, false);
      }
    }
    setItemOpen(item, shouldOpen);
    this.emit<AccordionChangeDetail>('artui-change', { value: getOpenValues(items) });
  }

  #getHostProblem(): Problem | null {
    const type = this.getAttribute('type');
    if (type !== null && !(ACCORDION_TYPES as readonly string[]).includes(type)) {
      return { message: `type="${type}" is not supported. Use type="single" or type="multiple".` };
    }
    return null;
  }

  #getItemsProblem(items: AccordionItem[]): Problem | null {
    if (items.length === 0) {
      return { message: 'It has no items. Add a heading with a <button> inside for each item, followed by its panel.' };
    }

    const levelProblem = getLevelProblem(items);
    if (levelProblem) return levelProblem;

    for (const [index, item] of items.entries()) {
      const problem = getStructureProblem(item, index);
      if (problem) return problem;
    }
    return getValueProblem(items, this.#getType(), getTokenList(this, 'value')) ?? this.#getMarkedOpenProblem();
  }

  #getMarkedOpenProblem(): Problem | null {
    if (this.#getType() !== 'single' || this.#markedOpenCount < 2) return null;
    return {
      message: `type="single" opens one item, but ${this.#markedOpenCount} buttons have aria-expanded="true". Mark one item open, or use type="multiple".`,
    };
  }
}

defineElement('artui-accordion', ArtuiAccordionElement);

/**
 * The items a layer's bound or default value opens: one value in single
 * mode, a list in multiple mode. An empty value opens none, as an empty
 * `value` attribute does.
 */
export function toOpenValues(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  if (typeof value === 'string') return value === '' ? [] : [value];
  return value;
}

function getItems(host: HTMLElement): AccordionItem[] {
  return Array.from(host.children)
    .filter(isHeading)
    .map((heading) => ({
      heading,
      trigger: heading.querySelector('button'),
      panel: getPanelAfter(heading),
    }));
}

function isHeading(element: Element | null): element is HTMLHeadingElement {
  return element?.matches(HEADING_SELECTOR) ?? false;
}

function getPanelAfter(heading: HTMLHeadingElement): HTMLElement | null {
  const next = heading.nextElementSibling;
  return next instanceof HTMLElement && !isHeading(next) ? next : null;
}

/** The item whose own panel is `target`, or null for anything else, nested accordions included. */
function getItemOfPanel(items: AccordionItem[], target: EventTarget | null): AccordionItem | null {
  return items.find((item) => item.panel !== null && item.panel === target) ?? null;
}

function isOpen(item: AccordionItem): boolean {
  return item.panel !== null && !item.panel.hasAttribute('hidden');
}

function isDisabled(item: AccordionItem): boolean {
  return item.trigger?.getAttribute('aria-disabled') === 'true';
}

function getOpenPanels(items: AccordionItem[]): HTMLElement[] {
  return items.filter(isOpen).flatMap((item) => item.panel ?? []);
}

function getOpenValues(items: AccordionItem[]): string[] {
  return getOpenPanels(items).flatMap((panel) => panel.dataset.value || []);
}

function setItemOpen(item: AccordionItem, shouldOpen: boolean): void {
  if (item.panel) setAttribute(item.panel, 'hidden', shouldOpen ? null : getClosedValue(item));
  if (item.trigger) setAttribute(item.trigger, 'aria-expanded', String(shouldOpen));
}

// `until-found` keeps closed content findable: find-in-page opens the item.
// A disabled item can't be opened with its button, so find-in-page must not
// open it either, and plain `hidden` keeps it out. Where `until-found` is
// not supported it acts as plain `hidden`.
function getClosedValue(item: AccordionItem): string {
  return isDisabled(item) ? '' : 'until-found';
}

function syncItem(item: AccordionItem): void {
  setItemOpen(item, isOpen(item));
  // A link to the panel's id, or script, can move focus into it, so the
  // next Tab continues inside the panel. Tab itself still skips it.
  if (item.panel) setAttribute(item.panel, 'tabindex', '-1');
}

/** Children that are neither an item heading nor the panel right after one. */
function getChildrenProblem(host: HTMLElement): Problem | null {
  if (host.querySelector(':scope > details')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        '<details> items are no longer supported, because screen readers drop a heading inside <summary>. Write each item as a heading holding a <button type="button" commandfor="panel-id" command="--toggle">, followed by the panel <div id="panel-id" data-value="…">.',
    };
  }

  const stray = Array.from(host.children).find(
    (child) => !isHeading(child) && !isHeading(child.previousElementSibling),
  );
  if (!stray) return null;
  if (stray instanceof HTMLElement && stray.dataset.value !== undefined) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The panel "${stray.dataset.value}" has no heading before it. Put the item's heading, holding its button, right before the panel.`,
    };
  }
  if (stray.localName === 'button') {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        "A <button> sits directly inside <artui-accordion>. Put each item's button inside a heading, such as an <h3>, with the panel right after the heading.",
    };
  }
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `<${stray.localName}> is not part of an item. Each item is a heading followed by one panel element: move this content into a panel.`,
  };
}

function getLevelProblem(items: AccordionItem[]): Problem | null {
  const [first] = items;
  const other = items.find((item) => item.heading.localName !== first?.heading.localName);
  if (!first || !other) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `Item headings mix <${first.heading.localName}> and <${other.heading.localName}>. Give every item heading in one accordion the same level.`,
  };
}

function getStructureProblem(item: AccordionItem, index: number): Problem | null {
  const label = describeItem(item, index);
  const { trigger, panel } = item;
  if (!trigger) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The heading of item ${label} has no <button>. Put a <button type="button" commandfor="${panel?.id || 'panel-id'}" command="--toggle"> holding the title inside the heading.`,
    };
  }
  if (trigger.getAttribute('type') !== 'button') {
    return { message: `The button of item ${label} has no type="button". Add it, so the button cannot submit a form.` };
  }

  const nameProblem = getNameProblem(trigger, {
    subject: `The button of item ${label}`,
    source: 'text',
    shouldRejectConflicts: true,
  });
  if (nameProblem) return nameProblem;

  if (!panel) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `Item ${label} has no panel. Put the panel element, such as a <div>, right after its heading.`,
    };
  }
  return getCommandProblem(trigger, panel, label);
}

function getCommandProblem(trigger: HTMLButtonElement, panel: HTMLElement, label: string): Problem | null {
  if (!panel.id) {
    return { message: `The panel of item ${label} has no id. Give it one and set the button's commandfor to it.` };
  }

  const commandFor = trigger.getAttribute('commandfor');
  if (commandFor !== panel.id) {
    const current = commandFor === null ? 'no commandfor' : `commandfor="${commandFor}"`;
    return {
      message: `The button of item ${label} has ${current}. Set it to "${panel.id}", the id of the panel right after its heading.`,
    };
  }

  const command = trigger.getAttribute('command');
  if (command !== TOGGLE_COMMAND) {
    const current = command === null ? 'no command' : `command="${command}"`;
    return {
      message: `The button of item ${label} has ${current}. Set command="${TOGGLE_COMMAND}", so it opens and closes its panel.`,
    };
  }
  return null;
}

function getValueProblem(items: AccordionItem[], type: AccordionType, listed: string[]): Problem | null {
  const seen = new Set<string>();
  for (const [index, item] of items.entries()) {
    const value = item.panel?.dataset.value;
    if (!value) {
      return { message: `Item ${index + 1} has no data-value on its panel. Give each panel a unique data-value.` };
    }
    if (/\s/.test(value)) {
      return {
        message: `data-value="${value}" contains whitespace, so value cannot list it. Use a data-value without spaces.`,
      };
    }
    if (seen.has(value)) {
      return {
        message: `data-value="${value}" is used by more than one panel. Give each panel a unique data-value.`,
      };
    }
    seen.add(value);
  }

  const unknown = listed.find((value) => !seen.has(value));
  if (unknown !== undefined) {
    return { message: `value lists "${unknown}", but no panel has data-value="${unknown}". List the data-value of a panel.` };
  }
  if (type === 'single' && listed.length > 1) {
    return {
      message: `type="single" opens one item, but value lists ${listed.length}. Set value to one data-value, or use type="multiple".`,
    };
  }
  return null;
}

function describeItem(item: AccordionItem, index: number): string {
  const value = item.panel?.dataset.value;
  return value ? `"${value}"` : String(index + 1);
}
