import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isDev, reportWarning } from '../../lib/dev-report';
import { WCAG_LINK_PURPOSE_IN_CONTEXT, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './card.css';

import type { AccessibleText } from '../../lib/a11y-types';
import type { Problem } from '../../lib/dev-report';

const HEADING = 'h1, h2, h3, h4, h5, h6, [role="heading"]';
const HEADING_LINK = `:is(${HEADING}) a[href]`;
const MARKED_LINK = '[data-card-link]';
// What card.css lifts above the link's overlay. Keep the two lists in step.
const LIFTED =
  'a[href], area[href], button, input, select, textarea, label, summary, iframe, embed, object, audio[controls], video[controls], [tabindex], [contenteditable]:not([contenteditable="false"]), [data-card-lift]';
const FOCUSABLE =
  'a[href], button, input, select, textarea, summary, iframe, [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"])';
const CONTAINING_CONTROL = 'a[href], button, [role="link"], [role="button"]';

/**
 * Link texts that say nothing about where the link goes once they are read
 * out of context, as in a screen reader's list of links. Compared lower case,
 * without punctuation. Only filler: a word that can be a real title, such as
 * "Details" or "Visit", is not on the list.
 */
export const VAGUE_LINK_TEXTS = [
  'click',
  'click here',
  'continue reading',
  'find out more',
  'here',
  'learn more',
  'link',
  'more',
  'more details',
  'more info',
  'more information',
  'read more',
  'read on',
  'see more',
  'show more',
  'this link',
  'view details',
  'view more',
] as const;

type VagueLinkText = (typeof VAGUE_LINK_TEXTS)[number];

/** Rejects an empty, placeholder or vague link name at compile time, with the reason as the type. */
export type CardLinkText<T extends string> =
  Lowercase<T> extends VagueLinkText
    ? `'${T}' does not say where the link goes. Name what the card is about`
    : AccessibleText<T>;

/**
 * `<artui-card>` around a card's content: a heading with a link in it, or a
 * link marked `data-card-link`, plus whatever else the card shows.
 *
 * The whole card follows that link through CSS alone: `card.css` stretches
 * the link's `::after` over the card and lifts every other control above it,
 * so a press anywhere is a press on the real link, before and without any
 * script. Keyboard and screen reader users meet the one link; the card takes
 * no focus and has no role. The element itself only checks the markup in
 * development: the link, its name, the boxes around it and the nesting.
 */
export class ArtuiCardElement extends ArtuiElement {
  #awaitedTags = new Set<string>();

  // Nothing to write: the card works through CSS.
  protected sync(): void {}

  protected override validate(): Problem | null {
    return getNestingMisuse(this) ?? getLinkMisuse(this) ?? (isDev() ? getOverlayMisuse(this) : null);
  }

  // A vague name works, and text around it may satisfy WCAG at AA: warn,
  // without the overlay that marks misuse.
  protected override update(): void {
    super.update();
    const link = this.hasAttribute('data-artui-error') ? null : findPrimaryLink(this);
    reportWarning(this, link ? getVagueNameWarning(this, link) : null);
    if (isDev()) this.#checkAgainWhenDefined();
  }

  // A custom element defined after the card was checked attaches its shadow
  // root without changing the card's content, so nothing else re-runs the check.
  #checkAgainWhenDefined(): void {
    for (const element of this.querySelectorAll(':not(:defined)')) {
      const tag = element.localName;
      if (this.#awaitedTags.has(tag)) continue;
      this.#awaitedTags.add(tag);
      void customElements.whenDefined(tag).then(() => this.requestUpdate());
    }
  }
}

defineElement('artui-card', ArtuiCardElement);

/** The link the whole card follows, or null when there is none or it is ambiguous. */
function findPrimaryLink(card: ArtuiCardElement): HTMLAnchorElement | null {
  const marked = getOwn(card, MARKED_LINK);
  if (marked.length > 0) {
    const [link] = marked;
    return marked.length === 1 && isLink(link) ? link : null;
  }
  const headingLinks = getOwn(card, HEADING_LINK);
  return headingLinks.length === 1 ? (headingLinks[0] as HTMLAnchorElement) : null;
}

/** Matches of `selector` in this card, leaving out those of a card nested in it. */
function getOwn(card: ArtuiCardElement, selector: string): Element[] {
  return [...card.querySelectorAll(selector)].filter((element) => element.closest('artui-card') === card);
}

function isLink(element: Element | undefined): element is HTMLAnchorElement {
  return element instanceof HTMLAnchorElement && element.hasAttribute('href');
}

function getNestingMisuse(card: ArtuiCardElement): Problem | null {
  const sideBySide = "Put cards side by side: the outer card's link would cover the inner card.";
  if (card.parentElement?.closest('artui-card')) {
    return { message: `This card is inside another <artui-card>. ${sideBySide}` };
  }
  if (card.querySelector('artui-card')) {
    return { message: `This card holds another <artui-card>. ${sideBySide}` };
  }

  const control = card.parentElement?.closest(CONTAINING_CONTROL);
  if (!control) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The card is inside a <${control.localName}>. Its links cannot work inside another control: move the card out, and let its own link lead the way.`,
  };
}

function getLinkMisuse(card: ArtuiCardElement): Problem | null {
  const marked = getOwn(card, MARKED_LINK);
  const notALink = marked.find((element) => !isLink(element));
  if (notALink) {
    return { message: `data-card-link is on a <${notALink.localName}>. Put it on the <a href> the whole card follows.` };
  }
  if (marked.length > 1) {
    return { message: `${marked.length} links carry data-card-link. Keep it on the one link the whole card follows.` };
  }

  const headingLinks = getOwn(card, HEADING_LINK);
  if (marked.length === 0 && headingLinks.length > 1) {
    return {
      message: `The card has ${headingLinks.length} links in its headings and none marked data-card-link. Mark the one the whole card follows with data-card-link.`,
    };
  }

  const link = findPrimaryLink(card);
  if (!link) {
    return {
      message:
        'The card has no link to follow. Put a link in its heading or mark one with data-card-link; for a card that leads nowhere, use a plain <article>.',
    };
  }
  return getNameProblem(link, { subject: 'The card link', source: 'text' });
}

// The overlay is the link's absolutely positioned ::after. It covers the
// nearest box that is a containing block for it, which must be the card.
// Read from computed styles, so a stylesheet that loads later is not seen
// until the card's content next changes.
function getOverlayMisuse(card: ArtuiCardElement): Problem | null {
  const link = findPrimaryLink(card);
  // Without card.css (a jsdom test, a page that forgot it) there is no overlay
  // to break: the link still works on its own.
  if (!link || getComputedStyle(card).getPropertyValue('--artui-card-overlay').trim() !== 'on') return null;

  const { display } = getComputedStyle(link);
  if (display === 'contents' || display === 'none') {
    return {
      message: `The card link has display: ${display}, so it has no box to stretch over the card. Let it display inline or block.`,
    };
  }

  const linkContainment = getContainingBlockReason(link);
  if (linkContainment) {
    return {
      message: `The card link has ${linkContainment}, so its overlay covers only the link. Leave the link unpositioned.`,
    };
  }

  for (let element = link.parentElement; element && element !== card; element = element.parentElement) {
    const reason = getContainingBlockReason(element);
    if (reason) {
      return {
        message: `The card link's overlay stops at the <${element.localName}> around it, which has ${reason}. Remove that, so the overlay covers the whole card.`,
      };
    }
  }

  if (!getContainingBlockReason(card)) {
    return {
      message:
        "The card has position: static, so its link's overlay covers the nearest positioned box around the card instead. Keep artui-card positioned.",
    };
  }
  return getCoveredShadowControlMisuse(card);
}

