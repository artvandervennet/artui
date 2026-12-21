import { getAccessibleName, getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { setAttribute } from '../../lib/dom';
import {
  WCAG_HEADINGS_AND_LABELS,
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';

import './disclosure.css';

import type { Problem } from '../../lib/dev-report';
import type { CommandEvent } from '../../lib/dom-types';

/** `detail` of the `artui-open-change` event: whether the disclosure is now open. */
export interface DisclosureOpenChangeDetail {
  open: boolean;
}

/** The two states a part of the toggle's text can be shown in, with `data-artui-when`. */
export const DISCLOSURE_STATES = ['open', 'closed'] as const;

export type DisclosureState = (typeof DISCLOSURE_STATES)[number];


const TOGGLE_COMMAND = '--toggle';
const HEADING = 'h1, h2, h3, h4, h5, h6';
const WHEN = 'data-artui-when';
// Interactive content, which a <summary> or <button> may not hold: their
// role makes everything inside them presentational.
const INTERACTIVE =
  'a[href], button, input, select, textarea, details, label, iframe, embed, object, audio[controls], video[controls], [tabindex], [contenteditable]:not([contenteditable="false"])';
// Words that only say what the toggle does or what state it is in. Screen
// readers already announce expanded or collapsed.
const STATE_WORDS = ['open', 'opened', 'close', 'closed', 'expand', 'expanded', 'collapse', 'collapsed', 'toggle', 'show', 'hide'];

/** The markup the element works with: a `<details>`, or a heading holding a button and the panel after it. */
type Parts =
  | { shape: 'details'; details: HTMLDetailsElement; toggle: HTMLElement | null }
  | { shape: 'heading'; heading: HTMLHeadingElement; toggle: HTMLButtonElement | null; panel: HTMLElement | null };

/**
 * `<artui-disclosure>` around one `<details>`:
 *
 * ```html
 * <artui-disclosure>
 *   <details>
 *     <summary>Show filters</summary>
 *     <div>…</div>
 *   </details>
 * </artui-disclosure>
 * ```
 *
 * The `<details>` does the work without script: the toggle, the keyboard,
 * the expanded state, find-in-page and printing. The element adds what it
 * lacks: the `open` attribute and property on the host, kept in step both
 * ways, the `artui-open-change` event when the state changes other than
 * through the host, and, in development, reports of markup that breaks the
 * pattern. The open and close animation is CSS only.
 *
 * When the section needs a real heading, which a `<summary>` cannot hold,
 * write a heading holding `<button type="button" commandfor="panel-id"
 * command="--toggle">` followed by the panel instead. The element then runs
 * the command, hides the closed panel with `hidden="until-found"` and keeps
 * `aria-expanded` on the button in step.
 */
export class ArtuiDisclosureElement extends ArtuiElement {
  /** The host's `open` as last applied or written, or null before the first sync. */
  #appliedOpen: boolean | null = null;
  #seenPanel: HTMLElement | null = null;

  get open(): boolean {
    return this.hasAttribute('open');
  }

  set open(value: boolean) {
    this.toggleAttribute('open', Boolean(value));
  }

  override connectedCallback(): void {
    // A framework may set `open` before this class is defined. That own
    // property would hide the accessor, so it is moved onto the attribute.
    if (Object.prototype.hasOwnProperty.call(this, 'open')) {
      const value = (this as { open?: unknown }).open;
      delete (this as { open?: unknown }).open;
      this.open = Boolean(value);
    }
    super.connectedCallback();
  }

  protected sync(): void {
    const parts = getParts(this);
    if (!parts) return;
    if (parts.shape === 'heading') this.#syncHeadingShape(parts);
    this.#syncOpen(parts);
    if (!isPartsOpen(parts)) moveFocusOutOfContent(parts);
  }

  protected override validate(): Problem | null {
    const parts = getParts(this);
    if (!parts) return getChildrenProblem(this);
    return (
      getChildrenProblem(this) ??
      (parts.shape === 'details' ? getDetailsProblem(parts.details) : getHeadingProblem(parts)) ??
      getWordingProblem(parts.toggle) ??
      getNestingProblem(this, parts)
    );
  }

  protected override listen(signal: AbortSignal): void {
    // `command` does not bubble, hence capture.
    this.addEventListener('command', (event) => this.#handleCommand(event as CommandEvent), { capture: true, signal });
  }

  // The host's `open` wins when it changed since the last sync; otherwise
  // the <details> or panel changed, by the user, find-in-page, a `name`
  // group or script, and the host follows and reports it.
  #syncOpen(parts: Parts): void {
    const isHostOpen = this.hasAttribute('open');
    if (this.#appliedOpen === null) {
      if (isHostOpen) setPartsOpen(parts, true);
      setAttribute(this, 'open', isPartsOpen(parts));
    } else if (isHostOpen !== this.#appliedOpen) {
      setPartsOpen(parts, isHostOpen);
    } else if (isPartsOpen(parts) !== isHostOpen) {
      const open = isPartsOpen(parts);
      setAttribute(this, 'open', open);
      // After the update: a listener that sets `open` again must be seen by
      // the observer, whose records of this update are dropped.
      queueMicrotask(() => this.emit<DisclosureOpenChangeDetail>('artui-open-change', { open }));
    }
    this.#appliedOpen = this.hasAttribute('open');
  }

  // A panel is set up once, when the element first sees it: closed unless
  // its button says expanded, so a panel written without `hidden` stays
  // readable until the script runs.
  #syncHeadingShape(parts: Extract<Parts, { shape: 'heading' }>): void {
    const { toggle, panel } = parts;
    if (!panel) return;
    if (panel !== this.#seenPanel) {
      this.#seenPanel = panel;
      setPartsOpen(parts, toggle?.getAttribute('aria-expanded') === 'true');
      return;
    }
    setPartsOpen(parts, isPartsOpen(parts));
  }

  #handleCommand(event: CommandEvent): void {
    if (event.command !== TOGGLE_COMMAND) return;
    const parts = getParts(this);
    if (parts?.shape !== 'heading' || !parts.panel || event.target !== parts.panel) return;
    setPartsOpen(parts, !isPartsOpen(parts));
  }
}

