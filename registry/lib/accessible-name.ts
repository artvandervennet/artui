/**
 * Runtime checks for accessible names: the counterpart of the compile-time
 * `AccessibleText` and `AccessibleNameProps` types in `a11y-types.ts`.
 */

import { PLACEHOLDER_TEXTS } from './a11y-types';
import { getTokenList } from './dom';
import { WCAG_LABEL_IN_NAME, WCAG_NAME_ROLE_VALUE } from './wcag';

import type { Problem } from './dev-report';

/**
 * Where an element can take its name from besides aria-label and
 * aria-labelledby: its own text (buttons, headings), a `<label>` (form
 * controls), or nowhere else.
 */
export type NameSource = 'text' | 'label' | 'none';

export interface NameCheck {
  /** Who the message is about, such as "The trigger". */
  subject: string;
  /** Where the name can come from besides the aria attributes. Default "none". */
  source?: NameSource;
  /** Also report two name sources where one hides the other. Default false. */
  shouldRejectConflicts?: boolean;
}

type NameOrigin = 'aria-labelledby' | 'aria-label' | 'label' | 'text';

const MISSING_NAME_FIXES: Record<NameSource, string> = {
  text: 'Add text, aria-label or aria-labelledby.',
  label: 'Add a <label>, aria-label or aria-labelledby.',
  none: 'Add aria-label or aria-labelledby.',
};

const ORIGIN_NAMES: Record<NameOrigin, string> = {
  'aria-labelledby': 'aria-labelledby target',
  'aria-label': 'aria-label',
  label: '<label>',
  text: 'text',
};

/** True for empty, whitespace-only and placeholder strings such as "image". */
export function isPlaceholderText(text: string): boolean {
  const trimmed = text.trim();
  return trimmed === '' || (PLACEHOLDER_TEXTS as readonly string[]).includes(trimmed);
}

/**
 * Says why `element` has no usable accessible name, or returns null when it
 * has one: no name at all, an aria-labelledby that points nowhere, a name
 * that says nothing and, when asked, two sources where one hides the other.
 */
export function getNameProblem(element: Element, check: NameCheck): Problem | null {
  const { subject, source = 'none', shouldRejectConflicts = false } = check;
  const conflict = shouldRejectConflicts ? getConflict(element, source, subject) : null;
  if (conflict) return conflict;

  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy !== null && getReferencedElements(element).length === 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `${subject} has aria-labelledby="${labelledBy}", but no element has that id. Use the id of the element that holds its name.`,
    };
  }

  const origin = getNameOrigin(element, source);
  if (origin === null) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: `${subject} has no accessible name. ${MISSING_NAME_FIXES[source]}` };
  }

  const name = getAccessibleName(element, source);
  if (!isPlaceholderText(name)) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `${subject} is named "${name}" by its ${ORIGIN_NAMES[origin]}, which says nothing. Write a name that says what it is for.`,
  };
}

/**
 * The accessible name as these checks read it: the aria-labelledby targets,
 * else aria-label, else `source`. Text inside `aria-hidden="true"` is left
 * out, and so is the text of a control inside its own `<label>`.
 */
export function getAccessibleName(element: Element, source: NameSource = 'none'): string {
  const ariaLabel = element.getAttribute('aria-label');
  const text =
    ariaLabel !== null && !element.hasAttribute('aria-labelledby')
      ? ariaLabel
      : getNameElements(element, source)
          .map((node) => getReadableText(node, element))
          .join(' ');
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * The elements the name is read from: the aria-labelledby targets, none when
 * aria-label names the element, else its `<label>`s or the element itself.
 * Observe them to know when the name changes.
 */
export function getNameElements(element: Element, source: NameSource = 'none'): Element[] {
  if (element.hasAttribute('aria-labelledby')) return getReferencedElements(element);
  if (element.hasAttribute('aria-label')) return [];
  if (source === 'label') return getLabels(element);
  return source === 'text' ? [element] : [];
}

// A visible text or <label> next to an aria name: the aria name wins, so
// screen readers never hear the visible one, unless aria-labelledby points
// at it.
function getConflict(element: Element, source: NameSource, subject: string): Problem | null {
  const hasAriaLabel = element.hasAttribute('aria-label');
  const hasLabelledBy = element.hasAttribute('aria-labelledby');
  if (hasAriaLabel && hasLabelledBy) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `${subject} has both aria-label and aria-labelledby. Keep one of them.`,
    };
  }

  const attribute = hasAriaLabel ? 'aria-label' : 'aria-labelledby';
  const visible = getVisibleNameElements(element, source);
  if ((!hasAriaLabel && !hasLabelledBy) || visible.length === 0) return null;
  if (hasLabelledBy && getReferencedElements(element).some((target) => visible.includes(target))) return null;

  const visibleName = source === 'label' ? 'label' : 'text';
  const article = source === 'label' ? 'a <label>' : 'text';
  return {
    wcag: WCAG_LABEL_IN_NAME,
    message: `${subject} has both ${article} and ${attribute}. Keep one: ${attribute} replaces the visible ${visibleName} for screen readers.`,
  };
}

function getVisibleNameElements(element: Element, source: NameSource): Element[] {
  if (source === 'label') return getLabels(element);
  if (source === 'text' && getReadableText(element, element).trim() !== '') return [element];
  return [];
}

function getReferencedElements(element: Element): Element[] {
  const root = element.getRootNode() as Document | ShadowRoot;
  return getTokenList(element, 'aria-labelledby').flatMap((id) => root.getElementById(id) ?? []);
}

function getNameOrigin(element: Element, source: NameSource): NameOrigin | null {
  if (element.hasAttribute('aria-labelledby')) return 'aria-labelledby';
  if (element.hasAttribute('aria-label')) return 'aria-label';
  if (source === 'none' || getVisibleNameElements(element, source).length === 0) return null;
  return source;
}

function getLabels(element: Element): Element[] {
  return Array.from((element as HTMLInputElement).labels ?? []);
}

// What a screen reader reads from `node` when it names `control`: its text
// and the alt text of its images, but nothing inside aria-hidden="true", and
// none of the control's own text when a <label> is wrapped around it (a
// select's options, say).
function getReadableText(node: Element, control: Element): string {
  const skipped = node === control ? null : control;
  const walker = node.ownerDocument.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (current) =>
      current === skipped || (current instanceof Element && current.getAttribute('aria-hidden') === 'true')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  let text = '';
  while (walker.nextNode()) {
    const current = walker.currentNode;
    if (current.nodeType === Node.TEXT_NODE) text += current.textContent ?? '';
    else if (current instanceof HTMLImageElement) text += ` ${current.alt} `;
  }
  return text;
}