/** Why `element` is the containing block of an absolutely positioned descendant, or null. */
function getContainingBlockReason(element: Element): string | null {
  const style = getComputedStyle(element);
  if (style.position !== 'static' && style.position !== '') return `position: ${style.position}`;

  const noneValued = ['transform', 'translate', 'rotate', 'scale', 'perspective', 'filter', 'backdrop-filter'];
  const property = noneValued.find((name) => !['', 'none'].includes(style.getPropertyValue(name)));
  if (property) return `${property}: ${style.getPropertyValue(property)}`;

  const contain = style.getPropertyValue('contain');
  if (/\b(paint|layout|strict|content)\b/.test(contain)) return `contain: ${contain}`;

  const containerType = style.getPropertyValue('container-type');
  if (containerType !== '' && containerType !== 'normal') return `container-type: ${containerType}`;

  const willChange = style.getPropertyValue('will-change');
  if (/\b(transform|perspective|filter|position)\b/.test(willChange)) return `will-change: ${willChange}`;
  return null;
}

// CSS cannot see into a shadow root: a custom element's own buttons stay
// under the overlay unless the element, or something around it, is lifted.
function getCoveredShadowControlMisuse(card: ArtuiCardElement): Problem | null {
  const covered = getOwn(card, '*').find((element) => {
    if (!element.shadowRoot?.querySelector(FOCUSABLE)) return false;
    const lifted = element.closest(LIFTED);
    return lifted === null || !card.contains(lifted);
  });
  if (!covered) return null;
  return {
    message: `The <${covered.localName}> in the card has controls in its shadow root, and the card link's overlay covers them. Add data-card-lift to it.`,
  };
}

// The link stands for the whole card, and screen reader users often reach it
// from a list of links, where nothing around it says what it is about.
function getVagueNameWarning(card: ArtuiCardElement, link: HTMLAnchorElement): Problem | null {
  const name = getAccessibleName(link, 'text');
  if (!isVagueLinkText(name)) return null;
  const [heading] = getOwn(card, HEADING);
  const subject = heading ? getAccessibleName(heading, 'text') : '';
  return {
    wcag: WCAG_LINK_PURPOSE_IN_CONTEXT,
    message: `The card link is named "${name}", which does not say where it goes when read alone, as in a screen reader's list of links. Text around it may satisfy 2.4.4, but the stricter 2.4.9 fails. Put the link in the card's heading, or add what the card is about to its name, such as "${name} about ${subject || '…'}".`,
  };
}

function isVagueLinkText(text: string): boolean {
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (VAGUE_LINK_TEXTS as readonly string[]).includes(words);
}