defineElement('artui-disclosure', ArtuiDisclosureElement);

function getParts(host: HTMLElement): Parts | null {
  const details = host.querySelector<HTMLDetailsElement>(':scope > details');
  if (details) return { shape: 'details', details, toggle: details.querySelector(':scope > summary') };

  const heading = Array.from(host.children).find((child): child is HTMLHeadingElement => child.matches(HEADING));
  if (!heading) return null;
  const next = heading.nextElementSibling;
  return {
    shape: 'heading',
    heading,
    toggle: heading.querySelector('button'),
    panel: next instanceof HTMLElement ? next : null,
  };
}

function isPartsOpen(parts: Parts): boolean {
  if (parts.shape === 'details') return parts.details.open;
  return parts.panel !== null && !parts.panel.hasAttribute('hidden');
}

// `until-found` keeps closed content findable: find-in-page opens it. Where
// it is not supported it acts as plain `hidden`.
function setPartsOpen(parts: Parts, shouldOpen: boolean): void {
  if (parts.shape === 'details') {
    if (parts.details.open !== shouldOpen) parts.details.open = shouldOpen;
    return;
  }
  if (parts.panel) setAttribute(parts.panel, 'hidden', shouldOpen ? null : 'until-found');
  if (parts.toggle) setAttribute(parts.toggle, 'aria-expanded', String(shouldOpen));
}

// Closed content is not drawn, so focus left in it is lost: the next Tab
// starts from an element nobody can see. This happens when a control in the
// content closes it, such as an Apply button.
function moveFocusOutOfContent(parts: Parts): void {
  const active = document.activeElement;
  if (!active || !parts.toggle || parts.toggle.contains(active)) return;
  const content = parts.shape === 'details' ? parts.details : parts.panel;
  if (content?.contains(active)) parts.toggle.focus();
}

function getChildrenProblem(host: HTMLElement): Problem | null {
  const children = Array.from(host.children);
  const detailsCount = children.filter((child) => child.localName === 'details').length;
  const heading = children.find((child) => child.matches(HEADING));

  if (detailsCount === 0 && !heading) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'Put a <details> with a <summary> inside <artui-disclosure>. For a section with a heading, write the heading holding a <button type="button" commandfor="panel-id" command="--toggle">, followed by the panel.',
    };
  }
  if (detailsCount > 1) {
    return {
      message: `<artui-disclosure> holds one <details>, not ${detailsCount}. Wrap each in its own <artui-disclosure>; for a set of sections under headings, use Accordion.`,
    };
  }

  const allowed = detailsCount === 1 ? children.filter((child) => child.localName === 'details') : [heading, heading?.nextElementSibling];
  const stray = children.find((child) => !allowed.includes(child));
  if (!stray) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `<${stray.localName}> is not part of the disclosure. Move it into the ${detailsCount === 1 ? '<details>, after the <summary>' : 'panel'}, or outside <artui-disclosure>.`,
  };
}

function getDetailsProblem(details: HTMLDetailsElement): Problem | null {
  const summaries = details.querySelectorAll(':scope > summary');
  const [summary] = summaries;
  if (!summary) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'The <details> has no <summary>, so the browser names its toggle "Details". Add a <summary> as its first child that says what it shows.',
    };
  }
  if (summaries.length > 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The <details> has ${summaries.length} <summary> elements. Only the first opens it; the others show as content. Keep one.`,
    };
  }
  if (details.firstElementChild !== summary) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'Make the <summary> the first child of the <details>. The browser draws it first, so content before it is read in another order than it is seen.',
    };
  }
  if (summary.querySelector(`${HEADING}, [role="heading"]`)) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'A heading inside <summary> is dropped by JAWS and TalkBack, which read the summary as a button. For a section with a heading, write the heading holding a <button type="button" commandfor="panel-id" command="--toggle">, followed by the panel, inside <artui-disclosure> instead of the <details>.',
    };
  }
  return getInteractiveProblem(summary, '<summary>');
}

function getHeadingProblem(parts: Extract<Parts, { shape: 'heading' }>): Problem | null {
  const { toggle, panel } = parts;
  if (!toggle) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The heading has no <button>. Put a <button type="button" commandfor="${panel?.id || 'panel-id'}" command="--toggle"> holding the title inside it.`,
    };
  }
  if (toggle.getAttribute('type') !== 'button') {
    return { message: 'The button has no type="button". Add it, so the button cannot submit a form.' };
  }
  if (!panel) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'The heading has no panel after it. Put the element that holds the content, such as a <div>, right after the heading.',
    };
  }
  if (!panel.id) {
    return { message: "The panel has no id. Give it one and set the button's commandfor to it." };
  }

  const commandFor = toggle.getAttribute('commandfor');
  if (commandFor !== panel.id) {
    const current = commandFor === null ? 'no commandfor' : `commandfor="${commandFor}"`;
    return { message: `The button has ${current}. Set it to "${panel.id}", the id of the panel right after the heading.` };
  }
  if (toggle.getAttribute('command') !== TOGGLE_COMMAND) {
    return { message: `The button has no command="${TOGGLE_COMMAND}". Add it, so the button opens and closes the panel.` };
  }
  return getInteractiveProblem(toggle, 'the <button>');
}

function getInteractiveProblem(toggle: Element, place: string): Problem | null {
  const control = toggle.querySelector(INTERACTIVE);
  if (!control) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `<${control.localName}> inside ${place}: the toggle is a button, and screen readers and the keyboard cannot reach a control inside a button. Move it out, next to the disclosure or into its content.`,
  };
}

// The toggle may show other words open and closed, with parts marked
// data-artui-when="open" or "closed" that CSS hides in the other state.
// The accessible name then follows the visible words, as WCAG 2.5.3 asks, so
// each state must read as a name of its own.
function getWordingProblem(toggle: HTMLElement | null): Problem | null {
  if (!toggle) return null;
  const subject = toggle.localName === 'summary' ? 'The summary' : 'The button';
  const nameProblem = getNameProblem(toggle, { subject, source: 'text', shouldRejectConflicts: true });
  if (nameProblem) return nameProblem;

  const parts = Array.from(toggle.querySelectorAll(`[${WHEN}]`));
  const unknown = parts.find((part) => !(DISCLOSURE_STATES as readonly string[]).includes(part.getAttribute(WHEN) ?? ''));
  if (unknown) {
    return {
      message: `${WHEN}="${unknown.getAttribute(WHEN)}" is not a state. Use ${WHEN}="open" or ${WHEN}="closed".`,
    };
  }
  if (parts.length === 0) return getStateWordProblem(subject, getAccessibleName(toggle, 'text'));

  for (const state of DISCLOSURE_STATES) {
    const text = getTextWhen(toggle, state);
    const subjectInState = `While ${state} ${subject.toLowerCase()}`;
    if (isPlaceholderText(text)) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `${subjectInState} reads nothing. Put words in its ${WHEN}="${state}" part, or outside the parts.`,
      };
    }
    const problem = getStateWordProblem(subjectInState, text);
    if (problem) return problem;
  }
  return null;
}

function getStateWordProblem(subject: string, text: string): Problem | null {
  if (!STATE_WORDS.includes(text.toLowerCase())) return null;
  return {
    wcag: WCAG_HEADINGS_AND_LABELS,
    message: `${subject} reads only "${text}". Screen readers already say whether it is expanded: say what it shows, such as "Show filters" or "Order details".`,
  };
}

/** The toggle's text as it reads in `state`, without the parts CSS hides then. */
function getTextWhen(toggle: HTMLElement, state: DisclosureState): string {
  const copy = toggle.cloneNode(true) as HTMLElement;
  for (const part of copy.querySelectorAll(`[${WHEN}]:not([${WHEN}="${state}"])`)) part.remove();
  return getAccessibleName(copy, 'text');
}

function getNestingProblem(host: HTMLElement, parts: Parts): Problem | null {
  if (parts.shape === 'details') {
    const name = parts.details.getAttribute('name');
    if (name && hasAncestorNamed(parts.details, name)) {
      return {
        message: `This <details> shares name="${name}" with a <details> around it. Opening it closes the outer one, which hides it again. Give it another name.`,
      };
    }
  }

  const outer = host.parentElement?.closest('artui-disclosure');
  const outerToggle = outer ? getParts(outer as HTMLElement)?.toggle : null;
  if (!parts.toggle || !outerToggle) return null;
  const text = getTextWhen(parts.toggle, 'closed');
  if (text === '' || text.toLowerCase() !== getTextWhen(outerToggle, 'closed').toLowerCase()) return null;
  return {
    wcag: WCAG_HEADINGS_AND_LABELS,
    message: `This disclosure reads "${text}", as does the one around it. Name each after what it shows, so the two can be told apart.`,
  };
}

function hasAncestorNamed(details: HTMLDetailsElement, name: string): boolean {
  let outer = details.parentElement?.closest('details');
  while (outer) {
    if (outer.getAttribute('name') === name) return true;
    outer = outer.parentElement?.closest('details');
  }
  return false;
}
